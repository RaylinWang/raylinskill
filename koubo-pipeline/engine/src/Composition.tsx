import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from "remotion";
import { Fonts } from "./Fonts";
import { Captions } from "./vfx/Captions";
import { FxSceneRenderer } from "./vfx/FxScene";
import { H, W } from "./vfx/parts";
import { resolveTheme } from "./vfx/theme";
import type { Storyboard, Transcript } from "./types";

// ============================================================
// 图层（从下到上）：
//   1. 母版：按真实分辨率铺满，声音也来自这里
//   2. 动效：每段 { type: "fx" } 按时间挂一个 Sequence，组件里用「相对本段起点」的时间
//   3. 字幕：storyboard 写了 subtitle 才有
// 动效和字幕都按 1080×1920 逻辑画布写，最外层整体缩放铺满实际画布
// （母版是 2160×3840 也一样），文字、矢量缩放不糊。
// ============================================================

type Props = { storyboard: Storyboard; transcript: Transcript };

export const Main: React.FC<Props> = ({ storyboard, transcript }) => {
  const { fps } = storyboard;
  const scale = storyboard.width / W;
  const theme = resolveTheme(storyboard.theme);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Fonts />
      <AbsoluteFill>
        <OffthreadVideo src={staticFile(storyboard.master)} />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {storyboard.scenes.map((scene, i) =>
          scene.type === "fx" ? (
            <Sequence
              key={i}
              from={Math.round(scene.start * fps)}
              durationInFrames={Math.round((scene.end - scene.start) * fps)}
              layout="none"
            >
              <FxSceneRenderer scene={scene} master={storyboard.master} theme={theme} />
            </Sequence>
          ) : null,
        )}
        {storyboard.subtitle && <Captions transcript={transcript} theme={theme} scenes={storyboard.scenes} {...storyboard.subtitle} />}
      </div>
    </AbsoluteFill>
  );
};
