#!/usr/bin/env node
/**
 * eq-games 构建器（零依赖）
 *
 * 源码 (games/src/**)  --sync-->  产物 (games/**)   产物是完全自包含的单文件 HTML
 * 产物 (games/**)      --extract--> 源码 (games/src/**)
 *
 * 母版唯一真源：tools/src/{design-tokens.css, tokens-candy.css, components.css, sfx.js, art-core.js, ui.js}
 *
 * 双轨制：
 *   <body> 无标记        → 注入旧母版（design-tokens.css），页面维持原样
 *   <body data-ui="v2"> → 注入糖果母版（tokens-candy + components + ui.js）+ 该页按需素材
 *
 * 用法：
 *   node tools/sync.mjs              # 全量构建 src -> 产物
 *   node tools/sync.mjs a1 c4        # 只构建指定页（传目录名）
 *   node tools/sync.mjs --extract    # 反向抽取：产物 -> src
 *   node tools/sync.mjs --verify     # 往返校验：重新构建后与产物逐字节比对
 *   node tools/sync.mjs --ui a1 d2   # 只重注入母版（页面已在 src 改完，走普通构建即可）
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');
const SRC = path.join(ROOT, 'tools', 'src');
const ASSET_DIR = path.join(ROOT, 'tools', 'assets');
const SRCDIR = path.join(GAMES, 'src');

const args = process.argv.slice(2);
const MODE_EXTRACT = args.includes('--extract');
const MODE_VERIFY = args.includes('--verify');
const targets = args.filter(a => !a.startsWith('--'));

/* ---------- 母版模块 ---------- */
const LEGACY_STYLE = [{ id: 'eq-tokens', file: 'design-tokens.css' }];
const V2_STYLE = [{ id: 'eq-candy', file: 'tokens-candy.css' }, { id: 'eq-ui-css', file: 'components.css' }];
const BASE_SCRIPT = [{ id: 'eq-sfx', file: 'sfx.js' }, { id: 'eq-art', file: 'art-core.js' }];
const V2_SCRIPT = [{ id: 'eq-ui', file: 'ui.js' }];

const cache = new Map();
function readMaster(file) {
  if (cache.has(file)) return cache.get(file);
  const p = path.join(SRC, file);
  const s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trimEnd() : '';
  cache.set(file, s);
  return s;
}

/* ---------- 素材清单 ---------- */
let manifest = {};
function loadManifest() {
  const p = path.join(ASSET_DIR, 'manifest.json');
  if (!fs.existsSync(p)) return;
  try { manifest = JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { console.warn('manifest.json 解析失败：' + e.message); }
}
function mimeOf(file) {
  if (/\.webp$/i.test(file)) return 'image/webp';
  if (/\.png$/i.test(file)) return 'image/png';
  if (/\.svg$/i.test(file)) return 'image/svg+xml';
  return 'image/png';
}
/** 按 data-need 取素材子集：token "happy" → "cat-happy"；含连字符的原样取 */
function assetsBlock(need) {
  if (!need || !Object.keys(manifest).length) return '';
  const out = {};
  for (const raw of need.split(/[,\s]+/).filter(Boolean)) {
    const key = raw.includes('-') ? raw : 'cat-' + raw;
    const item = manifest[key];
    if (!item || !item.file) continue;
    const fp = path.join(ASSET_DIR, item.file);
    if (!fs.existsSync(fp)) continue;
    out[key] = 'data:' + mimeOf(item.file) + ';base64,' + fs.readFileSync(fp).toString('base64');
  }
  if (!Object.keys(out).length) return '';
  return `<script id="eq-assets" type="application/json">${JSON.stringify(out)}</script>`;
}

/* ---------- 页面清单 ---------- */
function listPages(baseDir) {
  const pages = [];
  const lobby = path.join(baseDir, 'index.html');
  if (fs.existsSync(lobby)) pages.push({ key: 'lobby', dir: baseDir, file: lobby });
  for (const d of fs.readdirSync(baseDir).sort()) {
    if (d === 'src') continue;
    const f = path.join(baseDir, d, 'index.html');
    if (fs.existsSync(f)) pages.push({ key: d, dir: path.join(baseDir, d), file: f });
  }
  return pages;
}

const isV2 = html => /data-ui\s*=\s*["']v2["']/i.test(html);

/* ---------- 母版注入 ---------- */
/** 声明「本页只支持浅色」。Android Chrome 的强制深色（Auto Dark）见到
 *  color-scheme:light 会放过页面；meta 与 :root CSS 双写，兼容只认其一的浏览器。 */
function ensureColorScheme(html) {
  if (/<meta[^>]+name=["']color-scheme["']/i.test(html)) return html;
  const tag = '<meta name="color-scheme" content="light">';
  if (/<meta[^>]+charset[^>]*>/i.test(html)) {
    return html.replace(/(<meta[^>]+charset[^>]*>)/i, '$1\n' + tag);
  }
  return html.replace(/<head[^>]*>/i, m => m + '\n' + tag);
}

function injectAll(html) {
  html = ensureColorScheme(html);
  const v2 = isV2(html);
  return v2 ? injectV2(html) : injectLegacy(html);
}

/* legacy：逐模块原地替换，与旧版构建器逐字节等价（31 页产物不产生无谓 diff） */
const LEGACY_MODULES = [
  { id: 'eq-tokens', type: 'style', file: 'design-tokens.css' },
  { id: 'eq-sfx', type: 'script', file: 'sfx.js' },
  { id: 'eq-art', type: 'script', file: 'art-core.js' }
];
function injectLegacy(html) {
  for (const mod of LEGACY_MODULES) {
    const content = readMaster(mod.file);
    if (!content) continue;
    const block = `<${mod.type} id="${mod.id}">\n${content}\n</${mod.type}>`;
    const re = new RegExp(`<${mod.type} id="${mod.id}"[^>]*>[\\s\\S]*?</${mod.type}>`);
    if (re.test(html)) { html = html.replace(re, () => block); continue; }
    if (mod.type === 'style') {
      const idx = html.toLowerCase().indexOf('</style>');
      if (idx >= 0) {
        const after = idx + '</style>'.length;
        html = html.slice(0, after) + '\n' + block + html.slice(after);
      } else {
        html = html.replace(/<head[^>]*>/i, m => m + '\n' + block);
      }
    } else {
      const idx = html.toLowerCase().indexOf('<script');
      html = idx >= 0
        ? html.slice(0, idx) + block + '\n' + html.slice(idx)
        : html + '\n' + block;
    }
  }
  return html;
}

/* v2：母版成组插到页面 <style> 之前、第一个 <script> 之前 */
function injectV2(html) {
  html = stripAll(html);

  const styles = V2_STYLE.map(m => {
    const body = readMaster(m.file);
    return body ? `<style id="${m.id}">\n${body}\n</style>` : '';
  }).filter(Boolean).join('\n');

  const scripts = BASE_SCRIPT.concat(V2_SCRIPT).map(m => {
    const body = readMaster(m.file);
    return body ? `<script id="${m.id}">\n${body}\n</script>` : '';
  }).filter(Boolean).join('\n');

  const need = (html.match(/data-need\s*=\s*["']([^"']+)["']/i) || [])[1];
  const assets = assetsBlock(need || '');

  if (styles) {
    const i = html.toLowerCase().indexOf('<style');
    html = i >= 0
      ? html.slice(0, i) + styles + '\n' + html.slice(i)
      : html.replace(/<head[^>]*>/i, m => m + '\n' + styles);
  }
  if (assets) {
    const i = html.toLowerCase().indexOf('<script');
    html = i >= 0 ? html.slice(0, i) + assets + '\n' + html.slice(i) : html + '\n' + assets;
  }
  if (scripts) {
    const i = html.toLowerCase().indexOf('<script');
    html = i >= 0 ? html.slice(0, i) + scripts + '\n' + html.slice(i) : html + '\n' + scripts;
  }
  return html;
}

const BLOCK_IDS = ['eq-tokens', 'eq-candy', 'eq-ui-css', 'eq-sfx', 'eq-art', 'eq-ui', 'eq-assets'];
function stripAll(html) {
  for (const id of BLOCK_IDS) {
    const re = new RegExp(`<(style|script)[^>]*id="${id}"[^>]*>[\\s\\S]*?</\\1>\\n?`, 'g');
    html = html.replace(re, '');
  }
  return html.replace(/\n{3,}/g, '\n\n');
}

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex').slice(0, 12); }

loadManifest();

/* ---------- 反向抽取：产物 -> src ---------- */
if (MODE_EXTRACT) {
  const pages = listPages(GAMES);
  let n = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p.file, 'utf8');
    const src = stripAll(html);
    const outDir = p.key === 'lobby' ? SRCDIR : path.join(SRCDIR, p.key);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), src, 'utf8');
    console.log(`抽取 ${p.key.padEnd(24)} ${String(src.split('\n').length).padStart(4)} 行  ${(src.length / 1024).toFixed(1)}KB`);
    n++;
  }
  console.log(`\n共抽取 ${n} 页到 games/src/`);
  process.exit(0);
}

/* ---------- 构建：src -> 产物 ---------- */
if (!fs.existsSync(SRCDIR)) {
  console.error('找不到 games/src/，请先运行: node tools/sync.mjs --extract');
  process.exit(1);
}

const srcPages = listPages(SRCDIR);
const only = targets.filter(t => t !== 'lobby' && t !== 'all');
let built = 0, skipped = 0, mismatch = 0, v2count = 0;

for (const p of srcPages) {
  if (only.length && p.key !== 'lobby' && !only.includes(p.key)) { skipped++; continue; }

  const srcHtml = fs.readFileSync(p.file, 'utf8');
  if (isV2(srcHtml)) v2count++;
  const builtHtml = injectAll(srcHtml);

  const outDir = p.key === 'lobby' ? GAMES : path.join(GAMES, p.key);
  const outFile = path.join(outDir, 'index.html');
  fs.mkdirSync(outDir, { recursive: true });

  const existed = fs.existsSync(outFile);
  const prev = existed ? fs.readFileSync(outFile, 'utf8') : '';

  if (MODE_VERIFY) {
    const h1 = sha(prev), h2 = sha(builtHtml);
    if (h1 === h2) { console.log(`✓ ${p.key.padEnd(24)} 往返一致 (${h1})`); }
    else { console.log(`✗ ${p.key.padEnd(24)} 不一致 产物:${h1} 重建:${h2}`); mismatch++; }
    continue;
  }

  fs.writeFileSync(outFile, builtHtml, 'utf8');
  built++;
  const kb = (builtHtml.length / 1024).toFixed(1);
  const delta = existed ? (builtHtml.length - prev.length) : 0;
  console.log(`构建 ${p.key.padEnd(24)} ${String(builtHtml.split('\n').length).padStart(4)} 行  ${kb.padStart(7)}KB  ${delta >= 0 ? '+' : ''}${delta}B${isV2(srcHtml) ? '  [v2]' : ''}`);
}

if (MODE_VERIFY) {
  console.log(`\n往返校验：不一致 ${mismatch} 页`);
  process.exit(mismatch ? 1 : 0);
}
console.log(`\n共构建 ${built} 页（其中 v2 ${v2count} 页）${skipped ? `，跳过 ${skipped} 页` : ''}`);