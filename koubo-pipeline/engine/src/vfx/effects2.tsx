import React from "react";
import { AbsoluteFill } from "remotion";
import { back, eio, eo, eo5, fit, lerp, outro, pop, prog } from "./anim";
import {
  At,
  BlurredMaster,
  Cutout,
  H,
  LabelChip,
  MasterVideo,
  Media,
  OutlineFilter,
  W,
  accentTextStyle,
  boxShadow,
  facePx,
  useAspect,
  useLocalTime,
} from "./parts";
import { fontStack, type FxTheme } from "./theme";
import type { Fx10, Fx6, Fx7, Fx8, Fx9 } from "./types";

type P<S> = { scene: S; master: string; theme: FxTheme };
const dur = (s: { start: number; end: number }) => s.end - s.start;

// ============================================================
// 6 图解标注线：纸底上画一部手机放画面，线一根根指出来，最后一句总结
// ============================================================
const PX0 = 140;
const PY0 = 500;
const PW = 480;
const PH = 854;
const BEZ = 16;
const LABEL_X = 704;

export const Fx6Diagram: React.FC<P<Fx6>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const fade = outro(t, D, 0.3);
  const pp = prog(t, 0.1, 0.5);
  const ps = lerp(eo(pp), back(pp), theme.pop);
  const n = scene.items.length;
  const labelY = (k: number, ay: number, own?: number) =>
    own !== undefined ? (own / 100) * H : n <= 1 ? ay : 660 + (k * 580) / (n - 1);
  const ink = theme.ink;
  return (
    <AbsoluteFill
      style={{
        opacity: fade,
        background: `repeating-linear-gradient(${theme.board} 0px, ${theme.board} 10px, rgba(0,0,0,0.035) 10px, rgba(0,0,0,0.035) 12px)`,
        backgroundColor: theme.board,
      }}
    >
      {scene.title && (
        <At x={W / 2} y={300} opacity={eo(prog(t, 0.2, 0.5))}>
          <div style={{ fontFamily: fontStack(theme.font), fontSize: 80, color: ink, WebkitTextStroke: `2px ${ink}`, whiteSpace: "nowrap" }}>
            {scene.title}
          </div>
        </At>
      )}
      {pp > 0 && (
        <div
          style={{
            position: "absolute",
            left: PX0,
            top: PY0,
            width: PW + BEZ * 2,
            height: PH + BEZ * 2,
            borderRadius: 60,
            background: "#1E1E22",
            transform: `scale(${ps})`,
            opacity: Math.min(1, pp * 2),
            boxShadow: boxShadow(theme, 32, 16, 0.4),
          }}
        >
          <div style={{ position: "absolute", left: BEZ, top: BEZ, width: PW, height: PH, borderRadius: 44, overflow: "hidden", background: "#000" }}>
            {scene.src ? (
              <Media src={scene.src} />
            ) : (
              <MasterVideo master={master} startSec={scene.start} style={{ width: PW, height: PH }} />
            )}
          </div>
        </div>
      )}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {scene.items.map((it, k) => {
          const pl = eio(prog(t, it.atSec, it.atSec + 0.45));
          if (pl <= 0) return null;
          const ax = PX0 + BEZ + (it.xPct / 100) * PW;
          const ay = PY0 + BEZ + (it.yPct / 100) * PH;
          const ly = labelY(k, ay, it.labelYPct);
          const ex = lerp(ax, LABEL_X, pl);
          const ey = lerp(ay, ly, pl);
          const d =
            theme.lineStyle === "hand"
              ? `M ${ax} ${ay} Q ${(ax + ex) / 2 + 18} ${(ay + ey) / 2 - 26} ${ex} ${ey}`
              : `M ${ax} ${ay} L ${ex} ${ey}`;
          return (
            <g key={k}>
              <path d={d} stroke={ink} strokeWidth={theme.lineWidth} strokeLinecap="round" fill="none" />
              <circle cx={ax} cy={ay} r={12} fill={theme.accent} stroke="#fff" strokeWidth={3} />
            </g>
          );
        })}
      </svg>
      {scene.items.map((it, k) => {
        const la = eo(prog(t, it.atSec + 0.35, it.atSec + 0.6));
        if (la <= 0) return null;
        const ay = PY0 + BEZ + (it.yPct / 100) * PH;
        const ly = labelY(k, ay, it.labelYPct);
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: LABEL_X,
              top: ly - 44,
              height: 88,
              lineHeight: "88px",
              padding: "0 24px",
              borderRadius: Math.max(6, theme.radius / 4),
              background: ink,
              color: "#fff",
              fontFamily: fontStack(theme.font),
              fontSize: 52,
              opacity: la,
              whiteSpace: "nowrap",
            }}
          >
            {it.text}
          </div>
        );
      })}
      {scene.footer && (
        <At x={W / 2} y={1644} opacity={eo(prog(t, scene.footer.atSec, scene.footer.atSec + 0.3))}>
          <div
            style={{
              background: ink,
              opacity: 0.88,
              color: "#fff",
              fontFamily: fontStack(theme.font),
              fontSize: 48,
              padding: "10px 32px",
              borderRadius: Math.max(6, theme.radius / 4),
              whiteSpace: "nowrap",
            }}
          >
            {scene.footer.text}
          </div>
        </At>
      )}
    </AbsoluteFill>
  );
};

// ============================================================
// 7 画中画选中：一排小窗从左往右划过、慢慢停住，选中的那张变主色框、
// 其他淡出，选中的放大到画面中间，背景虚化，下面弹出名字
// ============================================================
const CARD_W = 496;
const PITCH = 536;
const CCY = 1360;

const Card: React.FC<{ src: string; trimFromSec?: number; pos?: string; w: number; frame: string; theme: FxTheme }> = ({
  src,
  trimFromSec,
  pos,
  w,
  frame,
  theme,
}) => {
  const pad = Math.max(10, Math.round(w / 42));
  const r = Math.max(24, Math.round(w / 18));
  const ch = Math.round(((w - pad * 2) * 10) / 16);
  return (
    <div style={{ width: w, padding: pad, background: frame, borderRadius: r, boxShadow: boxShadow(theme, 20, 12, 0.45) }}>
      <div style={{ width: w - pad * 2, height: ch, borderRadius: Math.max(12, r - pad), overflow: "hidden", background: "#111" }}>
        <Media src={src} trimFromSec={trimFromSec} style={pos ? { objectPosition: pos } : undefined} />
      </div>
    </div>
  );
};

const mix = (a: string, b: string, k: number) => {
  const pa = a.match(/\w\w/g)!.map((x) => parseInt(x, 16));
  const pb = b.match(/\w\w/g)!.map((x) => parseInt(x, 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(",")})`;
};

export const Fx7Carousel: React.FC<P<Fx7>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const k = fit(D, 3.4, 0.4);
  const SEL = Math.max(0, Math.min(scene.cards.length - 1, scene.select));
  const sel = scene.selectAtSec ?? 2.15 * k;
  const fade = outro(t, D, 0.35);
  const base = lerp(-300, W / 2 + SEL * PITCH, eo5(prog(t, 0.3 * k, sel)));
  const hi = prog(t, sel, sel + 0.25);
  const others = eio(prog(t, sel + 0.1, sel + 0.5));
  const z = eio(prog(t, sel + 0.4, sel + 1.0));
  const cxSel = base - SEL * PITCH;
  const pulse = 1 + 0.07 * Math.sin(Math.PI * prog(t, sel, sel + 0.35));
  const bigW = 1032;
  const bigH = Math.round(((bigW - 2 * Math.round(bigW / 42)) * 10) / 16) + 2 * Math.round(bigW / 42);
  const name = scene.name ? pop(t, sel + 1.0, 0.2, 0.86, theme.pop) : null;
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {z > 0 && <BlurredMaster master={master} startSec={scene.start} k={z} blur={32} dark={0.35} />}
      {scene.cards.map((c, i) => {
        if (i === SEL || others >= 1) return null;
        const cx = base - i * PITCH + (i > SEL ? -1 : 1) * 100 * others;
        return (
          <At key={i} x={cx} y={CCY} opacity={1 - others}>
            <Card src={c.src} trimFromSec={c.trimFromSec} pos={c.pos} w={CARD_W} frame={theme.paper} theme={theme} />
          </At>
        );
      })}
      {(() => {
        const c = scene.cards[SEL];
        const frame = mix(theme.paper.replace("#", ""), theme.accent.replace("#", ""), hi);
        const w = z > 0 ? lerp(CARD_W, bigW, z) : CARD_W;
        const sc = z > 0 ? 1 : pulse;
        return (
          <At x={lerp(cxSel, W / 2, z)} y={lerp(CCY, 840, z)} scale={sc}>
            <Card src={c.src} trimFromSec={c.trimFromSec} pos={c.pos} w={w} frame={frame} theme={theme} />
          </At>
        );
      })()}
      {scene.name && name && name.opacity > 0 && (
        <At x={W / 2} y={840 + bigH / 2 + 56} scale={name.scale} opacity={name.opacity}>
          <LabelChip theme={theme} text={scene.name} size={44} />
        </At>
      )}
    </AbsoluteFill>
  );
};

// ============================================================
// 8 素材加角落人像：口播画面虚化做底，素材铺上半屏，人缩到角落、带描边陪着讲
// ============================================================
export const Fx8MaterialCorner: React.FC<P<Fx8>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const aspect = useAspect(scene.src);
  const p = eio(prog(t, 0, 0.45)) * outro(t, D, 0.45);
  const a = eo(prog(t, 0.1, 0.5)) * outro(t, D, 0.35);
  const s = lerp(1, 0.42, p);
  const right = scene.side === "right";
  const mh = W / aspect;
  const top = 292;
  const fid = `outline8-${scene.start}`;
  return (
    <AbsoluteFill>
      <BlurredMaster master={master} startSec={scene.start} k={p} blur={32} dark={0.25} />
      {a > 0 && (
        <div style={{ position: "absolute", left: 0, top: top - 60 * (1 - a), width: W, height: mh, opacity: a }}>
          <Media src={scene.src} trimFromSec={scene.trimFromSec} />
          {scene.label && (
            <div style={{ position: "absolute", left: 40, top: -78 }}>
              <LabelChip theme={theme} text={scene.label} />
            </div>
          )}
        </div>
      )}
      <OutlineFilter id={fid} color={theme.paper} radius={6 * p} />
      <AbsoluteFill style={{ filter: p > 0.02 ? `url(#${fid})` : undefined }}>
        <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: right ? "100% 100%" : "0% 100%" }}>
          <Cutout cutout={scene.cutout} />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ============================================================
// 9 手机演示：画一部手机放录屏，从下面升上来；人在右下角圆形小窗里，可以压住手机
// ============================================================
const SCR_W = 540;
const BZ = 20;
const PHONE_X = 200;
const PHONE_Y = 184;
const CIRCLE = { x: 880, y: 1400, d: 344, ring: 12 };

export const Fx9Phone: React.FC<P<Fx9>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const measured = useAspect(scene.src, 1320 / 2868);
  const aspect = scene.screenAspect ?? measured;
  const p = eio(prog(t, 0, 0.5)) * outro(t, D, 0.45);
  const sh = SCR_W / aspect;
  const c = t >= 0.5 ? back(prog(t, 0.5, 0.8)) : 0;
  const cOut = outro(t, D, 0.3);
  const f = facePx(scene.face);
  // 圆里放多大一块：约 1.5 个脸高，脸中心对准圆心
  const side = Math.max(520, Math.min(900, 1.47 * f.h));
  const cs = CIRCLE.d / side;
  return (
    <AbsoluteFill>
      <BlurredMaster master={master} startSec={scene.start} k={p} blur={36} dark={0.3} />
      <div
        style={{
          position: "absolute",
          left: PHONE_X,
          top: lerp(H + 80, PHONE_Y, p),
          width: SCR_W + BZ * 2,
          height: sh + BZ * 2,
          borderRadius: 88,
          background: "#1C1C20",
          border: "2px solid #46464C",
          boxSizing: "border-box",
          boxShadow: boxShadow(theme, 32, 20, 0.5),
        }}
      >
        {/* 侧键 */}
        <div style={{ position: "absolute", left: -8, top: 220, width: 6, height: 80, borderRadius: 3, background: "#2A2A2E" }} />
        <div style={{ position: "absolute", left: -8, top: 340, width: 6, height: 90, borderRadius: 3, background: "#2A2A2E" }} />
        <div style={{ position: "absolute", right: -8, top: 280, width: 6, height: 140, borderRadius: 3, background: "#2A2A2E" }} />
        <div style={{ position: "absolute", left: BZ - 2, top: BZ - 2, width: SCR_W, height: sh, borderRadius: 68, overflow: "hidden", background: "#000" }}>
          <Media src={scene.src} trimFromSec={scene.trimFromSec} />
          {aspect < 0.62 && (
            <div style={{ position: "absolute", left: SCR_W / 2 - 80, top: 18, width: 160, height: 44, borderRadius: 22, background: "#000" }} />
          )}
        </div>
      </div>
      {c > 0 && (
        <At x={CIRCLE.x} y={CIRCLE.y} scale={Math.max(0.05, c)} opacity={cOut}>
          <div
            style={{
              width: CIRCLE.d,
              height: CIRCLE.d,
              borderRadius: "50%",
              overflow: "hidden",
              position: "relative",
              border: `${CIRCLE.ring}px solid ${theme.paper}`,
              boxShadow: boxShadow(theme, 24, 16, 0.5),
            }}
          >
            <MasterVideo
              master={master}
              startSec={scene.start}
              style={{
                width: W * cs,
                height: H * cs,
                left: CIRCLE.d / 2 - f.x * cs,
                top: CIRCLE.d / 2 - f.y * cs,
              }}
            />
          </div>
        </At>
      )}
    </AbsoluteFill>
  );
};

// ============================================================
// 10 聚光灯吐槽：四周收成黑色只留脸，吐槽字一句接一句，第二句时两边弹出感叹号
// ============================================================
const Bang: React.FC<{ color: string; flip: boolean }> = ({ color, flip }) => (
  <svg width={140} height={300} viewBox="0 0 70 150" style={{ transform: `rotate(${flip ? 16 : -16}deg)`, overflow: "visible" }}>
    <g stroke="#fff" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
      <polygon points="22,6 50,8 42,98 30,98" fill={color} />
      <circle cx={37} cy={120} r={10} fill={color} />
    </g>
  </svg>
);

export const Fx10Spotlight: React.FC<P<Fx10>> = ({ scene, master, theme }) => {
  const { t } = useLocalTime();
  const D = dur(scene);
  const reopen = D - 0.4;
  const k = eio(prog(t, 0, 0.35)) * (1 - eio(prog(t, reopen, D)));
  const f = facePx(scene.face);
  const r = lerp(1280, 300, k);
  const feather = 52 * k + 2;
  const mask = `radial-gradient(circle ${r + feather}px at ${f.x}px ${f.y}px, #000 ${Math.max(0, r - feather)}px, transparent ${r + feather}px)`;
  const lines = scene.lines.slice(0, 2);
  const y1 = Math.min(1600, f.y + 460);
  const second = lines[1]?.atSec ?? lines[0]?.atSec ?? 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <MasterVideo master={master} startSec={scene.start} />
      </AbsoluteFill>
      {t < reopen &&
        lines.map((ln, i) => {
          const pp = pop(t, ln.atSec, 0.2, 0.86, theme.pop);
          if (pp.opacity <= 0) return null;
          return (
            <At key={i} x={W / 2} y={y1 + i * 136} scale={pp.scale} opacity={pp.opacity}>
              <div style={{ ...accentTextStyle(theme.hot, 84), fontFamily: fontStack(theme.font), whiteSpace: "nowrap" }}>{ln.text}</div>
            </At>
          );
        })}
      {t < reopen &&
        scene.bangs !== false &&
        lines.length > 0 &&
        [0, 1].map((i) => {
          const pp = pop(t, second + i * 0.1, 0.2, 0.4, theme.pop);
          if (pp.opacity <= 0) return null;
          return (
            <At key={i} x={i === 0 ? f.x - 376 : f.x + 376} y={f.y - 60} scale={pp.scale} opacity={pp.opacity}>
              <Bang color={theme.hot} flip={i === 1} />
            </At>
          );
        })}
    </AbsoluteFill>
  );
};
