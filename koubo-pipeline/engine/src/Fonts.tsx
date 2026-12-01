import React from "react";
import { staticFile } from "remotion";

// 风格里能用的字体（文件在 public/fonts/，许可见那里的 README）。
// 加新字体：文件放进 public/fonts/，在下面加一段 @font-face，风格里写 "font": "<名字>"。
export const Fonts: React.FC = () => (
  <style>{`
    @font-face { font-family: "Xiaolai"; src: url("${staticFile("fonts/Xiaolai-Regular.ttf")}") format("truetype"); }
    @font-face { font-family: "ChillRound"; src: url("${staticFile("fonts/ChillRoundM.ttf")}") format("truetype"); }
    @font-face { font-family: "Yozai"; src: url("${staticFile("fonts/Yozai-Regular.ttf")}") format("truetype"); }
  `}</style>
);
