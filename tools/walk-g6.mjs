/**
 * g6 手足嫉妒变形记 · 判题专用走查。
 * start → 选心情（无对错）→ 反馈继续 → 按 STEPS 顺序点排序卡 → 选双赢办法 → next，6 情境到结算落盘 eq_g6。
 * STEPS 顺序从源码解析。用法：node tools/walk-g6.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g6-sibling-feelings\\index.html').replace(/\\/g, '/');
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
    const start = await p.$('#start');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }

    const src = fs.readFileSync(ROOT + '\\games\\src\\g6-sibling-feelings\\index.html', 'utf8');
    const stepsOrder = (src.match(/STEPS\s*=\s*\[([^\]]+)\]/) || [])[1]
      .match(/'[^']+'/g).map(s => s.replace(/'/g, ''));
    console.log('  stepsOrder=', JSON.stringify(stepsOrder));

    for (let round = 0; round < 40; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#resultHost .result, [onRetry]'));
      if (end) break;

      const snap = await p.evaluate(() => ({
        feel: document.getElementById('feels').style.display !== 'none',
        steps: document.getElementById('steps').style.display !== 'none',
        wins: document.getElementById('wins').style.display !== 'none',
        next: !!(document.getElementById('next')||{}).offsetParent
      }));
      console.log('  round', round, JSON.stringify(snap));

      // 反馈弹层确认
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(280); continue; }
      }

      // 第三步：选双赢办法
      const win = await p.$('#wins button:not(:disabled)');
      if (win && await win.isVisible().catch(() => false)) { await win.click(); await p.waitForTimeout(240); continue; }

      // 第二步：按顺序点排序卡
      const stepBtns = await p.$$('#steps button:not(.on)');
      if (stepBtns.length) {
        for (const t of stepsOrder) {
          const el = await p.$(`#steps button[data-t="${t}"]`);
          if (el) await el.click();
          await p.waitForTimeout(150);
        }
        continue;
      }

      // 下一情境：点 next
      if (snap.next) { await p.evaluate(() => document.getElementById('next').click()); await p.waitForTimeout(280); continue; }

      // 第一步：选心情（无对错，点第一个）
      const feel = await p.$('#feels button');
      if (feel && await feel.isVisible().catch(() => false)) { await feel.click(); await p.waitForTimeout(260); continue; }

      // 下一情境
      const next = await p.$('#next');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(280); continue; }
      break;
    }

    const endTitle = await p.evaluate(() => document.querySelector('#resultHost h1, .result h1')?.textContent || '');
    if (/甜甜|完成|嫉妒/.test(endTitle)) ok('g6 排序到结算', endTitle.trim());
    else bad('g6 排序到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g6'); } catch (e) { return false; } });
    if (saved) ok('g6 通关埋点 eq_g6');
    else bad('g6 通关埋点 eq_g6');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('g6 390 结算页无横向越界');
    else bad('g6 390 无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-g6-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('g6 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('g6 全程无 JS 报错');
  else bad('g6 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
