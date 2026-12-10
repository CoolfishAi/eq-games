#!/usr/bin/env node
/**
 * design/export-mapping.mjs — 派生「令牌—组件」落地对照 mapping.json
 *
 * 关联 components.json（组件引用了哪些令牌）与 tokens.json（令牌取值 / 分桶），
 * 供复刻到其他端时按组件直接取令牌数值，不必反解析 CSS。
 * 真源仍是母版 CSS；本文件为派生快照，改令牌/组件后重跑本脚本刷新。
 *
 * 用法：node design/export-mapping.mjs
 * 校验：已命中令牌的取值必须与 tokens.json 一致；未命中单列 unresolved，不臆造数值。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const TOK = path.join(ROOT, 'design', 'tokens', 'tokens.json');
const COM = path.join(ROOT, 'design', 'tokens', 'components.json');
const OUT = path.join(ROOT, 'design', 'tokens', 'mapping.json');

const tokensDoc = JSON.parse(fs.readFileSync(TOK, 'utf8'));
const compDoc = JSON.parse(fs.readFileSync(COM, 'utf8'));

/* 裸名 → { value, bucket } 索引 */
const index = {};
for (const [bucket, group] of Object.entries(tokensDoc.tokens)) {
  for (const [name, value] of Object.entries(group)) index[name] = { value, bucket };
}
/* 品牌作用域别名：brand / brand-deep / brand-soft / brand-tint 随 body[data-brand] 切换，
   取 A 组（face/deep/soft/tint）作为标注样例，实际值见 brandGroups。 */
const brandAlias = {
  brand: 'face', 'brand-deep': 'deep', 'brand-soft': 'soft', 'brand-tint': 'tint',
};
for (const [alias, field] of Object.entries(brandAlias)) {
  index[alias] = { value: tokensDoc.brandGroups?.a?.[field] ?? null, bucket: 'brand-scope', note: '随 body[data-brand] 切换，取值见 brandGroups' };
}

const components = compDoc.components.map((c) => {
  const resolved = [];
  const unresolved = [];
  for (const name of c.tokens) {
    const hit = index[name];
    if (hit) resolved.push({ name, bucket: hit.bucket, value: hit.value, note: hit.note });
    else unresolved.push(name);
  }
  return {
    base: c.base,
    section: c.section,
    variants: c.variants,
    states: c.states,
    tokens: resolved.sort((a, b) => a.name.localeCompare(b.name)),
    unresolved: unresolved.sort(),
  };
});

const allUnresolved = [...new Set(components.flatMap((c) => c.unresolved))].sort();
const referencedTokens = [...new Set(components.flatMap((c) => c.tokens.map((t) => t.name)))].sort();

const out = {
  meta: {
    system: 'candy-v2',
    sources: ['design/tokens/tokens.json', 'design/tokens/components.json'],
    generatedBy: 'design/export-mapping.mjs',
    note: '派生快照；真源为母版 CSS。brand-* 为作用域别名，取值随分组切换；unresolved 为组件引用但未进 tokens.json 的令牌（多为局部硬编码或旧名），需回查 components.css。',
  },
  summary: {
    components: components.length,
    referencedTokens: referencedTokens.length,
    unresolvedTokens: allUnresolved.length,
  },
  brandGroups: tokensDoc.brandGroups,
  groupDots: tokensDoc.groupDots,
  unresolved: allUnresolved,
  components,
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');

/* —— 回读校验：已命中取值必须与 tokens.json 一致 —— */
const flat = {};
for (const [, group] of Object.entries(tokensDoc.tokens)) Object.assign(flat, group);
const bad = [];
for (const c of components) {
  for (const t of c.tokens) {
    if (t.bucket === 'brand-scope') continue;
    if (flat[t.name] !== t.value) bad.push(`${c.base}.${t.name}: mapping=${t.value} tokens=${flat[t.name]}`);
  }
}
if (bad.length) {
  console.error('令牌取值不一致：\n' + bad.join('\n'));
  process.exit(1);
}
console.log(`✓ mapping.json 已写出：${out.summary.components} 组件 · ${out.summary.referencedTokens} 个引用令牌 · ${out.summary.unresolvedTokens} 个未命中，回读一致`);
