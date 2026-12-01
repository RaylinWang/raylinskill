import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Transcript } from "../types";
import type { FxScene } from "./types";
import { W, H, whiteTextStyle } from "./parts";
import { fontStack, type FxTheme } from "./theme";

// 可选字幕：一句一屏，白字 + 黑色模糊阴影，默认在胸口位置。
// 一句太长就按逗号或字数切成几屏，按字级时间轮换。
// 动效自己在胸口放字或卡片时，字幕挪开：
//   1、7、9、10 号挪到下面（y 88%），8 号贴着素材下面（y 65%），4、6 号这段不放字幕
const MOVE: Record<number, number | null> = { 1: 88, 4: null, 6: null, 7: 88, 8: 65, 9: 88, 10: 88 };

export const Captions: React.FC<{
  transcript: Transcript;
  theme: FxTheme;
  scenes: FxScene[];
  fontSize?: number;
  yPct?: number;
  maxChars?: number;
}> = ({ transcript, theme, scenes, fontSize = 54, yPct = 75.5, maxChars = 12 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const seg = transcript.segments.find((s) => t >= s.start && t < s.end);
  if (!seg) return null;
  const fx = scenes.find((s) => t >= s.start && t < s.end);
  const moved = fx && fx.fx in MOVE ? MOVE[fx.fx] : yPct;
  if (moved === null) return null;
  const words = seg.words?.length ? seg.words : [{ word: seg.text, start: seg.start, end: seg.end }];
  // 先按标点切成分句，分句太长再平均切成几段（不留一两个字的尾巴）
  const PUNCT = /[，。？！、；：,.?!;:]/g;
  const clauses: { text: string; start: number }[][] = [[]];
  for (const w of words) {
    const clean = w.word.replace(PUNCT, "");
    if (clean) clauses[clauses.length - 1].push({ text: clean, start: w.start });
    if (/[，。？！；,.?!;]$/.test(w.word)) clauses.push([]);
  }
  const chunks: { text: string; start: number }[] = [];
  for (const cl of clauses.filter((c) => c.length)) {
    const len = cl.reduce((n, w) => n + w.text.length, 0);
    const size = Math.ceil(len / Math.ceil(len / maxChars));
    let cur = { text: "", start: cl[0].start };
    for (const w of cl) {
      if (cur.text && cur.text.length + w.text.length > size) {
        chunks.push(cur);
        cur = { text: "", start: w.start };
      }
      cur.text += w.text;
    }
    if (cur.text) chunks.push(cur);
  }
  if (!chunks.length) return null;
  const show = [...chunks].reverse().find((c) => t >= c.start - 1 / 30) ?? chunks[0];
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: W,
        top: (moved / 100) * H,
        transform: "translateY(-50%)",
        textAlign: "center",
        fontFamily: fontStack(theme.font),
        ...whiteTextStyle(fontSize),
      }}
    >
      {show.text}
    </div>
  );
};
