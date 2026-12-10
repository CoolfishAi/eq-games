/**
 * d5 情绪温度计 · 深度走查
 * 5 情境 × 三步：滑杆定温度 → 选身体信号 → 选做法（含一个 bad 做法被标记）。
 * 核对：滑杆取值与区间标签联动、信号必选后才解锁、结算平均温度、落盘、两档视口。
 * 用法：node tools/walk-d5.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\d5-emotion-thermometer\\index.html').replace(/\\/g, '/');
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
  // 第一步：滑杆拉到 8（黄区），读数值与标签联动
  await p.evaluate(() => {
    const r = document.getElementById('range');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(r, '8');
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await p.waitForTimeout(150);
  const tempRead = await p.evaluate(() => ({
    num: document.getElementById('num').textContent,
    zone: document.getElementById('zname').textContent
  }));
  if (tempRead.num === '8' && tempRead.zone === '黄区') ok('d5 情境' + sceneNo + ' 滑杆联动', JSON.stringify(tempRead));
  else bad('d5 情境' + sceneNo + ' 滑杆联动', JSON.stringify(tempRead));

  await p.click('#okBtn');
  await p.waitForTimeout(200);

  // 第二步：信号按钮未选时下一步禁用
  const nextDisabled = await p.evaluate(() => document.getElementById('nextBtn').disabled);
  if (nextDisabled) ok('d5 情境' + sceneNo + ' 信号未选时下一步禁用');
  else bad('d5 情境' + sceneNo + ' 信号未选时下一步禁用');

  await p.evaluate(() => document.querySelector('.sig')?.click());
  await p.waitForTimeout(150);
  const nextEnabled = await p.evaluate(() => !document.getElementById('nextBtn').disabled);
  if (nextEnabled) ok('d5 情境' + sceneNo + ' 选信号后解锁');
  else bad('d5 情境' + sceneNo + ' 选信号后解锁');

  await p.click('#nextBtn');
  await p.waitForTimeout(200);

  // 第三步：选一个 good 做法（非 bad）
  await p.evaluate(() => {
    const btns = [...document.querySelectorAll('.toolcard')];
    const good = btns.find((_, i) => !CONFIG.scenes[state.idx].tools[i].bad);
    good?.click();
  });
  await p.waitForTimeout(200);
  const toolNext = await p.evaluate(() => !document.getElementById('nextBtn').disabled);
  if (toolNext) ok('d5 情境' + sceneNo + ' 选做法后解锁');
  else bad('d5 情境' + sceneNo + ' 选做法后解锁');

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

  for (let s = 0; s < 5; s++) await playScene(p, s + 1);

    const avg = await p.evaluate(() => document.querySelector('.avgbox b')?.textContent || '');
    if (avg) ok('d5 结算平均温度', avg.trim() + ' 度');
    else bad('d5 结算平均温度');

    // 五条温度轨迹都在
    const track = await p.evaluate(() => document.querySelectorAll('.track span').length);
    if (track === 5) ok('d5 温度轨迹 5 条', 'track=' + track);
    else bad('d5 温度轨迹 5 条', 'track=' + track);

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_d5'); } catch (e) { return false; } });
    if (saved) ok('d5 通关埋点 eq_d5');
    else bad('d5 通关埋点 eq_d5');

    const over = await measureOverflow(p);
    if (!over.length) ok('d5 390 结算页无横向越界');
    else bad('d5 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('d5 全程无 JS 报错');
    else bad('d5 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-d5-390.png', fullPage: true });
  } catch (e) {
    bad('d5 主链路异常', e.message.slice(0, 80));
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
      if (!over2.length) ok('d5 320 温度屏无横向越界');
      else bad('d5 320 温度屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('d5 320 无 JS 报错');
      else bad('d5 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-d5-320.png', fullPage: true });
    } catch (e) {
      bad('d5 320 窄档异常', e.message.slice(0, 80));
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
