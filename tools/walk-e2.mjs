/**
 * e2 双赢实验室 · 三步判题专用走查。
 * 解析源码每步 best 下标 → 点对应 .obtn → nextBtn；循环到结算落盘 eq_e2。
 * 用法：node tools/walk-e2.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\e2-win-win-lab\\index.html').replace(/\\/g, '/');
const SHOT = ROOT + '\\shots-review16';

const results = [];
const ok = (n, e) => results.push({ pass: true, name: n, extra: e });
const bad = (n, e) => results.push({ pass: false, name: n, extra: e });

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(300);
    // 开场
    const start = await p.$('#start');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }

    const bests = [1,1,2, 1,1,2, 1,1,2, 1,1,2];
    for (let round = 0; round < 30; round++) {
      const end = await p.evaluate(() =>
        !!document.querySelector('.result, .endwrap, .avgbox, [onRetry], .endcat, .bignum') ||
        !!document.querySelector('#againBtn'));
      if (end) break;

      // 反馈弹层（e2 跳过反馈）
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(280); continue; }
      }

      // 答对后下一步
      const next = await p.$('#nextBtn');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(280); continue; }

      // 选项：best 顺序与源码 CONFIG.scenes[].steps[].best 对齐
      const step = bests.shift();
      const acted = await p.evaluate(i => {
        const el = document.querySelector(`#opts .obtn[data-i="${i}"]`);
        if (!el) return false;
        if (el.onclick) el.onclick();
        return true;
      }, step);
      await p.waitForTimeout(260); continue;
      break;
    }

    const endTitle = await p.evaluate(() => {
      const h = document.querySelector('.result h1, .result .lt');
      const f = document.querySelector('.formula');
      return h ? h.textContent : (f ? f.textContent : '');
    });
    if (/双赢|完成|公式|需要/.test(endTitle)) ok('e2 三步判题到结算', endTitle.trim().slice(0, 30));
    else bad('e2 三步判题到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_e2'); } catch (e) { return false; } });
    if (saved) ok('e2 通关埋点 eq_e2');
    else bad('e2 通关埋点 eq_e2');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('e2 390 结算页无横向越界');
    else bad('e2 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-e2-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('e2 主链路异常', e.message.slice(0, 80)); }
  const land = await p.evaluate(() => document.getElementById('screen').innerText.slice(0, 60)).catch(() => '');
  console.log('  落点:', land);

  if (errs.length === 0) ok('e2 全程无 JS 报错');
  else bad('e2 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
