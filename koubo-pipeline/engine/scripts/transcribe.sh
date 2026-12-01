#!/usr/bin/env bash
# ============================================================
# 用本地 FunASR 转录母版视频，输出词级时间戳 JSON 到 public/
# （whisper 兼容结构，storyboard.json 的 transcript 字段直接引用）
# 用法: bash scripts/transcribe.sh public/master.mp4 ["热词1 热词2 ..."]
#       热词也可用 HOTWORDS 环境变量传入（品牌名、术语、人名）
# 依赖: FunASR venv（见下方重建命令）；封装脚本随仓库自带
# ============================================================
set -euo pipefail

INPUT="${1:?用法: bash scripts/transcribe.sh <母版视频路径> [\"热词表\"]}"
OUTDIR="public"
HOTWORDS="${2:-${HOTWORDS:-}}"
FUNASR_PY="${FUNASR_PY:-$HOME/.local/share/funasr-env/bin/python}"
WRAPPER="$(cd "$(dirname "$0")" && pwd)/funasr_transcribe.py"

if [ ! -x "$FUNASR_PY" ]; then
  echo "找不到 FunASR 环境: $FUNASR_PY（可用 FUNASR_PY 环境变量覆盖）" >&2
  echo "重建环境:" >&2
  echo "  uv venv ~/.local/share/funasr-env --python 3.11" >&2
  echo "  uv pip install --python ~/.local/share/funasr-env/bin/python funasr modelscope torch torchaudio soundfile" >&2
  exit 1
fi

"$FUNASR_PY" "$WRAPPER" "$INPUT" \
  --out-dir "$OUTDIR" \
  --whisper-json \
  ${HOTWORDS:+--hotwords "$HOTWORDS"}

BASE="$(basename "${INPUT%.*}")"
rm -f "$OUTDIR/$BASE.srt"   # 只留 JSON，srt 是副产物

echo ""
echo "完成 → $OUTDIR/$BASE.json"
echo "把 storyboard.json 里的 transcript 字段指向该文件名即可。"
