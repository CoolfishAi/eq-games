/**
 * c1 换位眼镜 · 深度走查
 * 选 1 档 → 每个场景：切换视角卡片 → 候选句填入 → 提交 → 反馈页复述所选内容。
 * 核对：视角切换生效、填入内容不丢、反馈页显示、全场景到结算。
 * 用法：node tools/walk-c1.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\c1-perspective\\index.html').replace(/\\/g, '/');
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
  // 先在视角 a 点候选句填一句
  const candA = await p.evaluate(() => {
    const b = document.querySelector('.poolb');
    if (!b) return null;
    b.click();
    return b.textContent.trim();
  });
  await p.waitForTimeout(150);

  // 切换到视角 b 卡片
  await p.evaluate(() => document.querySelector('.gcard[data-card="b"] .ghead')?.click());
  await p.waitForTimeout(120);
  const activeAfter = await p.evaluate(() =>
    document.querySelector('.gcard.on')?.dataset.card);
  if (activeAfter === 'b') ok('c1 场景' + sceneNo + ' 视角切换到 b');
  else bad('c1 场景' + sceneNo + ' 视角切换到 b', activeAfter);

  // b 视角再填一句
  const candB = await p.evaluate(() => {
    const b = document.querySelector('.poolb');
    if (!b) return null;
    b.click();
    return b.textContent.trim();
  });
  await p.waitForTimeout(150);

  // 提交
  await p.click('#submit');
  await p.waitForTimeout(300);

  // 反馈页：两条填入内容应出现
  const recap = await p.evaluate(() => document.querySelector('.revhead')?.parentElement.innerText || '');
  if (candA && recap.includes(candA.slice(0, 6))) ok('c1 场景' + sceneNo + ' a 视角内容保留');
  else bad('c1 场景' + sceneNo + ' a 视角内容保留', candA);
  if (candB && recap.includes(candB.slice(0, 6))) ok('c1 场景' + sceneNo + ' b 视角内容保留');
  else bad('c1 场景' + sceneNo + ' b 视角内容保留', candB);

  await p.click('#next');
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
    // 默认已选 1 档，直接开始
    await p.click('#go');
    await p.waitForTimeout(300);

    const sceneCount = await p.evaluate(() => state.list.length);
    for (let s = 0; s < sceneCount; s++) await playScene(p, s + 1);

    const resultTitle = await p.evaluate(() => document.querySelector('.result h1')?.textContent || '');
    if (resultTitle.includes('换位眼镜戴好了')) ok('c1 结算标题', resultTitle.trim());
    else bad('c1 结算标题', resultTitle.trim());

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_c1'); } catch (e) { return false; } });
    if (saved) ok('c1 通关埋点 eq_c1');
    else bad('c1 通关埋点 eq_c1');

    const over = await measureOverflow(p);
    if (!over.length) ok('c1 390 结算页无横向越界');
    else bad('c1 390 无横向越界', JSON.stringify(over));

    if (errs.length === 0) ok('c1 全程无 JS 报错');
    else bad('c1 全程无 JS 报错', errs.slice(0, 3).join(' | '));

    await p.screenshot({ path: SHOT_DIR + '\\walk-c1-390.png', fullPage: true });
  } catch (e) {
    bad('c1 主链路异常', e.message.slice(0, 80));
  }

  // 320 窄档
  {
    const p2 = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    try {
      await p2.goto(URL, { waitUntil: 'load' });
      await p2.waitForTimeout(300);
      await p2.click('#go');
      await p2.waitForTimeout(300);
      const over2 = await measureOverflow(p2);
      if (!over2.length) ok('c1 320 玩法屏无横向越界');
      else bad('c1 320 玩法屏无横向越界', JSON.stringify(over2));
      if (errs2.length === 0) ok('c1 320 无 JS 报错');
      else bad('c1 320 无 JS 报错', errs2.slice(0, 2).join(' | '));
      await p2.screenshot({ path: SHOT_DIR + '\\walk-c1-320.png', fullPage: true });
    } catch (e) {
      bad('c1 320 窄档异常', e.message.slice(0, 80));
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
