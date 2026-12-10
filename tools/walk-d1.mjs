/**
 * d1 乌龟缩壳大挑战 · 走查专用。
 * 长按跟做页，无头环境不做真实按住；走「这一关先跳过」路径：
 * skipBtn → UI.feedback 弹层 → #eqFbBtn 确认 → 跳过本关，3 关跳完 finish() 落盘 eq_d1。
 * 反馈弹层关闭后 #eqFbBtn DOM 残留，只在 .feedback.show 存在时才点。
 * 用法：node tools/walk-d1.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\d1-turtle-technique\\index.html').replace(/\\/g, '/');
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

  let finishSeen = false;
  try {
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(300);
    const start = await p.$('#start');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }

    for (let round = 0; round < 30; round++) {
      // 结算屏
      const again = await p.$('#againBtn');
      if (again && await again.isVisible().catch(() => false)) { finishSeen = true; break; }

      // 反馈弹层确认（仅在 .feedback.show 存在时）
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('.feedback.show #eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(280); continue; }
      }

      // 兜底：选办法步点第一个选项
      const obtn = await p.$('.obtn');
      if (obtn && await obtn.isVisible().catch(() => false)) { await obtn.click(); await p.waitForTimeout(260); continue; }

      // 兜底：结果步 next
      const next = await p.$('#nextBtn');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(260); continue; }

      // 跟做步：点跳过
      const skip = await p.$('#skipBtn');
      if (skip && await skip.isVisible().catch(() => false)) { await skip.click(); await p.waitForTimeout(280); continue; }

      await p.waitForTimeout(150);
    }

    const endTitle = await p.evaluate(() => (document.getElementById('screen') || {}).innerText?.slice(0, 30));
    if (finishSeen) ok('d1 跳过三关到结算', endTitle?.trim());
    else bad('d1 跳过三关到结算', endTitle?.trim() || '未到');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_d1'); } catch (e) { return false; } });
    if (saved) ok('d1 通关埋点 eq_d1');
    else bad('d1 通关埋点 eq_d1');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('d1 390 无横向越界');
    else bad('d1 390 无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-d1-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('d1 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('d1 全程无 JS 报错');
  else bad('d1 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
