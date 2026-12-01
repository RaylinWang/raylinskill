// ============================================================
// storyboard.json 的类型 —— 每期唯一要写的文件
// 时间单位都是秒，相对母版时间轴（动效内部的 atSec 相对本段起点）
// ============================================================
import type { ThemeSetting } from "./vfx/theme";
import type { FxScene } from "./vfx/types";

// scripts/transcribe.sh 的输出：每句 segments，每个字一个 word
export type TranscriptWord = { word: string; start: number; end: number };
export type TranscriptSegment = { text: string; start: number; end: number; words?: TranscriptWord[] };
export type Transcript = { segments: TranscriptSegment[] };

export type SubtitleSetting = {
  fontSize?: number; // 默认 54
  yPct?: number;     // 字幕中心的高度，默认 75.5（胸口）
  maxChars?: number; // 一行最多几个字，默认 12
};

export type Storyboard = {
  master: string;         // public/ 下的母版
  fps: number;
  width: number;          // 竖屏：1080×1920 或 2160×3840
  height: number;
  durationSec: number;    // 用 ffprobe 量的实际时长
  transcript: string;     // public/ 下的转录 JSON
  theme?: ThemeSetting;   // 风格：预设名或对象，见 src/vfx/theme.ts
  subtitle?: SubtitleSetting; // 不写就不加字幕
  scenes: FxScene[];
};
