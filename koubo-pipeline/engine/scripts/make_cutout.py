#!/usr/bin/env python3
# ============================================================
# 批量人物抠像 —— 竖屏 3、8 号和横屏 text_behind 用的人物 PNG 序列。
# 从母版某个时间段逐帧抽帧，rembg 一次加载模型、整批抠人，
# 按母版原分辨率输出（别拿旧分辨率的序列凑合，缩放后会糊）。
#
# 用法:
#   python3 scripts/make_cutout.py public/master.mp4 7.5 8.0 public/cutout/c_
#   （从 7.5s 开始，抽 8.0s 时长，按母版 fps 逐帧，输出 c_001.png 起）
#   竖屏动效：起点、时长和 storyboard 里那一段的 start、end - start 一致
# ============================================================
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REMBG_BIN = shutil.which("rembg") or str(Path.home() / ".local/bin/rembg")


def probe_fps(video: str) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", video],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    num, den = out.split("/")
    return float(num) / float(den)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("start", type=float)
    ap.add_argument("duration", type=float)
    ap.add_argument("out_prefix", help="如 public/cutout/c_，会产出 c_001.png 起")
    ap.add_argument("--fps", type=float, default=None, help="不填就读母版实际 fps")
    ap.add_argument("--model", default="u2net_human_seg", help="rembg 模型，默认人像专用 u2net_human_seg")
    args = ap.parse_args()

    fps = args.fps or probe_fps(args.video)
    count = round(args.duration * fps) + 2  # 多抽两帧，免得和渲染时的取整差一帧
    out_prefix = Path(args.out_prefix)
    out_prefix.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        raw, cut = Path(td) / "raw", Path(td) / "cut"
        raw.mkdir()
        cut.mkdir()
        print(f"抽 {count} 帧（{fps:.3f}fps）…", file=sys.stderr)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-ss", f"{args.start:.3f}", "-i", args.video,
             "-frames:v", str(count), "-vf", f"fps={fps}", str(raw / "%04d.png")],
            check=True,
        )
        print("rembg 抠像中（模型只加载一次）…", file=sys.stderr)
        subprocess.run([REMBG_BIN, "p", "-m", args.model, str(raw), str(cut)], check=True)
        n = 0
        for i, f in enumerate(sorted(cut.glob("*.png")), 1):
            shutil.move(str(f), f"{out_prefix}{i:03d}.png")
            n = i
    print(f"完成：{n} 帧 → {out_prefix}001.png 起（storyboard 里写 \"cutout\": {{\"prefix\": \"{out_prefix.as_posix().removeprefix('public/')}\"}}）", file=sys.stderr)


if __name__ == "__main__":
    main()
