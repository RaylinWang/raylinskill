import React from "react";
import { Fx1Title, Fx2Icons, Fx3ArchSplit, Fx4Checklist, Fx5Number } from "./effects1";
import { Fx6Diagram, Fx7Carousel, Fx8MaterialCorner, Fx9Phone, Fx10Spotlight } from "./effects2";
import type { FxTheme } from "./theme";
import type { FxScene } from "./types";

// 编号 → 名字（和 skill 预览图上的编号一致，用户说「几号」就是这里的 fx）
export const FX_NAMES: Record<number, string> = {
  1: "开头标题条",
  2: "图标弹出",
  3: "上下分屏",
  4: "任务卡打勾",
  5: "数字滚动",
  6: "图解标注线",
  7: "画中画选中",
  8: "素材加角落人像",
  9: "手机演示",
  10: "聚光灯吐槽",
};

export const FxSceneRenderer: React.FC<{ scene: FxScene; master: string; theme: FxTheme }> = ({ scene, master, theme }) => {
  const p = { master, theme };
  switch (scene.fx) {
    case 1: return <Fx1Title scene={scene} {...p} />;
    case 2: return <Fx2Icons scene={scene} {...p} />;
    case 3: return <Fx3ArchSplit scene={scene} {...p} />;
    case 4: return <Fx4Checklist scene={scene} {...p} />;
    case 5: return <Fx5Number scene={scene} {...p} />;
    case 6: return <Fx6Diagram scene={scene} {...p} />;
    case 7: return <Fx7Carousel scene={scene} {...p} />;
    case 8: return <Fx8MaterialCorner scene={scene} {...p} />;
    case 9: return <Fx9Phone scene={scene} {...p} />;
    case 10: return <Fx10Spotlight scene={scene} {...p} />;
    default: return null;
  }
};
