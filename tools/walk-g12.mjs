/**
 * g12 值日生与班干部 · 深度走查
 * 链路：start → 任务1 选对想法 → 任务2 按序点 3 个微步骤 → 任务3 选对说法 → 结算
 * 核对：选错被拒不推进、徽章计数、结算落盘、两档视口无越界。
 * 用法：node tools/walk-g12.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g12-class-duty\\index.html').replace(/\\/g, '/');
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

  // 390 完整链路
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.click('#start');
    await p.waitForTimeout(300);

    // 任务 1：竞选没选上 —— 先点一个错的，应被拒；再点对的
    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('#opts button')];
      const wrong = btns.find(x => x.dataset.g === 'false');
      wrong?.click();
    });
    await p.waitForTimeout(200);
    const stillFail = await p.evaluate(() => state.done === false);
    if (stillFail) ok('g12 任务1 选错被拒');
    else bad('g12 任务1 选错被拒', '错选竟推进了');

    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('#opts button')];
      const good = btns.find(x => x.dataset.g === 'true');
      good?.click();
    });
    await p.waitForTimeout(250);
    // done() 后 next 出现
    const nextShown1 = await p.evaluate(() => $('next').style.display !== 'none');
    if (nextShown1) ok('g12 任务1 选对解锁下一步');
    else bad('g12 任务1 选对解锁下一步');

    await p.click('#next');
    await p.waitForTimeout(300);

    // 任务 2：值日 —— 按 micros 顺序点
    for (let i = 0; i < 3; i++) {
      await p.evaluate((idx) => {
        const want = M().micros[idx].t;
        const btn = [...document.querySelectorAll('#micros button')].find(x => x.dataset.t === want);
        btn?.click();
      }, i);
      await p.waitForTimeout(150);
    }
    const dutyDone = await p.evaluate(() => state.done);
    if (dutyDone) ok('g12 任务2 三步排序完成');
    else bad('g12 任务2 三步排序完成');

    await p.click('#next');
    await p.waitForTimeout(300);

    // 任务 3：小组有人没做事 —— 先错后对
    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('#opts button')];
      const wrong = btns.find(x => x.dataset.g === 'false');
      wrong?.click();
    });
    await p.waitForTimeout(200);
    const stillFail3 = await p.evaluate(() => state.done === false);
    if (stillFail3) ok('g12 任务3 选错被拒');
    else bad('g12 任务3 选错被拒');

    await p.evaluate(() => {
      const btns = [...document.querySelectorAll('#opts button')];
      const good = btns.find(x => x.dataset.g === 'true');
      good?.click();
    });
    await p.waitForTimeout(250);
    await p.click('#next');
    await p.waitForTimeout(300);

    // 结算页
    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('班级因你更好')) ok('g12 结算标题', resultTitle.trim());
    else bad('g12 结算标题', resultTitle.trim());

    const lit = await p.evaluate(() => state.lit);
    if (lit === 3) ok('g12 徽章计数 3 枚', 'lit=' + lit);
    else bad('g12 徽章计数 3 枚', 'lit=' + lit);

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g12'); } catch (e) { return false; } });
    if (saved) ok('g12 通关埋点 eq_g12');
    else bad('g12 通关埋点 eq_g12');

    const over = await measureOverflow(p);
    if (!over.length) ok('g12 390 结算页无横向越界');
    else bad('g12 390 结算页无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('g12 全程无 JS 报错');
    else bad('g12 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-g12-390.png', fullPage: true });
  } catch (e) {
    bad('g12 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档：进第一屏量布局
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
      if (!over2.length) ok('g12 320 玩法屏无横向越界');
      else bad('g12 320 玩法屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('g12 320 无 JS 报错');
      else bad('g12 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-g12-320.png', fullPage: true });
    } catch (e) {
      bad('g12 320 窄档异常', e.message.slice(0, 80));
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
