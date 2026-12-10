/**
 * 批次⑤通用收尾走查：自动推进到结算，检测埋点落盘、JS 报错、横向越界。
 * 用法：node tools/walk-batch5.mjs <目录> <eq键>
 * 退出码 0 = 走到结算且埋点落盘；1 = 中途卡住。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const SHOT = ROOT + '\\shots-review16';
const dir = process.argv[2];
const eqKey = process.argv[3];
if (!dir || !eqKey) { console.error('用法: node walk-batch5.mjs <目录> <eq键>'); process.exit(2); }

const URL = 'file:///' + (ROOT + '\\games\\' + dir + '\\index.html').replace(/\\/g, '/');
const MAIN_IDS = ['nextBtn', 'next', 'okBtn', 'confirmBtn', 'finishBtn', 'finish', 'subBtn', 'fbBtn', 'contBtn', 'cont', 'done', 'readBtn', 'makeBtn', 'saveBtn', 'goBtn', 'nextZ', 'eqFbBtn', 'ideaBtn', 'skipMove', 'resume'];

async function sig(p) { return p.evaluate(() => document.body.innerText.slice(0, 140)); }

async function visibleDump(p) {
  return p.evaluate(() => {
    const out = [];
    document.querySelectorAll('button:not(:disabled), textarea, input:not(:disabled), .opt, .obtn, .mbtn, .cbtn, .line.tap').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      out.push((el.id ? '#' + el.id : el.className.split(' ')[0]) + ':' + (el.innerText || el.placeholder || '').trim().slice(0, 14));
    });
    return out;
  });
}

async function hasVisible(p, sel) {
  const el = await p.$(sel);
  return !!(el && await el.isVisible().catch(() => false));
}

async function run(p, errs) {
  await p.goto(URL, { waitUntil: 'load' });
  await p.waitForTimeout(300);

  // 封面
  const cover = await p.$('#startBtn') || await p.$('#start') || await p.$('#go');
  if (cover && await cover.isVisible().catch(() => false)) { await cover.click(); await p.waitForTimeout(280); }

  let reachedEnd = false;
  let dump = '';
  for (let step = 0; step < 26; step++) {
    const end = await p.evaluate(() =>
      !!document.querySelector('.result, .endwrap, .avgbox') ||
      !!document.querySelector('[onRetry]') ||
      !!document.querySelector('.endcat, .bignum'));
    if (end) { reachedEnd = true; break; }

    // 1) 开放文本框：无值时填占位
    const ta = await p.$('textarea:not(:disabled)');
    if (ta && await ta.isVisible().catch(() => false)) {
      const v = await ta.inputValue().catch(() => '');
      if (!v) await ta.fill('练习一下').catch(() => {});
    }

    // 2) 主按钮：逐个 id 探测存在、可见、未禁用
    let mainClicked = false;
    const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
    for (const id of MAIN_IDS) {
      const el = await p.$('#' + id);
      if (!el) continue;
      // 反馈弹层确认按钮：仅在弹层显示时点
      if (id === 'eqFbBtn' && !fbOpen) continue;
      if (await el.isVisible().catch(() => false) && !await el.isDisabled().catch(() => true)) {
        await el.click().catch(() => {});
        await p.waitForTimeout(260);
        mainClicked = true;
        break;
      }
    }
    // 兜底：无 id 主按钮（动态文案），点底部第一个可见 primary/主按钮
    if (!mainClicked) {
      const fb = await p.$('#fb');
      const fbBtn = fb ? await fb.$('button') : null;
      if (fbBtn && await fbBtn.isVisible().catch(() => false)) {
        await fbBtn.click().catch(() => {}); await p.waitForTimeout(260); mainClicked = true;
      }
    }
    if (mainClicked) continue;

    // 3) 跳过类按钮（先跳过，避免卡在判题重试）
    const skip = await p.$('#skipBtn, button:has-text("跳过"), button:has-text("还没机会问"), button:has-text("今天先到这里")');
    if (skip && await skip.isVisible().catch(() => false)) {
      const before = await sig(p);
      await skip.click().catch(() => {});
      await p.waitForTimeout(260);
      if ((await sig(p)) !== before) continue;
    }

    // 4) 候选/证据句
    if (await hasVisible(p, '.line.tap')) { await p.click('.line.tap').catch(() => {}); await p.waitForTimeout(200); continue; }

    // 5) 枚举未标 no 的可见选项
    let opts = await p.$$('.opt, .obtn, .mbtn, .cbtn, .wbtn, #emos>button, .altb, #quests button');
    // 暂停/动作/排序等多组容器：优先具体容器内选项
    const specific = await p.$$('#movelist button, #steps button, #wins button, #choices button');
    if (specific.length) opts = specific;
    if (opts.length) {
      let progressed = false;
      for (const o of opts) {
        if (!(await o.isVisible().catch(() => false))) continue;
        if (await o.evaluate(el => el.classList.contains('no'))) continue;
        const before = await sig(p);
        await o.click().catch(() => {});
        await p.waitForTimeout(220);
        if ((await sig(p)) !== before) { progressed = true; break; }
      }
      // 选完可能要确认
      const confirm = await p.$('#okBtn:not(:disabled), #confirmBtn:not(:disabled)');
      if (confirm && await confirm.isVisible().catch(() => false)) {
        const before = await sig(p);
        await confirm.click().catch(() => {});
        await p.waitForTimeout(260);
        if ((await sig(p)) !== before) progressed = true;
      }
      if (progressed) continue;
    }
    dump = JSON.stringify(await visibleDump(p));
    break;
  }

  const saved = await p.evaluate(k => { try { return !!localStorage.getItem(k); } catch (e) { return false; } }, eqKey);
  const over = await p.evaluate(() => {
    const vw = innerWidth;
    const inScroller = e => { let n = e.parentElement; while (n && n !== document.body) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; n = n.parentElement; } return false; };
    const o = [];
    document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) o.push((e.className || '').toString().slice(0, 20)); });
    return o.slice(0, 3);
  });
  return { reachedEnd, saved, errs: errs.length, over, dump };
}

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  const errs = [];
  const overall = setTimeout(() => { console.error(`${dir} 整体超时`); b.close().catch(() => {}); process.exit(1); }, 70000);
  // 390
  const p1 = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p1.on('pageerror', e => errs.push(e.message));
  p1.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const r1 = await run(p1, errs);
  console.log(`${dir} 390  结算=${r1.reachedEnd} 落盘=${r1.saved} errs=${r1.errs} 越界=${JSON.stringify(r1.over)}`);
  if (!r1.reachedEnd) console.log('  卡住元素:', r1.dump);
  if (r1.reachedEnd) await p1.screenshot({ path: SHOT + `\\walk-${dir}-390.png`, fullPage: true }).catch(() => {});
  await p1.close();
  await b.close();
  clearTimeout(overall);
  process.exit(r1.reachedEnd && r1.saved && r1.errs === 0 && !r1.over.length ? 0 : 1);
}
main().catch(e => { console.error(e); process.exit(1); });
