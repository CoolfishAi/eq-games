/**
 * g15 身体的小主人 · 走查专用。
 * start → s1 四条守则逐题判题（选对 ok 选项解锁 next）→ 四条过完进 s2 信任名单（可留空）
 * → makeCard 生成守则卡 + mountResult 结算，落盘 eq_g15。
 * 点击一律走页面侧 evaluate（elementHandle.click 在遮挡层下会超时）。
 * 用法：node tools/walk-g15.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g15-body-owner\\index.html').replace(/\\/g, '/');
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
    await p.evaluate(() => { const e = document.getElementById('start'); if (e) e.click(); });
    await p.waitForTimeout(300);

    for (let round = 0; round < 50; round++) {
      // 结算屏：mountResult 已挂载
      const end = await p.evaluate(() => !!document.querySelector('#resultHost .result'));
      if (end) break;

      // 下一条守则 / 下一屏（优先推进，避免重复点已 disabled 的判题按钮）
      const next = await p.evaluate(() => {
        const btn = document.getElementById('next');
        if (btn && btn.offsetParent !== null) { btn.click(); return true; }
        return false;
      });
      if (next) { await p.waitForTimeout(300); continue; }

      // s2：生成守则卡
      const make = await p.evaluate(() => {
        const btn = document.getElementById('makeCard');
        if (btn && btn.offsetParent !== null) { btn.click(); return true; }
        return false;
      });
      if (make) { await p.waitForTimeout(300); continue; }

      // s1：判题选对的选项
      const quiz = await p.evaluate(() => {
        const q = R().quiz[state.q];
        const btn = [...document.querySelectorAll('#qs button')].find(b => b.dataset.v === (q.ok ? 'true' : 'false'));
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (quiz) { await p.waitForTimeout(300); continue; }

      await p.waitForTimeout(150);
    }

    const endTitle = await p.evaluate(() => (document.getElementById('resultHost') || {}).innerText?.slice(0, 30));
    if (/小主人|守则/.test(endTitle)) ok('g15 守则学习到结算', endTitle.trim());
    else bad('g15 守则学习到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g15'); } catch (e) { return false; } });
    if (saved) ok('g15 通关埋点 eq_g15');
    else bad('g15 通关埋点 eq_g15');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('g15 390 结算页无横向越界');
    else bad('g15 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-g15-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('g15 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('g15 全程无 JS 报错');
  else bad('g15 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
