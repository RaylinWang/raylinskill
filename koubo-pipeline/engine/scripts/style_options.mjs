// ============================================================
// 选风格：同一个时刻按几套风格各出一张静帧，拼成一张对照图让用户挑。
//
// 用法:
//   node scripts/style_options.mjs 4.5
//   node scripts/style_options.mjs 4.5 --extra '{"accent":"#2F6B4F","paper":"#F3EBDD"}'   # 再加一套「从画面取色」
//   node scripts/style_options.mjs 4.5 --presets red-cream,mono,blue
//   BROWSER=/path/to/chrome-headless-shell node scripts/style_options.mjs 4.5
//
// 产出 out/review/style-<名字>.png 和对照图 out/review/styles.png（要装 ffmpeg）。
// 用户选定后，把那套写进工程根目录 my-style.json（不进 git），storyboard 的 "theme" 用它。
// ============================================================
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const sec = Number(args.find((a) => !a.startsWith("--") && !a.startsWith("{")));
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
if (!Number.isFinite(sec)) {
  console.error("用法：node scripts/style_options.mjs <秒> [--presets a,b,c] [--extra '{...}']");
  process.exit(1);
}
const presets = (opt("--presets") ?? "red-cream,mono,blue,journal").split(",").filter(Boolean);
const variants = presets.map((p) => ({ name: p, theme: p }));
if (opt("--extra")) variants.push({ name: "from-video", theme: JSON.parse(opt("--extra")) });

const storyboard = JSON.parse(fs.readFileSync(path.resolve("storyboard.json"), "utf8"));
const outDir = path.resolve("out/review");
fs.mkdirSync(outDir, { recursive: true });
const browserExecutable = process.env.BROWSER || null;
const serveUrl = await bundle({ entryPoint: path.resolve("src/Root.tsx") });

const files = [];
for (const v of variants) {
  const inputProps = { storyboard: { ...storyboard, theme: v.theme } };
  const composition = await selectComposition({ serveUrl, id: "Main", inputProps, browserExecutable });
  const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(sec * composition.fps)));
  const output = path.join(outDir, `style-${v.name}.png`);
  await renderStill({ composition, serveUrl, frame, output, inputProps, scale: 0.5, browserExecutable });
  files.push(output);
  console.log(`风格 ${v.name} → ${output}`);
}

if (files.length > 1) {
  const inputs = files.flatMap((f) => ["-i", f]);
  const out = path.join(outDir, "styles.png");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex",
    `${files.map((_, i) => `[${i}:v]scale=-2:960[v${i}]`).join(";")};${files.map((_, i) => `[v${i}]`).join("")}hstack=inputs=${files.length}`,
    out]);
  console.log(`对照图 ${out}（从左到右：${variants.map((v) => v.name).join("、")}）`);
}
