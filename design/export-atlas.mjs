#!/usr/bin/env node
/**
 * design/export-atlas.mjs — 把 mapping.json / components.json 的组件-令牌数据内联进 index.html
 *
 * 图册是纯静态页，file:// 下不能 fetch 本地 JSON；因此按现有 MANIFEST 同口径把数据
 * 注入 index.html 的 ATLAS 占位区间。真源仍是母版 CSS；改令牌/组件后依次重跑
 * export-tokens / export-components / export-mapping，再跑本脚本刷新图册。
 *
 * 用法：node design/export-atlas.mjs
 * 校验：回读注入后的 ATLAS，组件数与令牌数必须与 mapping.json 一致，否则退出码 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const COM = path.join(ROOT, 'design', 'tokens', 'components.json');
const MAP = path.join(ROOT, 'design', 'tokens', 'mapping.json');
const HTML = path.join(ROOT, 'design', 'index.html');

const com = JSON.parse(fs.readFileSync(COM, 'utf8'));
const map = JSON.parse(fs.readFileSync(MAP, 'utf8'));

/* 按母版 12 分组聚合 */
const bySection = {};
for (const c of map.components) {
  (bySection[c.section] ||= []).push({
    base: c.base,
    variants: c.variants,
    states: c.states,
    tokens: c.tokens.map((t) => ({ name: t.name, bucket: t.bucket, value: t.value })),
  });
}
const ATLAS = com.sections.map((s) => ({
  id: s.id,
  name: s.name,
  items: (bySection[s.id] || []).sort((a, b) => a.base.localeCompare(b.base)),
}));

const html = fs.readFileSync(HTML, 'utf8');
const startMark = '/* ATLAS:DATA:START */';
const endMark = '/* ATLAS:DATA:END */';
const start = html.indexOf(startMark);
const end = html.indexOf(endMark);
if (start === -1 || end === -1) {
  console.error('未找到 ATLAS 占位标记');
  process.exit(1);
}
const nextChunk = `const ATLAS = ${JSON.stringify(ATLAS, null, 2)};`;
const nextHtml = html.slice(0, start + startMark.length) + '\n' + nextChunk + '\n' + html.slice(end);
fs.writeFileSync(HTML, nextHtml);

/* —— 回读校验：从 HTML 抽出 ATLAS 解析，与 mapping 比对 —— */
const reread = fs.readFileSync(HTML, 'utf8');
const m = reread.match(/const ATLAS = (\[[\s\S]*?\]);\n/);
if (!m) {
  console.error('回读：未解析到 ATLAS 数据');
  process.exit(1);
}
const atlas = JSON.parse(m[1]);
const atlasComponents = atlas.reduce((n, g) => n + g.items.length, 0);
const atlasTokens = atlas.reduce((n, g) => n + g.items.reduce((x, it) => x + it.tokens.length, 0), 0);
const mapComponents = map.components.length;
const mapTokens = map.components.reduce((n, c) => n + c.tokens.length, 0);
if (atlasComponents !== mapComponents || atlasTokens !== mapTokens) {
  console.error(`回读不一致：图册组件 ${atlasComponents}/${mapComponents}，令牌 ${atlasTokens}/${mapTokens}`);
  process.exit(1);
}
console.log(`✓ index.html 已内联 ATLAS：${atlas.length} 分组 · ${atlasComponents} 组件 · ${atlasTokens} 条令牌，回读一致`);
