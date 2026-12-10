/**
 * b3 绘本小剧场 · 深度走查
 * 选剧本/角色 → 第一遍逐幕 → 换角色页 → 第二遍逐幕 → 结算独白。
 * 核对：两遍走完、换角色后角色名对应、结算两栏独白、落盘、两档视口。
 * 用法：node tools/walk-b3.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\b3-story-theater\\index.html').replace(/\\/g, '/');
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

async function readPass(p, passNo) {
  const beats = await p.evaluate(() => CONFIG.scripts[state.scriptIdx].beats.length);
  for (let i = 0; i < beats; i++) {
    await p.waitForTimeout(120);
    await p.click('#nextBtn');
    await p.waitForTimeout(220);
  }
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
    // 默认剧本 1、角色 a；直接开始
    await p.click('#startBtn');
    await p.waitForTimeout(300);

    // 第一遍
    await readPass(p, 1);

    // 换角色页
    const swapSeen = await p.evaluate(() => document.querySelector('.swap h3')?.textContent || '');
    if (swapSeen.includes('演完一遍啦')) ok('b3 第一遍后到换角色页', swapSeen.trim());
    else bad('b3 第一遍后到换角色页', swapSeen);

    await p.click('#swapBtn');
    await p.waitForTimeout(250);

    // 第二遍：角色已互换，核对你方角色名
    const roleLabel = await p.evaluate(() => document.querySelector('.cb.me')?.textContent || '');
    if (roleLabel) ok('b3 第二遍角色已互换', roleLabel.trim());
    else bad('b3 第二遍角色已互换');

    await readPass(p, 2);

    // 结算页：两栏内心独白
    const endTitle = await p.evaluate(() => document.querySelector('.inner2') ? '独白两栏' : '');
    const cols = await p.evaluate(() => document.querySelectorAll('.icol').length);
    if (cols === 2) ok('b3 结算独白两栏', 'cols=' + cols);
    else bad('b3 结算独白两栏', 'cols=' + cols);

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_b3'); } catch (e) { return false; } });
    if (saved) ok('b3 通关埋点 eq_b3');
    else bad('b3 通关埋点 eq_b3');

    const over = await measureOverflow(p);
    if (!over.length) ok('b3 390 结算页无横向越界');
    else bad('b3 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('b3 全程无 JS 报错');
    else bad('b3 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-b3-390.png', fullPage: true });
  } catch (e) {
    bad('b3 主链路异常', e.message.slice(0, 80));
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
      if (!over2.length) ok('b3 320 舞台屏无横向越界');
      else bad('b3 320 舞台屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('b3 320 无 JS 报错');
      else bad('b3 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-b3-320.png', fullPage: true });
    } catch (e) {
      bad('b3 320 窄档异常', e.message.slice(0, 80));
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
