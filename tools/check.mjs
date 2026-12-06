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
/* 用户明确保留的显示型 emoji（白名单精确匹配，表外一律报错） */
const KNOWN_WAIVER = {
  'b1-i-message': ['😟','🙂'],
  'd1-turtle-technique': ['🐢','📣','🔎'],
  'd2-breathing-bottle': ['🫧','📳','🚫','🏅']
};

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

  /* 4. emoji（显示型） */
  const scan = src.replace(DATA_FIELD_RE, '').replace(FUNCTIONAL_RE, '');
  const found = [...new Set(scan.match(EMOJI_RE) || [])];
  const waived = KNOWN_WAIVER[key] || [];
  const bad = found.filter(e => !waived.includes(e));
  const kept = found.filter(e => waived.includes(e));
  report(key, 'emoji', bad.length === 0,
    bad.length ? `${bad.length} 个未豁免: ${bad.slice(0, 12).join('')}`
    : kept.length ? `0 新增（已知豁免 ${kept.join('')}）` : '0');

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
const ORDER = ['js-syntax', 'zero-dep', 'telemetry', 'emoji', 'no-master', 'design', 'tap-target', 'icons'];

for (const name of ORDER) {
  const list = byName[name];
  if (!list) continue;
  const bad = list.filter(r => !r.pass);
  failed += bad.length;
  if (quiet && !bad.length) continue;
  const label = { 'js-syntax': 'JS语法', 'zero-dep': '零外部依赖', 'telemetry': '埋点口径', 'emoji': 'emoji清零(符号/字段/豁免)', 'no-master': '源码无母版块', 'design': '设计系统', 'tap-target': '触区≥48px', 'icons': '图标覆盖' }[name];
  console.log(`\n【${label}】 ${list.length - bad.length}/${list.length} 通过`);
  for (const r of list) {
    if (!r.pass) console.log(`  ✗ ${r.key.padEnd(24)} ${r.detail}`);
    else if (!quiet && (name === 'emoji' || name === 'tap-target' || name === 'icons' || name === 'design')) console.log(`  ✓ ${r.key.padEnd(24)} ${r.detail}`);
  }
}

console.log(`\n共 ${files.length} 个页面，失败项 ${failed} 个`);
process.exit(failed ? 1 : 0);
