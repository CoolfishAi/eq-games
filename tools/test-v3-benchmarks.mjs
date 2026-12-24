#!/usr/bin/env node
/**
 * eq-games v3 三类标杆游戏端到端验收测试（G1 情境剧场 / A1 翻牌探索 / D2 冷静工具）
 * 用法：node tools/test-v3-benchmarks.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');
const WIDTHS = [320, 390, 820, 1280];

const PW_CANDIDATES = [
  process.env.EQ_PW,
  path.join(ROOT, 'tools', 'node_modules', 'playwright-core', 'index.js'),
  path.join(ROOT, 'node_modules', 'playwright-core', 'index.js'),
].filter(Boolean);

let chromium = null;
for (const c of PW_CANDIDATES) {
  try {
    const m = await import(url.pathToFileURL(c).href);
    chromium = m.chromium || (m.default && m.default.chromium) || null;
    if (chromium) break;
  } catch { /* try next */ }
}
if (!chromium) {
  console.error('找不到 playwright-core，请设置 EQ_PW 指向其 index.js');
  process.exit(2);
}

function findChrome() {
  const candidates = [process.env.EQ_CHROME, chromium.executablePath()];
  const pwCache = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : '';
  if (pwCache && fs.existsSync(pwCache)) {
    for (const d of fs.readdirSync(pwCache).sort().reverse()) {
      if (d.startsWith('chromium-')) candidates.push(path.join(pwCache, d, 'chrome-win64', 'chrome.exe'));
    }
  }
  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  );
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

const CHROME = findChrome();
if (!CHROME) {
  console.error('找不到 Chromium/Chrome 可执行文件，请设置 EQ_CHROME');
  process.exit(2);
}

const toUrl = (dir) => 'file:///' + path.join(GAMES, dir, 'index.html').replace(/\\/g, '/');

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

async function measureViewport(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const overflow = document.documentElement.scrollWidth - vw;
    const inScroller = (el) => {
      let p = el.parentElement;
      while (p && p !== document.body) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
        p = p.parentElement;
      }
      return false;
    };
    const outOfBounds = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      if (r.right > vw + 3 && !inScroller(el)) {
        const cls = (el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.');
        outOfBounds.push(`${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}+${Math.round(r.right - vw)}px`);
        if (outOfBounds.length >= 3) break;
      }
    }
    const smallTaps = [];
    for (const el of document.querySelectorAll('button, a.close, .btn, .opt, .chip, .ccard, .head-parent, .head-narrate')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 47.5) {
        const cls = (el.className || '').toString().trim().split(/\s+/)[0] || el.id || el.tagName;
        smallTaps.push(`${cls}:${Math.round(r.height)}px`);
      }
    }
    const spread = document.querySelector('.book-spread');
    let spreadCols = 0;
    let spreadDisplay = 'none';
    if (spread && spread.offsetParent !== null) {
      const cs = getComputedStyle(spread);
      spreadDisplay = cs.display;
      if (cs.display === 'grid' && cs.gridTemplateColumns && cs.gridTemplateColumns !== 'none') {
        spreadCols = cs.gridTemplateColumns.trim().split(/\s+/).length;
      }
    }
    return { vw, overflow, outOfBounds, smallTaps, spreadDisplay, spreadCols };
  });
}

async function checkRoleWhisper(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(80);
  return page.evaluate(() => {
    const w = document.querySelector('.book-left .pc-whisper');
    if (!w) return { exists: false, childHidden: false, parentVisible: false, textLen: 0 };
    window.UI.role('child');
    const childHidden = getComputedStyle(w).display === 'none';
    window.UI.role('parent');
    const parentVisible = getComputedStyle(w).display === 'block';
    const textLen = (w.textContent || '').trim().length;
    window.UI.role('child');
    return { exists: true, childHidden, parentVisible, textLen };
  });
}

const browser = await chromium.launch({ executablePath: CHROME });

try {
  /* ============================================================
     Suite A: g1-friend-quest（情境剧场标杆）
     ============================================================ */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    /* A1. 4 视口首屏直进第一幕 + 对开布局 + 0 溢出 + 触区 >=48px */
    const vpIssues = [];
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(toUrl('g1-friend-quest'), { waitUntil: 'load' });
      await page.waitForTimeout(180);
      const m = await measureViewport(page);
      const st = await page.evaluate(() => {
        const s0 = document.getElementById('s0');
        const s0Blocking = !!(s0 && s0.offsetParent !== null);
        const cards = document.querySelectorAll('.choice-cards .ccard').length;
        const headParent = document.querySelector('.play-head .head-parent');
        const headNarrate = document.querySelector('.play-head .head-narrate');
        const appCs = getComputedStyle(document.getElementById('app'));
        return {
          s0Blocking,
          cards,
          hasHeadParent: !!(headParent && headParent.offsetParent !== null),
          hasHeadNarrate: !!(headNarrate && headNarrate.offsetParent !== null),
          appOverflow: appCs.overflowY,
        };
      });
      if (st.s0Blocking) vpIssues.push(`${w}:仍停在s0说明页`);
      if (st.cards < 4) vpIssues.push(`${w}:缺.choice-cards .ccard(${st.cards})`);
      if (!st.hasHeadParent) vpIssues.push(`${w}:缺.head-parent`);
      if (!st.hasHeadNarrate) vpIssues.push(`${w}:缺.head-narrate`);
      if (w >= 820 && !(m.spreadDisplay === 'grid' && m.spreadCols === 2)) {
        vpIssues.push(`${w}:.book-spread非2列(${m.spreadDisplay}/${m.spreadCols})`);
      }
      if (w >= 820 && st.appOverflow === 'hidden') vpIssues.push(`${w}:#app未解除overflow:hidden`);
      if (m.overflow > 2) vpIssues.push(`${w}:溢出${m.overflow}px`);
      if (m.outOfBounds.length) vpIssues.push(`${w}:越界${m.outOfBounds.join(',')}`);
      if (m.smallTaps.length) vpIssues.push(`${w}:小触区${m.smallTaps.join(',')}`);
    }
    check('G1.1 四视口首屏直进第一幕与对开布局', vpIssues.length === 0 && errors.length === 0,
      vpIssues.length ? vpIssues.join(' ; ') : `4档 OK, 0 pageerror`);

    /* A2. 1280px .pc-whisper 按 eq_role 显示/隐藏 */
    const g1Whisper = await checkRoleWhisper(page);
    check('G1.2 1280px .pc-whisper 随 eq_role 切换',
      g1Whisper.exists && g1Whisper.childHidden && g1Whisper.parentVisible && g1Whisper.textLen > 4,
      JSON.stringify(g1Whisper));

    /* A3. 完整通关交互：选回应卡触发换图+原地 .echo-box -> 第二幕 -> 贴纸结算 + eq_g1 */
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(toUrl('g1-friend-quest'), { waitUntil: 'load' });
      await page.waitForTimeout(160);
      await page.evaluate(() => { try { localStorage.removeItem('eq_g1'); } catch {} });

      // 先故意点一个非第一步的选项，验证原地柔提示 .echo-box.show.warm
      const softEchoOk = await page.evaluate(() => {
        const c = CONFIG.join[0];
        const wrongBtn = [...document.querySelectorAll('.choice-cards .ccard')]
          .find((b) => b.dataset.s !== c.steps[0]);
        if (!wrongBtn) return false;
        wrongBtn.click();
        return !!document.querySelector('.echo-box.show.warm');
      });

      // 走完第一幕 3 个情境（每情境按顺序点 4 步）
      let goodEchoAndSwap = false;
      for (let sc = 0; sc < 3; sc++) {
        const beforeSrc = await page.evaluate(() => document.querySelector('.book-left img')?.getAttribute('src') || '');
        for (let st = 0; st < 4; st++) {
          await page.evaluate((idx) => {
            const expect = CONFIG.join[state.scene].steps[idx];
            const btn = [...document.querySelectorAll('.choice-cards .ccard')].find((b) => b.dataset.s === expect);
            if (btn) btn.click();
          }, st);
          await page.waitForTimeout(60);
        }
        const after = await page.evaluate(() => ({
          echoShow: !!document.querySelector('.echo-box.show'),
          src: document.querySelector('.book-left img')?.getAttribute('src') || '',
          nextEnabled: !document.getElementById('nextBtn')?.disabled,
        }));
        if (sc === 0 && after.echoShow && after.src && after.src !== beforeSrc && after.nextEnabled) {
          goodEchoAndSwap = true;
        }
        await page.click('#nextBtn', { timeout: 2000 });
        await page.waitForTimeout(120);
      }

      // 验证进入第二幕且顶栏家长锦囊/朗读依然可用
      const act2Head = await page.evaluate(() => {
        const hp = document.querySelector('.play-head .head-parent');
        const hn = document.querySelector('.play-head .head-narrate');
        return {
          hasParent: !!(hp && hp.offsetParent !== null),
          hasNarrate: !!(hn && hn.offsetParent !== null),
          feelCards: document.querySelectorAll('#optsFeel .ccard').length,
        };
      });

      // 走完第二幕 2 个被拒绝情境
      for (let r = 0; r < 2; r++) {
        await page.click('#optsFeel .ccard', { timeout: 2000 });
        await page.waitForTimeout(80);
        await page.click('#optsAct .ccard', { timeout: 2000 });
        await page.waitForTimeout(80);
        await page.click('#nextBtn', { timeout: 2000 });
        await page.waitForTimeout(140);
      }

      const g1End = await page.evaluate(() => {
        const ks = document.querySelector('#resultHost .keepsake');
        const stamp = document.querySelector('#resultHost .sticker-stamp');
        const chat = document.querySelector('#resultHost .parent-chat-card');
        const stars = document.querySelector('.stars');
        const raw = localStorage.getItem('eq_g1');
        let saved = false;
        try { saved = !!JSON.parse(raw || '{}').done; } catch {}
        const hp = document.querySelector('.play-head .head-parent');
        return {
          hasKeepsake: !!ks,
          hasStamp: !!stamp,
          hasChat: !!chat,
          noStars: stars === null,
          saved,
          headParentAlive: !!(hp && hp.offsetParent !== null),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      const g1FlowOk = softEchoOk && goodEchoAndSwap && act2Head.hasParent && act2Head.hasNarrate && act2Head.feelCards >= 4
        && g1End.hasKeepsake && g1End.hasStamp && g1End.hasChat && g1End.noStars && g1End.saved && g1End.headParentAlive && g1End.overflow <= 2 && errors.length === 0;
      check('G1.3 完整情境交互、换图回响与贴纸结算(eq_g1)', g1FlowOk,
        JSON.stringify({ softEchoOk, goodEchoAndSwap, act2Head, g1End, errors: errors.length }));
    } catch (e) {
      check('G1.3 完整情境交互、换图回响与贴纸结算(eq_g1)', false, e.message.split('\n')[0]);
    }

    await ctx.close();
  }

  /* ============================================================
     Suite B: a1-emotion-match（翻牌探索标杆）
     ============================================================ */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    /* B1. 4 视口对开布局 + 顶栏 0/12 + 朗读 + 家长锦囊 + 1280 下 #board 3 列 */
    const vpIssues = [];
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(toUrl('a1-emotion-match'), { waitUntil: 'load' });
      await page.waitForTimeout(180);
      const m = await measureViewport(page);
      const st = await page.evaluate(() => {
        const cnt = document.getElementById('cnt')?.textContent?.trim() || '';
        const hp = document.querySelector('.play-head .head-parent');
        const hn = document.querySelector('.play-head .head-narrate');
        const leftHasCat = !!document.querySelector('.book-left #cat');
        const leftHasBag = !!document.querySelector('.book-left #bag');
        const rightHasBoard = !!document.querySelector('.book-right #board');
        const board = document.getElementById('board');
        const boardCols = board ? getComputedStyle(board).gridTemplateColumns.trim().split(/\s+/).length : 0;
        const bag = document.getElementById('bag');
        const bagMaxW = bag ? getComputedStyle(bag).maxWidth : '';
        const bagW = bag ? Math.round(bag.getBoundingClientRect().width) : 0;
        return {
          cnt,
          hasHeadParent: !!(hp && hp.offsetParent !== null),
          hasHeadNarrate: !!(hn && hn.offsetParent !== null),
          leftHasCat,
          leftHasBag,
          rightHasBoard,
          boardCols,
          bagMaxW,
          bagW,
        };
      });
      if (st.cnt !== '0 / 12') vpIssues.push(`${w}:#cnt=${st.cnt}`);
      if (!st.hasHeadParent) vpIssues.push(`${w}:缺.head-parent`);
      if (!st.hasHeadNarrate) vpIssues.push(`${w}:缺.head-narrate`);
      if (!st.leftHasCat || !st.leftHasBag || !st.rightHasBoard) vpIssues.push(`${w}:左右页归位缺失`);
      if (w >= 820 && !(m.spreadDisplay === 'grid' && m.spreadCols === 2)) {
        vpIssues.push(`${w}:.book-spread非2列(${m.spreadDisplay}/${m.spreadCols})`);
      }
      if (w >= 820 && st.bagMaxW !== 'none') vpIssues.push(`${w}:.bag maxWidth=${st.bagMaxW}`);
      if (w === 1280 && st.bagW <= 276) vpIssues.push(`1280:.bag宽度未展开(${st.bagW}px)`);
      if (w === 1280 && st.boardCols !== 3) vpIssues.push(`1280:#board非3列(${st.boardCols})`);
      if (m.overflow > 2) vpIssues.push(`${w}:溢出${m.overflow}px`);
      if (m.outOfBounds.length) vpIssues.push(`${w}:越界${m.outOfBounds.join(',')}`);
      if (m.smallTaps.length) vpIssues.push(`${w}:小触区${m.smallTaps.join(',')}`);
    }
    check('A1.1 四视口对开布局、顶栏控件与宽屏3列翻牌桌', vpIssues.length === 0 && errors.length === 0,
      vpIssues.length ? vpIssues.join(' ; ') : '4档 OK, 0 pageerror');

    /* B2. 1280px .pc-whisper 按 eq_role 显示/隐藏 */
    const a1Whisper = await checkRoleWhisper(page);
    check('A1.2 1280px .pc-whisper 随 eq_role 切换',
      a1Whisper.exists && a1Whisper.childHidden && a1Whisper.parentVisible && a1Whisper.textLen > 4,
      JSON.stringify(a1Whisper));

    /* B3. 完整 3 轮 12 对翻牌 -> .keepsake 结算 + eq_a1 落盘 */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(toUrl('a1-emotion-match'), { waitUntil: 'load' });
    await page.waitForTimeout(160);
    await page.evaluate(() => { try { localStorage.removeItem('eq_a1'); } catch {} });

    for (let round = 0; round < 3; round++) {
      for (let pair = 0; pair < 4; pair++) {
        const pairIdx = await page.evaluate(() => {
          const faceIdx = state.cards.findIndex((c) => !c.done && c.type === 'face');
          if (faceIdx < 0) return null;
          const k = state.cards[faceIdx].k;
          const wordIdx = state.cards.findIndex((c) => !c.done && c.type === 'word' && c.k === k);
          return [faceIdx, wordIdx];
        });
        if (!pairIdx) break;
        await page.click(`#board [data-i="${pairIdx[0]}"]`);
        await page.waitForTimeout(40);
        await page.click(`#board [data-i="${pairIdx[1]}"]`);
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(round < 2 ? 1450 : 750);
    }

    const a1End = await page.evaluate(() => {
      const ks = document.querySelector('.keepsake');
      const stamp = document.querySelector('.keepsake .sticker-stamp');
      const chat = document.querySelector('.keepsake .parent-chat-card');
      const stars = document.querySelector('.stars');
      const cnt = document.getElementById('cnt')?.textContent?.trim() || '';
      const saved = !!localStorage.getItem('eq_a1');
      return {
        hasKeepsake: !!ks,
        hasStamp: !!stamp,
        hasChat: !!chat,
        noStars: stars === null,
        cnt,
        saved,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    const a1FlowOk = a1End.hasKeepsake && a1End.hasStamp && a1End.hasChat && a1End.noStars
      && a1End.cnt === '12 / 12' && a1End.saved && a1End.overflow <= 2 && errors.length === 0;
    check('A1.3 完整12对配对与贴纸结算(eq_a1)', a1FlowOk, JSON.stringify({ a1End, errors: errors.length }));

    await ctx.close();
  }

  /* ============================================================
     Suite C: d2-breathing-bottle（日常冷静工具标杆）
     ============================================================ */
  {
    const d2Src = fs.readFileSync(path.join(GAMES, 'src', 'd2-breathing-bottle', 'index.html'), 'utf8');
    const regress12SrcOk = /state\.view === 'closing' \|\| state\.ended/.test(d2Src)
      && /先停下来，也是一个开始/.test(d2Src);
    check('D2.0 源码保留 regress #12 防重入与零次文案', regress12SrcOk,
      regress12SrcOk ? 'OK' : '缺少防重入守卫或零次文案');

    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    /* C1. 4 视口选模式页对开布局 + 顶栏 #vibeBtn + 家长锦囊（无朗读）+ 无过关/闯关词 */
    const vpIssues = [];
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(toUrl('d2-breathing-bottle'), { waitUntil: 'load' });
      await page.waitForTimeout(180);
      const m = await measureViewport(page);
      const st = await page.evaluate(() => {
        const vibe = document.getElementById('vibeBtn');
        const hp = document.querySelector('.play-head .head-parent');
        const hn = document.querySelector('.play-head .head-narrate');
        const text = document.body.innerText || '';
        const hasQuizWords = /过关|闯关/.test(text);
        const leftHasCanvas = !!document.querySelector('.book-left canvas');
        const rightHasModes = document.querySelectorAll('.book-right #modes .chip').length === 4;
        return {
          hasVibe: !!(vibe && vibe.offsetParent !== null),
          hasHeadParent: !!(hp && hp.offsetParent !== null),
          noNarrate: hn === null,
          hasQuizWords,
          leftHasCanvas,
          rightHasModes,
        };
      });
      if (!st.hasVibe) vpIssues.push(`${w}:缺#vibeBtn`);
      if (!st.hasHeadParent) vpIssues.push(`${w}:缺.head-parent`);
      if (!st.noNarrate) vpIssues.push(`${w}:不应挂载.head-narrate`);
      if (st.hasQuizWords) vpIssues.push(`${w}:含过关/闯关词`);
      if (!st.leftHasCanvas || !st.rightHasModes) vpIssues.push(`${w}:左右页布局缺失(${st.leftHasCanvas}/${st.rightHasModes})`);
      if (w >= 820 && !(m.spreadDisplay === 'grid' && m.spreadCols === 2)) {
        vpIssues.push(`${w}:选模式页.book-spread非2列(${m.spreadDisplay}/${m.spreadCols})`);
      }
      if (m.overflow > 2) vpIssues.push(`${w}:溢出${m.overflow}px`);
      if (m.outOfBounds.length) vpIssues.push(`${w}:越界${m.outOfBounds.join(',')}`);
      if (m.smallTaps.length) vpIssues.push(`${w}:小触区${m.smallTaps.join(',')}`);
    }
    check('D2.1 四视口冷静工具选模式对开布局与顶栏', vpIssues.length === 0 && errors.length === 0,
      vpIssues.length ? vpIssues.join(' ; ') : '4档 OK, 0 pageerror');

    /* C2. 1280px .pc-whisper 按 eq_role 显示/隐藏 & #vibeBtn 开关 */
    const d2Whisper = await checkRoleWhisper(page);
    const vibeToggleOk = await page.evaluate(() => {
      const btn = document.getElementById('vibeBtn');
      const before = btn.getAttribute('aria-pressed');
      btn.click();
      const after = btn.getAttribute('aria-pressed');
      btn.click();
      const restored = btn.getAttribute('aria-pressed');
      return before !== after && before === restored;
    });
    check('D2.2 1280px .pc-whisper 与 #vibeBtn 震动开关',
      d2Whisper.exists && d2Whisper.childHidden && d2Whisper.parentVisible && d2Whisper.textLen > 4 && vibeToggleOk,
      JSON.stringify({ d2Whisper, vibeToggleOk }));

    /* C3. 呼吸中对开布局（1280px 2列）+ 随时收好 -> 工具陪伴态（无星无撒花 + 零次文案 + 防重入 + eq_d2） */
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(toUrl('d2-breathing-bottle'), { waitUntil: 'load' });
    await page.waitForTimeout(160);
    await page.evaluate(() => { try { localStorage.removeItem('eq_d2'); } catch {} });

    await page.click('#startBtn');
    await page.waitForTimeout(260);
    const playSpread = await measureViewport(page);
    const playCheck = await page.evaluate(() => ({
      leftBottle: !!document.querySelector('.book-left #bottle'),
      rightDone: !!document.querySelector('.book-right #doneBtn'),
      noQuizWords: !/过关|闯关/.test(document.body.innerText || ''),
    }));

    // 随时收好（0次呼吸）-> 收尾屏 -> 验证防重入 -> 直接看结果
    await page.click('#doneBtn');
    await page.waitForTimeout(180);
    const closingGuardOk = await page.evaluate(() => {
      const prevHtml = document.getElementById('screen').innerHTML;
      const beforeView = state.view;
      startClosing(); // 重入调用应直接返回
      return beforeView === 'closing' && document.getElementById('screen').innerHTML === prevHtml;
    });

    await page.click('#skipBtn');
    await page.waitForTimeout(260);
    const d2End = await page.evaluate(() => {
      const ks = document.querySelector('#screen .keepsake.is-tool');
      const stamp = document.querySelector('#screen .sticker-stamp')?.textContent || '';
      const text = document.getElementById('screen')?.innerText || '';
      const noStars = document.querySelector('.stars') === null;
      const noConfetti = document.querySelector('.confetti') === null;
      const saved = !!localStorage.getItem('eq_d2');
      return {
        isToolKeepsake: !!ks,
        stamp,
        hasZeroCopy: text.includes('先停下来，也是一个开始') && !text.includes('呼吸了 0 次'),
        noQuizWords: !/过关|闯关/.test(text),
        noStars,
        noConfetti,
        saved,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });

    const d2FlowOk = playSpread.spreadDisplay === 'grid' && playSpread.spreadCols === 2
      && playSpread.overflow <= 2 && playCheck.leftBottle && playCheck.rightDone && playCheck.noQuizWords
      && closingGuardOk && d2End.isToolKeepsake && d2End.hasZeroCopy && d2End.noQuizWords
      && d2End.noStars && d2End.noConfetti && d2End.saved && d2End.overflow <= 2 && errors.length === 0;
    check('D2.3 呼吸对开舞台、随时收好与工具陪伴结算(eq_d2)', d2FlowOk,
      JSON.stringify({ playCols: playSpread.spreadCols, playCheck, closingGuardOk, d2End, errors: errors.length }));

    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n共 ${results.length} 项标杆断言，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
