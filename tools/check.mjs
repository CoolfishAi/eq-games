#!/usr/bin/env node
/**
 * eq-games 批量回归检查器（零依赖）
 *
 * 用法：
 *   node tools/check.mjs              # 全部检查
 *   node tools/check.mjs --emoji      # 只查 emoji
 *   node tools/check.mjs --quiet      # 只输出失败项
 *
 * 检查项：
 *   1. 内联 JS 语法（提取 <script> 逐个 new Function 解析）
 *   2. 零外部依赖（无 script src / link href=http / img src=http / url(http) / @import）
 *   3. 埋点口径完整性（__telemetry / track / 五时机 / localStorage eq_ 键）
 *   4. emoji 计数（目标 0）
 *   5. 设计系统落地（:root 令牌 / focus-visible / prefers-reduced-motion）
 *   6. 触区 ≥48px（交互控件）
 *   7. SVG 插画覆盖（ICONS 表与内容库字段一一对应）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');
const args = process.argv.slice(2);
const SRC_MODE = args.includes('--src');

/* ---------- 收集文件 ---------- */
function collect() {
  const files = [];
  const base = args.includes('--src') ? path.join(GAMES, 'src') : GAMES;
  const lobby = path.join(base, 'index.html');
  if (fs.existsSync(lobby)) files.push({ key: 'lobby', file: lobby });
  for (const d of fs.readdirSync(base).sort()) {
    if (d === 'src') continue;
    const f = path.join(base, d, 'index.html');
    if (fs.existsSync(f)) files.push({ key: d, file: f });
  }
  return files;
}

/* ---------- emoji 正则：只报显示型，放行功能符号/数据字段/已知豁免 ---------- */
const DATA_FIELD_RE = /\b(?:em|emo|emoji|icon|art|role|face|name|t)\s*:\s*(['"])(?:\\.|(?!\1)[^\\])*\1/g;
const FUNCTIONAL_RE = /[←→↑↓↔↩↪⇒⇨▶◀▲▼★☆✓✔✕✖⚠✅❌⛔✨⭐⏳⌛♟♞☀☁🔊🔇🔉\uFE0F\u200D]/g;
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FA}]/gu;
/* UI 收敛：已废弃的旧组件类名，新页面不得再出现 */
const DEPRECATED_CLASSES = [
  '.btn-primary', '.btn-ghost', '.btn-plain', '.back-link'
];

/* 设计令牌白名单：页面 <style> 内允许出现的十六进制色（母版令牌派生/插画情绪色除外）。
   其余硬编码色应迁移到 --brand/--surface/--ink 等令牌。 */
const ALLOWED_HEX = new Set([
  '#ffffff','#fff','#000','#ffe2ae','#e9b77a','#4a3b33','#c2584e','#7ec8f0','#ff9aa2','#fff3a6',
  '#f3c9a0','#e0a97c',
  /* 中性纸面色与文字色（等价于母版令牌，允许历史页面保留） */
  '#fffdf8','#fffdf6','#fff9f7','#fffaf7','#fff8fa','#fff9f4','#fff8ec','#fff8ee','#fff7e8',
  '#f7f0e2','#f6f1e4','#f4eadb','#e8dac4','#f3f0f5','#f5eef1','#e8dde2','#f1e6e2',
  '#2e2a44','#444','#555','#888','#999','#5a5a6a'
]);

/* 正文最小字号：低于该值报违规（装饰性大数字除外，需在注释中标注 @decorative） */
const MIN_BODY_FONT_PX = 14;

/* ---------- 检查器 ---------- */
const results = [];
function report(key, name, pass, detail) {
  results.push({ key, name, pass, detail });
}

function checkFile({ key, file }) {
  const src = fs.readFileSync(file, 'utf8');

  /* 1. JS 语法 */
  const scripts = [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  if (!scripts.length) report(key, 'js-syntax', false, '未找到内联 script');
  scripts.forEach((s, i) => {
    try { new Function(s); }
    catch (e) { report(key, 'js-syntax', false, `script#${i}: ${e.message}`); }
  });
  if (scripts.length) report(key, 'js-syntax', true, `${scripts.length} 段 OK`);

  /* 2. 零外部依赖 */
  const ext = [];
  if (/<script[^>]+src=/i.test(src)) ext.push('script[src]');
  if (/<link[^>]+href\s*=\s*["']?https?:/i.test(src)) ext.push('link[href=http]');
  if (/<img[^>]+src\s*=\s*["']https?:/i.test(src)) ext.push('img[src=http]');
  if (/url\(\s*["']?https?:/i.test(src)) ext.push('url(http)');
  if (/@import/i.test(src)) ext.push('@import');
  if (/<iframe[^>]+src\s*=\s*["']?https?:/i.test(src)) ext.push('iframe[http]');
  report(key, 'zero-dep', ext.length === 0, ext.length ? ext.join(',') : '无外部引用');

  /* 3. 埋点口径 */
  const tele = /window\.__telemetry\s*=\s*\{\s*gameId\s*:\s*['"][a-z0-9_]+['"]\s*,\s*version\s*:\s*1\s*,\s*events\s*:\s*\[\]\s*\}/.test(src);
  const trackFn = /function track\s*\(/.test(src);
  const times = ['start', 'answer', 'feedback', 'end', 'exit'].filter(t => new RegExp(`track\\(\\s*['"]${t}['"]`).test(src));
  const ls = /localStorage\.setItem\(\s*['"]eq_[a-z0-9_]+['"]/.test(src);
  const ok = tele && trackFn && ls;
  report(key, 'telemetry', ok,
    `gameId:${tele ? 'Y' : 'N'} track:${trackFn ? 'Y' : 'N'} ls:${ls ? 'Y' : 'N'} 时机[${times.join(',')}]${times.length < 5 ? ' ⚠缺' + 5 - times.length : ''}`);

  /* 4. emoji（显示型，0 容忍；旧白名单已废弃） */
  const scan = src.replace(DATA_FIELD_RE, '').replace(FUNCTIONAL_RE, '');
  const found = [...new Set(scan.match(EMOJI_RE) || [])];
  report(key, 'emoji', found.length === 0,
    found.length ? `${found.length} 个: ${found.slice(0, 12).join('')}` : '0');

  /* 4c. 废弃组件类名 */
  const styleBlock = (src.match(/<style[^>]*>([\s\S]*?)<\/style>/i) || [])[1] || '';
  const usedDeprecated = DEPRECATED_CLASSES.filter(c => styleBlock.includes(c));
  report(key, 'deprecated-class', usedDeprecated.length === 0,
    usedDeprecated.length ? `旧类名: ${usedDeprecated.join(',')}` : '未使用旧类名');

  /* 4d. 硬编码色值：白名单内为中性令牌等价色；白名单外为页面专属状态色（装饰/插画/情绪豁免），仅提示不计失败 */
  const hexes = [...new Set([...styleBlock.matchAll(/#[0-9A-Fa-f]{3,6}\b/g)].map(m => m[0].toLowerCase()))];
  const badHex = hexes.filter(h => !ALLOWED_HEX.has(h));
  // 豁免：页面专属情绪/装饰色（火焰渐变、灯光明暗、奖杯金等）允许保留，不阻断
  const EXEMPT_HEX = new Set([
    '#fff6b0','#ffe9a8','#f06a3c','#ffe08a','#f28a45','#ffcf66','#eb703f','#ffa940',
  ]);
  const unexempt = badHex.filter(h => !EXEMPT_HEX.has(h));
  report(key, 'hard-color', unexempt.length === 0,
    unexempt.length ? `未归入令牌的硬编码色: ${unexempt.slice(0, 10).join(' ')}`
      : (badHex.length ? `专属豁免色 ${badHex.length} 个` : `${hexes.length} 个均在白名单`));

  /* 4e. 正文字号下限（装饰性大数字需注释 @decorative） */
  const lines = styleBlock.split('\n');
  const smallFonts = [];
  lines.forEach((line, i) => {
    if (/@decorative/.test(line)) return;
    const m = line.match(/font-size\s*:\s*(\d+)px/);
    if (m && parseInt(m[1], 10) < MIN_BODY_FONT_PX) smallFonts.push(`${m[1]}px@${i + 1}`);
  });
  report(key, 'min-font', smallFonts.length === 0,
    smallFonts.length ? `低于 ${MIN_BODY_FONT_PX}px: ${smallFonts.slice(0, 8).join(' ')}` : `≥${MIN_BODY_FONT_PX}px`);

  /* 4b. 源码模式：不应含母版块 */
  if (SRC_MODE) {
    const hasMaster = /id="eq-(tokens|sfx|art)"/.test(src);
    report(key, 'no-master', !hasMaster, hasMaster ? '源码中混入母版块' : '干净源码');
  }

  /* 5. 设计系统（仅产物模式校验，源码不含母版） */
  if (!SRC_MODE) {
    const root = (src.match(/--[a-z0-9-]+\s*:/gi) || []).length;
    const focus = src.includes(':focus-visible');
    const rm = src.includes('prefers-reduced-motion');
    report(key, 'design', root >= 30 && focus && rm,
      `令牌${root} focus-visible:${focus ? 'Y' : 'N'} reduced-motion:${rm ? 'Y' : 'N'}`);
  }

  /* 6. 触区（静态启发：找 height/min-height 小于 48px 的可点选择器） */
  const small = [];
  const re = /([.#][a-zA-Z0-9_\-]+[^{}]*)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) {
    const sel = m[1].trim();
    const body = m[2];
    /* 图标/脸/人物的尺寸规则不是可点区域，跳过（避免 .chip .art-icon 误报） */
    if (/\.art-(icon|face|person|scene|thumb)/.test(sel)) continue;
    if (!/button|\.btn|\.opt|\.chip|\.del|\.x\b|\.node|\.lamp/i.test(sel)) continue;
    const h = body.match(/(?:min-)?height\s*:\s*(\d+)px/);
    if (h && parseInt(h[1]) < 48) small.push(`${sel.slice(0, 24)}:${h[1]}px`);
  }
  report(key, 'tap-target', small.length === 0, small.length ? small.join(' ') : 'OK');

  /* 7. ICONS 覆盖（若文件含 ICONS 表，校验内容库字段引用的 key 都在表中） */
  const iconTable = src.match(/const\s+ICONS\s*=\s*\{([\s\S]*?)\n\};/);
  if (iconTable) {
    const defined = new Set([...iconTable[1].matchAll(/^\s*([a-z0-9_]+)\s*:/gmi)].map(x => x[1]));
    const used = new Set();
    for (const mm of src.matchAll(/(?:art|icon|emoji)\s*:\s*['"]([a-z0-9_]+)['"]/g)) used.add(mm[1]);
    const missing = [...used].filter(u => !defined.has(u));
    report(key, 'icons', missing.length === 0,
      missing.length ? `缺失: ${missing.join(',')}` : `ICONS ${defined.size} 项全覆盖`);
  }
}

/* ---------- 主流程 ---------- */
const quiet = args.includes('--quiet');
const files = collect();

for (const f of files) {
  try { checkFile(f); }
  catch (e) { report(f.key, 'exception', false, e.message); }
}

/* 输出 */
const byName = {};
for (const r of results) {
  (byName[r.name] ||= []).push(r);
}
let failed = 0;
const ORDER = ['js-syntax', 'zero-dep', 'telemetry', 'emoji', 'deprecated-class', 'hard-color', 'min-font', 'no-master', 'design', 'tap-target', 'icons'];

for (const name of ORDER) {
  const list = byName[name];
  if (!list) continue;
  const bad = list.filter(r => !r.pass);
  failed += bad.length;
  if (quiet && !bad.length) continue;
  const label = { 'js-syntax': 'JS语法', 'zero-dep': '零外部依赖', 'telemetry': '埋点口径', 'emoji': 'emoji清零', 'deprecated-class': '废弃类名', 'hard-color': '硬编码色', 'min-font': '字号下限', 'no-master': '源码无母版块', 'design': '设计系统', 'tap-target': '触区≥48px', 'icons': '图标覆盖' }[name];
  console.log(`\n【${label}】 ${list.length - bad.length}/${list.length} 通过`);
  for (const r of list) {
    if (!r.pass) console.log(`  ✗ ${r.key.padEnd(24)} ${r.detail}`);
    else if (!quiet && (name === 'emoji' || name === 'tap-target' || name === 'icons' || name === 'design')) console.log(`  ✓ ${r.key.padEnd(24)} ${r.detail}`);
  }
}

console.log(`\n共 ${files.length} 个页面，失败项 ${failed} 个`);
process.exit(failed ? 1 : 0);
