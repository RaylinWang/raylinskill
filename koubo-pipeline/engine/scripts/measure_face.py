#!/usr/bin/env python3
# ============================================================
# 量人脸位置 —— 给竖屏动效（2 图标、3 分屏、5 数字、9 圆形小窗、10 聚光灯）用。
# 在一个时间段里均匀抽几帧，用 OpenCV 找脸，取中位数，输出 storyboard 里
# "face" 字段要的百分比。给了抠像前缀时，头顶位置按抠像实际的头发顶算（更准）。
#
# 用法:
#   uv run --with "opencv-python-headless<5" --with numpy \
#     python3 scripts/measure_face.py public/master.mp4 12.2 17.4
#   uv run --with "opencv-python-headless<5" --with numpy \
#     python3 scripts/measure_face.py public/master.mp4 27.0 30.3 --cutout public/cutout/s3_
#
# 输出（直接贴进 storyboard 的 scene.face）:
#   {"xPct": 51.6, "yPct": 46.2, "hPct": 19.8, "headTopPct": 25.4}
# 量完照样出静帧看一眼（公理 4），偏了就手改数字。
# ============================================================
import argparse
import glob
import json
import subprocess
import sys

import cv2
import numpy as np


def probe(video):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
         "-of", "csv=p=0", video], capture_output=True, text=True, check=True).stdout.strip()
    w, h = out.split(",")[:2]
    return int(w), int(h)


def grab(video, t, w, h):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1",
         "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True, check=True).stdout
    if len(raw) < w * h * 3:
        return None
    return np.frombuffer(raw[: w * h * 3], np.uint8).reshape(h, w, 3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("start", type=float)
    ap.add_argument("end", type=float)
    ap.add_argument("--samples", type=int, default=7)
    ap.add_argument("--cutout", help="抠像前缀，如 public/cutout/s3_（用来量头顶）")
    args = ap.parse_args()

    w, h = probe(args.video)
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    boxes = []
    for k in range(args.samples):
        t = args.start + (args.end - args.start) * (k + 0.5) / args.samples
        img = grab(args.video, t, w, h)
        if img is None:
            continue
        s = 640 / w
        small = cv2.resize(img, (640, round(h * s)))
        gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
        faces = det.detectMultiScale(gray, 1.1, 5, minSize=(60, 60))
        if len(faces) == 0:
            continue
        x, y, fw, fh = max(faces, key=lambda b: b[2] * b[3])
        boxes.append((x / s, y / s, fw / s, fh / s))
    if not boxes:
        print("这段时间里没找到脸（侧脸、遮挡、太小都会找不到），请手动填 face", file=sys.stderr)
        sys.exit(1)
    x, y, fw, fh = np.median(np.array(boxes), axis=0)
    # Haar 的框大约从额头到下巴；头顶（含头发）大约再往上 0.75 个框高（有抠像时按抠像量）
    res = {
        "xPct": round((x + fw / 2) / w * 100, 1),
        "yPct": round((y + fh / 2) / h * 100, 1),
        "hPct": round(fh / h * 100, 1),
        "headTopPct": round(max(0.0, y - 0.75 * fh) / h * 100, 1),
    }
    if args.cutout:
        files = sorted(glob.glob(f"{args.cutout}*.png"))
        tops = []
        for f in files[:: max(1, len(files) // 7)]:
            a = cv2.imread(f, cv2.IMREAD_UNCHANGED)
            if a is None or a.shape[2] < 4:
                continue
            alpha = a[:, :, 3]
            x0, x1 = int(x * alpha.shape[1] / w), int((x + fw) * alpha.shape[1] / w)
            rows = np.where(alpha[:, x0:x1].max(axis=1) > 128)[0]
            if len(rows):
                tops.append(rows[0] / alpha.shape[0] * 100)
        if tops:
            res["headTopPct"] = round(float(np.median(tops)), 1)
    print(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
