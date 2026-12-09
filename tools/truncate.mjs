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
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GAMES = path.join(ROOT, 'games');

const CHROME = [
  process.env.EQ_CHROME,
  'C:/Users/C5/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe',
].filter(Boolean).find(p => fs.existsSync(p));

const PW = [
  process.env.EQ_PW,
  path.join(ROOT, 'tools/node_modules/playwright-core'),
].filter(Boolean);

let chromium;
for (const p of PW) {
  try { ({ chromium } = await import('file://' + p.replace(/\\/g, '/') + '/index.mjs')); break; } catch (e) {}
}
if (!chromium) {
  try { ({ chromium } = await import('playwright-core')); } catch (e) {
    console.log('缺少 playwright-core，可用 EQ_PW 指定路径'); process.exit(1);
  }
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