#!/usr/bin/env node
/**
 * design/export-csv.mjs — 派生跨端复刻用 CSV：tokens.csv 与 components-mapping.csv
 *
 * 读 tokens.json / components.json / mapping.json，输出两份可被 Excel 直接打开的 UTF-8(BOM) CSV：
 *   tokens.csv              bucket,name,value            全部令牌取值 + 品牌组 + 分组色点
 *   components-mapping.csv   section,sectionName,component,variants,states,token,tokenBucket,value
 * 真源仍是母版 CSS；改令牌/组件后依次重跑前置导出脚本，再跑本脚本刷新。
 *
 * 用法：node design/export-csv.mjs
 * 校验：回读 CSV 数据行数与 JSON 条目数一致，否则退出码 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const TOK = path.join(ROOT, 'design', 'tokens', 'tokens.json');
const COM = path.join(ROOT, 'design', 'tokens', 'components.json');
const MAP = path.join(ROOT, 'design', 'tokens', 'mapping.json');
const OUT_DIR = path.join(ROOT, 'design', 'tokens');

const tokensDoc = JSON.parse(fs.readFileSync(TOK, 'utf8'));
const comDoc = JSON.parse(fs.readFileSync(COM, 'utf8'));
const mapDoc = JSON.parse(fs.readFileSync(MAP, 'utf8'));

/* RFC4180 字段转义 */
const esc = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows) => rows.map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';

/* ---- tokens.csv：主令牌 + 品牌组 + 分组色点 ---- */
const tokenRows = [];
let flatCount = 0;
for (const [bucket, group] of Object.entries(tokensDoc.tokens)) {
  for (const [name, value] of Object.entries(group)) {
    tokenRows.push([bucket, name, value]);
    flatCount += 1;
  }
}
let brandCount = 0;
for (const [g, fields] of Object.entries(tokensDoc.brandGroups || {})) {
  for (const [field, value] of Object.entries(fields)) {
    if (value == null) continue;
    tokenRows.push([`brand-${g}`, field, value]);
    brandCount += 1;
  }
}
let dotCount = 0;
for (const [g, value] of Object.entries(tokensDoc.groupDots || {})) {
  tokenRows.push(['group-dot', `group-${g}`, value]);
  dotCount += 1;
}

/* ---- components-mapping.csv ---- */
const secName = Object.fromEntries(comDoc.sections.map((s) => [s.id, s.name]));
const mapRows = [];
let refCount = 0;
for (const c of mapDoc.components) {
  const variants = c.variants.join('|');
  const states = c.states.join('|');
  if (c.tokens.length === 0) {
    mapRows.push([c.section, secName[c.section] || '', c.base, variants, states, '', '', '']);
  }
  for (const t of c.tokens) {
    mapRows.push([c.section, secName[c.section] || '', c.base, variants, states, t.name, t.bucket, t.value ?? '']);
    refCount += 1;
  }
}

const BOM = '﻿';
fs.writeFileSync(path.join(OUT_DIR, 'tokens.csv'), BOM + toCsv([['bucket', 'name', 'value'], ...tokenRows]));
fs.writeFileSync(path.join(OUT_DIR, 'components-mapping.csv'), BOM + toCsv([
  ['section', 'sectionName', 'component', 'variants', 'states', 'token', 'tokenBucket', 'value'],
  ...mapRows,
]));

/* ---- 回读校验：数据行数与 JSON 一致 ---- */
const readRows = (file) => fs.readFileSync(file, 'utf8').replace(/^﻿/, '').trim().split('\r\n').length - 1;
const tokCsv = readRows(path.join(OUT_DIR, 'tokens.csv'));
const mapCsv = readRows(path.join(OUT_DIR, 'components-mapping.csv'));
const expectTok = flatCount + brandCount + dotCount;
const expectMap = mapRows.length;
if (tokCsv !== expectTok || mapCsv !== expectMap) {
  console.error(`行数不一致：tokens.csv ${tokCsv}/${expectTok}，mapping.csv ${mapCsv}/${expectMap}`);
  process.exit(1);
}
console.log(`✓ CSV 已写出：tokens.csv ${tokCsv} 行（主令牌 ${flatCount} + 品牌组 ${brandCount} + 色点 ${dotCount}）；components-mapping.csv ${mapCsv} 行（令牌引用 ${refCount}），回读一致`);
