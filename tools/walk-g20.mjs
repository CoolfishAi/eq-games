/**
 * g20 停一下好好说 · 深度走查
 * 6 场景，每场景两条路都要走：cry（定时逐句）→ say（选感受 + 选做法）。
 * 核对：两条路都走完才出「下一个场景」；6 场景到结算；落盘；两档视口。
 * 用法：node tools/walk-g20.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g20-stop-and-say\\index.html').replace(/\\/g, '/');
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

async function playScene(p) {
  // 先走哭的路：点 cry，等三句逐句出完（interval 520ms × 3）
  await p.evaluate(() => document.querySelector('[data-r="cry"]')?.click());
  await p.waitForTimeout(1800);
  // 再走好好说：选感受 → 选做法
  await p.evaluate(() => document.querySelector('[data-r="say"]')?.click());
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    const f = document.querySelector('#feelGrid button'); f?.click();
  });
  await p.waitForTimeout(200);
  await p.evaluate(() => {
    const a = document.querySelector('#sayActs button'); a?.click();
  });
  await p.waitForTimeout(250);
}

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(300);
    await p.click('#start');
    await p.waitForTimeout(300);

    // 6 个场景循环
  for (let s = 0; s < 6; s++) {
    await playScene(p);
    const nextShown = await p.evaluate(() => $('next').style.display !== 'none');
    if (!nextShown) { bad('g20 场景' + (s + 1) + ' 双路走完解锁', 'next 未出现'); }
    await p.click('#next');
    await p.waitForTimeout(300);
  }

    // 结算页
    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('两条路都走过了')) ok('g20 结算标题', resultTitle.trim());
    else bad('g20 结算标题', resultTitle.trim());

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g20'); } catch (e) { return false; } });
    if (saved) ok('g20 通关埋点 eq_g20');
    else bad('g20 通关埋点 eq_g20');

    const over = await measureOverflow(p);
    if (!over.length) ok('g20 390 结算页无横向越界');
    else bad('g20 390 结算页无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('g20 全程无 JS 报错');
    else bad('g20 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-g20-390.png', fullPage: true });
  } catch (e) {
    bad('g20 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#start');
      await p2.waitForTimeout(300);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('g20 320 玩法屏无横向越界');
      else bad('g20 320 玩法屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('g20 320 无 JS 报错');
      else bad('g20 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-g20-320.png', fullPage: true });
    } catch (e) {
      bad('g20 320 窄档异常', e.message.slice(0, 80));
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
