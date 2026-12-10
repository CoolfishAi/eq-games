/**
 * c5 心理理论故事接龙 · 深度走查
 * 链路：5 故事 × 2 问全走到结算；每问先验选错被拒，再选对；核对进度计数与落盘。
 * 用法：node tools/walk-c5.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\c5-tom-story\\index.html').replace(/\\/g, '/');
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

async function answerCurrent(p) {
  // 先点一个错选项（非答案），应被拒且不进下一屏
  const picked = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('#opts button')];
    const cur = state.cur;
    const wrong = btns.find(b => !cur.answers.includes(+b.dataset.i));
    if (wrong) { wrong.click(); return true; }
    return false;
  });
  await p.waitForTimeout(180);
  const stillHere = await p.evaluate(() => !state.answered);
  if (picked && stillHere) ok('c5 选错被拒不推进');
  else if (!picked) ok('c5 本题仅一个选项（跳过错选分支）');
  else bad('c5 选错被拒不推进', '错选竟推进了');

  // 点对的选项
  await p.evaluate(() => {
    const btns = [...document.querySelectorAll('#opts button')];
    const cur = state.cur;
    const good = btns.find(b => cur.answers.includes(+b.dataset.i));
    good?.click();
  });
  await p.waitForTimeout(500);
}

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(400);

  // 10 问循环：answerCurrent 处理错选+对选，反馈条按钮进下一屏
  for (let i = 0; i < 10; i++) {
    await answerCurrent(p);
    // 反馈条 CTA
    await p.evaluate(() => document.getElementById('eqFbBtn')?.click());
    await p.waitForTimeout(350);
  }

    // 结算页
    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('接龙完成')) ok('c5 结算标题', resultTitle.trim());
    else bad('c5 结算标题', resultTitle.trim());

    const starText = await p.evaluate(() => document.querySelector('.score')?.innerText || '');
    if (/颗星/.test(starText)) ok('c5 星数已记录', starText.trim().replace(/\s+/g, ' '));
    else bad('c5 星数已记录', starText.trim());

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_c5'); } catch (e) { return false; } });
    if (saved) ok('c5 通关埋点 eq_c5');
    else bad('c5 通关埋点 eq_c5');

    const over = await measureOverflow(p);
    if (!over.length) ok('c5 390 结算页无横向越界');
    else bad('c5 390 结算页无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('c5 全程无 JS 报错');
    else bad('c5 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-c5-390.png', fullPage: true });
  } catch (e) {
    bad('c5 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('c5 320 首屏无横向越界');
      else bad('c5 320 首屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('c5 320 无 JS 报错');
      else bad('c5 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-c5-320.png', fullPage: true });
    } catch (e) {
      bad('c5 320 窄档异常', e.message.slice(0, 80));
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
