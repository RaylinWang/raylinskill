import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { back, eio, eo, fit, lerp, outro, pop, prog } from "./anim";
import {
  At,
  Cutout,
  H,
  Media,
  MasterVideo,
  W,
  boxShadow,
  dropShadow,
  facePx,
  useAspect,
  useLocalTime,
  whiteTextStyle,
} from "./parts";
import { fontStack, type FxTheme } from "./theme";
import type { Fx1, Fx2, Fx3, Fx4, Fx5 } from "./types";

type P<S> = { scene: S; master: string; theme: FxTheme };
const dur = (s: { start: number; end: number }) => s.end - s.start;

// ============================================================
// 1 开头标题条：两行标题弹出（第一行白底、第二行主色底），到点缩小消失
// ============================================================
export const Fx1Title: React.FC<P<Fx1>> = ({ scene, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const outAt = scene.outAtSec ?? D - 0.3;
  const out = 1 - eio(prog(t, outAt, outAt + 0.3));
  const y0 = ((scene.yPct ?? 72) / 100) * H;
  return (
    <AbsoluteFill>
      {scene.lines.slice(0, 2).map((line, k) => {
        const ta = 0.15 + k * 0.17;
        const p = prog(t, ta, ta + 0.3);
        if (p <= 0 || out <= 0) return null;
        const sc = lerp(eo(p), back(p), theme.pop) * (0.9 + 0.1 * out);
        const first = k === 0;
        return (
          <At key={k} x={W / 2} y={y0 + k * 132} scale={sc} opacity={Math.min(1, p * 3) * out}>
            <div
              style={{
                background: first ? "#FFFFFF" : theme.accent,
                color: first ? theme.ink : "#FFFFFF",
                fontFamily: fontStack(theme.font),
                fontSize: 88,
                lineHeight: 1.18,
                WebkitTextStroke: `2px ${first ? theme.ink : "#FFFFFF"}`,
                padding: "6px 32px",
                borderRadius: Math.max(6, theme.radius * 0.35),
                boxShadow: boxShadow(theme, 16, 8, 0.35),
                whiteSpace: "nowrap",
              }}
            >
              {line}
            </div>
          </At>
        );
      })}
    </AbsoluteFill>
  );
};

// ============================================================
// 2 图标弹出：说到哪个词，头旁边弹出立体图标，轻轻上下浮动
// ============================================================
// 位置按脸的大小算：左上、右上、右下、左下
const ICON_SLOTS: [number, number][] = [
  [-0.98, -0.62],
  [0.88, -0.77],
  [0.88, 0.56],
  [-0.98, 0.5],
];

export const Fx2Icons: React.FC<P<Fx2>> = ({ scene, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const f = facePx(scene.face);
  const fade = outro(t, D, 0.3);
  return (
    <AbsoluteFill>
      {scene.icons.map((ic, k) => {
        const p = prog(t, ic.atSec, ic.atSec + 0.32);
        if (p <= 0) return null;
        const size = ic.sizePx ?? 256;
        const [ox, oy] = ICON_SLOTS[(ic.slot ?? k) % ICON_SLOTS.length];
        const x = Math.max(size / 2 + 30, Math.min(W - size / 2 - 30, f.x + ox * f.h));
        const y = f.y + oy * f.h + 10 * Math.sin((t - ic.atSec) * 4);
        const s = lerp(eo(p), back(p), theme.pop);
        return (
          <At key={k} x={x} y={y} scale={s} opacity={Math.min(1, p * 2) * fade}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <Img
                src={staticFile(ic.src)}
                style={{ width: size, height: size, objectFit: "contain", filter: dropShadow(theme, 16, 10, 0.3) }}
              />
              {ic.label && (
                <div style={{ ...whiteTextStyle(56), fontFamily: fontStack(theme.font), marginTop: 6, whiteSpace: "nowrap" }}>
                  {ic.label}
                </div>
              )}
            </div>
          </At>
        );
      })}
    </AbsoluteFill>
  );
};

// ============================================================
// 3 上下分屏：素材从上滑进来；下面背景切成大半圆，人整个抠出来，头顶贴着素材下沿
// ============================================================
const ARC_R = 970;

export const Fx3ArchSplit: React.FC<P<Fx3>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const aspect = useAspect(scene.src);
  const k = fit(D, 1.2, 0.5);
  const p = eio(prog(t, 0, 0.6 * k)) * outro(t, D, 0.45);
  const a = eo(prog(t, 0.15 * k, 0.65 * k)) * outro(t, D, 0.35);
  const matTop = 80;
  const mh = W / aspect;
  const f = facePx(scene.face);
  const dyFull = Math.max(-H * 0.2, Math.min(H * 0.45, matTop + mh + (scene.gapPx ?? 16) - f.top));
  const arcTopFull = f.top + dyFull + 0.23 * H;
  const dy = dyFull * p;
  const cy = lerp(-320, arcTopFull, p) + ARC_R;
  // 上半个圆 + 圆心以下整块矩形：p=0 时盖住整屏，p=1 时只剩半圆
  const clip = `path('M ${W / 2 - ARC_R} ${cy} A ${ARC_R} ${ARC_R} 0 0 1 ${W / 2 + ARC_R} ${cy} L ${W / 2 + ARC_R} ${H + 400} L ${W / 2 - ARC_R} ${H + 400} Z')`;
  return (
    <AbsoluteFill style={{ background: "#0E0E10", overflow: "hidden" }}>
      <AbsoluteFill style={{ clipPath: clip }}>
        <MasterVideo master={master} startSec={scene.start} style={{ transform: `translateY(${dy}px)` }} />
      </AbsoluteFill>
      <Cutout cutout={scene.cutout} style={{ transform: `translateY(${dy}px)` }} />
      {a > 0 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: lerp(-mh - 40, matTop, a),
            width: W,
            height: mh,
            opacity: Math.min(1, a * 1.5),
            boxShadow: boxShadow(theme, 30, 10, 0.45),
          }}
        >
          <Media src={scene.src} trimFromSec={scene.trimFromSec} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ============================================================
// 4 任务卡打勾：卡片一条条升起来，说到下一条就把上一条打勾
// ============================================================
const Check: React.FC<{ done: boolean; color: string }> = ({ done, color }) => (
  <svg width={60} height={60} viewBox="0 0 60 60">
    {done ? (
      <>
        <circle cx={30} cy={30} r={30} fill={color} />
        <path d="M16 31 L26 42 L45 20" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      </>
    ) : (
      <circle cx={30} cy={30} r={27} fill="none" stroke="#AAAAAA" strokeWidth={6} />
    )}
  </svg>
);

export const Fx4Checklist: React.FC<P<Fx4>> = ({ scene, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const items = scene.items.slice(0, 4);
  // 卡片不压嘴：给了脸就从嘴下面开始排，但最后一张不出底部安全区（y 1724）
  const want = ((scene.yPct ?? 54) / 100) * H;
  const below = scene.face ? facePx(scene.face).y + 0.42 * facePx(scene.face).h : 0;
  const cap = 1724 - (items.length - 1) * 168 - 132;
  const top0 = Math.min(Math.max(want, below), Math.max(want, cap));
  const fade = outro(t, D, 0.3);
  const last = items[items.length - 1];
  const doneAt = scene.doneAtSec ?? (last ? last.atSec + 1.0 : 0);
  return (
    <AbsoluteFill>
      {items.map((it, k) => {
        const p = eo(prog(t, it.atSec, it.atSec + 0.35));
        if (p <= 0) return null;
        const next = k + 1 < items.length ? items[k + 1].atSec + 0.2 : doneAt;
        const done = t >= next;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: 140,
              top: top0 + k * 168 + 80 * (1 - p),
              width: 800,
              height: 132,
              borderRadius: theme.radius,
              background: "rgba(255,255,255,0.96)",
              boxShadow: boxShadow(theme, 24, 10, 0.35),
              opacity: p * fade,
              display: "flex",
              alignItems: "center",
              paddingLeft: 42,
              gap: 30,
              boxSizing: "border-box",
            }}
          >
            <Check done={done} color={theme.accent} />
            <div
              style={{
                fontFamily: fontStack(theme.font),
                fontSize: 56,
                color: done ? "#969696" : theme.ink,
                WebkitTextStroke: `1.5px ${done ? "#969696" : theme.ink}`,
                whiteSpace: "nowrap",
              }}
            >
              {it.text}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ============================================================
// 5 数字滚动：顶部压暗，大数字从 0 滚到目标值，下面弹一个主色小胶囊
// ============================================================
export const Fx5Number: React.FC<P<Fx5>> = ({ scene, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const fade = outro(t, D, 0.3);
  const p = eo(prog(t, 0, 0.4)) * fade;
  const [r0, r1] = scene.rollSec ?? [0.3, 1.5];
  const v = scene.value * eo(prog(t, r0, r1));
  const dec = scene.decimals ?? (Number.isInteger(scene.value) ? 0 : 1);
  const num = `${scene.prefix ?? ""}${v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })}${scene.suffix ?? ""}`;
  // 整块默认在头顶上方；头很靠上时往上挪，但不出安全区
  const headTop = scene.face ? facePx(scene.face).top : 520;
  const shift = Math.max(-40, Math.min(0, headTop - 520));
  const yLabel = 230 + shift;
  const yNum = 340 + shift;
  const yBadge = 462 + shift;
  const b = scene.badge ? pop(t, scene.badge.atSec, 0.3, 0.2, theme.pop) : null;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: 760,
          opacity: p,
          background: "linear-gradient(rgba(0,0,0,0.67), rgba(0,0,0,0))",
        }}
      />
      {scene.label && (
        <At x={W / 2} y={yLabel} opacity={p}>
          <div style={{ ...whiteTextStyle(48), color: theme.paper, fontFamily: fontStack(theme.font), whiteSpace: "nowrap" }}>
            {scene.label}
          </div>
        </At>
      )}
      <At x={W / 2} y={yNum} opacity={p}>
        <div
          style={{
            ...whiteTextStyle(140),
            fontFamily: theme.numFont,
            fontWeight: 800,
            WebkitTextStroke: "0px",
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {num}
        </div>
      </At>
      {scene.badge && b && b.opacity > 0 && (
        <At x={W / 2} y={yBadge} scale={b.scale} opacity={b.opacity * fade}>
          <div
            style={{
              background: theme.accent,
              color: "#fff",
              fontFamily: fontStack(theme.font),
              fontSize: 60,
              lineHeight: "92px",
              height: 92,
              padding: "0 36px",
              borderRadius: 46,
              WebkitTextStroke: "1.5px #fff",
              whiteSpace: "nowrap",
              boxShadow: boxShadow(theme, 18, 6, 0.3),
            }}
          >
            {scene.badge.text}
          </div>
        </At>
      )}
    </AbsoluteFill>
  );
};

