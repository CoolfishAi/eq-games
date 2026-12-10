/**
 * b2 情绪天气 · 走查专用。
 * 选一个天气符号 → 完成今天的播报 → 完成 → 结算落盘 eq_b2。
 * 用法：node tools/walk-b2.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\b2-emotion-weather\\index.html').replace(/\\/g, '/');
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

    // 选第一个符号
    const sym = await p.$('#syms .sym');
    if (sym) await sym.click();
    await p.waitForTimeout(260);
    // 完成播报
    const done = await p.$('#done');
    if (done && await done.isVisible().catch(() => false)) { await done.click(); await p.waitForTimeout(300); }
    // 结算
    const fin = await p.$('#fin');
    if (fin && await fin.isVisible().catch(() => false)) { await fin.click(); await p.waitForTimeout(300); }

    const endTitle = await p.evaluate(() => document.querySelector('.result h1, .result .lt')?.textContent || '');
    if (/播报|完成/.test(endTitle)) ok('b2 选符号到结算', endTitle.trim());
    else bad('b2 选符号到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_b2'); } catch (e) { return false; } });
    if (saved) ok('b2 通关埋点 eq_b2');
    else bad('b2 通关埋点 eq_b2');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('b2 390 结算页无横向越界');
    else bad('b2 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-b2-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('b2 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('b2 全程无 JS 报错');
  else bad('b2 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
