/**
 * g7 真朋友探测器 · 走查专用。
 * start → s1 逐张：判题不判错（先点 verdict；坏场景补点一个 act 选项）→ next；
 * 10 张后进 s2：按 CONFIG.help 顺序点三句求助 → finish 落盘 eq_g7。
 * 点击一律走页面侧 evaluate（elementHandle.click 在遮挡层下会超时）。
 * 用法：node tools/walk-g7.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\g7-friend-detector\\index.html').replace(/\\/g, '/');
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

      // 下一张（优先推进，避免重复点已 disabled 的 verdict）
      const nextHit = await p.evaluate(() => {
        const btn = document.getElementById('next');
        if (btn && btn.offsetParent !== null) { btn.click(); return true; }
        return false;
      });
      if (nextHit) { await p.waitForTimeout(300); continue; }

      // s2 拼句：按顺序点匹配的求助句
      const poolHit = await p.evaluate(() => {
        const want = CONFIG.help[state.seenP];
        const btn = [...document.querySelectorAll('#ppool button')].find(x => x.getAttribute('data-p') === want);
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (poolHit) { await p.waitForTimeout(300); continue; }

      // s1：坏场景 act 选项
      const actHit = await p.evaluate(() => {
        const btn = document.querySelector('#actsZ button');
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (actHit) { await p.waitForTimeout(300); continue; }

      // s1：判题 verdict
      const verdictHit = await p.evaluate(() => {
        const btn = document.querySelector('#verdicts button');
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (verdictHit) { await p.waitForTimeout(300); continue; }

      await p.waitForTimeout(150);
    }

    const endTitle = await p.evaluate(() => (document.getElementById('resultHost') || {}).innerText?.slice(0, 30));
    if (/观察员|聪明/.test(endTitle)) ok('g7 逐张观察到结算', endTitle.trim());
    else bad('g7 逐张观察到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g7'); } catch (e) { return false; } });
    if (saved) ok('g7 通关埋点 eq_g7');
    else bad('g7 通关埋点 eq_g7');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('g7 390 结算页无横向越界');
    else bad('g7 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-g7-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('g7 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('g7 全程无 JS 报错');
  else bad('g7 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
