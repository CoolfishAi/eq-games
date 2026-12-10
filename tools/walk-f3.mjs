/**
 * f3 长辈记忆卡 · 走查专用。
 * 开始 → 第 1 卡填答案记下 → 其余 8 卡跳过 → 收藏馆选已填卡 → 做卡 → 写赠言 → 感谢卡 → 再做一张落盘 eq_f3。
 * 落盘 eq_f3 在感谢卡「再做一张」按钮点击时写入。
 * 用法：node tools/walk-f3.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\f3-grandparent-memory\\index.html').replace(/\\/g, '/');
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

  let giftSeen = false;
  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(300);
    const start = await p.$('#start');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }

    for (let round = 0; round < 40; round++) {
      // 感谢卡：点「再做一张」落盘
      const again = await p.$('#againBtn');
      if (again && await again.isVisible().catch(() => false)) { giftSeen = true; await again.click(); await p.waitForTimeout(260); break; }

      // 写赠言：填 msg → 做成卡片
      const okBtn = await p.$('#okBtn');
      if (okBtn && await okBtn.isVisible().catch(() => false)) {
        await p.evaluate(() => { const t = document.getElementById('msg'); if (t) t.value = '谢谢您把这些讲给我听。'; });
        await okBtn.click(); await p.waitForTimeout(300); continue;
      }

      // 收藏馆：选第一张已填卡 → 做一张感谢卡
      const makeBtn = await p.$('#makeBtn');
      if (makeBtn && await makeBtn.isVisible().catch(() => false)) {
        const filled = await p.$('.cell:not(.empty)');
        if (filled) { await filled.click(); await p.waitForTimeout(160); }
        await makeBtn.click(); await p.waitForTimeout(280); continue;
      }

      // 问题卡：第 1 卡填答案记下，其余跳过
      const saveBtn = await p.$('#saveBtn');
      if (saveBtn && await saveBtn.isVisible().catch(() => false)) {
        const ans = await p.$('#ans');
        const v = ans ? await ans.inputValue().catch(() => '') : '';
        if (!v) { await p.evaluate(() => { const t = document.getElementById('ans'); if (t) t.value = '青瓦屋顶'; }); }
        await saveBtn.click(); await p.waitForTimeout(240); continue;
      }
      const skip = await p.$('#skipBtn');
      if (skip && await skip.isVisible().catch(() => false)) { await skip.click(); await p.waitForTimeout(240); continue; }

      await p.waitForTimeout(150);
    }

    const endTitle = await p.evaluate(() => (document.getElementById('screen') || {}).innerText?.slice(0, 30));
    if (giftSeen) ok('f3 记忆卡到感谢卡', endTitle?.trim());
    else bad('f3 记忆卡到感谢卡', endTitle?.trim() || '未到');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_f3'); } catch (e) { return false; } });
    if (saved) ok('f3 通关埋点 eq_f3');
    else bad('f3 通关埋点 eq_f3');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('f3 390 无横向越界');
    else bad('f3 390 无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-f3-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('f3 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('f3 全程无 JS 报错');
  else bad('f3 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
