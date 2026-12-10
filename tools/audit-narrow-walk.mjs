#!/usr/bin/env node
/**
 * 窄档（320×700）交互后布局抽查。
 *
 * audit.mjs 只量首屏；本脚本对候选页自动推进到可到达的最深屏，
 * 每到一屏复用 audit 口径量横向越界、文档溢出与主容器宽度。
 * 判题选错会被 gentle 拦截、不崩，能走到哪量到哪——目的是布局，不是通关。
 *
 * 用法：
 *   node tools/audit-narrow-walk.mjs            # 跑全部候选
 *   node tools/audit-narrow-walk.mjs <目录>     # 只跑一页
 *
 * 退出码：0 = 候选页交互后均无横向越界；1 = 有越界或运行时报错。
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const SHOT = path.join(ROOT, 'shots-review16');

/* 候选：判题两步页 / 排序页 / 拼句池页，覆盖 A/C/E/G 章 */
const TARGETS = [
  { dir: 'a5-situation-guess', eq: 'eq_a5' },
  { dir: 'c2-face-detective', eq: 'eq_c2' },
  { dir: 'e2-win-win-lab', eq: 'eq_e2' },
  { dir: 'g6-sibling-feelings', eq: 'eq_g6' },
  { dir: 'g2-try-again', eq: 'eq_g2' },
  { dir: 'g11-grandparent-love', eq: 'eq_g11' },
  { dir: 'g13-newyear-visits', eq: 'eq_g13' },
  { dir: 'g20-stop-and-say', eq: 'eq_g20' },
  /* 扩样：未被窄档覆盖的判题/拼句/排序类代表页 */
  { dir: 'a1-emotion-match', eq: 'eq_a1' },
  { dir: 'a3-mood-quadrant', eq: 'eq_a3' },
  { dir: 'b1-i-message', eq: 'eq_b1' },
  { dir: 'c1-perspective', eq: 'eq_c1' },
  { dir: 'd3-emotion-extinguisher', eq: 'eq_d3' },
  { dir: 'g1-friend-quest', eq: 'eq_g1' },
  { dir: 'g3-me-yesterday', eq: 'eq_g3' },
  { dir: 'g10-say-truth', eq: 'eq_g10' },
  /* 二次扩样：词汇/热点/接龙/话术/滑杆/道歉/预测/值日生排序 */
  { dir: 'a2-emotion-words', eq: 'eq_a2' },
  { dir: 'a4-body-signals', eq: 'eq_a4' },
  { dir: 'c5-tom-story', eq: 'eq_c5' },
  { dir: 'c6-comfort-lab', eq: 'eq_c6' },
  { dir: 'd5-emotion-thermometer', eq: 'eq_d5' },
  { dir: 'e3-apology-steps', eq: 'eq_e3' },
  { dir: 'g9-choice-forecast', eq: 'eq_g9' },
  { dir: 'g12-class-duty', eq: 'eq_g12' },
  /* 三轮扩样：开放书写/表单/画布/拼图/剧场等剩余未覆盖页 */
  { dir: 'b2-emotion-weather', eq: 'eq_b2' },
  { dir: 'c4-kindness-box', eq: 'eq_c4' },
  { dir: 'd1-turtle-technique', eq: 'eq_d1' },
  { dir: 'd4-reframe', eq: 'eq_d4' },
  { dir: 'e1-peace-table', eq: 'eq_e1' },
  { dir: 'f4-chores-quest', eq: 'eq_f4' },
  { dir: 'a6-emotion-mirror', eq: 'eq_a6' },
  { dir: 'g19-grit-flame', eq: 'eq_g19' },
  { dir: 'g5-school-ready', eq: 'eq_g5' },
  { dir: 'b3-story-theater', eq: 'eq_b3' },
  { dir: 'b4-five-panel-comic', eq: 'eq_b4' },
  { dir: 'b5-voice-theater', eq: 'eq_b5' },
  { dir: 'c3-active-listening', eq: 'eq_c3' },
  { dir: 'f3-grandparent-memory', eq: 'eq_f3' },
  { dir: 'g14-big-changes', eq: 'eq_g14' },
  { dir: 'g15-body-owner', eq: 'eq_g15' },
  { dir: 'f1-gratitude-jar', eq: 'eq_f1' },
  { dir: 'f2-family-meeting', eq: 'eq_f2' },
  /* 已有浏览器回归用例，补窄档布局走查 */
  { dir: 'g17-good-sport', eq: 'eq_g17' },
  { dir: 'g18-promise-keeper', eq: 'eq_g18' },
  { dir: 'g16-energy-dance', eq: 'eq_g16' },
  { dir: 'e4-tower-challenge', eq: 'eq_e4' },
  { dir: 'd2-breathing-bottle', eq: 'eq_d2' },
  { dir: 'g8-wait-master', eq: 'eq_g8' },
  { dir: 'g7-friend-detector', eq: 'eq_g7' },
  { dir: 'g4-brave-steps', eq: 'eq_g4' },
];

const MAIN_IDS = ['nextBtn', 'next', 'okBtn', 'confirmBtn', 'finishBtn', 'finish', 'subBtn', 'fbBtn', 'contBtn', 'cont', 'done', 'readBtn', 'makeBtn', 'saveBtn', 'goBtn', 'nextZ', 'eqFbBtn', 'ideaBtn', 'skipMove', 'resume'];

const only = process.argv.slice(2).find(a => !a.startsWith('--'));

function toUrl(file) { return 'file:///' + file.replace(/\\/g, '/'); }

async function measure(p) {
  return p.evaluate(() => {
    const vw = window.innerWidth;
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - vw;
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
      if (el.closest('.confetti')) return; // 撒花粒子横向飘出属动画设计，白名单
      if (r.right > vw + 3 && !inScroller(el)) {
        const cls = (el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.');
        bad.push(`${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} +${Math.round(r.right - vw)}px`);
        if (bad.length >= 3) return;
      }
    });
    const wrap = document.querySelector('.wrap, .app');
    const wrapW = wrap ? Math.round(wrap.getBoundingClientRect().width) : null;
    return { vw, overflow, bad, wrapW, bodyH: Math.round(document.body.getBoundingClientRect().height) };
  });
}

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
  // 兜底：底部可见主按钮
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

async function walkOne(dir, eqKey) {
  const errs = [];
  const p = await browser.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.split('\n')[0]));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });

  const allBad = [];
  let reachedEnd = false;
  let deepestSig = '';

  await p.goto(toUrl(path.join(GAMES, dir, 'index.html')), { waitUntil: 'load' });
  await p.waitForTimeout(300);

  // 封面
  const cover = await p.$('#startBtn') || await p.$('#start') || await p.$('#go');
  if (cover && await cover.isVisible().catch(() => false)) {
    await cover.click().catch(() => {});
    await p.waitForTimeout(280);
  }

  for (let step = 0; step < 18; step++) {
    // 每到一屏量一次
    const m = await measure(p);
    if (m.bad.length) allBad.push(...m.bad.map(x => `屏${step}: ` + x));
    if (m.overflow > 2) allBad.push(`屏${step}: 文档横向溢出 ${m.overflow}px`);
    deepestSig = (await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 40)));
    console.error(`  ${dir} 步${step} 签名=${deepestSig}`);

    reachedEnd = await p.evaluate(() =>
      !!document.querySelector('.result, .endwrap, .avgbox, .endcat, .bignum') ||
      !!document.querySelector('[onRetry]'));
    if (reachedEnd) break;

    // 开放文本框填占位，避免卡住
    const ta = await p.$('textarea:not(:disabled)');
    if (ta && await ta.isVisible().catch(() => false)) {
      const v = await ta.inputValue().catch(() => '');
      if (!v) await ta.fill('练习一下').catch(() => {});
    }

    if (await clickMain(p)) continue;
    const skip = await p.$('#skipBtn, button:has-text("跳过"), button:has-text("今天先到这里")');
    if (skip && await skip.isVisible().catch(() => false)) {
      const before = deepestSig;
      await skip.click().catch(() => {});
      await p.waitForTimeout(260);
      if ((await p.evaluate(() => document.body.innerText.slice(0, 140))) !== before) continue;
    }
    if (await clickOption(p)) continue;
    break;
  }

  const saved = await p.evaluate(k => { try { return !!localStorage.getItem(k); } catch (e) { return false; } }, eqKey);
  await p.screenshot({ path: path.join(SHOT, `narrow-${dir}-320.png`), fullPage: true }).catch(() => {});
  await p.close();

  return { dir, reachedEnd, saved, errs, allBad, deepestSig };
}

const browser = await chromium.launch({ executablePath: EXE });
const targets = only ? TARGETS.filter(t => t.dir === only) : TARGETS;
const rows = [];

for (const t of targets) {
  const r = await walkOne(t.dir, t.eq);
  rows.push(r);
  const tag = r.allBad.length || r.errs.length ? 'FAIL' : 'PASS';
  console.log(`[${tag}] ${r.dir}`);
  console.log(`      到达结算=${r.reachedEnd} 落盘=${r.saved} 末屏=${r.deepestSig}`);
  if (r.allBad.length) console.log('      越界: ' + [...new Set(r.allBad)].join(' | '));
  if (r.errs.length) console.log('      报错: ' + r.errs.slice(0, 3).join(' | '));
}

await browser.close();

const failed = rows.filter(r => r.allBad.length || r.errs.length);
console.log(`\n共 ${rows.length} 页，通过 ${rows.length - failed.length}，失败 ${failed.length}`);
process.exit(failed.length ? 1 : 0);
