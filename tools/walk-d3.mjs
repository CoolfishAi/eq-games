/**
 * d3 情绪灭火器 · 走查专用。
 * 开始 → 挑前两张灭火卡 → 就选这两张 → 逐张点理由 → 熄灭动画 → 方案卡。
 * 落盘 eq_d3 在第一次出方案卡时写入。
 * 用法：node tools/walk-d3.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\d3-emotion-extinguisher\\index.html').replace(/\\/g, '/');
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

    let planSeen = false;
    for (let round = 0; round < 24; round++) {
      // 已到方案卡即视为走完一轮
      const plan = await p.$('#saveBtn');
      if (plan && await plan.isVisible().catch(() => false)) { planSeen = true; break; }

      // 理由步：点第一个 rbtn
      const rbtn = await p.$('#rs .rbtn');
      if (rbtn && await rbtn.isVisible().catch(() => false)) { await rbtn.click(); await p.waitForTimeout(280); continue; }

      // 选卡步：点前两张
      const cards = await p.$$('.cbtn:not(.on)');
      if (cards.length >= 2) {
        await cards[0].click(); await p.waitForTimeout(160);
        await cards[1].click(); await p.waitForTimeout(160);
        const cfm = await p.$('#confirmBtn:not(:disabled)');
        if (cfm) { await cfm.click(); await p.waitForTimeout(280); }
        continue;
      }
      // 熄灭动画屏：给足时间
      await p.waitForTimeout(1200);
    }

    const endTitle = await p.evaluate(() => {
      const s = document.getElementById('screen').innerText;
      return s.slice(0, 30);
    });
    if (planSeen) ok('d3 选卡理由到方案卡', endTitle.trim());
    else bad('d3 选卡理由到方案卡', endTitle.trim() || '未到');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_d3'); } catch (e) { return false; } });
    if (saved) ok('d3 通关埋点 eq_d3');
    else bad('d3 通关埋点 eq_d3');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('d3 390 无横向越界');
    else bad('d3 390 无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-d3-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('d3 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('d3 全程无 JS 报错');
  else bad('d3 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
