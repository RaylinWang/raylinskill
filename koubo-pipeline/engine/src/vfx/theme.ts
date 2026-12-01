// ============================================================
// 竖屏动效的「风格」：颜色、字体、线条、圆角、阴影、弹出力度。
// 动效的样子（怎么动、摆在哪）写死在各个 FxNN 组件里；
// 风格按每个用户、每条视频定，storyboard.theme 可以写预设名，
// 也可以写一个对象（只写要改的字段，其余用默认）。
// ============================================================

export type FxTheme = {
  accent: string;     // 主色：关键词、打勾、选中框、标题第二行底色
  hot: string;        // 吐槽字（10 号）用的更跳的颜色
  paper: string;      // 标签底条、抠像描边、圆形小窗描边
  ink: string;        // 深色字
  tagDark: string;    // 深色小标签条
  board: string;      // 6 号图解的纸底
  font: string;       // 标题、关键词、标签用的字体（见 Fonts.tsx）
  numFont: string;    // 5 号大数字用的字体
  lineStyle: "straight" | "hand"; // 6 号标注线：直线 / 手绘感
  lineWidth: number;  // 标注线粗细（1080 宽画布上的 px）
  radius: number;     // 卡片圆角（px）
  shadow: number;     // 阴影浓度 0–1.5
  pop: number;        // 弹出时回弹的力度 0–1（0 = 不回弹，直接缓出）
};

const NUM_FONT = '"SF Pro Display", "PingFang SC", "Noto Sans SC", "Helvetica Neue", sans-serif';

export const THEME_PRESETS: Record<string, FxTheme> = {
  // 红 + 奶油白，小赖手写体（Raylin 的风格）
  "red-cream": {
    accent: "#A60716",
    hot: "#C1121F",
    paper: "#FDF0D5",
    ink: "#141414",
    tagDark: "#003049",
    board: "#EFE7D8",
    font: "Xiaolai",
    numFont: NUM_FONT,
    lineStyle: "straight",
    lineWidth: 6,
    radius: 32,
    shadow: 1,
    pop: 1,
  },
  // 黑白极简，圆黑体，几乎不回弹
  mono: {
    accent: "#111111",
    hot: "#E5484D",
    paper: "#FFFFFF",
    ink: "#111111",
    tagDark: "#2B2B2B",
    board: "#F2F2F0",
    font: "ChillRound",
    numFont: NUM_FONT,
    lineStyle: "straight",
    lineWidth: 5,
    radius: 20,
    shadow: 0.7,
    pop: 0.2,
  },
  // 蓝色清爽，圆黑体
  blue: {
    accent: "#1F5BD8",
    hot: "#E5484D",
    paper: "#EAF2FF",
    ink: "#0F172A",
    tagDark: "#1E3A8A",
    board: "#EEF2F7",
    font: "ChillRound",
    numFont: NUM_FONT,
    lineStyle: "straight",
    lineWidth: 6,
    radius: 28,
    shadow: 0.9,
    pop: 0.7,
  },
  // 手账感：手写体 + 手绘标注线
  journal: {
    accent: "#C2410C",
    hot: "#C2410C",
    paper: "#FFF7E6",
    ink: "#2B2118",
    tagDark: "#3F6212",
    board: "#F4EBDD",
    font: "Yozai",
    numFont: NUM_FONT,
    lineStyle: "hand",
    lineWidth: 5,
    radius: 18,
    shadow: 0.8,
    pop: 1,
  },
};

export const DEFAULT_THEME = THEME_PRESETS["red-cream"];

export type ThemeSetting = string | (Partial<FxTheme> & { preset?: string });

export const resolveTheme = (setting?: ThemeSetting): FxTheme => {
  if (!setting) return DEFAULT_THEME;
  if (typeof setting === "string") return THEME_PRESETS[setting] ?? DEFAULT_THEME;
  const base = (setting.preset && THEME_PRESETS[setting.preset]) || DEFAULT_THEME;
  const { preset: _preset, ...rest } = setting;
  return { ...base, ...rest };
};

// 字体名 → CSS font-family（Fonts.tsx 里注册过的四个 + 系统字体兜底）
export const fontStack = (name: string) =>
  `"${name}", "PingFang SC", "Noto Sans SC", sans-serif`;
