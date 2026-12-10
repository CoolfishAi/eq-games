/**
 * e3 道歉四步闯关 · 判题专用走查。
 * 每步：点 best 选项 → 点 okBtn 确认 → 反馈 eqFbBtn 进下一步，直到结算落盘 eq_e3。
 * best 下标顺序与源码 CONFIG.scenes[].steps[].best 对齐。
 * 用法：node tools/walk-e3.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\e3-apology-steps\\index.html').replace(/\\/g, '/');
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

    const bests = [1,0,0,0, 1,2,0,1, 2,0,0,0];
    for (let round = 0; round < 40; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#againBtn, .letter, .result'));
      if (end) break;

      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(280); continue; }
      }

      // 已选中未确认 → 点 okBtn
      const okBtn = await p.$('#okBtn:not(:disabled)');
      if (okBtn && await okBtn.isVisible().catch(() => false)) { await okBtn.click(); await p.waitForTimeout(280); continue; }

      // 点 best 选项
      const step = bests.shift();
      await p.evaluate(i => { const el = document.querySelector(`#optbox .obtn[data-i="${i}"]`); el && el.onclick && el.onclick(); }, step);
      await p.waitForTimeout(260);
    }

    const endTitle = await p.evaluate(() => {
      const h = document.querySelector('.letter .lh, .result h1');
      return h ? h.textContent : document.getElementById('screen').innerText.slice(0, 30);
    });
    if (/道歉卡|完成|星/.test(endTitle)) ok('e3 判题到结算', endTitle.trim().slice(0, 30));
    else bad('e3 判题到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_e3'); } catch (e) { return false; } });
    if (saved) ok('e3 通关埋点 eq_e3');
    else bad('e3 通关埋点 eq_e3');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('e3 390 结算页无横向越界');
    else bad('e3 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-e3-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('e3 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('e3 全程无 JS 报错');
  else bad('e3 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
