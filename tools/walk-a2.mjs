/**
 * a2 情绪星球词汇收集 · 走查专用。
 * 封面进入 → 逐卡选 best 词（选项乱序，按文本匹配 best）→ 反馈 eqFbBtn 确认推进 → 末卡 endGame 落盘 eq_a2。
 * 用法：node tools/walk-a2.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\a2-emotion-words\\index.html').replace(/\\/g, '/');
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
    const start = await p.$('#startBtn');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }

    for (let round = 0; round < 60; round++) {
      // 结算屏：再收集一次按钮 / 大计数
      const end = await p.evaluate(() =>
        !!document.querySelector('#againBtn') || !!document.querySelector('.bigcount'));
      if (end) break;

      // 反馈弹层确认（仅 .feedback.show 存在时）
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('.feedback.show #eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(300); continue; }
      }

      // 选 best 词：按文本匹配当前卡 best
      const picked = await p.evaluate(() => {
        const best = (state.list[state.idx] || {}).best;
        const btn = [...document.querySelectorAll('#words>button')].find(x => x.innerText.trim() === best);
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (picked) { await p.waitForTimeout(500); continue; }

      await p.waitForTimeout(150);
    }

    const endTitle = await p.evaluate(() => (document.getElementById('screen') || {}).innerText?.slice(0, 30));
    if (/星球|收集|图鉴/.test(endTitle)) ok('a2 逐卡判题到结算', endTitle.trim());
    else bad('a2 逐卡判题到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_a2'); } catch (e) { return false; } });
    if (saved) ok('a2 通关埋点 eq_a2');
    else bad('a2 通关埋点 eq_a2');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('a2 390 结算页无横向越界');
    else bad('a2 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-a2-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('a2 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('a2 全程无 JS 报错');
  else bad('a2 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
