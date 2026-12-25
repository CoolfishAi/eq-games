/**
 * 截断检测：找出"文字被容器裁掉"的地方
 *
 * audit.mjs 查的是横向溢出（scrollWidth > clientWidth），抓不到 overflow:hidden 静默裁字：
 * 容器宽高固定时，超出的文字被裁掉，页面上看不出来，但在小屏或字体回退时正是最容易出事的地方。
 *
 * 判据：直接承载文字的元素 + overflow 为 hidden/clip + 没有 text-overflow:ellipsis（省略号是有意的）
 *      + scrollWidth/scrollHeight 超出 clientWidth/clientHeight 1px 以上。
 *
 * 用法：node tools/truncate.mjs            全量
 *      node tools/truncate.mjs a1-emotion-match   单页
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GAMES = path.join(ROOT, 'games');

const PW_CANDIDATES = [
  process.env.EQ_PW,
  path.join(ROOT, 'tools', 'node_modules', 'playwright-core', 'index.js'),
  path.join(ROOT, 'tools', 'node_modules', 'playwright-core', 'index.mjs'),
  path.join(ROOT, 'node_modules', 'playwright-core', 'index.js'),
].filter(Boolean);

let chromium = null;
for (const c of PW_CANDIDATES) {
  try {
    const m = await import(url.pathToFileURL(c).href);
    chromium = m.chromium || (m.default && m.default.chromium) || null;
    if (chromium) break;
  } catch { /* try next */ }
}
if (!chromium) {
  try { ({ chromium } = await import('playwright-core')); } catch {
    console.error('缺少 playwright-core，可用 EQ_PW 指定路径');
    process.exit(2);
  }
}

function findChrome() {
  const candidates = [process.env.EQ_CHROME, chromium.executablePath()];
  const pwCache = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : '';
  if (pwCache && fs.existsSync(pwCache)) {
    const num = (s) => parseInt(s.replace(/\D+/g, ''), 10) || 0;
    const dirs = fs.readdirSync(pwCache)
      .filter((d) => d.startsWith('chromium-'))
      .sort((a, b) => num(b) - num(a));
    for (const d of dirs) {
      candidates.push(path.join(pwCache, d, 'chrome-win64', 'chrome.exe'));
    }
  }
  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  );
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

const CHROME = findChrome();
if (!CHROME) {
  console.error('找不到 Chromium/Chrome 可执行文件，请设置 EQ_CHROME');
  process.exit(2);
}

const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const dirs = fs.readdirSync(GAMES, { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name !== 'src' && fs.existsSync(path.join(GAMES, d.name, 'index.html')))
  .map(d => d.name);
const PAGES = [{ dir: 'lobby', file: path.join(GAMES, 'index.html') }]
  .concat(dirs.map(d => ({ dir: d, file: path.join(GAMES, d, 'index.html') })))
  .filter(p => !only.length || only.includes(p.dir));

const CHECK = () => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const txt = (el.textContent || '').trim();
    if (!txt || txt.length > 80) continue;
    // 只报直接承载文字的元素，否则每层父容器都会重复报一遍
    if (Array.from(el.children).some(c => (c.textContent || '').trim().length > 0)) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.1) continue;
    if (!(['hidden', 'clip'].includes(s.overflowX) || ['hidden', 'clip'].includes(s.overflowY))) continue;
    if (s.textOverflow === 'ellipsis') continue;
    if (el.closest('canvas, svg')) continue;
    const dw = el.scrollWidth - el.clientWidth;
    const dh = el.scrollHeight - el.clientHeight;
    if (dw > 1 || dh > 1) {
      out.push({
        tag: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(/\s+/)[0] : ''),
        txt: txt.slice(0, 24), dw, dh
      });
    }
  }
  return out;
};

const b = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
let bad = 0;

for (const pg of PAGES) {
  const p = await ctx.newPage();
  try {
    await p.goto('file:///' + pg.file.replace(/\\/g, '/'));
    await p.waitForTimeout(450);
    const hits = await p.evaluate(CHECK);
    if (hits.length) {
      bad++;
      console.log(`✗ ${pg.dir}`);
      hits.slice(0, 5).forEach(h => console.log(`    ${h.tag} "${h.txt}" 多出 ${h.dw}×${h.dh}px`));
    } else {
      console.log(`✓ ${pg.dir}`);
    }
  } catch (e) {
    console.log(`! ${pg.dir} ${String(e.message).slice(0, 50)}`);
  }
  await p.close();
}
await b.close();
console.log(`\n共 ${PAGES.length} 页，检出裁字 ${bad} 页`);
process.exit(bad ? 1 : 0);