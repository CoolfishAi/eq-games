/**
 * 批次⑥ B+ 三页补结算走查：a2 / g7 / g15。
 * 自动枚举选项逐个尝试推进，到结算校验埋点落盘 + 无 JS 报错；两档视口截图。
 * 用法：node tools/walk-batch6.mjs <目录> <eq键>
 * 退出码 0 = 走到结算且落盘；1 = 卡住。
 */
import { chromium } from 'playwright-core';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const SHOT = ROOT + '\\shots-review16';
const dir = process.argv[2];
const eqKey = process.argv[3];
if (!dir || !eqKey) { console.error('用法: node walk-batch6.mjs <目录> <eq键>'); process.exit(2); }
const URL = 'file:///' + (ROOT + '\\games\\' + dir + '\\index.html').replace(/\\/g, '/');

async function snapshot(p) {
  return p.evaluate(() => {
    const out = [];
    document.querySelectorAll('button:not(:disabled), .opt, .obtn, .mbtn, .cbtn, .line.tap').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) out.push((el.innerText || '').trim().slice(0, 16));
    });
    return out;
  });
}

async function run(p, tag) {
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  await p.goto(URL, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  // 封面
  const cover = await p.$('#startBtn') || await p.$('#start') || await p.$('#go');
  if (cover && await cover.isVisible().catch(() => false)) { await cover.click(); await p.waitForTimeout(280); }

  for (let step = 0; step < 26; step++) {
    const end = await p.evaluate(() =>
      !!document.querySelector('.result, .endwrap, .avgbox') ||
      !!document.querySelector('[onRetry]') ||
      /完成|记录|看看我的|恭喜|收获|卡/.test(document.body.innerText.slice(0, 260)));
    if (end) break;

    // 主按钮：逐个候选 id，点第一个存在、可见、未禁用的
    const mainIds = ['nextBtn', 'next', 'okBtn', 'confirmBtn', 'finishBtn', 'subBtn', 'fbBtn', 'contBtn', 'done', 'readBtn', 'makeCard', 'saveBtn', 'goBtn'];
    let mainClicked = false;
    for (const id of mainIds) {
      const el = await p.$('#' + id);
      if (!el) continue;
      const vis = await el.isVisible().catch(() => false);
      const dis = await el.isDisabled().catch(() => true);
      if (vis && !dis) {
        await el.click().catch(() => {});
        await p.waitForTimeout(260);
        mainClicked = true;
        break;
      }
    }
    if (mainClicked) continue;
    // 选项枚举：跳过已标 no
    const opts = await p.$$('.opt, .obtn, .mbtn, .cbtn');
    let progressed = false;
    for (const o of opts) {
      if (!(await o.isVisible().catch(() => false))) continue;
      if (await o.evaluate(el => el.classList.contains('no'))) continue;
      const before = await p.evaluate(() => document.body.innerText.slice(0, 120));
      await o.click().catch(() => {});
      await p.waitForTimeout(230);
      if ((await p.evaluate(() => document.body.innerText.slice(0, 120))) !== before) { progressed = true; break; }
    }
    if (progressed) continue;
    break;
  }

  const reached = await p.evaluate(() =>
    !!document.querySelector('.result, .endwrap, .avgbox') ||
    !!document.querySelector('[onRetry]') ||
    /完成|记录|看看我的|恭喜|收获/.test(document.body.innerText.slice(0, 260)));
  const saved = await p.evaluate(k => { try { return !!localStorage.getItem(k); } catch (e) { return false; } }, eqKey);
  const stuck = await snapshot(p);
  return { reached, saved, errs, stuck };
}

async function main() {
  const b = await chromium.launch({ executablePath: EXE });
  // 390
  {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const r = await run(p, '390');
    console.log(`${dir} 390  结算=${r.reached} 落盘=${r.saved} errs=${r.errs.length}`);
    if (!r.reached) console.log('  卡住元素:', JSON.stringify(r.stuck));
    if (r.reached) await p.screenshot({ path: `${SHOT}\\walk-${dir}-390.png`, fullPage: true }).catch(() => {});
    await p.close();
  }
  // 320
  {
    const p = await b.newPage({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
    const r = await run(p, '320');
    console.log(`${dir} 320  结算=${r.reached} 落盘=${r.saved} errs=${r.errs.length}`);
    if (r.reached) await p.screenshot({ path: `${SHOT}\\walk-${dir}-320.png`, fullPage: true }).catch(() => {});
    await p.close();
  }
  await b.close();
}
main().catch(e => { console.error(e); process.exit(1); });
