import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  Img,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { getImageDimensions, getVideoMetadata } from "@remotion/media-utils";
import type { CutoutRef } from "./types";
import { fontStack, type FxTheme } from "./theme";

// 竖屏逻辑画布
export const W = 1080;
export const H = 1920;

export const isVideo = (src: string) => /\.(mp4|mov|m4v|webm)$/i.test(src);

export const useLocalTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps, t: frame / fps };
};

// ---------- 母版 ----------
// 在镜头里重新放一遍母版（要虚化、位移、裁切、放进手机时用）。
// 底层原片照常在 Composition 里铺着，这一层只是画在它上面。
export const MasterVideo: React.FC<{
  master: string;
  startSec: number;
  style?: React.CSSProperties;
}> = ({ master, startSec, style }) => {
  const { fps } = useVideoConfig();
  return (
    <OffthreadVideo
      src={staticFile(master)}
      trimBefore={Math.round(startSec * fps)}
      muted
      style={{ position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover", ...style }}
    />
  );
};

// 虚化 + 压暗的母版做底（blur、dark 都会乘上 k，k 从 0 到 1 就是渐变过去）
export const BlurredMaster: React.FC<{ master: string; startSec: number; k: number; blur?: number; dark?: number }> = ({
  master,
  startSec,
  k,
  blur = 32,
  dark = 0.3,
}) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <MasterVideo
      master={master}
      startSec={startSec}
      style={{ filter: k > 0.01 ? `blur(${blur * k}px)` : undefined, transform: `scale(${1 + 0.06 * k})` }}
    />
    <AbsoluteFill style={{ background: `rgba(0,0,0,${dark * k})` }} />
  </AbsoluteFill>
);

// ---------- 素材 ----------
// 读素材的真实宽高（图片、视频都行），读到之前挂起渲染
export const useAspect = (src: string | undefined, fallback = 16 / 10) => {
  const [aspect, setAspect] = useState<number | null>(null);
  const [handle] = useState(() => (src ? delayRender(`读取素材尺寸 ${src}`) : null));
  useEffect(() => {
    if (!src || handle === null) return;
    const url = staticFile(src);
    const p = isVideo(src)
      ? getVideoMetadata(url).then((m) => m.width / m.height)
      : getImageDimensions(url).then((d) => d.width / d.height);
    p.then((a) => setAspect(a))
      .catch(() => setAspect(fallback))
      .finally(() => continueRender(handle));
  }, [src, handle, fallback]);
  return aspect ?? fallback;
};

export const Media: React.FC<{
  src: string;
  trimFromSec?: number;
  fit?: "cover" | "contain";
  style?: React.CSSProperties;
}> = ({ src, trimFromSec = 0, fit = "cover", style }) => {
  const { fps } = useVideoConfig();
  const s: React.CSSProperties = { width: "100%", height: "100%", objectFit: fit, display: "block", ...style };
  return isVideo(src) ? (
    <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(trimFromSec * fps)} muted style={s} />
  ) : (
    <Img src={staticFile(src)} style={s} />
  );
};

// ---------- 抠像 ----------
export const Cutout: React.FC<{ cutout: CutoutRef; style?: React.CSSProperties }> = ({ cutout, style }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const count = cutout.count ?? durationInFrames;
  const idx = Math.max(1, Math.min(count, frame + 1));
  return (
    <Img
      src={staticFile(`${cutout.prefix}${String(idx).padStart(3, "0")}.png`)}
      style={{ position: "absolute", left: 0, top: 0, width: W, height: H, ...style }}
    />
  );
};

// 给透明底的东西描一圈边（抠像的奶油白描边）。返回 filter 的 CSS 值，组件要挂在页面里。
export const OutlineFilter: React.FC<{ id: string; color: string; radius: number }> = ({ id, color, radius }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={radius} result="grown" />
        <feGaussianBlur in="grown" stdDeviation={0.8} result="soft" />
        <feFlood floodColor={color} result="col" />
        <feComposite in="col" in2="soft" operator="in" result="ring" />
        <feMerge>
          <feMergeNode in="ring" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  </svg>
);

// ---------- 阴影 ----------
export const boxShadow = (theme: FxTheme, blur = 28, dy = 12, alpha = 0.4) =>
  `0 ${dy}px ${blur}px rgba(0,0,0,${Math.min(1, alpha * theme.shadow)})`;
export const dropShadow = (theme: FxTheme, blur = 14, dy = 8, alpha = 0.3) =>
  `drop-shadow(0 ${dy}px ${blur}px rgba(0,0,0,${Math.min(1, alpha * theme.shadow)}))`;

// ---------- 文字 ----------
// 白字：不描边，只加黑色模糊阴影
export const whiteTextStyle = (size: number): React.CSSProperties => ({
  color: "#fff",
  fontSize: size,
  lineHeight: 1.15,
  WebkitTextStroke: `${Math.max(1, size * 0.018)}px #fff`,
  textShadow: `0 ${size * 0.03}px ${size * 0.12}px rgba(0,0,0,0.9), 0 0 ${size * 0.05}px rgba(0,0,0,0.55)`,
});

// 主色字：细白描边 + 四周白光
export const accentTextStyle = (color: string, size: number): React.CSSProperties => ({
  color,
  fontSize: size,
  lineHeight: 1.15,
  WebkitTextStroke: `${size * 0.07}px #fff`,
  paintOrder: "stroke fill",
  textShadow: `0 0 ${size * 0.05}px #fff, 0 0 ${size * 0.13}px rgba(255,255,255,0.95), 0 0 ${size * 0.13}px rgba(255,255,255,0.7)`,
});

// 奶油白底条 + 深色字（「看图」用的小说明）
export const LabelChip: React.FC<{ theme: FxTheme; text: string; size?: number; style?: React.CSSProperties }> = ({
  theme,
  text,
  size = 40,
  style,
}) => (
  <div
    style={{
      display: "inline-block",
      background: theme.paper,
      color: theme.ink,
      fontFamily: fontStack(theme.font),
      fontSize: size,
      lineHeight: 1.2,
      padding: `${size * 0.25}px ${size * 0.55}px`,
      borderRadius: size * 0.4,
      boxShadow: boxShadow(theme, 16, 6, 0.4),
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {text}
  </div>
);

// 居中摆放的工具：以 (x, y) 为中心放一个元素
export const At: React.FC<{
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  rotate?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ x, y, scale = 1, opacity = 1, rotate = 0, children, style }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`,
      opacity,
      ...style,
    }}
  >
    {children}
  </div>
);

export const facePx = (f: { xPct: number; yPct: number; hPct: number; headTopPct?: number }) => ({
  x: (f.xPct / 100) * W,
  y: (f.yPct / 100) * H,
  h: (f.hPct / 100) * H,
  top: ((f.headTopPct ?? f.yPct - f.hPct * 1.25) / 100) * H,
});
