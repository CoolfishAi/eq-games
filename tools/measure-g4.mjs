/**
 * g4 结算屏现状几何基准测量（一次性，两档视口）。
 * 自动走完流程到 s3，量各块高度、容器可见高与内容高、滚动差。
 * 用法：node tools/measure-g4.mjs
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g4-brave-steps\\index.html').replace(/\\/g, '/');

async function driveToResult(p) {
  await p.goto(URL, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#start')?.click());
  await p.waitForTimeout(250);
  // 选主题
  await p.evaluate(() => document.querySelector('#themes button')?.click());
  await p.waitForTimeout(150);
  // 选心情
  await p.evaluate(() => document.querySelector('#scale button')?.click());
  await p.waitForTimeout(150);
  // 进阶梯
  await p.evaluate(() => document.querySelector('#toSteps')?.click());
  await p.waitForTimeout(250);

  for (let i = 0; i < 16; i++) {
    const atResult = await p.evaluate(() => !!document.querySelector('#resultHost .result'));
    if (atResult) break;
    // 跳过呼吸
    const skip = await p.$('#skipBreathe');
    if (skip && await skip.isVisible().catch(() => false)) { await skip.click(); await p.waitForTimeout(200); continue; }
    // 再感觉一下 → finish
    const rm = await p.$('#remeasure');
    if (rm && await rm.isVisible().catch(() => false)) { await rm.click(); await p.waitForTimeout(300); continue; }
    // 做到下一步
    const lit = await p.evaluate(() => {
      const b = [...document.querySelectorAll('#fb button')].find(x => /我做到了/.test(x.textContent));
      if (b) { b.click(); return true; } return false;
    });
    if (!lit) {
      const sk = await p.$('#fb button:has-text("今天先到这里")');
      if (sk) { await sk.click(); await p.waitForTimeout(300); }
    }
    await p.waitForTimeout(250);
  }
}

async function measure(p) {
  return p.evaluate(() => {
    const wrap = document.querySelector('#s3 .wrap');
    const kids = [...wrap.children].map(el => ({
      cls: (el.className || el.id).toString().split(/\s+/)[0] || el.id,
      id: el.id || '',
      h: Math.round(el.getBoundingClientRect().height),
    }));
    const rh = document.querySelector('#resultHost');
    const inner = rh ? [...rh.children].flatMap(root => [...root.children].map(el => ({
      cls: (el.className || '').toString().split(/\s+/)[0],
      h: Math.round(el.getBoundingClientRect().height),
    }))) : [];
    const mascot = rh?.querySelector('.mascot');
    const btnRect = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim().slice(0, 10), top: Math.round(r.top), bottom: Math.round(r.bottom), visible: !!el.offsetParent };
    };
    return {
      vw: innerWidth, vh: innerHeight,
      wrapClientH: Math.round(wrap.clientHeight),
      wrapScrollH: Math.round(wrap.scrollHeight),
      overflow: Math.round(wrap.scrollHeight - wrap.clientHeight),
      kids, inner,
      mascotH: mascot ? Math.round(mascot.getBoundingClientRect().height) : null,
      next: btnRect('#eqNext'), retry: btnRect('#eqRetry'), again: btnRect('#again'),
    };
  });
}

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  for (const [w, h] of [[390, 844], [320, 700]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await driveToResult(p);
    const m = await measure(p);
    console.log(`\n=== ${w}×${h} ===`);
    console.log(`视口高 ${m.vh}  容器可见高 ${m.wrapClientH}  内容高 ${m.wrapScrollH}  滚动差 ${m.overflow}px`);
    console.log('结算屏顶层块:');
    m.kids.forEach(k => console.log(`  ${k.id || k.cls}  ${k.h}px`));
    console.log('resultHost 内:');
    m.inner.forEach(k => console.log(`  .${k.cls}  ${k.h}px`));
    console.log(`  庆祝猫高 ${m.mascotH}px`);
    console.log(`  eqNext=${JSON.stringify(m.next)}`);
    console.log(`  eqRetry=${JSON.stringify(m.retry)}`);
    console.log(`  again=${JSON.stringify(m.again)}`);
    await p.screenshot({ path: `D:\\CoolfishAi\\eq-games\\shots-review16\\g4-baseline-${w}.png`, fullPage: true }).catch(() => {});
    await p.close();
  }
  await b.close();
}

main().catch(e => { console.error(e); process.exit(1); });
