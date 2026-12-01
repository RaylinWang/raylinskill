#!/usr/bin/env python3
"""funasr-transcribe — 本地中文转录 CLI（FunASR SeACo-Paraformer + VAD + 标点）

用法:
  funasr-transcribe <媒体文件> [--out-dir DIR] [--hotwords "词1 词2"] \
      [--no-loudnorm] [--char-json] [--language zh]

输出（与输入同名）:
  <name>.srt   句级字幕（时间戳可回查原视频）
  <name>.json  句级 start/end/text；--char-json 时附字级时间戳（口播字幕用）

特点:
  - 任何 ffmpeg 支持的音视频格式，内部自动转 16kHz 单声道
  - 默认做响度归一化（录音音量低也能转），--no-loudnorm 关闭
  - 热词表提升专有名词识别（品牌名、课程术语、人名）
  - 全本地运行，模型缓存在 ~/.cache/modelscope，无 API 无计费
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

MODEL = "iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch"


_PUNCT = set("，。？！、；：""''《》（）()<>[]【】…—-~～·")


def _whisper_schema(sents: list) -> dict:
    """把 paraformer 句级+字级时间戳转成 mlx_whisper 的 JSON 结构。

    video-pipeline 的字幕组件按 whisper 的 segments/words（秒）设计，
    这里每个汉字作为一个 word，标点并入前一个 word，保持下游零改动。
    """
    segments = []
    for i, s in enumerate(sents):
        chars = [c for c in s["text"].strip()]
        stamps = s.get("timestamp") or []
        words, si = [], 0
        for c in chars:
            if c in _PUNCT or c.isspace():
                if words:
                    words[-1]["word"] += c.strip()
                continue
            if si < len(stamps):
                st, en = stamps[si]
            else:  # 时间戳数量对不上时按句尾兜底
                st = words[-1]["end"] * 1000 if words else s["start"]
                en = s["end"]
            words.append({"word": c, "start": st / 1000, "end": en / 1000})
            si += 1
        segments.append({
            "id": i,
            "start": s["start"] / 1000,
            "end": s["end"] / 1000,
            "text": s["text"].strip(),
            "words": words,
        })
    return {
        "text": "".join(s["text"].strip() for s in sents),
        "segments": segments,
        "language": "zh",
    }


def ms_to_srt(ms: int) -> str:
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, milli = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{milli:03d}"


def main() -> int:
    ap = argparse.ArgumentParser(prog="funasr-transcribe")
    ap.add_argument("input")
    ap.add_argument("--out-dir", default=None)
    ap.add_argument("--hotwords", default="")
    ap.add_argument("--no-loudnorm", action="store_true")
    ap.add_argument("--char-json", action="store_true",
                    help="json 里附每句的字级时间戳")
    ap.add_argument("--whisper-json", action="store_true",
                    help="json 改为 mlx_whisper 兼容结构（segments/words，秒）——"
                         "供 video-pipeline 等按 whisper 词级 JSON 设计的下游使用")
    ap.add_argument("--language", default="zh", help="占位参数，当前模型为中文")
    args = ap.parse_args()

    src = Path(args.input).expanduser().resolve()
    if not src.is_file():
        print(f"文件不存在: {src}", file=sys.stderr)
        return 1
    out_dir = Path(args.out_dir).expanduser().resolve() if args.out_dir else src.parent
    out_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "audio.wav"
        af = ["-af", "loudnorm=I=-16:TP=-1.5:LRA=11"] if not args.no_loudnorm else []
        print("· 音频预处理 (ffmpeg)…", file=sys.stderr)
        r = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
             "-vn", *af, "-ar", "16000", "-ac", "1", str(wav)],
        )
        if r.returncode != 0:
            print("ffmpeg 转换失败——文件格式可能不受支持", file=sys.stderr)
            return 1

        print("· 加载模型（首次使用会自动下载）…", file=sys.stderr)
        from funasr import AutoModel  # 延迟导入，--help 不用等

        model = AutoModel(
            model=MODEL,
            vad_model="fsmn-vad",
            vad_kwargs={"max_single_segment_time": 30000},
            punc_model="ct-punc",
            device="cpu",
            disable_update=True,
        )
        print("· 转录中…", file=sys.stderr)
        res = model.generate(
            input=str(wav),
            hotword=args.hotwords,
            sentence_timestamp=True,
            batch_size_s=300,
        )

    sents = res[0].get("sentence_info", [])
    base = out_dir / src.stem

    srt_path = base.with_suffix(".srt")
    with open(srt_path, "w") as f:
        for i, s in enumerate(sents, 1):
            f.write(f"{i}\n{ms_to_srt(s['start'])} --> {ms_to_srt(s['end'])}\n{s['text'].strip()}\n\n")

    json_path = base.with_suffix(".json")
    if args.whisper_json:
        payload = _whisper_schema(sents)
    else:
        payload = {
            "source": str(src),
            "model": "seaco-paraformer-large",
            "hotwords": args.hotwords,
            "sentences": [
                {
                    "start": s["start"],
                    "end": s["end"],
                    "text": s["text"].strip(),
                    **({"char_timestamps": s.get("timestamp", [])} if args.char_json else {}),
                }
                for s in sents
            ],
        }
    with open(json_path, "w") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)

    print(f"{srt_path}\n{json_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
