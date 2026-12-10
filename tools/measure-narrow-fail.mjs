#!/usr/bin/env node
/**
 * 诊断 g9 / b4 窄档 walk 报出的 `i` 越界：甄别是否全部为彩带子元素。
 * 用法：node tools/measure-narrow-fail.mjs
 * 退出码 0 = 非彩带越界为 0；1 = 存在非彩带越界元素。
 */
import path from 'node:path';
import url from 'node:url';
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');

const TARGETS = ['g9-choice-forecast', 'b4-five-panel-comic'];
const MAIN_IDS = ['nextBtn', 'next', 'okBtn', 'confirmBtn', 'finishBtn', 'finish', 'subBtn', 'fbBtn', 'contBtn', 'cont', 'done', 'readBtn', 'makeBtn', 'saveBtn', 'goBtn', 'nextZ', 'eqFbBtn', 'ideaBtn', 'skipMove', 'resume'];

const toUrl = (f) => 'file:///' + f.replace(/\\/g, '/');

async function clickMain(p) {
  const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
  for (const id of MAIN_IDS) {
    const el = await p.$('#' + id);
    if (!el) continue;
    if (id === 'eqFbBtn' && !fbOpen) continue;
    if (await el.isVisible().catch(() => false) && !await el.isDisabled().catch(() => true)) {
      await el.click().catch(() => {});
      await p.waitForTimeout(260);
      return true;
    }
  }
  const fb = await p.$('#fb');
  const fbBtn = fb ? await fb.$('button') : null;
  if (fbBtn && await fbBtn.isVisible().catch(() => false)) {
    await fbBtn.click().catch(() => {});
    await p.waitForTimeout(260);
    return true;
  }
  return false;
}

async function clickOption(p) {
  const line = await p.$('.line.tap');
  if (line && await line.isVisible().catch(() => false)) {
    await p.click('.line.tap').catch(() => {});
    await p.waitForTimeout(200);
    return true;
  }
  let opts = await p.$$('.opt, .obtn, .mbtn, .cbtn, .wbtn, #emos>button, .altb, #quests button, #ppool button, #pool button, #opts>button, #cues>button');
  const specific = await p.$$('#movelist button, #steps button, #wins button, #choices button');
  if (specific.length) opts = specific;
  for (const o of opts) {
    if (!(await o.isVisible().catch(() => false))) continue;
    if (await o.evaluate(el => el.classList.contains('no'))) continue;
    const before = await p.evaluate(() => document.body.innerText.slice(0, 140));
    await o.click().catch(() => {});
    await p.waitForTimeout(220);
    if ((await p.evaluate(() => document.body.innerText.slice(0, 140))) !== before) return true;
  }
  return false;
}

async function measureBad(p) {
  return p.evaluate(() => {
    const vw = window.innerWidth;
    const inScroller = (el) => {
      let n = el.parentElement;
      while (n && n !== document.body) {
        if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
        n = n.parentElement;
      }
      return false;
    };
    const bad = [];
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      if (r.right > vw + 3 && !inScroller(el)) {
        const inConfetti = !!el.closest('.confetti');
        bad.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.'),
          confetti: inConfetti,
          right: Math.round(r.right - vw),
          html: el.outerHTML.slice(0, 70),
        });
      }
    });
    return { vw, bad };
  });
}

const browser = await chromium.launch({ executablePath: EXE });
let totalNonConfetti = 0;

for (const dir of TARGETS) {
  const p = await browser.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.goto(toUrl(path.join(GAMES, dir, 'index.html')), { waitUntil: 'load' });
  await p.waitForTimeout(300);

  const cover = await p.$('#startBtn') || await p.$('#start') || await p.$('#go');
  if (cover && await cover.isVisible().catch(() => false)) {
    await cover.click().catch(() => {});
    await p.waitForTimeout(280);
  }

  let allBad = [];
  for (let step = 0; step < 18; step++) {
    const m = await measureBad(p);
    allBad.push(...m.bad);
    const reached = await p.evaluate(() =>
      !!document.querySelector('.result, .endwrap, .avgbox, .endcat, .bignum') ||
      !!document.querySelector('[onRetry]'));
    if (reached) break;
    const ta = await p.$('textarea:not(:disabled)');
    if (ta && await ta.isVisible().catch(() => false)) {
      const v = await ta.inputValue().catch(() => '');
      if (!v) await ta.fill('练习一下').catch(() => {});
    }
    if (await clickMain(p)) continue;
    if (await clickOption(p)) continue;
    break;
  }

  const confetti = allBad.filter(b => b.confetti);
  const real = allBad.filter(b => !b.confetti);
  totalNonConfetti += real.length;
  console.log(`\n== ${dir} ==`);
  console.log(`  越界元素合计 ${allBad.length}，其中彩带子元素 ${confetti.length}，非彩带 ${real.length}`);
  for (const b of real) console.log(`  [非彩带] ${b.tag}.${b.cls} +${b.right}px  ${b.html}`);
  if (errs.length) console.log('  报错: ' + errs.slice(0, 2).join(' | '));
  await p.close();
}

await browser.close();
console.log(`\n非彩带越界合计：${totalNonConfetti}`);
process.exit(totalNonConfetti ? 1 : 0);
