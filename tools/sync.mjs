#!/usr/bin/env node
/**
 * eq-games 母版同步器（零依赖）
 *
 * 把 tools/src/ 下的共享母版（design-tokens.css / sfx.js / art-core.js）
 * 内联注入到 games/ 各 index.html 的标记区块内。
 *
 * 标记约定：
 *   <style id="eq-tokens"> ... </style>       ← 注入 design-tokens.css
 *   <script id="eq-sfx"> ... </script>        ← 注入 sfx.js
 *   <script id="eq-art"> ... </script>        ← 注入 art-core.js
 *
 * 产物仍是完全自包含的单文件 HTML，运行时零外部依赖。
 *
 * 用法：
 *   node tools/sync.mjs            # 同步全部
 *   node tools/sync.mjs --art      # 只同步 art-core
 *   node tools/sync.mjs --tokens   # 只同步 design-tokens
 *   node tools/sync.mjs --sfx      # 只同步 sfx
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const GAMES = path.join(ROOT, 'games');
const SRC = path.join(ROOT, 'tools', 'src');

const args = process.argv.slice(2);
const want = (k) => args.length === 0 || args.includes('--' + k);

const MODULES = [
  { id: 'eq-tokens', type: 'style', file: 'design-tokens.css', flag: 'tokens' },
  { id: 'eq-sfx',    type: 'script', file: 'sfx.js',          flag: 'sfx' },
  { id: 'eq-art',    type: 'script', file: 'art-core.js',    flag: 'art' },
];

function collectFiles() {
  const files = [];
  const lobby = path.join(GAMES, 'index.html');
  if (fs.existsSync(lobby)) files.push(lobby);
  for (const d of fs.readdirSync(GAMES).sort()) {
    const f = path.join(GAMES, d, 'index.html');
    if (fs.existsSync(f)) files.push(f);
  }
  return files;
}

function inject(html, { id, type, content }) {
  const openRe = new RegExp(`<${type} id="${id}"[^>]*>[\\s\\S]*?</${type}>`);
  if (openRe.test(html)) {
    return html.replace(openRe, `<${type} id="${id}">\n${content}\n</${type}>`);
  }
  /* 标记不存在：作为独立块插入。
   style 必须放在页面原有 <style> 之后（保证令牌层覆盖旧样式），
   script 必须放在原有 <script> 之前（保证 SFX/ART 可被页面 JS 使用）。 */
  const block = `<${type} id="${id}">\n${content}\n</${type}>`;
  if (type === 'style') {
    const closeIdx = html.toLowerCase().indexOf('</style>');
    if (closeIdx >= 0) {
      const after = closeIdx + '</style>'.length;
      return html.slice(0, after) + '\n' + block + html.slice(after);
    }
    return html.replace(/<head[^>]*>/i, m => m + '\n' + block);
  }
  const scriptIdx = html.toLowerCase().indexOf('<script');
  if (scriptIdx >= 0) {
    return html.slice(0, scriptIdx) + block + '\n' + html.slice(scriptIdx);
  }
  return html + '\n' + block;
}

const files = collectFiles();
let changed = 0;

for (const file of files) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  for (const mod of MODULES) {
    if (!want(mod.flag)) continue;
    const content = fs.readFileSync(path.join(SRC, mod.file), 'utf8').trimEnd();
    html = inject(html, { id: mod.id, type: mod.type, content });
  }
  if (html !== before) {
    fs.writeFileSync(file, html, 'utf8');
    changed++;
    console.log('同步 ' + path.relative(ROOT, file) + `  (${(html.length / 1024).toFixed(1)} KB)`);
  } else {
    console.log('跳过 ' + path.relative(ROOT, file) + ' (内容一致)');
  }
}
console.log(`\n共 ${files.length} 个页面，${changed} 个已更新`);
