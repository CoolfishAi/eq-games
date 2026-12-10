/**
 * a5 情境猜心机 · 两步判题专用走查。
 * 每卡：先点 answers 命中的心情词 → 证据步点「先跳过，直接看答案」→ 反馈 eqFbBtn 进下一卡，直到结算落盘 eq_a5。
 * 用法：node tools/walk-a5.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\a5-situation-guess\\index.html').replace(/\\/g, '/');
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

    // 答案表：从源码 CONFIG.cards 解析 answers 数组
    const src = fs.readFileSync(ROOT + '\\games\\src\\a5-situation-guess\\index.html', 'utf8');
    const ansMap = [...src.matchAll(/answers:\[([^\]]+)\]/g)].map(m =>
      m[1].match(/'([^']+)'/g).map(s => s.replace(/'/g, '')));

    for (let round = 0; round < 60; round++) {
      const end = await p.evaluate(() =>
        !!document.querySelector('.result, .endwrap, .avgbox, [onRetry], .endcat, .bignum'));
      if (end) break;

      // 反馈弹层确认
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(280); continue; }
      }

      // 证据步：直接跳过
      const skip = await p.$('#skipBtn');
      if (skip && await skip.isVisible().catch(() => false)) { await skip.click(); await p.waitForTimeout(260); continue; }

      // 心情步：从选项里找当前卡 answers 命中项。页面 window.__telemetry 不含答案；直接读按钮文案，
      // 用源码 CONFIG 答案表匹配。
      const picked = await p.evaluate(() => {
        const btns = [...document.querySelectorAll('#opts .opt')];
        return btns.map(el => ({ i: +el.dataset.i, t: el.innerText.trim(), on: el.classList.contains('on') }));
      });
      if (picked.length) {
        const idx = await p.evaluate(() => { const m = (document.getElementById('cnt')||{}).textContent||''; const n = parseInt(m); return isNaN(n)?0:n-1; });
        const ans = ansMap[idx] || [];
        const target = picked.find(x => ans.includes(x.t)) || picked.find(x => !x.on);
        if (target) { await p.click(`#opts .opt[data-i="${target.i}"]`).catch(() => {}); await p.waitForTimeout(260); continue; }
      }
      break;
    }

    const endTitle = await p.evaluate(() => document.querySelector('.result h1, .result .lt')?.textContent || '');
    if (/猜心|完成/.test(endTitle)) ok('a5 两步判题到结算', endTitle.trim());
    else bad('a5 两步判题到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_a5'); } catch (e) { return false; } });
    if (saved) ok('a5 通关埋点 eq_a5');
    else bad('a5 通关埋点 eq_a5');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('a5 390 结算页无横向越界');
    else bad('a5 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-a5-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('a5 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('a5 全程无 JS 报错');
  else bad('a5 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
