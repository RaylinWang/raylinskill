# 口播动效 koubo-pipeline

版本 2.0（2026-12-01）

给竖屏真人口播加动效。这是一个给 AI Agent 用的 skill（Claude Code、Codex 等都能用）：你跟 Agent 说「3 到 8 秒用 3 号」，它就把那一段包装成 3 号的样子。

![10 个效果](预览.jpg)

> 图里的人和界面都是色块、画出来的示例，只演示动效。

## 10 个效果

| 号 | 名字 | 样子 | 适合 |
|---|---|---|---|
| 1 | 开头标题条 | 胸口位置弹出两行标题，到点缩小消失 | 开头点题 |
| 2 | 图标弹出 | 说到哪个词，头旁边弹出一个立体图标 | 一句话里有几个名词、情绪 |
| 3 | 上下分屏 | 素材在上半屏；背景切成大半圆，人整个抠出来，头顶贴着素材 | 讲工具、讲界面 |
| 4 | 任务卡打勾 | 卡片一条条升起来，说到下一条就把上一条打勾 | 步骤、清单 |
| 5 | 数字滚动 | 顶部压暗，大数字从 0 滚到目标值 | 讲数据 |
| 6 | 图解标注线 | 纸底上画一部手机放画面，线一根根指出来 | 拆结构 |
| 7 | 画中画选中 | 一排小窗划过、停住，选中一张放大 | 「几种里我选了这个」 |
| 8 | 素材加角落人像 | 素材铺上半屏，人缩到角落陪着讲 | 素材要看清、人也要在 |
| 9 | 手机演示 | 手机录屏装进手机框，人在右下角圆形小窗 | 手机上的操作 |
| 10 | 聚光灯吐槽 | 四周收黑只留脸，大字吐槽 + 感叹号 | 一句大实话、自嘲 |

- **你只管说几秒到几秒用几号。** Agent 先把口播转成文字，把时间对到句头句尾：差 0.5 秒以内直接用，差得多或者那段话不适合这个效果（比如 5 号那段没说数字），列成一张表一次问你。
- **屏上的字用你的原话**，不是原话的先给你批。
- **风格按你定**：第一次用会拿你的画面出几套风格对照（主色、字体、线条、圆角、阴影、弹出力度），你挑一套存下来，以后就用它。
- **先看静帧再出片**，默认不加字幕，要字幕跟 Agent 说一声。
- 只做竖屏（1080×1920 或 2160×3840）。

## 安装

1. **把整个 `koubo-pipeline` 文件夹放进 Agent 的 skills 目录**（Claude Code：`~/.claude/skills/koubo-pipeline/`）。
2. **装工具**：
   - 必须：[Node.js](https://nodejs.org/) 18+、[ffmpeg](https://ffmpeg.org/download.html)（macOS：`brew install node ffmpeg`）
   - 转录：[FunASR](https://github.com/modelscope/FunASR)（第一次用时 Agent 会给安装命令）
   - 3、8 号抠像：`uv tool install --python 3.11 "rembg[cli]" --with onnxruntime`
3. 第一次用时，Agent 会把 `engine/`（渲染引擎，基于 [Remotion](https://www.remotion.dev/)）复制到 `~/code/koubo-engine` 再装依赖。不放在 iCloud、桌面、文稿里，那里 node 的原生程序会被系统拦。

装完新开一个 Agent 会话，跟它说「给这条口播加动效，3 到 8 秒用 3 号」就行。

## 文件

| 位置 | 是什么 |
|---|---|
| `SKILL.md` | 给 Agent 看的流程和规矩 |
| `engine/src/vfx/` | 10 个效果的代码、风格预设、参数说明（`types.ts`） |
| `engine/examples/storyboard.example.json` | 10 个效果都用上的示例 |
| `engine/scripts/` | 转录、对齐、量脸、抠像、出静帧、风格对照、渲染前检查 |
| `engine/public/fonts/` | 自带的三款开源字体（许可见里面的 README） |

## 更新记录

- **2.0（2026-12-01）**：改成竖屏 10 个编号效果，按「几秒到几秒用几号」用；引擎并进本 skill 的 `engine/`，替代原来的 [video-pipeline](https://github.com/RaylinWang/video-pipeline)（已归档，横屏 L01–L13 镜头不再维护）。
- 1.0（2026-07-12）：横屏口播流水线，驱动外部的 video-pipeline 工程。

## 许可

skill 和引擎代码 MIT。引擎用的 Remotion 有自己的许可：个人和 3 人以内的公司免费，更大的团队要买授权，见 [remotion.dev/license](https://www.remotion.dev/license)。
