#!/usr/bin/env node
/**
 * design/shoot-result.mjs — 补拍结算组件（mountResult）的其余状态
 *
 * 结算页需玩完关卡才会由页面挂载，通用脚本无法通关。这里直接在套件页宿主上
 * 调用母版 UI.mountResult(host, o) 渲染真实结算组件，覆盖首屏封面截图未含的状态：
 *   kit-result-1star.png  一星（两颗灰星）+ 奖励条
 *   kit-result-2star.png  二星（一颗灰星）+ 奖励条
 *   kit-result-speak.png  三星 +「读给我听」朗读按钮
 * 三星 + 奖励条的完整样例已在 kit/kit-fb.png。
 *
 * 用法：node design/shoot-result.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'tools', 'kit', 'index.html');
const OUT = path.join(ROOT, 'design', 'kit');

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

const VARIANTS = [
  {
    file: 'kit-result-1star.png',
    o: {
      stars: 1, title: '我们再试一次', sub: '慢慢来，把脸和词再多比一比。',
      gains: [{ icon: 'star', text: '5 对' }],
      nextText: '继续下一关', retryText: '再玩一次',
    },
  },
  {
    file: 'kit-result-2star.png',
    o: {
      stars: 2, title: '差一点点！', sub: '再练一次，你会认全所有心情。',
      gains: [{ icon: 'star', text: '8 对' }, { icon: 'clock', text: '36 秒' }],
      nextText: '继续下一关', retryText: '再玩一次',
    },
  },
  {
    file: 'kit-result-speak.png',
    o: {
      stars: 3, title: '全部配对完成！', sub: '你认出了 12 种心情。',
      speakText: '你认出了 12 种心情，同一个词，可以有不一样的脸。',
      gains: [{ icon: 'star', text: '12 对' }, { icon: 'clock', text: '24 秒' }],
      nextText: '继续下一关', retryText: '再玩一次',
    },
  },
];

const toUrl = (p) => 'file:///' + p.replace(/\\/g, '/');
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));

await page.goto(toUrl(KIT), { waitUntil: 'load' });
await page.waitForTimeout(400);
/* 关掉撒花，避免彩带压住角色与星星；记录星级在无头环境无副作用 */
await page.evaluate(() => { if (window.UI && UI.confetti) UI.confetti = () => {}; });

for (const v of VARIANTS) {
  await page.evaluate((o) => {
    let host = document.getElementById('eq-result-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'eq-result-host';
      host.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;background:var(--bg-a,#F3FBFF);z-index:60;';
      document.body.appendChild(host);
    }
    host.innerHTML = '';
    UI.mountResult(host, o);
  }, v.o);
  /* 星星逐个弹出（延迟 .15/.3/.45s），等动画落定再截 */
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, v.file) });
  console.log('✓', v.file, `stars=${v.o.stars}`, v.o.speakText ? 'speak' : '');
}

await browser.close();
if (errs.length) { console.warn('告警：', errs.join(' / ')); process.exit(1); }
console.log(`\n完成：结算状态 ${VARIANTS.length} 张 → ${OUT}`);
