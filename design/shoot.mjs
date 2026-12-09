#!/usr/bin/env node
/**
 * design/shoot.mjs — 为 design/ 目录批量截取全部页面 UI 首屏 + UI 套件页
 *
 * 用法：
 *   node design/shoot.mjs                 # 大厅 + 50 款游戏 + 套件页全量
 *   node design/shoot.mjs lobby a1-...    # 只截指定页面（调试用）
 *
 * 产物：
 *   design/screenshots/<id>.png   390×844 @2x 首屏
 *   design/kit/kit-full.png      套件页整页
 *   design/kit/kit-<section>.png  套件页各组件分段
 *   design/screenshots/manifest.json  页面清单（id / 标题 / 分组）
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const SHOT = path.join(ROOT, 'design', 'screenshots');
const KITSHOT = path.join(ROOT, 'design', 'kit');

/* playwright-core 不属于项目依赖（项目本体零依赖），按候选路径动态加载 */
const PW_CANDIDATES = [
  process.env.EQ_PW,
  path.join(ROOT, 'node_modules', 'playwright-core', 'index.js'),
  'C:/Users/C5/AppData/Local/Doubao/User Data/Default/.doubao/agent_mode/workspace/.sessions/38458805776659970/agents/m_0cwGWwV90AS/shots/node_modules/playwright-core/index.js',
].filter(Boolean);
const CHROME = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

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

fs.mkdirSync(SHOT, { recursive: true });
fs.mkdirSync(KITSHOT, { recursive: true });

const GROUP = {
  a: 'A · 认识情绪', b: 'B · 表达沟通', c: 'C · 换位思考',
  d: 'D · 调节冷静', e: 'E · 冲突合作', f: 'F · 家里一起练', g: 'G · 社交与成长',
};
const groupOf = (id) => GROUP[id[0]] || '—';

/* ---- 收集页面 ---- */
const all = [];
const lobby = path.join(GAMES, 'index.html');
if (fs.existsSync(lobby)) all.push({ key: 'lobby', file: lobby, title: '大厅 · 关卡地图', group: '大厅' });
for (const d of fs.readdirSync(GAMES, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === 'src') continue;
  const f = path.join(GAMES, d.name, 'index.html');
  if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, 'utf8');
  const t = html.match(/<title>([^<]*)<\/title>/);
  all.push({ key: d.name, file: f, title: t ? t[1].trim() : d.name, group: groupOf(d.name) });
}

const filter = process.argv.slice(2);
const pages = filter.length ? all.filter((p) => filter.includes(p.key)) : all;
const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
const manifest = [];

for (const p of pages) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });

  await page.goto(toUrl(p.file), { waitUntil: 'load' });
  await page.waitForTimeout(p.key === 'lobby' ? 600 : 350);
  await page.screenshot({ path: path.join(SHOT, `${p.key}.png`) });
  if (errs.length) errors.push({ key: p.key, errs });
  manifest.push({ id: p.key, title: p.title, group: p.group, shot: `${p.key}.png` });
  await page.close();
  console.log(`✓ ${p.key}`);
}

/* ---- UI 套件页 ---- */
const kit = path.join(ROOT, 'tools', 'kit', 'index.html');
if (fs.existsSync(kit) && (!filter.length || filter.includes('kit'))) {
  const kp = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
  await kp.goto(toUrl(kit), { waitUntil: 'load' });
  await kp.waitForTimeout(500);
  await kp.screenshot({ path: path.join(KITSHOT, 'kit-full.png'), fullPage: true });
  for (const sec of ['color', 'type', 'btn', 'map', 'play', 'fb', 'sheet', 'assets', 'rules']) {
    const el = await kp.$('#' + sec);
    if (el) await el.screenshot({ path: path.join(KITSHOT, `kit-${sec}.png`) });
  }
  await kp.close();
  console.log('✓ kit');
}

await browser.close();
fs.writeFileSync(path.join(SHOT, 'manifest.json'), JSON.stringify(manifest, null, 2));

if (errors.length) {
  console.warn('\n⚠ 运行时告警：');
  for (const e of errors) console.warn(`  ${e.key}: ${e.errs.join(' / ')}`);
}
console.log(`\n完成：${manifest.length} 张页面截图 → ${SHOT}`);
