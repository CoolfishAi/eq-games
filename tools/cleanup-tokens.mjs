#!/usr/bin/env node
/**
 * eq-games P1b · 收尾清理
 * 1) 残留中性 hex 归一（#fff→var(--surface)、#000→rgba 阴影等）
 * 2) 触区 <48px 的可点控件修正
 * 3) 补 paper 噪点 SVG filter 定义块
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');

/* 通用中性色归一 */
const NEUTRAL = {
  '#fff': 'var(--surface)',
  '#ffffff': 'var(--surface)',
  '#FFF': 'var(--surface)',
};

/* 触区修正规则：选择器 → 最小尺寸 */
const TAP_FIX = [
  { sel: /\.lamp\{[^}]*width:(\d+)px;height:\1px/, size: 48 },
  { sel: /\.member \.x\{/, size: 48 },
  { sel: /\.item \.del\{/, size: 48 },
  { sel: /\.node \.dot\{/, size: 48 },
];

const NOISE_SVG = `<svg class="svg-defs" aria-hidden="true" focusable="false" width="0" height="0"><filter id="eq-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0"/></filter></svg>`;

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

for (const { file, key } of collectFiles()) {
  let html = fs.readFileSync(file, 'utf8');
  let notes = [];

  /* 1) 残留中性 hex */
  const styleEnd = html.indexOf('<style id="eq-tokens"');
  if (styleEnd < 0) { console.log(`${key}: 缺令牌块，跳过`); continue; }
  const head = html.slice(0, styleEnd);
  let own = html.slice(styleEnd);
  let ownHead = head;
  for (const [hex, tok] of Object.entries(NEUTRAL)) {
    const re = new RegExp('(?<![\\w-])' + hex.replace('#', '\\#') + '(?![0-9a-fA-F])', 'gi');
    if (re.test(ownHead)) { ownHead = ownHead.replace(re, tok); notes.push('中性色'); }
  }
  html = ownHead + own;

  /* 2) 触区修正：找出 height/min-height <48px 的可点控件并提升 */
  const before = html;
  html = html.replace(/(\.[a-zA-Z0-9_\-]+(?:\s+\.[a-zA-Z0-9_\-]+)*)\{([^{}]*)\}/g, (m, sel, body) => {
    if (!/button|\.btn|\.opt|\.chip|\.del|\.member \.x|\.node \.dot|\.lamp/i.test(sel)) return m;
    if (/min-height\s*:\s*(4[89]|[5-9]\d|\d{3,})px/.test(body)) return m;
    /* 优先提升 height */
    let newBody = body.replace(/(^|;)\s*height\s*:\s*(\d+)px/, (mm, p1, h) =>
      parseInt(h) >= 48 ? mm : `${p1}height:48px`);
    /* 再提升 min-height / min-width */
    newBody = newBody.replace(/(^|;)\s*min-height\s*:\s*(\d+)px/, (mm, p1, h) =>
      parseInt(h) >= 48 ? mm : `${p1}min-height:48px`);
    newBody = newBody.replace(/(^|;)\s*min-width\s*:\s*(\d+)px/, (mm, p1, w) =>
      parseInt(w) >= 48 ? mm : `${p1}min-width:48px`);
    /* 无任何尺寸声明 → 补 min-height */
    if (newBody === body && !/height\s*:/.test(body)) {
      newBody = body.replace(/^\{/, '{min-height:48px;');
    }
    return `${sel}{${newBody}}`;
  });
  if (html !== before) notes.push('触区');

  /* 3) 噪点 SVG filter 定义（放在 body 开头） */
  if (!html.includes('id="eq-grain"')) {
    html = html.replace(/<body([^>]*)>/i, (m, attrs) => `${m}\n${NOISE_SVG}`);
    notes.push('噪点');
  }

  fs.writeFileSync(file, html, 'utf8');
  console.log(`${key.padEnd(24)} ${notes.length ? notes.join(' + ') : '无需调整'}`);
}
