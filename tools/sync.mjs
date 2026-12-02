#!/usr/bin/env node
/**
 * eq-games 构建器（零依赖）
 *
 * 源码 (games/src/**)  --sync-->  产物 (games/**)   产物是完全自包含的单文件 HTML
 * 产物 (games/**)      --extract--> 源码 (games/src/**)
 *
 * 母版唯一真源：tools/src/{design-tokens.css, sfx.js, art-core.js}
 *
 * 用法：
 *   node tools/sync.mjs              # 全量构建 src -> 产物
 *   node tools/sync.mjs a1 c4        # 只构建指定页（传目录名）
 *   node tools/sync.mjs --extract    # 反向抽取：产物 -> src
 *   node tools/sync.mjs --verify     # 往返校验：重新构建后与产物逐字节比对
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');
const SRC = path.join(ROOT, 'tools', 'src');
const SRCDIR = path.join(GAMES, 'src');

const args = process.argv.slice(2);
const MODE_EXTRACT = args.includes('--extract');
const MODE_VERIFY = args.includes('--verify');
const targets = args.filter(a => !a.startsWith('--'));

const MODULES = [
  { id: 'eq-tokens', type: 'style', file: 'design-tokens.css' },
  { id: 'eq-sfx',    type: 'script', file: 'sfx.js' },
  { id: 'eq-art',    type: 'script', file: 'art-core.js' },
];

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

/* ---------- 母版注入 ---------- */
function injectAll(html) {
  for (const mod of MODULES) {
    const content = fs.readFileSync(path.join(SRC, mod.file), 'utf8').trimEnd();
    const block = `<${mod.type} id="${mod.id}">\n${content}\n</${mod.type}>`;
    const re = new RegExp(`<${mod.type} id="${mod.id}"[^>]*>[\\s\\S]*?</${mod.type}>`);
    if (re.test(html)) {
      html = html.replace(re, block);
      continue;
    }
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

/* ---------- 母版抽取 ---------- */
function extractAll(html) {
  let out = html;
  for (const mod of MODULES) {
    const re = new RegExp(`<${mod.type} id="${mod.id}"[^>]*>[\\s\\S]*?</${mod.type}>\\n?`, 'g');
    out = out.replace(re, '');
  }
  out = out.replace(/\n{3,}/g, '\n\n');
  return out;
}

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex').slice(0, 12); }

/* ---------- 反向抽取：产物 -> src ---------- */
if (MODE_EXTRACT) {
  const pages = listPages(GAMES);
  let n = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p.file, 'utf8');
    const src = extractAll(html);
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
let built = 0, skipped = 0, mismatch = 0;

for (const p of srcPages) {
  if (only.length && p.key !== 'lobby' && !only.includes(p.key)) { skipped++; continue; }

  const srcHtml = fs.readFileSync(p.file, 'utf8');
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
  const delta = existed ? (builtHtml.length - prev.length) : 0;
  console.log(`构建 ${p.key.padEnd(24)} ${String(builtHtml.split('\n').length).padStart(4)} 行  ${(builtHtml.length / 1024).toFixed(1)}KB  ${delta >= 0 ? '+' : ''}${delta}B`);
}

if (MODE_VERIFY) {
  console.log(`\n往返校验：不一致 ${mismatch} 页`);
  process.exit(mismatch ? 1 : 0);
}
console.log(`\n共构建 ${built} 页${skipped ? `，跳过 ${skipped} 页` : ''}`);
