#!/usr/bin/env node
/**
 * design/export-components.mjs — 从母版 components.css 派生机读组件清单 components.json
 *
 * 按母版 12 个分组提取每条规则：选择器、基础类 / 变体（--xxx）/ 状态修饰、引用到的令牌。
 * 真源仍是 tools/src/components.css；本文件为派生快照，改组件后重跑本脚本刷新。
 *
 * 用法：node design/export-components.mjs
 * 校验：回读 JSON 中每个类名都能在 CSS 源里查到，否则退出码 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'tools', 'src', 'components.css');
const OUT = path.join(ROOT, 'design', 'tokens', 'components.json');

const css = fs.readFileSync(SRC, 'utf8');

/* 状态修饰类（与基础类链式出现，如 .tile.sel / .btn.is-press） */
const STATE_TOKENS = new Set(['on', 'sel', 'ok', 'bad', 'no', 'off', 'dim', 'now', 'done', 'lock', 'pair', 'flat', 'is-press', 'ghost']);

/* —— 1. 分组横幅注释（先在原始文本上抓，避免剥离后丢失） —— */
const secMarks = [];
const commentRe = /\/\*([\s\S]*?)\*\//g;
let cm;
while ((cm = commentRe.exec(css))) {
  const headNums = [...cm[1].matchAll(/^\s*(\d{2})\s+/gm)];
  if (headNums.length !== 1) continue; // 跳过文件头总览（一块列了全部分组）
  const t = cm[1].match(/^\s*(\d{2})\s+(.+?)\s*$/m);
  if (!t) continue;
  const name = t[2].replace(/——.*$/, '').replace(/[（(].*$/, '').trim();
  secMarks.push({ index: cm.index, id: t[1], name });
}
secMarks.sort((a, b) => a.index - b.index);
function sectionAt(index) {
  let cur = { id: '00', name: '未分组' };
  for (const m of secMarks) if (m.index <= index) cur = m;
  return cur;
}

function parseSelector(sel) {
  const classes = [...sel.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
  const pseudo = [...sel.matchAll(/:([a-z-]+)/g)].map((m) => m[1]);
  return { classes: [...new Set(classes)], pseudo: [...new Set(pseudo)] };
}

/* —— 2. 逐条规则解析（在原始文本上跑，r.index 用于定位分组；类名只取规则切片） —— */
const rules = [];
const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
let r;
while ((r = ruleRe.exec(css))) {
  const [, selectorRaw, body] = r;
  const selectorClean = selectorRaw.replace(/\/\*[\s\S]*?\*\//g, '');
  if (!selectorClean.includes('.')) continue; // 跳过关键帧 from/to/percent
  const selectors = selectorClean.split(',').map((s) => s.trim()).filter(Boolean);
  const parsed = selectors.map(parseSelector);
  const classes = [...new Set(parsed.flatMap((p) => p.classes))];
  const pseudo = [...new Set(parsed.flatMap((p) => p.pseudo))];
  const tokens = [...new Set([...body.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]))];
  /* 定位到选择器里第一个真类名的位置：先在剥注释后的选择器里取类名，再回原始切片定位，
     避免头部注释散文里的 .css / .mjs 被误当成起点，也避免捕获组起点把前一段横幅吞进来 */
  const firstClass = selectorClean.match(/\.[a-zA-Z0-9_-]+/);
  const rawAt = firstClass ? selectorRaw.indexOf(firstClass[0]) : -1;
  const ruleIdx = r.index + (rawAt === -1 ? 0 : rawAt);
  const sec = sectionAt(ruleIdx);
  rules.push({ section: sec.id, classes, pseudo, tokens: tokens.sort() });
}

/* —— 3. 按基础类聚合 —— */
const byBase = {};
for (const rule of rules) {
  const stateClasses = rule.classes.filter((c) => STATE_TOKENS.has(c));
  const variantClasses = rule.classes.filter((c) => c.includes('--'));
  const baseClasses = rule.classes.filter((c) => !STATE_TOKENS.has(c) && !c.includes('--'));
  const variantBases = variantClasses.map((v) => v.slice(0, v.indexOf('--')));
  const allBases = [...new Set([...baseClasses, ...variantBases])];
  for (const base of allBases) {
    const entry = (byBase[base] ||= { base, section: null, variants: new Set(), states: new Set(), pseudo: new Set(), tokens: new Set(), rules: 0 });
    /* 分组取首次出现位置；后续引用不覆盖 */
    if (!entry.section) entry.section = rule.section;
    for (const v of variantClasses) if (v.startsWith(base + '--')) entry.variants.add(v);
    for (const s of stateClasses) entry.states.add(s);
    for (const p of rule.pseudo) entry.pseudo.add(p);
    for (const t of rule.tokens) entry.tokens.add(t);
    entry.rules += 1;
  }
}
for (const e of Object.values(byBase)) if (!e.section) e.section = '00';

const secNames = {};
for (const m of secMarks) secNames[m.id] = m.name;

const components = Object.values(byBase)
  .sort((a, b) => a.section.localeCompare(b.section) || a.base.localeCompare(b.base))
  .map((e) => ({
    base: e.base,
    section: e.section,
    variants: [...e.variants].sort(),
    states: [...e.states].sort(),
    pseudo: [...e.pseudo].sort(),
    tokens: [...e.tokens].sort(),
    rules: e.rules,
  }));

const out = {
  meta: {
    system: 'candy-v2',
    source: 'tools/src/components.css',
    generatedBy: 'design/export-components.mjs',
    note: '派生快照；真源为 CSS，改组件后重跑本脚本刷新。基础类 / 变体 / 状态为启发式归类，原始选择器请回查 components.css。',
  },
  sections: Object.entries(secNames).map(([id, name]) => ({ id, name })).sort((a, b) => a.id.localeCompare(b.id)),
  summary: {
    rules: rules.length,
    components: components.length,
    classes: new Set(components.flatMap((c) => [c.base, ...c.variants])).size,
  },
  components,
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');

/* —— 回读校验：JSON 内全部类名必须能在剥离注释后的 CSS 中查到 —— */
const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
const cssClasses = new Set([...clean.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
const used = new Set(components.flatMap((c) => [c.base, ...c.variants]));
const missing = [...used].filter((c) => !cssClasses.has(c));
if (missing.length) {
  console.error('组件类在 CSS 中不存在：\n' + missing.join('\n'));
  process.exit(1);
}
console.log(`✓ components.json 已写出：${out.summary.rules} 条规则 · ${out.summary.components} 个基础组件 · ${out.summary.classes} 个类名，回读一致`);
