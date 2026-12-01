#!/usr/bin/env python3
# ============================================================
# 把用户说的「几秒到几秒用几号」对齐到口播的句头、句尾，并检查内容合不合适。
#
# 用法:
#   python3 scripts/snap_ranges.py public/master.json "3-8:3" "12.5-16:4" "20-24.5:5"
#   python3 scripts/snap_ranges.py public/master.json --tol 0.5 --json "3-8:3"
#
# 规则:
#   - 起点对到最近的句头（逗号、句号后的第一个字也算），终点对到最近的句尾
#   - 两头都只差 tol 秒以内（默认 0.5）→ 直接用对齐后的时间（「自动」）
#   - 差得多，或者那段话不适合这个效果（比如 5 号那段里没有数字）→「要确认」
#   - 两段请求时间重叠 →「要确认」
# 输出一张表，「要确认」的那几行一次问用户。
# ============================================================
import argparse
import json
import re
import sys

PUNCT = "，。？！；、,.?!;:："
NAMES = {1: "开头标题条", 2: "图标弹出", 3: "上下分屏", 4: "任务卡打勾", 5: "数字滚动",
         6: "图解标注线", 7: "画中画选中", 8: "素材加角落人像", 9: "手机演示", 10: "聚光灯吐槽"}
NUM_RE = re.compile(r"[0-9]+|[零一二两三四五六七八九十百千万亿]*[十百千万亿][零一二两三四五六七八九十百千万亿]*"
                    r"|[二两三四五六七八九][个条天倍块元分秒次年月招步点件种]")


def load_words(path):
    data = json.load(open(path, encoding="utf-8"))
    words = []
    for seg in data.get("segments", []):
        ws = seg.get("words") or [{"word": seg["text"], "start": seg["start"], "end": seg["end"]}]
        for k, w in enumerate(ws):
            words.append({
                "w": w["word"], "s": float(w["start"]), "e": float(w["end"]),
                "head": k == 0, "tail": k == len(ws) - 1,
            })
    for i, w in enumerate(words):
        if w["w"] and w["w"][-1] in PUNCT:
            w["tail"] = True
            if i + 1 < len(words):
                words[i + 1]["head"] = True
    return words


def clauses(words):
    out, cur = [], None
    for w in words:
        if cur is None or w["head"]:
            if cur:
                out.append(cur)
            cur = {"s": w["s"], "e": w["e"], "t": ""}
        cur["e"] = w["e"]
        cur["t"] += w["w"]
        if w["tail"]:
            out.append(cur)
            cur = None
    if cur:
        out.append(cur)
    return out


def snap(cl, a, b):
    """起点：落在哪个分句里，这句一半以上在范围内就从句头算，否则从下一句算；终点同理。"""
    s = next((c["s"] for c in cl if c["e"] > a and (c["e"] - a >= a - c["s"] or c["s"] >= a)), cl[-1]["s"])
    e = next((c["e"] for c in reversed(cl) if c["s"] < b and (b - c["s"] >= c["e"] - b or c["e"] <= b)), cl[0]["e"])
    if e <= s:  # 范围比一个分句还短：就用那一整句
        c = min(cl, key=lambda c: abs((c["s"] + c["e"]) / 2 - (a + b) / 2))
        s, e = c["s"], c["e"]
    return s, e


def check_content(fx, text, dur):
    if fx == 5 and not NUM_RE.search(text):
        return "这段话里没听到数字，5 号要有一个数"
    if fx == 4 and len([c for c in re.split(f"[{PUNCT}]", text) if c.strip()]) < 2:
        return "这段只有一句，4 号要说好几条"
    if fx == 10 and dur > 6:
        return "10 号适合一两句吐槽，这段偏长"
    if fx == 1 and dur > 6:
        return "1 号标题条一般只停 2–5 秒"
    if dur < 1.2:
        return "不到 1.2 秒，动效还没出完就结束了"
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("transcript")
    ap.add_argument("requests", nargs="+", help='形如 "3-8:3"（3 秒到 8 秒用 3 号）')
    ap.add_argument("--tol", type=float, default=0.5)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    words = load_words(args.transcript)
    cl = clauses(words)
    rows = []
    for req in args.requests:
        m = re.fullmatch(r"\s*([\d.]+)\s*-\s*([\d.]+)\s*:\s*(\d+)\s*", req)
        if not m:
            print(f"看不懂：{req}（要写成 3-8:3）", file=sys.stderr)
            sys.exit(1)
        a, b, fx = float(m.group(1)), float(m.group(2)), int(m.group(3))
        s, e = snap(cl, a, b)
        text = "".join(c["t"] for c in cl if c["s"] >= s - 1e-3 and c["e"] <= e + 1e-3)
        diff = max(abs(s - a), abs(e - b))
        why = []
        if diff > args.tol:
            why.append(f"和你说的差 {diff:.1f} 秒")
        bad = check_content(fx, text, e - s)
        if bad:
            why.append(bad)
        rows.append({"fx": fx, "name": NAMES.get(fx, "?"), "asked": [a, b], "start": round(s, 2), "end": round(e, 2),
                     "text": text, "status": "要确认" if why else "自动", "why": "；".join(why)})
    rows.sort(key=lambda r: r["start"])
    for x, y in zip(rows, rows[1:]):
        if y["start"] < x["end"]:
            y["status"] = "要确认"
            y["why"] = "；".join(filter(None, [y["why"], f"和 {x['fx']} 号的时间重叠"]))
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
        return
    print("| 号 | 效果 | 你说的 | 实际用的（对齐句头句尾） | 这段说的是 | 状态 |")
    print("|---|---|---|---|---|---|")
    for r in rows:
        st = r["status"] + (f"：{r['why']}" if r["why"] else "")
        print(f"| {r['fx']} | {r['name']} | {r['asked'][0]:g}–{r['asked'][1]:g} 秒 | {r['start']:.2f}–{r['end']:.2f} 秒 | {r['text']} | {st} |")


if __name__ == "__main__":
    main()
