#!/usr/bin/env node
/**
 * eq-games 产物体积报表（零依赖）
 *
 * 用法：
 *   node tools/report.mjs           # 打印到控制台
 *   node tools/report.mjs --md      # 额外写出 产物体积报表.md
 *
 * 统计口径：
 *   1. 每页 index.html 实际字节（含内联母版 + 内联素材 + 页面代码）
 *   2. 页面声明的 data-need 素材占用（用于判断素材是不是主要重量）
 *   3. 与 380KB 单页预算的占比
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const ASSETS = path.join(ROOT, 'tools', 'assets');
const BUDGET = 420 * 1024;

const kb = (n) => (n / 1024).toFixed(1);

/* ---- 素材索引 ---- */
const manifestPath = path.join(ASSETS, 'manifest.json');
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  : {};
const assetSize = {};
for (const key of Object.keys(manifest)) {
  const p = path.join(ASSETS, manifest[key].file || `${key}.webp`);
  if (fs.existsSync(p)) assetSize[key] = fs.statSync(p).size;
}
const manifestTotal = Object.values(assetSize).reduce((a, b) => a + b, 0);

/* ---- 逐页统计 ---- */
const dirs = fs
  .readdirSync(GAMES, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'src')
  .map((d) => d.name)
  .sort();

const rows = [];
const lobby = path.join(GAMES, 'index.html');
if (fs.existsSync(lobby)) {
  const html = fs.readFileSync(lobby, 'utf8');
  rows.push({
    dir: 'index（大厅）',
    size: Buffer.byteLength(html),
    keys: 0,
    needSize: 0,
    v2: /data-ui="v2"/.test(html),
  });
}
for (const dir of dirs) {
  const file = path.join(GAMES, dir, 'index.html');
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const size = Buffer.byteLength(html);
  const need = (html.match(/data-need="([^"]*)"/) || [])[1] || '';
  const keys = need ? need.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const needSize = keys.reduce((a, k) => a + (assetSize[k] || 0), 0);
  const v2 = /data-ui="v2"/.test(html);
  rows.push({ dir, size, keys: keys.length, needSize, v2 });
}

rows.sort((a, b) => b.size - a.size);

const total = rows.reduce((a, r) => a + r.size, 0);
const max = rows[0];

/* ---- 控制台 ---- */
console.log(`\n== 单页体积（预算 ${kb(BUDGET)} KB，超预算标 !）==\n`);
console.log(
  '  页面'.padEnd(30) + '体积'.padStart(9) + '素材'.padStart(9) + '素材数'.padStart(7) + '占预算'.padStart(9)
);
for (const r of rows) {
  const pct = ((r.size / BUDGET) * 100).toFixed(0) + '%';
  const flag = r.size > BUDGET ? '!' : ' ';
  console.log(
    `  ${r.dir}`.padEnd(30) +
      `${kb(r.size).padStart(7)}KB` +
      `${kb(r.needSize).padStart(7)}KB` +
      `${String(r.keys).padStart(7)}` +
      `${pct.padStart(9)}` +
      flag
  );
}

console.log(`\n== 汇总 ==`);
console.log(`  页面数          ${rows.length}（v2 ${rows.filter((r) => r.v2).length}）`);
console.log(`  产物总计        ${kb(total)} KB`);
console.log(`  单页均值        ${kb(total / rows.length)} KB`);
console.log(`  单页最大        ${kb(max.size)} KB  ${max.dir}`);
console.log(`  单页最小        ${kb(rows[rows.length - 1].size)} KB  ${rows[rows.length - 1].dir}`);
console.log(`  素材库          ${Object.keys(assetSize).length} 项 / ${kb(manifestTotal)} KB`);
console.log(`  超预算页面      ${rows.filter((r) => r.size > BUDGET).length} 个`);

/* ---- 可选 markdown ---- */
if (process.argv.includes('--md')) {
  const lines = [];
  lines.push('# eq-games 产物体积报表');
  lines.push('');
  lines.push(`生成时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`);
  lines.push('');
  lines.push(`- 页面数：${rows.length}（v2 ${rows.filter((r) => r.v2).length}）`);
  lines.push(`- 产物总计：${kb(total)} KB`);
  lines.push(`- 单页均值 / 最大：${kb(total / rows.length)} KB / ${kb(max.size)} KB（${max.dir}）`);
  lines.push(
    `- 素材库：${Object.keys(assetSize).length} 项 / ${kb(manifestTotal)} KB`
  );
  lines.push(`- 单页预算：${kb(BUDGET)} KB，超预算 ${rows.filter((r) => r.size > BUDGET).length} 个`);
  lines.push('');
  lines.push('| # | 页面 | 体积 KB | 内联素材 KB | 素材数 | 占预算 |');
  lines.push('|---|---|---|---|---|---|');
  rows.forEach((r, i) => {
    lines.push(
      `| ${i + 1} | ${r.dir} | ${kb(r.size)} | ${kb(r.needSize)} | ${r.keys} | ${(
        (r.size / BUDGET) *
        100
      ).toFixed(0)}% |`
    );
  });
  lines.push('');
  const out = path.join(ROOT, '产物体积报表.md');
  fs.writeFileSync(out, lines.join('\n'), 'utf8');
  console.log(`\n已写出 ${out}`);
}