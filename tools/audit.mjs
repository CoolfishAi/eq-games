#!/usr/bin/env node
/**
 * eq-games 视口审计（默认 320 / 390 / 820 / 1280 四档）
 *
 * 用法：
 *   node tools/audit.mjs                       # 全部页面 × 四档
 *   node tools/audit.mjs <目录名>              # 只审计一页
 *   node tools/audit.mjs --widths=320,390      # 自定义视口宽度列表
 *   node tools/audit.mjs --shot                # 异常页出图到 tools/audit-shots/
 *
 * 检测项：
 *   1. 横向溢出：文档 scrollWidth 超过视口宽
 *   2. 元素越界：任何可见元素的右边缘超出视口，列出 class
 *   3. 运行时错误：pageerror / console.error
 *   4. 空屏：body 渲染高度过小（< 200px）
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');

/* playwright-core 不属于项目依赖（项目本体是零依赖静态页），
   这里按候选路径动态加载，可用 EQ_PW 环境变量指定。 */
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
  } catch { /* 试下一个候选 */ }
}
if (!chromium) {
  console.error('找不到 playwright-core，请设置 EQ_PW 指向其 index.js');
  process.exit(2);
}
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
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}
const CHROME = findChrome();
if (!CHROME) {
  console.error('找不到 Chromium/Chrome 可执行文件，请设置 EQ_CHROME');
  process.exit(2);
}
const SHOT_DIR = path.join(ROOT, 'tools', 'audit-shots');
const HEIGHT = 780;

const args = process.argv.slice(2);
const wantShot = args.includes('--shot');
const widthsArg = args.find((a) => a.startsWith('--widths='));
const WIDTHS = widthsArg
  ? widthsArg.slice('--widths='.length).split(',').map((n) => parseInt(n.trim(), 10)).filter((n) => n > 0)
  : [320, 390, 820, 1280];
if (!WIDTHS.length) {
  console.error('无效的 --widths 参数，请提供正整数列表（如 --widths=320,390）');
  process.exit(2);
}
const only = args.find((a) => !a.startsWith('--'));

/* ---- 收集页面 ---- */
const pages = [];
if (!only) {
  if (fs.existsSync(path.join(GAMES, 'index.html'))) {
    pages.push({ key: 'index（大厅）', file: path.join(GAMES, 'index.html') });
  }
  for (const d of fs.readdirSync(GAMES, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === 'src') continue;
    const f = path.join(GAMES, d.name, 'index.html');
    if (fs.existsSync(f)) pages.push({ key: d.name, file: f });
  }
} else {
  const asDir = path.join(GAMES, only, 'index.html');
  const asTop = path.join(GAMES, only === 'index' ? 'index.html' : `${only}.html`);
  const f = fs.existsSync(asDir) ? asDir : asTop;
  if (!fs.existsSync(f)) {
    console.error(`找不到页面：${only}`);
    process.exit(2);
  }
  pages.push({ key: only === 'index' ? 'index（大厅）' : only, file: f });
}

const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

const browser = await chromium.launch({ executablePath: CHROME });
const problems = [];

for (const p of pages) {
  const page = await browser.newPage({ viewport: { width: 390, height: HEIGHT } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.split('\n')[0]));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 120));
  });

  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: HEIGHT });
    await page.goto(toUrl(p.file), { waitUntil: 'load' });
    await page.waitForTimeout(260);

    const res = await page.evaluate(() => {
      const vw = window.innerWidth;
      const doc = document.documentElement;
      const overflow = doc.scrollWidth - vw;
      // 越界元素：可见、有宽度、右边缘超过视口 3px 以上
      // 位于自身可横向滚动的容器内的元素不算越界（那是正常滚动内容）
      const inScroller = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const ox = getComputedStyle(p).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
          p = p.parentElement;
        }
        return false;
      };
      const bad = [];
      const all = document.querySelectorAll('body *');
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (r.right > vw + 3 && !inScroller(el)) {
          const cls = (el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.');
          bad.push(`${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} +${Math.round(r.right - vw)}px`);
          if (bad.length >= 3) break;
        }
      }
      return { vw, overflow, bad, bodyH: document.body.getBoundingClientRect().height };
    });

    const issue = [];
    if (res.overflow > 2) issue.push(`横向溢出 ${res.overflow}px`);
    if (res.bad.length) issue.push('越界 ' + res.bad.join(' / '));
    if (res.bodyH < 200) issue.push(`空屏 ${Math.round(res.bodyH)}px`);
    if (errors.length) issue.push(errors[0]);

    if (issue.length) {
      problems.push({ key: p.key, w, issue: issue.join('；') });
      if (wantShot) {
        fs.mkdirSync(SHOT_DIR, { recursive: true });
        await page.screenshot({
          path: path.join(SHOT_DIR, `${p.key.replace(/[^\w-]/g, '_')}-${w}.png`),
          fullPage: false,
        });
      }
    }
  }
  await page.close();
}

await browser.close();

/* ---- 输出 ---- */
if (!problems.length) {
  console.log(`\n✓ ${pages.length} 个页面 × ${WIDTHS.join('/')}（${WIDTHS.length} 档），未发现横向溢出、越界或运行时错误`);
} else {
  const keys = [...new Set(problems.map((x) => x.key))];
  console.log(`\n✗ ${keys.length} 个页面在视口审计下有问题（共 ${problems.length} 条）\n`);
  for (const k of keys) {
    console.log(`  ${k}`);
    for (const it of problems.filter((x) => x.key === k)) {
      console.log(`    ${String(it.w).padStart(3)}px  ${it.issue}`);
    }
  }
  if (wantShot) console.log(`\n截图已写入 ${SHOT_DIR}`);
}
process.exit(problems.length ? 1 : 0);