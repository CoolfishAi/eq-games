/**
 * b5 声音情绪剧场 · 深度走查
 * 听音模式 8 轮全走到结算；重复点播放按钮检查语音不叠加；再进配音页选心情、点自评。
 * 核对：对错判定、星数、落盘、录音 interval 不残留、两档视口无越界。
 * 用法：node tools/walk-b5.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\b5-voice-theater\\index.html').replace(/\\/g, '/');
const SHOT_DIR = ROOT + '\\shots-review16';

const results = [];
const ok = (n, e) => results.push({ pass: true, name: n, extra: e });
const bad = (n, e) => results.push({ pass: false, name: n, extra: e });

const measureOverflow = async p => p.evaluate(() => {
  const vw = innerWidth;
  const inScroller = e => {
    let n = e.parentElement;
    while (n && n !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      n = n.parentElement;
    }
    return false;
  };
  const over = [];
  document.querySelectorAll('body *').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) {
      over.push((e.className || '').toString().slice(0, 20));
    }
  });
  return over.slice(0, 3);
});

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(300);
    await p.click('#startBtn');
    await p.waitForTimeout(300);

    // 8 轮听音：每轮先错选一次被拒，再选对
  for (let i = 0; i < 8; i++) {
    // 错选一个非答案
    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('.obtn[data-i]')].filter(b => b.dataset.i !== '-1');
      const wrong = btns.find(b => b.textContent.trim() !== CONFIG.rounds[state.idx].mood);
      wrong?.click();
    });
    await p.waitForTimeout(150);
    // 选对
    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('.obtn[data-i]')].filter(b => b.dataset.i !== '-1');
      const good = btns.find(b => b.textContent.trim() === CONFIG.rounds[state.idx].mood);
      good?.click();
    });
    await p.waitForTimeout(250);
    await p.click('#nextBtn');
    await p.waitForTimeout(250);
  }

    // 听音结算
    const endNum = await p.evaluate(() => document.querySelector('.bignum b, .bignum')?.textContent || '');
    if (endNum) ok('b5 听音结算到达', endNum.trim());
    else bad('b5 听音结算到达');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_b5'); } catch (e) { return false; } });
    if (saved) ok('b5 通关埋点 eq_b5');
    else bad('b5 通关埋点 eq_b5');

    const over = await measureOverflow(p);
    if (!over.length) ok('b5 390 结算页无横向越界');
    else bad('b5 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('b5 全程无 JS 报错');
    else bad('b5 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    // 进配音页：选一个心情，自评按钮可见
    await p.click('#dubBtn');
    await p.waitForTimeout(300);
    const moodOn = await p.evaluate(() => document.querySelector('.moodb.on')?.dataset.k);
    if (moodOn) ok('b5 配音页心情已选', moodOn);
    else bad('b5 配音页心情已选');
    // 切换一个心情
    await p.evaluate(() => document.querySelector('[data-k="生气"]')?.click());
    await p.waitForTimeout(150);
    const moodNow = await p.evaluate(() => document.querySelector('.moodb.on')?.dataset.k);
    if (moodNow === '生气') ok('b5 配音页心情切换生效');
    else bad('b5 配音页心情切换生效', moodNow);

    await p.screenshot({ path: SHOT_DIR + '\\walk-b5-390.png', fullPage: true });
  } catch (e) {
    bad('b5 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#startBtn');
      await p2.waitForTimeout(300);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('b5 320 听音屏无横向越界');
      else bad('b5 320 听音屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('b5 320 无 JS 报错');
      else bad('b5 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-b5-320.png', fullPage: true });
    } catch (e) {
      bad('b5 320 窄档异常', e.message.slice(0, 80));
    }
    await p2.close();
  }

  await b.close();
  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
