/**
 * c2 表情侦探 · 两步判题专用走查。
 * 每张脸：点 mood 命中选项 → 点 cue 命中部位 → 反馈 eqFbBtn 进下一张，直到结算落盘 eq_c2。
 * 用法：node tools/walk-c2.mjs  退出码 0 全过。
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const URL = 'file:///' + (ROOT + '\\games\\c2-face-detective\\index.html').replace(/\\/g, '/');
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

    const src = fs.readFileSync(ROOT + '\\games\\src\\c2-face-detective\\index.html', 'utf8');
    const moods = [...src.matchAll(/mood:'([^']+)'/g)].map(m => m[1]);

    for (let round = 0; round < 60; round++) {
      const end = await p.evaluate(() =>
        !!document.querySelector('.result, .endwrap, .avgbox, [onRetry], .endcat, .bignum'));
      if (end) break;

      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(300); continue; }
      }

      // 表情词步
      const optTexts = await p.$$eval('#opts>button:not(:disabled)', els => els.map(e => e.innerText.trim()));
      if (optTexts.length) {
        const idx = await p.evaluate(() => { const m = (document.getElementById('cnt')||{}).textContent||''; const n = parseInt(m); return isNaN(n)?0:n-1; });
        const mood = moods[idx] || '';
        const i = optTexts.indexOf(mood);
        const target = i >= 0 ? `#opts>button[data-i="${i}"]` : '#opts>button:not(:disabled)';
        await p.click(target).catch(() => {});
        await p.waitForTimeout(260); continue;
      }
      // 线索部位步：选 cue（容错，选错不卡死）
      const cues = await p.$$('#cues>button:not(:disabled)');
      if (cues.length) { await cues[0].click().catch(() => {}); await p.waitForTimeout(600); continue; }
      break;
    }

    const endTitle = await p.evaluate(() => document.querySelector('.result h1, .result .lt')?.textContent || '');
    if (/侦探|完成/.test(endTitle)) ok('c2 两步判题到结算', endTitle.trim());
    else bad('c2 两步判题到结算', endTitle.trim() || '未到结算');

    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_c2'); } catch (e) { return false; } });
    if (saved) ok('c2 通关埋点 eq_c2');
    else bad('c2 通关埋点 eq_c2');

    const over = await p.evaluate(() => {
      const vw = innerWidth;
      const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
      const o = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
      return o.slice(0, 3);
    });
    if (!over.length) ok('c2 390 结算页无横向越界');
    else bad('c2 390 结算页无横向越界', JSON.stringify(over));

    await p.screenshot({ path: SHOT + '\\walk-c2-390.png', fullPage: true }).catch(() => {});
  } catch (e) { bad('c2 主链路异常', e.message.slice(0, 80)); }

  if (errs.length === 0) ok('c2 全程无 JS 报错');
  else bad('c2 全程无 JS 报错', errs.slice(0, 3).join(' | '));
  await p.close();
  await b.close();

  const failed = results.filter(r => !r.pass);
  for (const r of results) console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${r.name}${r.extra ? '  ' + r.extra : ''}`);
  console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
