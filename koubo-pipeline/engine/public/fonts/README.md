# 字体

| 文件 | 字体 | 用在 | 许可 |
|---|---|---|---|
| `Xiaolai-Regular.ttf` | 小赖字体（Xiaolai SC） | 预设 `red-cream` | SIL Open Font License 1.1 |
| `ChillRoundM.ttf` | 寒蝉圆黑体 | 预设 `mono`、`blue` | SIL Open Font License 1.1 |
| `Yozai-Regular.ttf` | 悠哉字体 | 预设 `journal` | SIL Open Font License 1.1 |

三款都是开源可商用字体，原样随引擎分发，许可以各字体上游仓库为准。换别的字体：把字体文件放进这个文件夹，在 `src/Fonts.tsx` 里注册，再在风格里写 `"font": "<字体名>"`。
