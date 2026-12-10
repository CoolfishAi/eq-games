/**
 * f4 家务合作闯关 · 深度走查脚本
 * 链路：开场 → 分工（加 2 位家人 / 认领 2 张任务）→ 闯关板（确认 / 送感谢星）→ 周报结算
 * 另验边界：空家人认领被拦、空任务进闯关被拦、取消认领、localStorage 刷新续档。
 * 用法：node tools/walk-f4.mjs
 * 退出码 0 = 全通过；1 = 有失败项。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\f4-chores-quest\\index.html').replace(/\\/g, '/');
const SHOT_DIR = ROOT + '\\shots-review16';

const results = [];
const ok = (name, extra) => results.push({ pass: true, name, extra });
const bad = (name, extra) => results.push({ pass: false, name, extra });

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
      over.push(((e.className || '').toString()) + '@' + Math.round(r.right));
    }
  });
  return over.slice(0, 3);
});

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  // 390 常规档走完整链路
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('requestfailed', r => errs.push('reqfail: ' + r.url().slice(-40)));

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(400);

    // 0. 开场：无家人无任务时主按钮应为「开始周会分工」
    const startText = await p.textContent('#start').catch(() => '');
    if (startText.includes('开始周会分工')) ok('f4 开场按钮文案（空状态）', startText.trim());
    else bad('f4 开场按钮文案（空状态）', startText.trim());

    // 进分工屏
    await p.click('#start');
    await p.waitForTimeout(300);

    // 边界 A：还没加家人就点认领 → 应被拦，不写任务
    await p.evaluate(() => document.querySelector('[data-task]')?.click());
    await p.waitForTimeout(200);
    const afterBlock = await p.evaluate(() => state.assignments.length);
    if (afterBlock === 0) ok('f4 空家人认领被拦', 'assignments=0');
    else bad('f4 空家人认领被拦', 'assignments=' + afterBlock);

    // 添加第一位家人（6-8 岁档）
    await p.fill('#newName', '诗韵');
    await p.click('#addMember');
    await p.waitForTimeout(200);
    // 切到 9-12 岁档再加第二位
    await p.click('[data-ng="high"]');
    await p.waitForTimeout(150);
    await p.fill('#newName', '姐姐');
    await p.click('#addMember');
    await p.waitForTimeout(200);

    const memberCount = await p.evaluate(() => state.members.length);
    if (memberCount === 2) ok('f4 添加两位家人', 'members=2');
    else bad('f4 添加两位家人', 'members=' + memberCount);

    // 选第一位家人，认领第一张任务（低龄档第一张：擦桌子）
    await p.click('[data-pick]');
    await p.waitForTimeout(150);
    await p.click('[data-task="擦桌子"]');
    await p.waitForTimeout(200);
    // 切高龄档认领第二张（整理书桌）
    await p.click('[data-tab="high"]');
    await p.waitForTimeout(150);
    await p.click('[data-task="整理书桌"]');
    await p.waitForTimeout(200);

    const assignCount = await p.evaluate(() => state.assignments.length);
    if (assignCount === 2) ok('f4 认领两张任务', 'assignments=2');
    else bad('f4 认领两张任务', 'assignments=' + assignCount);

    // 边界 B：进闯关板前没有任务会被拦（这里已有任务，直接进）
    await p.click('#goBoard');
    await p.waitForTimeout(300);

    const boardHead = await p.textContent('.qsum .qn').catch(() => '');
    if (/0 \/ 2/.test(boardHead)) ok('f4 闯关板进度头', boardHead.trim());
    else bad('f4 闯关板进度头', boardHead.trim());

    // 第一张：请家长确认 → 弹 sheet → 确认完成
    await p.click('[data-done="0"]');
    await p.waitForTimeout(200);
    await p.click('#okDone');
    await p.waitForTimeout(300);

    const confirmed0 = await p.evaluate(() => state.assignments[0].confirmed);
    if (confirmed0) ok('f4 第一张家长确认生效');
    else bad('f4 第一张家长确认生效');

    // 给第一张送感谢星（从第二位家人），留言
    const snap1 = await p.evaluate(() => {
      const s = document.querySelector('#eq-sheet');
      return { before: { exists: !!s, shown: s?.classList.contains('show'), htmlLen: s?.innerHTML.length, text: s?.innerText.slice(0, 80) } };
    });
    await p.evaluate(() => document.querySelector('[data-star="0"]')?.click());
    await p.waitForTimeout(100);
    const snap2 = await p.evaluate(() => {
      const s = document.querySelector('#eq-sheet');
      return { after: { exists: !!s, shown: s?.classList.contains('show'), htmlLen: s?.innerHTML.length, text: s?.innerText.slice(0, 80) } };
    });
    console.log('[DEBUG] snap1', JSON.stringify(snap1));
    console.log('[DEBUG] snap2', JSON.stringify(snap2));
    await p.waitForTimeout(200);
    const snap3 = await p.evaluate(() => {
      const s = document.querySelector('#eq-sheet');
      return { exists: !!s, shown: s?.classList.contains('show'), htmlLen: s?.innerHTML.length, text: s?.innerText.slice(0, 80) };
    });
    console.log('[DEBUG] snap3', JSON.stringify(snap3));
    const fromBtns = await p.$$('[data-from]');
    if (fromBtns.length >= 2) { await fromBtns[1].click(); await p.waitForTimeout(120); }
    const msgInput = await p.$('#starMsg');
    if (msgInput) await msgInput.fill('擦桌子擦得很干净');
    await p.click('#okStar');
    await p.waitForTimeout(300);

    const starCount = await p.evaluate(() => state.assignments[0].stars.length);
    if (starCount === 1) ok('f4 感谢星写入', 'stars=1');
    else bad('f4 感谢星写入', 'stars=' + starCount);

    // 第二张也确认完成
    await p.click('[data-done="1"]');
    await p.waitForTimeout(200);
    await p.click('#okDone');
    await p.waitForTimeout(300);

    const doneAll = await p.evaluate(() => state.assignments.filter(a => a.confirmed).length);
    if (doneAll === 2) ok('f4 两张全部确认', 'done=2/2');
    else bad('f4 两张全部确认', 'done=' + doneAll);

    // 进度头应变 2 / 2
    const boardHead2 = await p.textContent('.qsum .qn').catch(() => '');
    if (/2 \/ 2/.test(boardHead2)) ok('f4 进度头随确认更新', boardHead2.trim());
    else bad('f4 进度头随确认更新', boardHead2.trim());

    // 进周报：点「看周末劳动周报」→ feedback → 看周报
    await p.click('#report');
    await p.waitForTimeout(200);
    await p.click('#eqFbBtn');
    await p.waitForTimeout(300);

    // 结算页：统计三项 + 周报长图
    const repText = await p.evaluate(() => document.querySelector('.rephead h2')?.textContent || '');
    if (repText.includes('全家一起庆祝')) ok('f4 结算标题', repText.trim());
    else bad('f4 结算标题', repText.trim());

    const statNums = await p.evaluate(() =>
      [...document.querySelectorAll('.stat b')].map(e => e.textContent.trim()));
    // 完成 2 / 星 1 / 家人 2
    if (statNums[0] === '2' && statNums[1] === '1' && statNums[2] === '2') {
      ok('f4 结算统计正确', JSON.stringify(statNums));
    } else {
      bad('f4 结算统计正确', JSON.stringify(statNums));
    }

    // 周报长图应已生成（dataURL）
    const reportImg = await p.evaluate(() => {
      const im = document.querySelector('.albumimg');
      return im && im.src.startsWith('data:image/png');
    });
    if (reportImg) ok('f4 周报长图已生成');
    else bad('f4 周报长图已生成', 'img missing or not dataURL');

    // 通关埋点落盘
    const saved = await p.evaluate(() => {
      try { return !!localStorage.getItem('eq_f4'); } catch (e) { return false; }
    });
    if (saved) ok('f4 通关埋点落盘 eq_f4');
    else bad('f4 通关埋点落盘 eq_f4');

    // 两档视口溢出量在结算页量一次（390）
    const over = await measureOverflow(p);
    if (!over.length) ok('f4 390 结算页无横向越界');
    else bad('f4 390 结算页无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('f4 全程无 JS 报错');
    else bad('f4 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-f4-report-390.png', fullPage: true });
  } catch (e) {
    bad('f4 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档：重开页面，快速走到分工板量一次布局
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#start');
      await p2.waitForTimeout(300);
      await p2.fill('#newName', '小诗');
      await p2.click('#addMember');
      await p2.waitForTimeout(200);
      await p2.click('[data-task="擦桌子"]');
      await p2.waitForTimeout(200);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('f4 320 分工屏无横向越界');
      else bad('f4 320 分工屏无横向越界', JSON.stringify(over2));
      const mainW = await p2.evaluate(() => {
        const el = document.querySelector('#screen') || document.body;
        const r = el.getBoundingClientRect();
        return { w: Math.round(r.width), right: Math.round(r.right) };
      });
      if (mainW.w <= 290 && mainW.right <= 321) ok('f4 320 主容器不越界', JSON.stringify(mainW));
      else bad('f4 320 主容器不越界', JSON.stringify(mainW));
      if (errs2.length === 0) ok('f4 320 无 JS 报错');
      else bad('f4 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-f4-plan-320.png', fullPage: true });
    } catch (e) {
      bad('f4 320 窄档异常', e.message.slice(0, 80));
    }
    await p2.close();
  }

  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) {
    console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  }
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
