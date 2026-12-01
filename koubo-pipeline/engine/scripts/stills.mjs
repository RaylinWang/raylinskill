// ============================================================
// 一次出多张静帧（只打包一次，比反复跑 `remotion still` 快很多）。
//
// 用法:
//   node scripts/stills.mjs 3.2 8.5 12.0          # 按秒
//   node scripts/stills.mjs --frames 96 255 360   # 按帧
//   node scripts/stills.mjs --scale 0.5 3.2 8.5   # 出半尺寸（看样子够用，快）
//   node scripts/stills.mjs --sheet 3.2 8.5 12.0  # 另外拼一张对照图 out/review/sheet.png（要装 ffmpeg）
//   BROWSER=/path/to/chrome-headless-shell node scripts/stills.mjs ...  # 指定浏览器
//
// 产出 out/review/t<秒>.png（或 f<帧>.png）
// ============================================================
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const byFrame = args.includes("--frames");
const sheet = args.includes("--sheet");
const si = args.indexOf("--scale");
const scale = si >= 0 ? Number(args[si + 1]) : 1;
const nums = args.filter((a, i) => !a.startsWith("--") && !(si >= 0 && i === si + 1)).map(Number);
if (!nums.length || nums.some((n) => !Number.isFinite(n))) {
  console.error("用法：node scripts/stills.mjs [--frames] [--scale 0.5] [--sheet] <秒或帧> ...");
  process.exit(1);
}

const outDir = path.resolve("out/review");
fs.mkdirSync(outDir, { recursive: true });
const browserExecutable = process.env.BROWSER || null;

const serveUrl = await bundle({ entryPoint: path.resolve("src/Root.tsx") });
const composition = await selectComposition({ serveUrl, id: "Main", browserExecutable });
const files = [];
for (const n of nums) {
  const frame = byFrame ? Math.round(n) : Math.round(n * composition.fps);
  const f = Math.max(0, Math.min(composition.durationInFrames - 1, frame));
  const name = byFrame ? `f${f}.png` : `t${n}.png`;
  const output = path.join(outDir, name);
  await renderStill({ composition, serveUrl, frame: f, output, scale, browserExecutable });
  files.push(output);
  console.log(`静帧 ${name}（第 ${f} 帧）`);
}

if (sheet && files.length > 1) {
  const inputs = files.flatMap((f) => ["-i", f]);
  const out = path.join(outDir, "sheet.png");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex",
    `${files.map((_, i) => `[${i}:v]scale=-2:960[v${i}]`).join(";")};${files.map((_, i) => `[v${i}]`).join("")}hstack=inputs=${files.length}`,
    out]);
  console.log(`对照图 ${out}`);
}
