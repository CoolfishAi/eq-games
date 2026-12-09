#!/usr/bin/env node
/**
 * design/shoot-play.mjs — 补拍各关「玩法态」第二屏
 *
 * 与 shoot.mjs（首屏封面）配套：对每个游戏页点击一次主 CTA 进入玩法/下一视图，
 * 输出 screenshots/<id>-play.png，并写 manifest-play.json 记录状态判定。
 *
 * 说明：结算页（.result）需要玩完关卡才能到达，本脚本不自动通关；
 * 结算/反馈样例见 kit/kit-fb.png。
 *
 * 用法：
 *   node design/shoot-play.mjs            # 全量 50 个游戏
 *   node design/shoot-play.mjs d2-... f1-...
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
const CHROME = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';

let chromium = null;
for (const c of PW_CANDIDATES) {
  try {
    const m = await import(url.pathToFileURL(c).href);
    chromium = m.chromium || (m.default && m.default.chromium) || null;
    if (chromium) break;
  } catch { /* 下一个候选 */ }
}
if (!chromium) { console.error('找不到 playwright-core'); process.exit(2); }

const filter = process.argv.slice(2);
const pages = [];
for (const d of fs.readdirSync(GAMES, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === 'src') continue;
  const f = path.join(GAMES, d.name, 'index.html');
  if (!fs.existsSync(f)) continue;
  if (filter.length && !filter.includes(d.name)) continue;
  const html = fs.readFileSync(f, 'utf8');
  const t = html.match(/<title>([^<]*)<\/title>/);
  pages.push({ key: d.name, file: f, title: t ? t[1].trim() : d.name });
}

const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');

const PROBE = `(() => {
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const sheet = !!document.querySelector('.sheet-mask.show, #eq-sheet.show');
  const playSel = '.tile,.grid,.opt,.chip,.node,canvas,.coach,.speak';
  const playCount = [...document.querySelectorAll(playSel)].filter(vis).length;
  const result = !!document.querySelector('.result, .feedback.show');
  const toast = !!document.querySelector('.toast.show');
  let go = document.querySelector('#eqStageGo');
  if (!vis(go)) {
    const primary = [...document.querySelectorAll('.btn')].filter(b => vis(b) && !b.disabled &&
      !b.classList.contains('btn--ghost') && !b.classList.contains('btn--plain'));
    go = primary[0] || [...document.querySelectorAll('.btn')].find(vis);
  }
  return { sheet, playCount, result, toast, hasGo: !!go, bodyLen: document.body.innerText.length, goText: go ? go.innerText.trim() : '' };
})()`;

const browser = await chromium.launch({ executablePath: CHROME });
const manifest = [];
const errors = [];

for (const p of pages) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });

  await page.goto(toUrl(p.file), { waitUntil: 'load' });
  await page.waitForTimeout(350);
  const before = await page.evaluate(PROBE);

  let clicked = false;
  if (before.hasGo) {
    await page.evaluate(() => {
      const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
      let go = document.querySelector('#eqStageGo');
      if (!vis(go)) {
        const primary = [...document.querySelectorAll('.btn')].filter(b => vis(b) && !b.disabled &&
          !b.classList.contains('btn--ghost') && !b.classList.contains('btn--plain'));
        go = primary[0] || [...document.querySelectorAll('.btn')].find(vis);
      }
      if (go) go.click();
    });
    clicked = true;
    await page.waitForTimeout(500);
  }
  const after = await page.evaluate(PROBE);

  const advanced = before.sheet ? !after.sheet : (after.playCount > before.playCount || Math.abs(after.bodyLen - before.bodyLen) > 40);
  const alreadyPlay = before.playCount > 0 && !before.sheet;
  /* 只有弹了校验 toast（需要先填内容/选项）才算真拦截；其余点击后视图一律保留 */
  const blocked = after.toast;
  const duplicate = alreadyPlay && !advanced;

  if (!duplicate && !blocked) {
    await page.screenshot({ path: path.join(SHOT, `${p.key}-play.png`) });
  }
  manifest.push({
    id: p.key, title: p.title,
    playShot: duplicate || blocked ? null : `${p.key}-play.png`,
    clicked, advanced, alreadyPlay, duplicate, blocked,
    resultShown: after.result, goText: before.goText,
    metrics: { beforeSheet: before.sheet, afterToast: after.toast, beforePlay: before.playCount, afterPlay: after.playCount, beforeLen: before.bodyLen, afterLen: after.bodyLen },
  });
  if (errs.length) errors.push({ key: p.key, errs });
  await page.close();
  const tag = duplicate ? '· 已在玩法态(跳过)' : blocked ? '· 校验拦截(跳过)' : '✓ 玩法态';
  console.log(`${tag} ${p.key}${clicked ? ' · ' + before.goText : ''}`);
}

await browser.close();
fs.writeFileSync(path.join(SHOT, 'manifest-play.json'), JSON.stringify(manifest, null, 2));
if (errors.length) {
  console.warn('\n⚠ 运行时告警：');
  for (const e of errors) console.warn(`  ${e.key}: ${e.errs.join(' / ')}`);
}
const saved = manifest.filter((m) => m.playShot).length;
console.log(`\n完成：玩法态截图 ${saved}/${manifest.length} 张 → ${SHOT}`);
