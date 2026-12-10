/**
 * b4 五格情绪漫画 · 深度走查
 * 5 格：逐格填文字（第 1 格涂鸦一笔），中途返回上一格核对文字保留，最后预览页汇总。
 * 核对：文字跨屏不丢、上一格回退保留、预览页 5 格齐全、保存落盘、两档视口。
 * 用法：node tools/walk-b4.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\b4-five-panel-comic\\index.html').replace(/\\/g, '/');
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

    const panelCount = await p.evaluate(() => CONFIG.panels.length);

    for (let i = 0; i < panelCount; i++) {
      const text = '第' + (i + 1) + '格写的内容';
      await p.fill('#txt', text);
      await p.waitForTimeout(100);

      // 第 1 格在画布上拖一笔（mousedown/mousemove/mouseup）
      if (i === 0) {
        const pad = await p.$('#pad');
        const box = await pad.boundingBox();
        await p.mouse.move(box.x + box.width * .3, box.y + box.height * .4);
        await p.mouse.down();
        await p.mouse.move(box.x + box.width * .6, box.y + box.height * .6, { steps: 5 });
        await p.mouse.up();
        await p.waitForTimeout(150);
      }

      // 第 2 格：先回上一格，核对文字保留，再回来
      if (i === 1) {
        await p.click('#prevBtn');
        await p.waitForTimeout(200);
        const backText = await p.evaluate(() => document.getElementById('txt').value);
        if (backText.includes('第1格')) ok('b4 返回上一格文字保留', backText);
        else bad('b4 返回上一格文字保留', backText);
        // 再前进到第 2 格
        await p.click('#nextBtn');
        await p.waitForTimeout(200);
      }

      await p.click('#nextBtn');
      await p.waitForTimeout(250);
    }

    // 预览页：5 格齐全，文字都在
    const pvCount = await p.evaluate(() => document.querySelectorAll('.pv').length);
    if (pvCount === panelCount) ok('b4 预览页五格齐全', 'pv=' + pvCount);
    else bad('b4 预览页五格齐全', 'pv=' + pvCount);

    const pvTexts = await p.evaluate(() =>
      [...document.querySelectorAll('.pv .tx')].map(e => e.textContent.trim()));
    const allKept = pvTexts.every((t, i) => t.includes('第' + (i + 1) + '格'));
    if (allKept) ok('b4 预览页五段文字保留', JSON.stringify(pvTexts.map(t => t.slice(0, 8))));
    else bad('b4 预览页五段文字保留', JSON.stringify(pvTexts));

    // 保存到本机 → 落盘 eq_b4
    await p.click('#saveBtn');
    await p.waitForTimeout(300);
    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_b4'); } catch (e) { return false; } });
    if (saved) ok('b4 保存落盘 eq_b4');
    else bad('b4 保存落盘 eq_b4');

    const over = await measureOverflow(p);
    if (!over.length) ok('b4 390 预览页无横向越界');
    else bad('b4 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('b4 全程无 JS 报错');
    else bad('b4 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-b4-390.png', fullPage: true });
  } catch (e) {
    bad('b4 主链路异常', e.message.slice(0, 80));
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
      if (!over2.length) ok('b4 320 绘制屏无横向越界');
      else bad('b4 320 绘制屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('b4 320 无 JS 报错');
      else bad('b4 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-b4-320.png', fullPage: true });
    } catch (e) {
      bad('b4 320 窄档异常', e.message.slice(0, 80));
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
