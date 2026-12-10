/**
 * g17 输得起训练营 · 第三关「一小局比赛」补走查。
 * 前两关由既有回归覆盖；本脚本：自动过前两关 → 第三关点对 happy ×3 通关 → 结算落盘 eq_g17。
 * 用法：node tools/walk-g17.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g17-good-sport\\index.html').replace(/\\/g, '/');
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
    if (start) { await start.click(); await p.waitForTimeout(300); }

    // 第一关：拍手达标 → 点「这一关到这里」
    for (let i = 0; i < 12; i++) {
      const clap = await p.$('#clapBtn');
      if (clap && await clap.isVisible().catch(() => false)) { await clap.click(); await p.waitForTimeout(150); }
      const done = await p.$('#clapDone');
      if (done && await done.isVisible().catch(() => false)) { await done.click(); await p.waitForTimeout(300); break; }
    }

    // 第二关：反复掷骰直到 luckEnd 出「下一关」
    for (let i = 0; i < 12; i++) {
      const next = await p.$('button:has-text("下一关")');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(300); break; }
      const roll = await p.$('#roll');
      if (roll && await roll.isVisible().catch(() => false)) { await roll.click(); await p.waitForTimeout(550); }
    }

    // 第三关：点对 happy ×3
    for (let k = 0; k < 3; k++) {
      const t = await p.$('#skillArea button[data-f="happy"]');
      if (t) await t.click();
      await p.waitForTimeout(250);
    }
    // skillEnd(true) → 「看看结果」
    const see = await p.$('button:has-text("看看结果")');
    if (see && await see.isVisible().catch(() => false)) { await see.click(); await p.waitForTimeout(400); }

    const endTitle = await p.evaluate(() => document.querySelector('.result h1, #resultHost h1')?.textContent || '');
    if (/输得起/.test(endTitle)) ok('g17 第三关赢路到结算', endTitle.trim());
    else bad('g17 第三关赢路到结算', endTitle.trim());

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g17'); } catch (e) { return false; } });
    if (saved) ok('g17 通关埋点 eq_g17');
    else bad('g17 通关埋点 eq_g17');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('g17 390 结算页无横向越界');
    else bad('g17 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-g17-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('g17 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('g17 全程无 JS 报错');
  else bad('g17 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
