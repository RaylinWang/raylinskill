// ============================================================
// 竖屏动效镜头：{ "type": "fx", "fx": 1–10, "start", "end", ...参数 }
// 画布是 1080×1920 逻辑坐标（母版是 2160×3840 也一样，最外层整体缩放）。
// 所有 atSec 都是「相对本镜头起点的秒」。
// ============================================================

// 人脸位置（scripts/measure_face.py 量出来），都是占整个画面的百分比
export type FaceBox = {
  xPct: number;      // 脸中心 x
  yPct: number;      // 脸中心 y
  hPct: number;      // 脸高（眉毛到下巴）
  headTopPct?: number; // 头顶（含头发），3 号上下分屏用
};

// 人物抠像序列：public/<prefix>001.png 起，一帧一张，和母版同尺寸、透明底
// （scripts/make_cutout.py 按本镜头的起止时间抠出来）
export type CutoutRef = {
  prefix: string;
  count?: number; // 一共几张；不写就按镜头时长算
};

type FxBase = {
  type: "fx";
  id?: string;
  start: number;
  end: number;
};

// 1 开头标题条：两行标题弹出，到点缩小消失
export type Fx1 = FxBase & {
  fx: 1;
  lines: string[];        // 1–2 行，第二行用主色底
  yPct?: number;          // 第一行中心的高度，默认 72（胸口）
  outAtSec?: number;      // 什么时候收起来，默认镜头结束前 0.3 秒
};

// 2 图标弹出：说到哪个词，头旁边弹出立体图标
export type Fx2 = FxBase & {
  fx: 2;
  face: FaceBox;
  icons: { src: string; atSec: number; label?: string; slot?: number; sizePx?: number }[];
};

// 3 上下分屏：素材在上；下面背景切成半圆，人整个抠出来、头露出半圆
export type Fx3 = FxBase & {
  fx: 3;
  src: string;            // 上半屏素材（图片或视频）
  trimFromSec?: number;   // 素材是视频时从第几秒开始放
  face: FaceBox;          // 要用 headTopPct
  cutout: CutoutRef;
  gapPx?: number;         // 头顶离素材下沿多少 px，默认 16
};

// 4 任务卡打勾：一条条升起卡片，说到下一条就把上一条打勾
export type Fx4 = FxBase & {
  fx: 4;
  items: { text: string; atSec: number }[];   // 最多 4 条
  doneAtSec?: number;     // 最后一条打勾的时刻，默认最后一条出现后 1 秒
  yPct?: number;          // 第一张卡片顶边的高度，默认 54
  face?: FaceBox;         // 给了就自动排到嘴下面，不压脸
};

// 5 数字滚动：顶部压暗，大数字从 0 涨到那个数
export type Fx5 = FxBase & {
  fx: 5;
  label?: string;         // 数字上面的小字，如「这条视频的播放」
  value: number;
  prefix?: string;        // 如「¥」
  suffix?: string;        // 如「万」「%」
  decimals?: number;
  rollSec?: [number, number]; // 从几秒滚到几秒，默认 [0.3, 1.5]
  badge?: { text: string; atSec: number };    // 下面的主色小胶囊
  face?: FaceBox;         // 给了就自动避开头顶
};

// 6 图解标注线：画面进手机，线一根根指出来
export type Fx6 = FxBase & {
  fx: 6;
  title?: string;
  src?: string;           // 手机里放什么，默认母版本身
  items: { text: string; atSec: number; xPct: number; yPct: number; labelYPct?: number }[]; // xPct/yPct 是被指的点在手机屏幕里的位置
  footer?: { text: string; atSec: number };
};

// 7 画中画选中：几张小窗从左往右划过，选中一张放大
export type Fx7 = FxBase & {
  fx: 7;
  cards: { src: string; trimFromSec?: number; pos?: string }[]; // 3–7 张；卡片是 16:10，pos 选露哪块，如 "50% 30%"
  select: number;         // 选中第几张（从 0 数）
  selectAtSec?: number;   // 停下选中的时刻，默认 2.15
  name?: string;          // 放大后下面的名字标签
};

// 8 素材加角落人像：素材铺上半屏，人缩到角落陪着讲
export type Fx8 = FxBase & {
  fx: 8;
  src: string;
  trimFromSec?: number;
  cutout: CutoutRef;
  side?: "left" | "right"; // 默认 left
  label?: string;          // 素材上方的小标签
};

// 9 手机演示：手机录屏装进手机框，人在右下角圆形小窗里
export type Fx9 = FxBase & {
  fx: 9;
  src: string;            // 手机录屏（视频或截图）
  trimFromSec?: number;
  face: FaceBox;
  screenAspect?: number;  // 屏幕宽/高，默认按素材实际比例
};

// 10 聚光灯吐槽：四周压黑只留脸，吐槽字一句接一句，第二句时两边弹出感叹号
export type Fx10 = FxBase & {
  fx: 10;
  face: FaceBox;
  lines: { text: string; atSec: number }[]; // 1–2 句
  bangs?: boolean;        // 感叹号，默认 true
};

export type FxScene = Fx1 | Fx2 | Fx3 | Fx4 | Fx5 | Fx6 | Fx7 | Fx8 | Fx9 | Fx10;
