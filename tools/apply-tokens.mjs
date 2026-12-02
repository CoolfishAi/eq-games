#!/usr/bin/env node
/**
 * eq-games P1 · 设计系统落地脚本
 * 1) 为每个页面写入 <body data-brand="x"> 分组标记
 * 2) 把页面硬编码 hex 映射为 :root 令牌引用
 * 3) 注入 design-tokens.css 母版
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');

/* 游戏 → 品牌组（A-F），沿用大厅分组语义 */
const BRAND = {
  'a1-emotion-match': 'a', 'a3-mood-quadrant': 'a',
  'b1-i-message': 'b', 'b2-emotion-weather': 'b',
  'c1-perspective': 'c', 'c3-active-listening': 'c', 'c4-kindness-box': 'c',
  'd1-turtle-technique': 'd', 'd2-breathing-bottle': 'd',
  'd3-emotion-extinguisher': 'd', 'd4-reframe': 'd',
  'e1-peace-table': 'e',
  'f1-gratitude-jar': 'f', 'f2-family-meeting': 'f', 'f4-chores-quest': 'f',
};

/* 语义色 → 令牌 映射（按页面品牌色归一，跨组通用的用中性令牌） */
function tokenMap(brand) {
  const deep = { a:'#C8504C', b:'#B87E15', c:'#256F62', d:'#4A63A8', e:'#9C5476', f:'#7A3D5A' }[brand];
  const main = { a:'#E4736F', b:'#E2A93B', c:'#3E9C8C', d:'#6E8CD6', e:'#C77B9C', f:'#9C5476' }[brand];
  const soft = { a:'#F7C9C5', b:'#F7DFA6', c:'#A8DCD2', d:'#B9C7EF', e:'#E9BED0', f:'#DCB3C6' }[brand];
  const tint = { a:'#FDF0EE', b:'#FDF6E4', c:'#E9F6F3', d:'#EEF2FC', e:'#FBEDF2', f:'#F8EBF1' }[brand];
  return new Map(Object.entries({
    /* 主色阶 */
    [main]: 'var(--brand)', [deep]: 'var(--brand-deep)',
    [soft]: 'var(--brand-soft)', [tint]: 'var(--brand-tint)',
    /* 中性面 */
    '#FFFDF8': 'var(--surface)', '#FFF9F2': 'var(--surface)',
    '#FFF7EF': 'var(--surface)', '#FFF7E6': 'var(--surface)', '#FFF6EC': 'var(--surface)',
    '#FDF9F3': 'var(--surface)', '#FFFDF9': 'var(--surface)', '#FFFDF7': 'var(--surface)',
    '#FBF5EA': 'var(--paper)', '#F4EADB': 'var(--paper-2)',
    '#E8DAC4': 'var(--paper-edge)',
    '#F7F0E2': 'var(--surface-2)', '#F8F8FC': 'var(--surface-2)', '#F6F7FB': 'var(--surface-2)',
    '#F5F8FC': 'var(--surface-2)', '#F1F6FA': 'var(--surface-2)', '#F4F7FF': 'var(--surface-2)',
    '#F3FFF8': 'var(--surface-2)', '#EEF7FB': 'var(--surface-2)', '#FDF3F6': 'var(--surface-2)',
    '#FFF3F0': 'var(--surface-2)', '#F0F6FF': 'var(--surface-2)', '#EAF4FB': 'var(--surface-2)',
    '#F3F0FF': 'var(--surface-2)', '#FFF0E8': 'var(--surface-2)', '#F0EDFF': 'var(--surface-2)',
    '#EAF4FF': 'var(--surface-2)', '#E7F7EF': 'var(--surface-2)', '#EDF7F3': 'var(--surface-2)',
    /* 文字 */
    '#3E3628': 'var(--ink)', '#4A3B33': 'var(--ink)', '#4A3B3B': 'var(--ink)',
    '#4a4358': 'var(--ink)', '#2e2a44': 'var(--ink)', '#3a3a4a': 'var(--ink)',
    '#324a63': 'var(--ink)', '#33415C': 'var(--ink)', '#3A4A5C': 'var(--ink)',
    '#3d3a63': 'var(--ink)', '#2f4b42': 'var(--ink)', '#5b3a3a': 'var(--ink)',
    '#6B6152': 'var(--ink-2)', '#8A6F5C': 'var(--ink-2)', '#8A5A2B': 'var(--ink-2)',
    '#7A5B3A': 'var(--ink-2)', '#8A86A3': 'var(--ink-2)', '#6f6a8c': 'var(--ink-2)',
    '#7A7A8C': 'var(--ink-2)', '#6B7280': 'var(--ink-2)', '#8a8aa0': 'var(--ink-2)',
    '#958A78': 'var(--ink-3)', '#9A8B7D': 'var(--ink-3)', '#9a8b7d': 'var(--ink-3)',
    '#8a8a95': 'var(--ink-3)', '#9aa0aa': 'var(--ink-3)',
    '#C25E2A': 'var(--brand-deep)', '#C2584E': 'var(--brand-deep)',
    '#D9762B': 'var(--brand-deep)', '#a9533f': 'var(--brand-deep)',
    '#b8613f': 'var(--brand-deep)', '#5a4fa0': 'var(--brand-deep)',
    '#2b7a5e': 'var(--brand-deep)', '#2d8c67': 'var(--brand-deep)',
    '#c65f3f': 'var(--brand-deep)', '#4a63a8': 'var(--brand-deep)',
    '#FF9F43': 'var(--brand)', '#ff8fa3': 'var(--brand)', '#ffd166': 'var(--brand)',
    '#7bdff2': 'var(--brand)', '#a0e7a0': 'var(--brand)', '#b39ddb': 'var(--brand)',
    '#ffab76': 'var(--brand)', '#e4736f': 'var(--brand)',
    '#f2839f': 'var(--brand)', '#ff9a76': 'var(--brand)', '#5bb8d4': 'var(--brand)',
    '#3fae82': 'var(--brand)', '#4a90d9': 'var(--brand)', '#e8745a': 'var(--brand)',
    '#7a6ad0': 'var(--brand)', '#6a6ee8': 'var(--brand)', '#7c8cff': 'var(--brand)',
    '#f08070': 'var(--brand)', '#5fa8d3': 'var(--brand)', '#6c9be8': 'var(--brand)',
    '#ff9f6b': 'var(--brand)', '#ff6f91': 'var(--brand)', '#ffb35c': 'var(--brand)',
    '#ff7a9c': 'var(--brand)', '#5bd6a8': 'var(--brand)', '#2fb98b': 'var(--brand)',
    /* 描边/浅底 */
    '#FFD08A': 'var(--brand-soft)', '#FFE9C7': 'var(--brand-tint)', '#FFF1DA': 'var(--brand-tint)',
    '#E9B77A': 'var(--brand-soft)', '#FFD89B': 'var(--brand-soft)',
    '#FFB25E': 'var(--brand-soft)', '#FFE2AE': 'var(--brand-soft)',
    '#FFD45E': 'var(--brand-soft)', '#8FC7FF': 'var(--brand-soft)',
    '#FF9B8E': 'var(--brand-soft)', '#C4A7E7': 'var(--brand-soft)',
    '#FFC08A': 'var(--brand-soft)', '#A7D8C7': 'var(--brand-soft)',
    '#F7D08A': 'var(--brand-soft)', '#FFB3C6': 'var(--brand-soft)',
    '#BFD8E8': 'var(--brand-soft)', '#FFD86E': 'var(--brand-soft)',
    '#AEBBD1': 'var(--brand-soft)', '#F6A6B2': 'var(--brand-soft)',
    '#E8DED2': 'var(--paper-edge)', '#FFD9BD': 'var(--brand-soft)',
    '#FFC078': 'var(--brand-soft)', '#FFB3C6': 'var(--brand-soft)',
    '#A7D8C7': 'var(--brand-soft)', '#F7DFA6': 'var(--brand-soft)',
  }));
}

function collectFiles() {
  const files = [];
  const lobby = path.join(GAMES, 'index.html');
  if (fs.existsSync(lobby)) files.push({ file: lobby, key: 'lobby' });
  for (const d of fs.readdirSync(GAMES).sort()) {
    const f = path.join(GAMES, d, 'index.html');
    if (fs.existsSync(f)) files.push({ file: f, key: d });
  }
  return files;
}

function addBrand(html, brand) {
  if (/<body[^>]*data-brand=/i.test(html)) {
    return html.replace(/<body([^>]*)data-brand="[a-f]"/i, `<body$1data-brand="${brand}"`);
  }
  return html.replace(/<body([^>]*)>/i, `<body$1 data-brand="${brand}">`);
}

let total = 0;
for (const { file, key } of collectFiles()) {
  const brand = BRAND[key];
  let html = fs.readFileSync(file, 'utf8');
  if (!brand) { console.log('大厅，跳过品牌标记（自带多色分组）'); continue; }
  html = addBrand(html, brand);

  /* 替换硬编码 hex 为令牌引用（仅在 CSS 区域内，且跳过已带 var( 的） */
  const map = tokenMap(brand);
  const cssMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
  if (cssMatch) {
    let css = cssMatch[1];
    let n = 0;
    /* 逐个 hex 替换，长 key 优先，避免部分匹配 */
    const keys = [...map.keys()].sort((a, b) => b.length - a.length);
    for (const hex of keys) {
      const re = new RegExp('(?<![\w-])' + hex.replace('#', '\\#') + '(?![0-9a-fA-F])', 'gi');
      const before = css;
      css = css.replace(re, map.get(hex.toUpperCase()) || map.get(hex));
      if (css !== before) n++;
    }
    html = html.replace(cssMatch[0], '<style>' + css + '</style>');
    console.log(`${key.padEnd(24)} brand=${brand}  替换 ${n} 类色值`);
  }
  fs.writeFileSync(file, html, 'utf8');
  total++;
}
console.log(`\n共处理 ${total} 个游戏页`);
