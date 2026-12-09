#!/usr/bin/env node
/**
 * design/shoot-blocked.mjs — 补拍被校验拦截的 3 个输入/选择型关卡
 *
 * shoot-play.mjs 对需先填写内容或做出选择的页面会判为 blocked（弹 .toast.show），
 * 不产出玩法态图。本脚本按各关最小交互解锁到第一屏交互视图后再截图：
 *   b1-i-message       点一个句子块 → 放入第一个空槽位
 *   b2-emotion-weather 点一个天气符号
 *   f1-gratitude-jar    填入称呼 → 点「开始写纸条」进入写纸条页
 *
 * 注意：只走到第一屏交互视图，不提交最终答案；通关结算页仍不自动采集。
 *
 * 用法：
 *   node design/shoot-blocked.mjs
 *   node design/shoot-blocked.mjs b1-i-message f1-gratitude-jar
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const SHOT = path.join(ROOT, 'design', 'screenshots');

const PW_CANDIDATES = [
  process.env.EQ_PW,
  path.join(ROOT, 'node_modules', 'playwright-core', 'index.js'),
  'C:/Users/C5/AppData/Local/Doubao/User Data/Default/.doubao/agent_mode/workspace/.sessions/38458805776659970/agents/m_0cwGWwV90AS/shots/node_modules/playwright-core/index.js',
].filter(Boolean);
const CHROME = process.env.EQ_CHROME || 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

let chromium = null;
for (const c of PW_CANDIDATES) {
  try {
    const m = await import(url.pathToFileURL(c).href);
    chromium = m.chromium || (m.default && m.default.chromium) || null;
    if (chromium) break;
  } catch { /* 下一个候选 */ }
}
if (!chromium) { console.error('找不到 playwright-core'); process.exit(2); }

/* 各关解锁配方：在页面上下文内执行，返回动作说明 */
const RECIPES = {
  'b1-i-message': () => {
    const blk = document.querySelector('.blk:not(.sel)');
    if (blk) blk.click();
    const slot = document.querySelector('.slot:not(.filled)');
    if (slot) slot.click();
    return { blk: !!blk, slot: !!slot };
  },
  'b2-emotion-weather': () => {
    const sym = document.querySelector('.sym:not(.sel)');
    if (sym) sym.click();
    return { sym: !!sym };
  },
  'f1-gratitude-jar': () => {
    const me = document.getElementById('meInput');
    if (me) {
      me.value = '小诗';
      me.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const start = document.getElementById('start');
    if (start) start.click();
    return { me: !!me, start: !!start };
  },
};

const filter = process.argv.slice(2);
const targets = (filter.length ? filter : Object.keys(RECIPES)).filter((k) => RECIPES[k]);
const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

const PROBE = `(() => ({
  toast: !!document.querySelector('.toast.show'),
  bodyLen: document.body.innerText.length,
  playCount: [...document.querySelectorAll('.tile,.grid,.opt,.chip,.node,canvas,.coach,.speak,.slot,.sym,.fld,.blk')].filter(e => { const r=e.getBoundingClientRect(); return r.width>4 && r.height>4; }).length
}))()`;

const browser = await chromium.launch({ executablePath: CHROME });
const manifestPath = path.join(SHOT, 'manifest-play.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const errors = [];

for (const key of targets) {
  const file = path.join(GAMES, key, 'index.html');
  if (!fs.existsSync(file)) { console.warn('跳过（无产物）', key); continue; }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });

  await page.goto(toUrl(file), { waitUntil: 'load' });
  await page.waitForTimeout(350);
  const before = await page.evaluate(PROBE);

  const acted = await page.evaluate(RECIPES[key]);
  await page.waitForTimeout(500);
  const after = await page.evaluate(PROBE);

  const unlocked = !after.toast;
  const shot = `${key}-play.png`;
  if (unlocked) await page.screenshot({ path: path.join(SHOT, shot) });

  const entry = manifest.find((m) => m.id === key);
  if (entry) {
    entry.blocked = !unlocked;
    entry.duplicate = false;
    entry.unlocked = true;
    entry.playShot = unlocked ? shot : null;
    entry.metrics = { ...(entry.metrics || {}), beforeLen: before.bodyLen, afterLen: after.bodyLen, acted };
  }
  if (errs.length) errors.push({ key, errs });
  console.log(`${unlocked ? '✓ 解锁并截图' : '· 仍被拦截'} ${key}`, JSON.stringify(acted));
  await page.close();
}

await browser.close();
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
if (errors.length) {
  console.warn('\n⚠ 运行时告警：');
  for (const e of errors) console.warn(`  ${e.key}: ${e.errs.join(' / ')}`);
}
const saved = manifest.filter((m) => m.playShot).length;
console.log(`\n完成：玩法态截图 ${saved}/${manifest.length} 张 → ${SHOT}`);
