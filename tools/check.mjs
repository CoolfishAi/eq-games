#!/usr/bin/env node
/**
 * eq-games 批量回归检查器（零依赖）
 *
 * 用法：
 *   node tools/check.mjs              # 全部检查（六条 v2 规则为硬失败，默认 strict）
 *   node tools/check.mjs --soft       # 六条 v2 规则降级为告警（仅调试用）
 *   node tools/check.mjs --emoji      # 只查 emoji
 *   node tools/check.mjs --quiet      # 只输出失败项
 *   node tools/check.mjs --src        # 查源码（跳过设计系统类规则）
 *
 * 基础七项：
 *   1. 内联 JS 语法   2. 零外部依赖   3. 埋点口径   4. emoji 清零
 *   5. 废弃类名       6. 硬编码色     7. 字号下限   8. 设计系统   9. 触区   10. 图标覆盖
 *
 * UI 系统六项（仅 data-ui="v2" 的页面）：
 *   A. sys-class     页面 <style> 不得重定义系统类
 *   B. stage        必须调用 UI.* 运行时
 *   C. asset-manifest  data-need 引用的素材必须在 manifest 中存在
 *   D. asset-budget  单页产物 ≤ 420KB
 *   E. token-only    v2 页不得出现未令牌化的硬编码色
 *   F. shape-drift   v2 页的圆角/阴影必须走令牌
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');
const args = process.argv.slice(2);
const SRC_MODE = args.includes('--src');
const STRICT = !args.includes('--soft');

/* ---------- 收集文件 ---------- */
function collect() {
  const files = [];
  const base = SRC_MODE ? path.join(GAMES, 'src') : GAMES;
  const lobby = path.join(base, 'index.html');
  if (fs.existsSync(lobby)) files.push({ key: 'lobby', file: lobby });
  for (const d of fs.readdirSync(base).sort()) {
    if (d === 'src') continue;
    const f = path.join(base, d, 'index.html');
    if (fs.existsSync(f)) files.push({ key: d, file: f });
  }
  return files;
}

/* ---------- emoji 正则 ---------- */
const DATA_FIELD_RE = /\b(?:em|emo|emoji|icon|art|role|face|name|t)\s*:\s*(['"])(?:\\.|(?!\1)[^\\])*\1/g;
const FUNCTIONAL_RE = /[←→↑↓↔↩↪⇒⇨▶◀▲▼★☆✓✔✕✖⚠✅❌⛔✨⭐⏳⌛♟♞☀☁🔊🔇🔉\uFE0F\u200D]/g;
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FA}]/gu;

/* UI 收敛：已废弃的旧组件类名 */
const DEPRECATED_CLASSES = ['.btn-primary', '.btn-ghost', '.btn-plain', '.back-link'];

/* 系统类：只允许在 tools/src/components.css 定义 */
const SYSTEM_CLASSES = [
  'btn', 'card', 'opt', 'opts', 'chip', 'tile', 'grid', 'node', 'bubble',
  'feedback', 'progress', 'pbar', 'hud', 'pill', 'chapter', 'result',
  'avatar', 'tabbar', 'sheet', 'stars', 'score', 'close', 'speak', 'ask',
  'hearts', 'sticky', 'confetti', 'toast', 'parent', 'fb', 'topline', 'tag',
  'book-spread', 'book-left', 'book-right', 'choice-cards', 'ccard',
  'echo-box', 'keepsake', 'parent-drawer', 'pc-whisper'
];

const ALLOWED_HEX = new Set([
  '#ffffff', '#fff', '#000', '#ffe2ae', '#e9b77a', '#4a3b33', '#c2584e', '#7ec8f0', '#ff9aa2', '#fff3a6',
  '#f3c9a0', '#e0a97c',
  '#fffdf8', '#fffdf6', '#fff9f7', '#fffaf7', '#fff8fa', '#fff9f4', '#fff8ec', '#fff8ee', '#fff7e8',
  '#f7f0e2', '#f6f1e4', '#f4eadb', '#e8dac4', '#f3f0f5', '#f5eef1', '#e8dde2', '#f1e6e2',
  '#2e2a44', '#444', '#555', '#888', '#999', '#5a5a6a'
]);
const EXEMPT_HEX = new Set([
  '#fff6b0', '#ffe9a8', '#f06a3c', '#ffe08a', '#f28a45', '#ffcf66', '#eb703f', '#ffa940',
]);
/* v2 页允许的糖果色（令牌已覆盖，页面直接写时放行这几个高频值） */
const CANDY_HEX = new Set([
  '#58cc02', '#46a302', '#1cb0f6', '#1490c9', '#ffc800', '#dea600',
  '#ce82ff', '#a65fd6', '#ff6fa5', '#e05086', '#ff4b4b', '#dc3a3a',
  '#ff9600', '#d97c00', '#7bda20', '#6fd916', '#3fc4ff', '#5ec8f5',
  '#8fddff', '#b9e6ff', '#e3e9f0', '#cfd9e4', '#e6ecf2', '#a9b6c4',
  '#d3dce6', '#edf1f6', '#e0e7ee', '#b7c2ce', '#d7ffb8', '#3e7a00',
  '#ffe9c7', '#8a5a00', '#ffb020', '#d98c0c', '#fbd9e5', '#f2c2d5',
  '#a8e86a', '#ffb4b4', '#dce6ef', '#e8eef5', '#f2f6fa', '#2b3a4a'
]);
/* v3 1A 奶油绘本色板（中性纸面 + 暖可可墨字 + 主按钮/语义 + 7 组主题色） */
const STORYBOOK_HEX = new Set([
  '#fffbf4', '#f7efe2', '#ffffff', '#faf4ea', '#ede2d3', '#dfd0bc',
  '#3d3028', '#756458', '#8d7b6e', '#3f7d56',
  '#5b9f6e', '#447e54', '#2e6b42', '#eef7f0', '#e8f4ec', '#dda23b', '#8a5e14', '#fdf4df', '#4e9a8a', '#5b97c9', '#3f76a6', '#eaf3fa',
  '#e88a6b', '#fdeee8', '#a64b2a', '#e7f5f1', '#256b5d', '#2e6491', '#9578c6', '#f2ecfa', '#5e438e', '#de8b4b', '#fbf0e4', '#9a5520', '#5e9b62', '#ebf5ec', '#2f6a35'
]);

const MIN_BODY_FONT_PX = 14;

/* ---------- 检查器 ---------- */
const results = [];
function report(key, name, pass, detail, soft, warnOnly) {
  results.push({ key, name, pass, detail, soft: !!soft, warnOnly: !!warnOnly });
}

const isV2 = src => /data-ui\s*=\s*["']v2["']/i.test(src);

function checkFile({ key, file }) {
  const src = fs.readFileSync(file, 'utf8');
  const v2 = isV2(src);

  /* 1. JS 语法（跳过 src 外链与 JSON 数据块） */
  const scripts = [...src.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(m => {
      if (/\bsrc\s*=/i.test(m[1])) return false;
      const t = (m[1].match(/type\s*=\s*["']([^"']+)/i) || [])[1];
      return !t || /javascript|module/i.test(t);
    })
    .map(m => m[2]);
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
  report(key, 'telemetry', tele && trackFn && ls,
    `gameId:${tele ? 'Y' : 'N'} track:${trackFn ? 'Y' : 'N'} ls:${ls ? 'Y' : 'N'} 时机[${times.join(',')}]${times.length < 5 ? ' 缺' + (5 - times.length) : ''}`);

  /* 4. emoji */
  const scan = src.replace(DATA_FIELD_RE, '').replace(FUNCTIONAL_RE, '');
  const found = [...new Set(scan.match(EMOJI_RE) || [])];
  report(key, 'emoji', found.length === 0, found.length ? `${found.length} 个: ${found.slice(0, 12).join('')}` : '0');

  /* 页面自有样式块（不含母版注入块） */
  const styleBlocks = [...src.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/gi)]
    .filter(m => !/id\s*=/.test(m[1])).map(m => m[2]);
  const styleBlock = styleBlocks.join('\n');

  /* 4c. 废弃类名 */
  const usedDeprecated = DEPRECATED_CLASSES.filter(c => styleBlock.includes(c));
  report(key, 'deprecated-class', usedDeprecated.length === 0,
    usedDeprecated.length ? `旧类名: ${usedDeprecated.join(',')}` : '未使用旧类名');

  /* 4d. 硬编码色 */
  const hexes = [...new Set([...styleBlock.matchAll(/#[0-9A-Fa-f]{3,6}\b/g)].map(m => m[0].toLowerCase()))];
  const badHex = hexes.filter(h => !ALLOWED_HEX.has(h) && !STORYBOOK_HEX.has(h));
  const unexempt = badHex.filter(h => !EXEMPT_HEX.has(h));
  report(key, 'hard-color', unexempt.length === 0,
    unexempt.length ? `未归入令牌的硬编码色: ${unexempt.slice(0, 10).join(' ')}`
      : (badHex.length ? `专属豁免色 ${badHex.length} 个` : `${hexes.length} 个均在白名单`));

  /* 4e. 字号下限 */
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
    const hasMaster = /id="eq-(tokens|candy|ui-css|sfx|art|ui|assets)"/.test(src);
    report(key, 'no-master', !hasMaster, hasMaster ? '源码中混入母版块' : '干净源码');
  }

  /* 5. 设计系统（仅产物模式） */
  if (!SRC_MODE) {
    const root = (src.match(/--[a-z0-9-]+\s*:/gi) || []).length;
    const focus = src.includes(':focus-visible');
    const rm = src.includes('prefers-reduced-motion');
    report(key, 'design', root >= 30 && focus && rm,
      `令牌${root} focus-visible:${focus ? 'Y' : 'N'} reduced-motion:${rm ? 'Y' : 'N'}`);
  }

  /* 6. 触区 */
  const small = [];
  const re = /([.#][a-zA-Z0-9_\-]+[^{}]*)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) {
    const sel = m[1].trim();
    const body = m[2];
    if (/\.art-(icon|face|person|scene|thumb)/.test(sel)) continue;
    if (!/button|\.btn|\.opt|\.chip|\.del|\.x\b|\.node|\.lamp/i.test(sel)) continue;
    const h = body.match(/(?:min-)?height\s*:\s*(\d+)px/);
    if (h && parseInt(h[1]) < 48) small.push(`${sel.slice(0, 24)}:${h[1]}px`);
  }
  report(key, 'tap-target', small.length === 0, small.length ? small.join(' ') : 'OK');

  /* 7. ICONS 覆盖 */
  const iconTable = src.match(/const\s+ICONS\s*=\s*\{([\s\S]*?)\n\};/);
  if (iconTable) {
    const defined = new Set([...iconTable[1].matchAll(/^\s*([a-z0-9_]+)\s*:/gmi)].map(x => x[1]));
    const used = new Set();
    for (const mm of src.matchAll(/(?:art|icon|emoji)\s*:\s*['"]([a-z0-9_]+)['"]/g)) used.add(mm[1]);
    const missing = [...used].filter(u => !defined.has(u));
    report(key, 'icons', missing.length === 0, missing.length ? `缺失: ${missing.join(',')}` : `ICONS ${defined.size} 项全覆盖`);
  }

  /* ============ UI 系统六项（仅 v2 页） ============ */
  if (!v2) return;

  /* A. 系统类不得在页面重定义 */
  const redefined = [];
  for (const c of SYSTEM_CLASSES) {
    const r = new RegExp(`\\.${c}(?![\\w-])[^{}]*\\{`, 'g');
    if (r.test(styleBlock)) redefined.push('.' + c);
  }
  report(key, 'sys-class', redefined.length === 0,
    redefined.length ? `页面重定义系统类: ${redefined.slice(0, 10).join(' ')}` : '未重定义', true);

  /* B. 必须走运行时 */
  const usesUI = /\bUI\.(stage|screen|feedback|result|mountResult|hud|progress)\b/.test(src);
  report(key, 'stage', usesUI, usesUI ? '已接入 UI.*' : '未调用 UI 运行时', true);

  /* C. 素材清单 */
  const need = (src.match(/data-need\s*=\s*["']([^"']+)["']/i) || [])[1];
  if (need) {
    const man = loadManifest();
    const missing = need.split(/[,\s]+/).filter(Boolean)
      .map(t => t.includes('-') ? t : 'cat-' + t)
      .filter(k => !man[k]);
    report(key, 'asset-manifest', missing.length === 0,
      missing.length ? `清单缺: ${missing.join(',')}` : `${need.split(/[,\s]+/).filter(Boolean).length} 项齐备`, true);
  }

  /* D. 体积预算 */
  const kb = fs.statSync(file).size / 1024;
  report(key, 'asset-budget', kb <= 420, `${kb.toFixed(0)}KB / 420KB`, true);

  /* E. 色值令牌化 */
  const v2Bad = hexes.filter(h => !CANDY_HEX.has(h) && !STORYBOOK_HEX.has(h) && !EXEMPT_HEX.has(h) && !ALLOWED_HEX.has(h));
  report(key, 'token-only', v2Bad.length === 0,
    v2Bad.length ? `未令牌化: ${v2Bad.slice(0, 8).join(' ')}` : '全部走令牌', true);

  /* E2. 冷蓝渐变残留（v3 迁移期内仅告警，Task 5 清零后转硬失败） */
  const hasColdBlueFade = /228,\s*243,\s*255|243,\s*251,\s*255/.test(styleBlock);
  report(key, 'cold-blue-fade', !hasColdBlueFade,
    hasColdBlueFade ? '页面 <style> 含冷蓝 rgba(228,243,255 / 243,251,255)' : '无冷蓝渐变', true, true);

  /* F. 圆角/阴影漂移 */
  const drift = [];
  for (const line of lines) {
    const r = line.match(/(border-radius|box-shadow)\s*:\s*([^;}]+)/);
    if (!r) continue;
    const val = r[2];
    if (/var\(/.test(val)) continue;
    if (/^(0|none|inherit|auto)$/i.test(val.trim())) continue;
    if (/^(50%|999px)$/.test(val.trim())) continue;
    drift.push(r[1]);
  }
  report(key, 'shape-drift', drift.length === 0,
    drift.length ? `非令牌 ${drift.length} 处: ${drift.slice(0, 6).join(',')}` : '圆角/阴影均走令牌', true);

  /* G. 延时回调判空：setTimeout/setInterval 里重新 $() 取元素，切屏后会拿到 null */
  const timerBad = [];
  {
    const sLines = src.split('\n');
    for (let i = 0; i < sLines.length; i++) {
      if (!/set(Timeout|Interval)\s*\(/.test(sLines[i])) continue;
      let depth = 0, started = false;
      const body = [];
      for (let j = i; j < Math.min(i + 24, sLines.length); j++) {
        for (const ch of sLines[j]) { if (ch === '{') { depth++; started = true; } else if (ch === '}') depth--; }
        if (j > i) body.push(sLines[j]);
        if (started && depth <= 0) break;
      }
      const risky = body.filter(l => /\$\(['"][^'"]+['"]\)\s*\.(style|classList|textContent|innerHTML|disabled|value)/.test(l));
      const guarded = body.some(l => /if\s*\(\s*!/.test(l));
      if (risky.length && !guarded) timerBad.push(`L${i + 1}`);
    }
  }
  report(key, 'timer-guard', timerBad.length === 0,
    timerBad.length ? `延时回调未判空: ${timerBad.slice(0, 6).join(' ')}` : '延时回调均判空', true);

  /* H. data-need 覆盖：用到的猫图未声明时会静默回落到 calm，表情显示错也不报错 */
  const needM = src.match(/data-need="([^"]*)"/);
  if (needM) {
    const decl = new Set(needM[1].split(',').map(s => s.trim()).filter(Boolean)
      .map(t => (t.includes('-') ? t : 'cat-' + t)));
    const used = new Set();
    for (const mm of src.matchAll(/(?:UI\.)?(?:mascot|avatar)\(\s*['"]([a-z_]+)['"]/g)) used.add('cat-' + mm[1]);
    for (const mm of src.matchAll(/(?:UI\.)?pose\(\s*['"]([a-z_]+)['"]/g)) used.add('cat-pose-' + mm[1]);
    for (const mm of src.matchAll(/\bemo\s*:\s*['"]([a-z_]+)['"]/g)) used.add('cat-' + mm[1]);
    const miss = [...used].filter(u => !decl.has(u));
    report(key, 'need-cover', miss.length === 0,
      miss.length ? `data-need 缺 ${miss.length}: ${miss.slice(0, 6).join(' ')}` : `${used.size} 项全覆盖`);
  }
}

/* ---------- manifest ---------- */
let _man = null;
function loadManifest() {
  if (_man) return _man;
  const p = path.join(ROOT, 'tools', 'assets', 'manifest.json');
  try { _man = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; }
  catch (e) { _man = {}; }
  return _man;
}

/* ---------- 主流程 ---------- */
const quiet = args.includes('--quiet');
const files = collect();

for (const f of files) {
  try { checkFile(f); }
  catch (e) { report(f.key, 'exception', false, e.message); }
}

const byName = {};
for (const r of results) (byName[r.name] ||= []).push(r);

let failed = 0, warned = 0;
const ORDER = [
  'js-syntax', 'zero-dep', 'telemetry', 'emoji', 'deprecated-class', 'hard-color',
  'min-font', 'no-master', 'design', 'tap-target', 'icons',
  'sys-class', 'stage', 'asset-manifest', 'asset-budget', 'token-only', 'cold-blue-fade', 'shape-drift', 'timer-guard', 'need-cover'
];
const LABEL = {
  'js-syntax': 'JS语法', 'zero-dep': '零外部依赖', 'telemetry': '埋点口径', 'emoji': 'emoji清零',
  'deprecated-class': '废弃类名', 'hard-color': '硬编码色', 'min-font': '字号下限',
  'no-master': '源码无母版块', 'design': '设计系统', 'tap-target': '触区≥48px', 'icons': '图标覆盖',
  'sys-class': '系统类归属', 'stage': '运行时接入', 'asset-manifest': '素材清单',
  'asset-budget': '体积预算', 'token-only': '色值令牌化', 'cold-blue-fade': '冷蓝渐变残留', 'shape-drift': '形状令牌化', 'timer-guard': '延时回调判空', 'need-cover': '猫图覆盖'
};

for (const name of ORDER) {
  const list = byName[name];
  if (!list) continue;
  const bad = list.filter(r => !r.pass);
  const hard = bad.filter(r => !r.warnOnly && (!r.soft || STRICT));
  const soft = bad.length - hard.length;
  failed += hard.length;
  warned += soft;
  if (quiet && !bad.length) continue;
  console.log(`\n【${LABEL[name]}】 ${list.length - bad.length}/${list.length} 通过${soft ? `  (${soft} 项告警)` : ''}`);
  for (const r of list) {
    if (!r.pass) console.log(`  ${(r.warnOnly || (r.soft && !STRICT)) ? '!' : '✗'} ${r.key.padEnd(24)} ${r.detail}`);
  }
}

console.log(`\n共 ${files.length} 个页面，失败 ${failed} 项${warned ? `，告警 ${warned} 项` : ''}${STRICT ? '' : '（soft 模式）'}`);
process.exit(failed ? 1 : 0);

