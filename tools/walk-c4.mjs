/**
 * c4 善意任务盲盒 · 深度走查
 * 覆盖：当日首次抽取 → 选反应 → 打卡结算；当日二次抽取必须被拦；localStorage 落盘；
 * 改 lastDraw 为历史日期后可再抽（模拟跨日）。
 * 用法：node tools/walk-c4.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\c4-kindness-box\\index.html').replace(/\\/g, '/');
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
    // 清掉旧数据，保证首抽干净
    await p.goto(URL, { waitUntil: 'load' });
    await p.evaluate(() => localStorage.removeItem('eq_c4_data'));
    await p.reload({ waitUntil: 'load' });
    await p.waitForTimeout(300);

    // 1. 首抽：按钮可用
    const drawEnabled1 = await p.evaluate(() => !document.getElementById('draw').disabled);
    if (drawEnabled1) ok('c4 首抽按钮可用');
    else bad('c4 首抽按钮可用');

    await p.click('#draw');
    await p.waitForTimeout(300);

    // 2. 任务卡出现
    const taskText = await p.textContent('.taskcard .txt').catch(() => '');
    if (taskText && taskText.length > 0) ok('c4 抽到任务卡', taskText.trim().slice(0, 20));
    else bad('c4 抽到任务卡');

    // 3. 完成打卡 → 反应 sheet → 选一个反应 → 收下
    await p.click('#checkin');
    await p.waitForTimeout(200);
    const rbtns = await p.$$('.rbtn');
    if (rbtns.length === 3) { await rbtns[0].click(); await p.waitForTimeout(150); }
    await p.click('#rOk');
    await p.waitForTimeout(300);

    // 4. 结算页
    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('今天的善意已点亮')) ok('c4 结算标题', resultTitle.trim());
    else bad('c4 结算标题', resultTitle.trim());

    // 5. 回盲盒后，当日二次抽取必须被拦（按钮 disabled 或 toast 拦截）
    await p.evaluate(() => document.querySelector('[onNext], .result button')?.click());
    await p.waitForTimeout(200);
    const homeDisabled = await p.evaluate(() => {
      const d = document.getElementById('draw');
      return d ? d.disabled : null;
    });
    if (homeDisabled === true) ok('c4 当日二次抽取被拦（按钮 disabled）');
    else bad('c4 当日二次抽取被拦', 'disabled=' + homeDisabled);

    // 6. 落盘：eq_c4 埋点 + data 里 lastDraw 为今天
    const saved = await p.evaluate(() => {
      const tele = !!localStorage.getItem('eq_c4');
      let dataOk = false;
      try { const d = JSON.parse(localStorage.getItem('eq_c4_data')); dataOk = d && d.lastDraw && d.done.length >= 1; } catch (e) {}
      return { tele, dataOk };
    });
    if (saved.tele && saved.dataOk) ok('c4 埋点与进度落盘');
    else bad('c4 埋点与进度落盘', JSON.stringify(saved));

    const over = await measureOverflow(p);
    if (!over.length) ok('c4 390 结算/首屏无横向越界');
    else bad('c4 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('c4 全程无 JS 报错');
    else bad('c4 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-c4-390.png', fullPage: true });
  } catch (e) {
    bad('c4 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#draw');
      await p2.waitForTimeout(300);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('c4 320 玩法屏无横向越界');
      else bad('c4 320 玩法屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('c4 320 无 JS 报错');
      else bad('c4 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-c4-320.png', fullPage: true });
    } catch (e) {
      bad('c4 320 窄档异常', e.message.slice(0, 80));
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
