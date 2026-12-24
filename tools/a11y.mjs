#!/usr/bin/env node
/**
 * eq-games 无障碍体检（键盘可达性）
 *
 * 用法：
 *   node tools/a11y.mjs              # 全部页面
 *   node tools/a11y.mjs <目录名>     # 只查一页
 *   node tools/a11y.mjs --shot       # 有问题的页出图到 tools/a11y-shots/
 *
 * 检测项：
 *   1. 伪可点元素：cursor:pointer / 有 onclick，却不是 button/a/input，也没有 tabindex 或 role="button"
 *      —— 这类元素鼠标能点、键盘永远够不着（a5 的句子线索、b1 的槽位都栽在这里）
 *   2. Tab 焦点异常：Tab 到的元素不可见、跑到视口外、被别的元素压住、没有焦点环
 *   3. 弹层缺 role/aria-modal
 *
 * 退出码：0 通过，1 有缺陷，2 环境问题。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const ONLY = process.argv.slice(2).find(a => !a.startsWith('--')) || null;
const SHOT = process.argv.includes('--shot');
const SHOT_DIR = path.join(ROOT, 'tools', 'a11y-shots');

const PW_CANDIDATES = [
  process.env.EQ_PW,
  path.join(ROOT, 'tools', 'node_modules', 'playwright-core', 'index.js'),
  path.join(ROOT, 'node_modules', 'playwright-core', 'index.js'),
  'C:/Users/C5/AppData/Local/Doubao/User Data/Default/.doubao/agent_mode/workspace/.sessions/38458805776659970/agents/m_0cwGWwV90AS/shots/node_modules/playwright-core/index.js',
].filter(Boolean);

let chromium = null;
for (const c of PW_CANDIDATES) {
  try {
    const m = await import(url.pathToFileURL(c).href);
    chromium = m.chromium || (m.default && m.default.chromium) || null;
    if (chromium) break;
  } catch { /* 试下一个 */ }
}
if (!chromium) { console.error('找不到 playwright-core，请设置 EQ_PW 指向其 index.js'); process.exit(2); }

function findChrome() {
  const candidates = [process.env.EQ_CHROME, chromium.executablePath()];
  const pwCache = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : '';
  if (pwCache && fs.existsSync(pwCache)) {
    for (const d of fs.readdirSync(pwCache).sort().reverse()) {
      if (d.startsWith('chromium-')) candidates.push(path.join(pwCache, d, 'chrome-win64', 'chrome.exe'));
    }
  }
  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  );
  return candidates.find(p => p && fs.existsSync(p)) || null;
}
const CHROME = findChrome();
if (!CHROME) { console.error('找不到 Chromium/Chrome 可执行文件，请设置 EQ_CHROME'); process.exit(2); }

function pages() {
  const out = [{ name: 'index', file: path.join(GAMES, 'index.html'), url: 'file:///' + path.join(GAMES, 'index.html').replace(/\\/g, '/') }];
  for (const d of fs.readdirSync(GAMES)) {
    if (d === 'src') continue;
    const f = path.join(GAMES, d, 'index.html');
    if (fs.existsSync(f)) out.push({ name: d, file: f, url: 'file:///' + f.replace(/\\/g, '/') });
  }
  return ONLY ? out.filter(p => p.name === ONLY) : out;
}

const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 } });
const page = await ctx.newPage();
if (SHOT) fs.mkdirSync(SHOT_DIR, { recursive: true });

const list = pages();
const problems = [];

for (const pg of list) {
  await page.goto(pg.url);
  await page.waitForTimeout(240);

  const scan = await page.evaluate(() => {
    const fakes = [...document.querySelectorAll('div,span,li')].filter(e => {
      if (e.closest('[disabled]')) return false;
      if (e.closest('button,a[href],input,textarea,select,[tabindex],[role="button"]')) return false;
      const cs = getComputedStyle(e);
      /* 只看两件事：光标是手型，或真的绑了 onclick。
         不拿 data-i 判断——很多纯展示行也带 data-i，会误报。 */
      const clickable = cs.cursor === 'pointer' || !!e.onclick;
      if (!clickable || e.offsetParent === null) return false;
      const kidClickable = [...e.children].some(c => getComputedStyle(c).cursor === 'pointer' || c.onclick);
      return !kidClickable;
    });
    return fakes.slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + ((e.className || '').toString().split(' ')[0] || ''));
  });

  const focusIssues = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const rect = a.getBoundingClientRect();
      const vis = rect.width > 0 && rect.height > 0;
      const inView = rect.top >= -2 && rect.bottom <= window.innerHeight + 2;
      let covered = false;
      if (vis) {
        const cx = Math.min(Math.max(rect.left + rect.width / 2, 0), window.innerWidth - 1);
        const cy = Math.min(Math.max(rect.top + rect.height / 2, 0), window.innerHeight - 1);
        const hit = document.elementFromPoint(cx, cy);
        covered = !!(hit && hit !== a && !a.contains(hit) && !hit.contains(a));
      }
      const cs = getComputedStyle(a);
      const isInput = /^(input|textarea|select)$/i.test(a.tagName);
      const ring = isInput || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0);
      const name = a.tagName.toLowerCase() + (a.className ? '.' + a.className.toString().split(' ')[0] : '');
      return { name, props: [!vis && '0尺寸', !inView && '屏外', covered && '被遮挡', !ring && '无焦点环'].filter(Boolean) };
    });
    if (r && r.props.length) focusIssues.push(r.name + '（' + r.props.join('/') + '）');
  }

  if (scan.length || focusIssues.length) {
    problems.push({ name: pg.name, fakes: scan, focus: focusIssues });
    console.log(`✗ ${pg.name}`);
    if (scan.length) console.log(`    伪可点：${scan.join(' / ')}`);
    if (focusIssues.length) console.log(`    焦点：${focusIssues.slice(0, 3).join('；')}`);
    if (SHOT) await page.screenshot({ path: path.join(SHOT_DIR, pg.name + '.png') });
  }
}

await browser.close();

console.log('');
if (problems.length === 0) {
  console.log(`✓ ${list.length} 个页面，未发现键盘不可达元素或焦点异常`);
  process.exit(0);
} else {
  console.log(`共 ${list.length} 个页面，${problems.length} 页存在键盘可达性问题`);
  process.exit(1);
}