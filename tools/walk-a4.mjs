/**
 * a4 身体信号侦探 · 深度走查
 * 6 情境：点前 2 个热点 → 错选一个被拒 → 选对心情 → 下一情境，到结算。
 * 核对：热点坐标在两档视口可点、对错判定正确、落盘、无越界。
 * 用法：node tools/walk-a4.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\a4-body-signals\\index.html').replace(/\\/g, '/');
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

async function playScene(p, sceneNo) {
  // 点前两个热点
  await p.evaluate(() => {
    document.querySelector('.hot[data-i="0"]')?.click();
  });
  await p.waitForTimeout(150);
  await p.evaluate(() => {
    document.querySelector('.hot[data-i="1"]')?.click();
  });
  await p.waitForTimeout(200);

  // 心情选项出现后，先点一个错的（非答案、非不确定）
  const wrong = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('.mbtn[data-i]')];
    const cur = state.cur;
    const w = btns.find(b => { const i = +b.dataset.i; return i >= 0 && !cur.answers.includes(cur.words[i]); });
    if (w) { w.click(); return true; }
    return false;
  });
  await p.waitForTimeout(180);
  if (wrong) {
    const stillOpen = await p.evaluate(() => !state.answered);
    if (stillOpen) ok('a4 情境' + sceneNo + ' 选错被拒');
    else bad('a4 情境' + sceneNo + ' 选错被拒', '错选竟推进');
  }

  // 选对
  await p.evaluate(() => {
    const btns = [...document.querySelectorAll('.mbtn[data-i]')];
    const cur = state.cur;
    const g = btns.find(b => { const i = +b.dataset.i; return i >= 0 && cur.answers.includes(cur.words[i]); });
    g?.click();
  });
  await p.waitForTimeout(250);

  const nextShown = await p.evaluate(() => !!document.getElementById('nextBtn'));
  if (nextShown) ok('a4 情境' + sceneNo + ' 选对解锁下一步');
  else bad('a4 情境' + sceneNo + ' 选对解锁下一步');

  await p.evaluate(() => document.getElementById('nextBtn')?.click());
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

  for (let s = 0; s < 6; s++) await playScene(p, s + 1);

    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('侦探任务完成')) ok('a4 结算标题', resultTitle.trim());
    else bad('a4 结算标题', resultTitle.trim());

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_a4'); } catch (e) { return false; } });
    if (saved) ok('a4 通关埋点 eq_a4');
    else bad('a4 通关埋点 eq_a4');

    const over = await measureOverflow(p);
    if (!over.length) ok('a4 390 结算页无横向越界');
    else bad('a4 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('a4 全程无 JS 报错');
    else bad('a4 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-a4-390.png', fullPage: true });
  } catch (e) {
    bad('a4 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档：点前两个热点量布局
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#start');
      await p2.waitForTimeout(300);
      await p2.evaluate(() => { document.querySelector('.hot[data-i="0"]')?.click(); });
      await p2.waitForTimeout(150);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('a4 320 玩法屏无横向越界');
      else bad('a4 320 玩法屏无横向越界', JSON.stringify(over2));
      // 热点在窄档仍落在舞台内
      const hotOk = await p2.evaluate(() => {
        const st = document.getElementById('stage').getBoundingClientRect();
        const h = document.querySelector('.hot[data-i="1"]')?.getBoundingClientRect();
        return h && h.left >= st.left - 2 && h.right <= st.right + 2;
      });
      if (hotOk) ok('a4 320 热点落在舞台内');
      else bad('a4 320 热点落在舞台内');
      if (errs2.length === 0) ok('a4 320 无 JS 报错');
      else bad('a4 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-a4-320.png', fullPage: true });
    } catch (e) {
      bad('a4 320 窄档异常', e.message.slice(0, 80));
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
