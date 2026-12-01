// 竖屏动效共用的时间曲线。t 一律是「相对本镜头起点的秒」。

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const prog = (t: number, a: number, b: number) => (b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const eo = (x: number) => 1 - (1 - x) ** 3;
export const eo5 = (x: number) => 1 - (1 - x) ** 5;
export const eio = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const back = (x: number, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;

// 弹出：从 s0 放大到 1 并渐显。strength 0 = 不回弹（缓出），1 = 回弹。
export const pop = (t: number, t0: number, dur = 0.2, s0 = 0.86, strength = 1) => {
  if (t < t0) return { scale: s0, opacity: 0 };
  const k = prog(t, t0, t0 + dur);
  const curve = lerp(eo(k), back(k), clamp01(strength));
  return { scale: s0 + (1 - s0) * curve, opacity: eo(clamp01(k * 1.6)) };
};

// 镜头收尾：最后 dur 秒从 1 降到 0（叠加层用它淡出，整屏布局用它倒放回原片）
export const outro = (t: number, D: number, dur = 0.35) => 1 - eio(prog(t, D - dur, D));

// 动作编排按「理想时长」写；镜头比理想时长短时整体按比例压缩，长了就停在最后的样子
export const fit = (D: number, ideal: number, tail = 0.4) => Math.min(1, Math.max(0.35, (D - tail) / ideal));
