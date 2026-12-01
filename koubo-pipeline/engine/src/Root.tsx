import React from "react";
import { Composition, registerRoot, staticFile } from "remotion";
import { Main } from "./Composition";
import storyboard from "../storyboard.json";
import type { Storyboard, Transcript } from "./types";

// storyboard.json 决定分辨率、帧率、时长；转录（要加字幕时才用）在这里异步读
const sb = storyboard as Storyboard;

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    width={sb.width}
    height={sb.height}
    fps={sb.fps}
    durationInFrames={Math.round(sb.durationSec * sb.fps)}
    defaultProps={{ storyboard: sb, transcript: { segments: [] } as Transcript }}
    calculateMetadata={async ({ props }) => {
      if (!props.storyboard.subtitle) return { props };
      const res = await fetch(staticFile(props.storyboard.transcript));
      return { props: { ...props, transcript: (await res.json()) as Transcript } };
    }}
  />
);

registerRoot(RemotionRoot);
