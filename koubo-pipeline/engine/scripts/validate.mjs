// ============================================================
// 渲染前检查 storyboard.json：
//   编号、必填参数、时长、重叠、atSec 范围、素材在不在、抠像张数够不够
//
// 用法:
//   node scripts/validate.mjs                    # 规划阶段：素材可以待补
//   node scripts/validate.mjs --strict           # 渲染前：缺什么都报错
//   node scripts/validate.mjs examples/storyboard.example.json
// ============================================================
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const args = process.argv.slice(2);
const strict = args.includes("--strict");
const input = args.find((a) => !a.startsWith("--")) ?? "storyboard.json";

let sb;
try {
  sb = JSON.parse(fs.readFileSync(path.resolve(cwd, input), "utf8"));
} catch (e) {
  console.error(`读不了 ${input}：${e instanceof Error ? e.message : e}`);
  process.exit(1);
}

const NAMES = {
  1: "开头标题条", 2: "图标弹出", 3: "上下分屏", 4: "任务卡打勾", 5: "数字滚动",
  6: "图解标注线", 7: "画中画选中", 8: "素材加角落人像", 9: "手机演示", 10: "聚光灯吐槽",
};
const NEEDS = {
  1: ["lines"], 2: ["face", "icons"], 3: ["src", "face", "cutout"], 4: ["items"], 5: ["value"],
  6: ["items"], 7: ["cards", "select"], 8: ["src", "cutout"], 9: ["src", "face"], 10: ["face", "lines"],
};
const errors = [];
const warnings = [];
const assets = new Map();
const finite = (v) => Number.isFinite(v);
const pub = (p) => path.resolve(cwd, "public", p);
const addAsset = (src) => {
  if (typeof src === "string" && src) assets.set(src, fs.existsSync(pub(src)));
};

if (!(sb.height > sb.width)) errors.push(`画布 ${sb.width}×${sb.height} 不是竖屏；这套动效只做竖屏（1080×1920 或 2160×3840）`);
for (const key of ["fps", "width", "height", "durationSec"]) {
  if (!finite(sb[key])) errors.push(`缺少 ${key}`);
}
const scenes = Array.isArray(sb.scenes) ? sb.scenes : [];
const name = (s) => `${s.fx ?? "?"} 号${NAMES[s.fx] ? NAMES[s.fx] : ""}（${s.start}–${s.end}）`;

for (const s of scenes) {
  if (s?.type !== "fx") {
    errors.push(`不认识的段落类型 ${s?.type}；现在只有 { "type": "fx", "fx": 1–10 }`);
    continue;
  }
  const n = name(s);
  if (!finite(s.start) || !finite(s.end) || s.end <= s.start) {
    errors.push(`${n}：start/end 不对`);
    continue;
  }
  if (finite(sb.durationSec) && s.end > sb.durationSec + 0.01) errors.push(`${n}：结束时间超出母版时长 ${sb.durationSec}`);
  if (!NEEDS[s.fx]) {
    errors.push(`${n}：没有这个编号（现在是 1–10）`);
    continue;
  }
  for (const key of NEEDS[s.fx]) {
    if (s[key] === undefined || s[key] === null) errors.push(`${n}：缺少 ${key}`);
  }
  const dur = s.end - s.start;
  if (dur < 1.2) errors.push(`${n}：不到 1.2 秒，动画还没出完就结束了`);
  if ([3, 7, 8, 9].includes(s.fx) && dur < 3) warnings.push(`${n}：这种效果建议 3 秒以上`);
  if (s.face) {
    for (const k of ["xPct", "yPct", "hPct"]) {
      if (!finite(s.face[k])) errors.push(`${n}：face.${k} 要是数字（用 scripts/measure_face.py 量）`);
    }
    if (s.fx === 3 && !finite(s.face.headTopPct)) warnings.push(`${n}：face 没有 headTopPct，头顶按脸估；最好 measure_face.py 加 --cutout 量`);
  }
  const timed = [...(s.items ?? []), ...(s.lines ?? []), ...(s.icons ?? [])].filter((x) => x && typeof x === "object");
  if (s.badge) timed.push(s.badge);
  if (s.footer) timed.push(s.footer);
  for (const it of timed) {
    if (finite(it.atSec) && (it.atSec < 0 || it.atSec > dur)) {
      errors.push(`${n}：「${it.text ?? it.src ?? ""}」atSec=${it.atSec} 不在本段 0–${dur.toFixed(2)} 秒内（atSec 相对本段起点）`);
    }
  }
  if (s.fx === 1 && (s.lines?.length ?? 0) > 2) warnings.push(`${n}：标题条只放两行，多的不显示`);
  if (s.fx === 4 && (s.items?.length ?? 0) > 4) warnings.push(`${n}：任务卡最多 4 条，多的不显示`);
  if (s.fx === 10 && (s.lines?.length ?? 0) > 2) warnings.push(`${n}：吐槽只放两句，多的不显示`);
  if (s.fx === 7) {
    const k = s.cards?.length ?? 0;
    if (k < 3 || k > 7) warnings.push(`${n}：画中画建议 3–7 张，现在 ${k} 张`);
    if (finite(s.select) && (s.select < 0 || s.select >= k)) errors.push(`${n}：select=${s.select} 超出卡片数量（从 0 数）`);
    for (const c of s.cards ?? []) addAsset(c.src);
  }
  if (s.fx === 2) for (const ic of s.icons ?? []) addAsset(ic.src);
  addAsset(s.src);
  if (s.cutout?.prefix) {
    addAsset(`${s.cutout.prefix}001.png`);
    const dir = pub(path.dirname(s.cutout.prefix));
    const base = path.basename(s.cutout.prefix);
    const have = fs.existsSync(dir)
      ? fs.readdirSync(dir).filter((f) => f.startsWith(base) && /^\d{3,}\.png$/.test(f.slice(base.length))).length
      : 0;
    const need = Math.round(dur * (sb.fps ?? 30));
    if (have > 0 && have < need && !finite(s.cutout.count)) {
      (strict ? errors : warnings).push(`${n}：抠像只有 ${have} 张，这段要 ${need} 张；按本段起止重抠，或写 cutout.count=${have}（最后几帧停在最后一张）`);
    }
    if (finite(s.cutout.count) && have > 0 && have < s.cutout.count) errors.push(`${n}：cutout.count=${s.cutout.count}，但只有 ${have} 张`);
  }
}

const ordered = scenes.filter((s) => s?.type === "fx" && finite(s.start)).sort((a, b) => a.start - b.start);
for (let i = 1; i < ordered.length; i += 1) {
  if (ordered[i].start < ordered[i - 1].end) errors.push(`${name(ordered[i - 1])} 和 ${name(ordered[i])} 时间重叠；同一时间只放一个效果`);
}

if (strict) {
  for (const [src, ok] of assets) if (!ok) errors.push(`缺少素材：public/${src}`);
  if (!sb.master || !fs.existsSync(pub(sb.master))) errors.push(`缺少母版：public/${sb.master ?? "（没填）"}`);
  if (sb.subtitle && (!sb.transcript || !fs.existsSync(pub(sb.transcript)))) errors.push(`要加字幕但缺少转录：public/${sb.transcript ?? "（没填）"}`);
}

console.log(`分镜：${input}（${strict ? "渲染前严格检查" : "规划阶段，素材可以待补"}）`);
for (const s of ordered) console.log(`  ${String(s.start.toFixed(2)).padStart(7)}–${s.end.toFixed(2).padEnd(7)} ${s.fx} 号 ${NAMES[s.fx] ?? "?"}`);
if (assets.size) {
  console.log("素材：");
  for (const [src, ok] of assets) console.log(`  ${ok ? "✓ 已有" : "○ 待补"} public/${src}`);
}
if (warnings.length) {
  console.log("提醒：");
  for (const w of warnings) console.log(`  - ${w}`);
}
if (errors.length) {
  console.error("错误：");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
const missing = [...assets.values()].filter((ok) => !ok).length;
console.log(missing ? `结构没问题；还有 ${missing} 份素材待补。` : "检查通过。");
