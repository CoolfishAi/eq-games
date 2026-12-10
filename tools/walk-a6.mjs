/**
 * a6 情绪魔法镜 · 走查专用。
 * 不用摄像头直接玩 → 每轮点「做到啦」→ 下一个表情，8 轮到结算落盘 eq_a6。
 * 用法：node tools/walk-a6.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\a6-emotion-mirror\\index.html').replace(/\\/g, '/');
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

    for (let round = 0; round < 16; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#againBtn, .bigstar, .result'));
      if (end) break;
      const next = await p.$('#nextBtn');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(260); continue; }
      const like = await p.$('.chk[data-v="like"]');
      if (like && await like.isVisible().catch(() => false)) { await like.click(); await p.waitForTimeout(240); continue; }
      break;
    }

    const endTitle = await p.evaluate(() => document.querySelector('.result h1, .bigstar')?.textContent || '');
    if (/完成|星/.test(endTitle)) ok('a6 自评到结算', endTitle.trim().slice(0, 30));
    else bad('a6 自评到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_a6'); } catch (e) { return false; } });
    if (saved) ok('a6 通关埋点 eq_a6');
    else bad('a6 通关埋点 eq_a6');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('a6 390 结算页无横向越界');
    else bad('a6 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-a6-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('a6 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('a6 全程无 JS 报错');
  else bad('a6 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
