#!/usr/bin/env node
/**
 * design/export-tokens.mjs — 从母版 tokens-candy.css 派生机器可读令牌 tokens.json
 *
 * 用途：复刻到 Flutter / React / 其他端时直接取用令牌数值，不必反解析 CSS。
 * 真源仍是 tools/src/tokens-candy.css；本文件是其派生快照，改令牌后重跑本脚本刷新。
 *
 * 用法：node design/export-tokens.mjs
 * 校验：脚本末尾回读 JSON，与 CSS 原始声明逐值比对，不一致即退出码 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'tools', 'src', 'tokens-candy.css');
const OUT = path.join(ROOT, 'design', 'tokens', 'tokens.json');

const css = fs.readFileSync(SRC, 'utf8');

/* 取 :root 主块内的变量（body[data-brand] 分组块单独解析） */
const rootBlock = (css.match(/:root\s*{([\s\S]*?)}/) || [])[1] || '';
const decls = [...rootBlock.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)]
  .map(([, name, value]) => [name.trim(), value.trim()]);

const bucket = (name) => {
  if (/^(bg-|paper|surface|line)/.test(name)) return 'neutral';
  if (/^(ink|focus)/.test(name)) return 'ink';
  if (name.startsWith('c-')) return 'candy';
  if (['calm', 'warm', 'warm-deep', 'warn', 'miss', 'ok', 'ok-deep', 'ok-tint', 'warm-tint'].includes(name)) return 'semantic';
  if (name.startsWith('btn') || name === 'on-brand') return 'button';
  if (name.startsWith('r-') || name === 'r-hand') return 'radius';
  if (name.startsWith('sh-')) return 'shadow';
  if (name.startsWith('fs-') || name.startsWith('lh-')) return 'font';
  if (name.startsWith('sp-') || name.startsWith('tap-') || ['wrap-max', 'gutter', 'safe-t'].includes(name)) return 'spacing';
  if (name.startsWith('dur-') || name.startsWith('ease-')) return 'motion';
  return 'other';
};

const tokens = {};
for (const [name, value] of decls) {
  const b = bucket(name);
  (tokens[b] ||= {})[name] = value;
}

/* 七组品牌色：body[data-brand="x"]{--brand:..;--brand-deep:..;--brand-soft:..;--brand-tint:..} */
const brandGroups = {};
for (const m of css.matchAll(/body\[data-brand="([a-g])"\](?:,\s*\.g-[a-g])?\{([^}]*)\}/g)) {
  const g = m[1];
  const body = m[2];
  const get = (k) => (body.match(new RegExp(`--${k}:([^;}]+)(?:;|$)`)) || [])[1]?.trim();
  brandGroups[g] = { face: get('brand'), deep: get('brand-deep'), soft: get('brand-soft'), tint: get('brand-tint') };
}

/* 分组色点 --group-a … --group-g */
const groupDots = {};
for (const m of css.matchAll(/--group-([a-g]):\s*(#[0-9A-Fa-f]+)/g)) {
  groupDots[m[1]] = m[2].toUpperCase();
}

const out = {
  meta: {
    system: 'candy-v2',
    source: 'tools/src/tokens-candy.css',
    generatedBy: 'design/export-tokens.mjs',
    note: '派生快照；真源为 CSS，改令牌后重跑本脚本刷新。',
  },
  tokens,
  brandGroups,
  groupDots,
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');

/* —— 回读校验：JSON 内每个变量值必须与 CSS 声明一致 —— */
const flat = {};
for (const [, group] of Object.entries(tokens)) Object.assign(flat, group);
const cssDecl = Object.fromEntries(decls);
const mismatches = [];
for (const [name, value] of Object.entries(flat)) {
  if (cssDecl[name] !== value) mismatches.push(`${name}: json=${value} css=${cssDecl[name]}`);
}
const varCount = Object.keys(flat).length;
if (mismatches.length) {
  console.error('令牌比对不一致：\n' + mismatches.join('\n'));
  process.exit(1);
}
console.log(`✓ tokens.json 已写出：${varCount} 条令牌 + ${Object.keys(brandGroups).length} 组品牌色 + ${Object.keys(groupDots).length} 个色点，回读一致`);
