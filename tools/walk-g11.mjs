/**
 * g11 隔代的爱 · 判题专用走查。
 * start → peek 看心里话 → 按 parts 顺序点三句 → next，5 情境到结算落盘 eq_g11。
 * 用法：node tools/walk-g11.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g11-grandparent-love\\index.html').replace(/\\/g, '/');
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

    const src = fs.readFileSync(ROOT + '\\games\\src\\g11-grandparent-love\\index.html', 'utf8');
    const allParts = [...src.matchAll(/parts:\[([^\]]+)\]/g)].map(m =>
      m[1].match(/'[^']+'/g).map(s => s.replace(/'/g, '')));

    for (let round = 0; round < 40; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#resultHost .result, [onRetry]'));
      if (end) break;

      const snap = await p.evaluate(() => ({
        peek: !!(document.getElementById('peek')||{}).offsetParent,
        slot: [...document.querySelectorAll('#pslot span')].map(s=>s.textContent),
        pool: [...document.querySelectorAll('#ppool button')].map(b=>b.dataset.p),
        next: !!(document.getElementById('next')||{}).offsetParent
      }));
      console.log('  round', round, JSON.stringify(snap));

      // peek 心里话
      const peekOn = snap.peek;
      if (peekOn) { await p.evaluate(() => { const e = document.getElementById('peek'); if (e) e.click(); }); await p.waitForTimeout(260); continue; }

      // 拼句完成 → 点 next 进下一情境
      if (snap.next) { await p.evaluate(() => document.getElementById('next').click()); await p.waitForTimeout(280); continue; }

      // 拼句：按当前情境 parts 顺序点
      const idx = await p.evaluate(() => { const c = document.getElementById('count'); return c ? parseInt(c.textContent) - 1 : 0; });
      const parts = allParts[idx] || [];
      for (const w of parts) {
        await p.evaluate(phrase => {
          const btns = [...document.querySelectorAll('#ppool button')];
          const el = btns.find(b => b.dataset.p === phrase);
          if (el) el.click();
        }, w);
        await p.waitForTimeout(160);
      }
      continue;
    }

    // 下一情境：点 next 进入下一个
    for (let round = 0; round < 20; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#resultHost .result, [onRetry]'));
      if (end) break;
      const nextOn = await p.evaluate(() => { const e = document.getElementById('next'); return e && e.offsetParent !== null; });
      if (nextOn) { await p.evaluate(() => document.getElementById('next').click()); await p.waitForTimeout(280); }
    }

    const endTitle = await p.evaluate(() => document.querySelector('#resultHost h1, .result h1')?.textContent || '');
    if (/长大|爱|完成/.test(endTitle)) ok('g11 拼句到结算', endTitle.trim());
    else bad('g11 拼句到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g11'); } catch (e) { return false; } });
    if (saved) ok('g11 通关埋点 eq_g11');
    else bad('g11 通关埋点 eq_g11');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('g11 390 结算页无横向越界');
    else bad('g11 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-g11-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('g11 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('g11 全程无 JS 报错');
  else bad('g11 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
