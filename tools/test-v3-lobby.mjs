#!/usr/bin/env node
/**
 * eq-games v3 奶油绘本大厅（games/index.html）自动化验收测试
 * 用法：node tools/test-v3-lobby.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const LOBBY_FILE = path.join(ROOT, 'games', 'index.html');
const LOBBY_URL = 'file:///' + LOBBY_FILE.replace(/\\/g, '/');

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
  } catch { /* 试下一个候选 */ }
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

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

const DATA_FIELD_RE = /\b(?:em|emo|emoji|icon|art|role|face|name|t)\s*:\s*(['"])(?:\\.|(?!\1)[^\\])*\1/g;
const FUNCTIONAL_RE = /[←→↑↓↔↩↪⇒⇨▶◀▲▼★☆✓✔✕✖⚠✅❌⛔✨⭐⏳⌛♟♞☀☁🔊🔇🔉\uFE0F\u200D]/g;
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FA}]/gu;

/* 1a. 产物静态断言 */
const html = fs.readFileSync(LOBBY_FILE, 'utf8');
const kb = fs.statSync(LOBBY_FILE).size / 1024;
const lobbyIds = [...html.matchAll(/id:'([a-z0-9]+)'/g)].map((m) => m[1]);
const lobbyDirs = [...html.matchAll(/dir:'([^']+)'/g)].map((m) => m[1]);
const shelves = [...html.matchAll(/shelf:'([a-z0-9]+)'/g)].map((m) => m[1]);
const uniqIds = new Set(lobbyIds);
const uniqDirs = new Set(lobbyDirs);
const scanEmoji = html.replace(DATA_FIELD_RE, '').replace(FUNCTIONAL_RE, '');
const foundEmoji = [...new Set(scanEmoji.match(EMOJI_RE) || [])];

const browser = await chromium.launch({ executablePath: CHROME });

try {
  /* 1b + 2 + 3 + 4 + 5. 常规交互（390px 移动视口） */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(LOBBY_URL, { waitUntil: 'load' });
    await page.waitForTimeout(750);

    const domCheck1 = await page.evaluate(() => ({
      noMap: document.querySelector('.map') === null && document.querySelector('svg.road') === null,
      noAutoSheet: document.querySelector('#eq-sheet.show') === null,
    }));

    const pass1 = kb <= 360
      && lobbyIds.length === 53 && uniqIds.size === 53
      && lobbyDirs.length === 53 && uniqDirs.size === 53
      && shelves.length === 9
      && foundEmoji.length === 0
      && domCheck1.noMap;
    check(
      '1. 产物断言（≤360KB / 53唯一项 / 9分册 / 零emoji / 无蛇形地图）',
      pass1,
      `${kb.toFixed(1)}KB, ids=${uniqIds.size}/${lobbyIds.length}, dirs=${uniqDirs.size}/${lobbyDirs.length}, shelves=${shelves.length}, emoji=${foundEmoji.length}, noMap=${domCheck1.noMap}`,
    );

    /* 2. 心情台原地推荐（不自动弹遮罩；点生气原地出现 3 张推荐卡含呼吸魔法瓶，直达 ./d2-breathing-bottle/index.html） */
    let pass2 = false;
    let detail2 = `noAutoSheet=${domCheck1.noAutoSheet}`;
    const angryBtn = page.locator('[data-mood="angry"]').first();
    if (await angryBtn.count() > 0 && domCheck1.noAutoSheet) {
      await angryBtn.click();
      await page.waitForTimeout(160);
      const recInfo = await page.evaluate(() => {
        const sheetShown = !!document.querySelector('#eq-sheet.show');
        const recs = [...document.querySelectorAll('.mood-rec-card, [data-mood-rec]')];
        const links = recs.map((el) => {
          const a = el.tagName === 'A' ? el : el.querySelector('a[href]');
          return { text: (el.textContent || '').trim(), href: a ? a.getAttribute('href') : '' };
        });
        const bottle = links.find((x) => x.text.includes('呼吸魔法瓶') && x.href === './d2-breathing-bottle/index.html');
        return { sheetShown, count: recs.length, bottle: !!bottle, hrefs: links.map((x) => x.href) };
      });
      /* 点击推荐卡，验证不经过中间 sheet 且记录 open_game 埋点（拦截跳转以保持页内断言） */
      const clickInfo = await page.evaluate(() => {
        const a = document.querySelector('a[data-mood-rec="d2"]');
        if (!a) return { ok: false };
        a.addEventListener('click', (e) => e.preventDefault(), { once: true });
        a.click();
        const evts = (window.__telemetry && window.__telemetry.events) || [];
        const tracked = evts.some((ev) => ev.type === 'open_game' && ev.gameId === 'd2');
        const sheetShown = !!document.querySelector('#eq-sheet.show');
        return { ok: tracked && !sheetShown, tracked, sheetShown };
      });
      pass2 = !recInfo.sheetShown && recInfo.count === 3 && recInfo.bottle && clickInfo.ok;
      detail2 = `noAutoSheet=${domCheck1.noAutoSheet}, sheetShown=${recInfo.sheetShown}, recs=${recInfo.count}, bottleDirect=${recInfo.bottle}, tracked=${clickInfo.tracked}, hrefs=[${recInfo.hrefs.join(',')}]`;
    } else {
      detail2 += ', missing [data-mood="angry"]';
    }
    check('2. 心情台非弹窗与生气原地 3 推荐直达', pass2, detail2);

    /* 3. 随时工具条：D2/D5/A3/F1/F2 共 5 项直达入口 */
    const toolsInfo = await page.evaluate(() => {
      const expected = [
        './d2-breathing-bottle/index.html',
        './d5-emotion-thermometer/index.html',
        './a3-mood-quadrant/index.html',
        './f1-gratitude-jar/index.html',
        './f2-family-meeting/index.html',
      ];
      const items = [...document.querySelectorAll('[data-tool-id], .tool-card')];
      const hrefs = items.map((el) => {
        const a = el.tagName === 'A' ? el : el.querySelector('a[href]');
        return a ? a.getAttribute('href') : '';
      });
      const hasAll = expected.every((h) => hrefs.includes(h));
      return { count: items.length, hasAll, hrefs };
    });
    check(
      '3. 随时工具条 5 项直达入口（D2/D5/A3/F1/F2）',
      toolsInfo.count === 5 && toolsInfo.hasAll,
      `count=${toolsInfo.count}, hasAll=${toolsInfo.hasAll}`,
    );

    /* 4. 跨全站年龄/亲子筛选（先切 E 章 -> 5-7岁 >=10 零空屏 -> 亲子共玩含 F 组 -> 全部恢复单分册） */
    let pass4 = false;
    let detail4 = '';
    const shelfE = page.locator('[data-shelf="e"]:visible').first();
    const age57 = page.locator('[data-filter="5-7"]:visible').first();
    const famBtn = page.locator('[data-filter="family"]:visible').first();
    const allBtn = page.locator('[data-filter="all"]:visible').first();
    if (await shelfE.count() > 0 && await age57.count() > 0 && await famBtn.count() > 0 && await allBtn.count() > 0) {
      await shelfE.click();
      await page.waitForTimeout(100);
      const eCount = await page.locator('.gcard:visible').count();

      await age57.click();
      await page.waitForTimeout(120);
      const ageState = await page.evaluate(() => ({
        cards: document.querySelectorAll('.gcard').length,
        groups: document.querySelectorAll('.filter-group').length,
        hasEmpty: !!document.querySelector('.empty'),
      }));

      await famBtn.click();
      await page.waitForTimeout(120);
      const famState = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('.gcard')].map((el) => el.getAttribute('data-game-id'));
        const hasF = ['f1', 'f2', 'f3', 'f4'].every((k) => ids.includes(k));
        return { count: ids.length, hasF, hasD2: ids.includes('d2') };
      });

      await allBtn.click();
      await page.waitForTimeout(120);
      const backState = await page.evaluate(() => ({
        cards: document.querySelectorAll('.gcard').length,
        groups: document.querySelectorAll('.filter-group').length,
        ids: [...document.querySelectorAll('.gcard')].map((el) => el.getAttribute('data-game-id')),
      }));
      const restoredE = backState.groups === 0 && backState.cards === 4 && backState.ids.includes('e1');

      /* 再次切到 5-7岁，点击 A 分册也能准确恢复单分册 */
      await age57.click();
      await page.waitForTimeout(80);
      await page.locator('[data-shelf="a"]:visible').first().click();
      await page.waitForTimeout(100);
      const backA = await page.evaluate(() => ({
        cards: document.querySelectorAll('.gcard').length,
        groups: document.querySelectorAll('.filter-group').length,
        ids: [...document.querySelectorAll('.gcard')].map((el) => el.getAttribute('data-game-id')),
      }));
      const restoredA = backA.groups === 0 && backA.cards === 6 && backA.ids.includes('a1');

      pass4 = eCount === 4 && ageState.cards >= 10 && ageState.groups >= 2 && !ageState.hasEmpty
        && famState.hasF && famState.hasD2 && famState.count >= 15
        && restoredE && restoredA;
      detail4 = `E=${eCount}, 5-7=${ageState.cards}(groups=${ageState.groups}), family=${famState.count}(hasF=${famState.hasF}), restoredE=${restoredE}, restoredA=${restoredA}`;
    } else {
      detail4 = 'missing shelf/filter controls';
    }
    check('4. 跨全站年龄/亲子筛选与单分册恢复', pass4, detail4);

    /* 5. 双视角切换与 eq_role 持久化 */
    let pass5 = false;
    let detail5 = '';
    const parentRoleBtn = page.locator('[data-role-btn="parent"]:visible').first();
    const childRoleBtn = page.locator('[data-role-btn="child"]:visible').first();
    if (await parentRoleBtn.count() > 0 && await childRoleBtn.count() > 0) {
      await parentRoleBtn.click();
      await page.waitForTimeout(100);
      const pState = await page.evaluate(() => {
        const notes = [...document.querySelectorAll('.gcard .parent-note')];
        const allVis = notes.length > 0 && notes.every((n) => getComputedStyle(n).display !== 'none' && (n.textContent || '').trim().length > 4);
        return {
          ls: localStorage.getItem('eq_role'),
          bodyRole: document.body.dataset.role,
          notes: notes.length,
          allVis,
        };
      });

      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(140);
      const afterReloadRole = await page.evaluate(() => ({
        ls: localStorage.getItem('eq_role'),
        bodyRole: document.body.dataset.role,
      }));

      await page.locator('[data-role-btn="child"]:visible').first().click();
      await page.waitForTimeout(100);
      const cState = await page.evaluate(() => {
        const speaks = [...document.querySelectorAll('.gcard .card-speak')];
        const allVis = speaks.length > 0 && speaks.every((b) => getComputedStyle(b).display !== 'none');
        const notesHidden = [...document.querySelectorAll('.gcard .parent-note')].every((n) => getComputedStyle(n).display === 'none');
        return {
          ls: localStorage.getItem('eq_role'),
          bodyRole: document.body.dataset.role,
          speaks: speaks.length,
          allVis,
          notesHidden,
        };
      });

      pass5 = pState.ls === 'parent' && pState.bodyRole === 'parent' && pState.allVis
        && afterReloadRole.ls === 'parent' && afterReloadRole.bodyRole === 'parent'
        && cState.ls === 'child' && cState.bodyRole === 'child' && cState.allVis && cState.notesHidden;
      detail5 = `parent=${pState.allVis}(ls=${pState.ls}), reload=${afterReloadRole.bodyRole}, childSpeak=${cState.allVis}(hiddenNote=${cState.notesHidden})`;
    } else {
      detail5 = 'missing role toggle buttons';
    }
    check('5. 双视角切换与 eq_role 持久化', pass5, detail5);

    /* 6. 老进度无缝转贴纸 + 损坏 eq_mood 容错 */
    await page.evaluate(() => {
      localStorage.setItem('eq_a1', '1');
      localStorage.setItem('eq_d2', '1');
      localStorage.setItem('eq_mood', '{bad');
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(160);
    let pass6 = false;
    let detail6 = '';
    const stickerNav = page.locator('[data-view-btn="stickers"]:visible').first();
    if (await stickerNav.count() > 0) {
      await stickerNav.click();
      await page.waitForTimeout(120);
      const stkState = await page.evaluate(() => {
        const view = document.getElementById('stickersView');
        const text = view ? view.textContent || '' : '';
        const a1 = document.querySelector('[data-sticker-id="a1"]');
        const d2 = document.querySelector('[data-sticker-id="d2"]');
        const a2 = document.querySelector('[data-sticker-id="a2"]');
        return {
          visible: !!view && !view.hidden,
          hasRatio: /2\s*\/\s*53/.test(text),
          a1Lit: !!a1 && a1.classList.contains('is-lit'),
          d2Lit: !!d2 && d2.classList.contains('is-lit'),
          a2Off: !!a2 && !a2.classList.contains('is-lit'),
        };
      });
      pass6 = errors.length === 0 && stkState.visible && stkState.hasRatio && stkState.a1Lit && stkState.d2Lit && stkState.a2Off;
      detail6 = `errors=${errors.length}, ratio=${stkState.hasRatio}, a1=${stkState.a1Lit}, d2=${stkState.d2Lit}, a2Off=${stkState.a2Off}`;
    } else {
      detail6 = 'missing stickers nav button';
    }
    check('6. 老进度 eq_a1/eq_d2 无缝转贴纸与损坏 eq_mood 容错', pass6, detail6);
    await ctx.close();
  }

  /* 7. Storage 禁用降级 */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new Error('blocked'); },
      });
    });
    await page.goto(LOBBY_URL, { waitUntil: 'load' });
    await page.waitForTimeout(200);
    const angry = page.locator('[data-mood="angry"]').first();
    if (await angry.count() > 0) await angry.click();
    const roleP = page.locator('[data-role-btn="parent"]:visible').first();
    if (await roleP.count() > 0) await roleP.click();
    const stk = page.locator('[data-view-btn="stickers"]:visible').first();
    if (await stk.count() > 0) await stk.click();
    const alb = page.locator('[data-view-btn="album"]:visible').first();
    if (await alb.count() > 0) await alb.click();
    await page.waitForTimeout(120);
    const hasCards = await page.locator('.gcard').count();
    check(
      '7. Storage 禁用安全降级 0 pageerror',
      errors.length === 0 && hasCards > 0,
      `pageerrors=${errors.length}, cards=${hasCards}${errors.length ? ' (' + errors[0] + ')' : ''}`,
    );
    await ctx.close();
  }

  /* 8. 四档视口布局（320 / 390 / 820 / 1280） */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const vpReport = {};

    for (const w of [320, 390, 820, 1280]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.goto(LOBBY_URL, { waitUntil: 'load' });
      await page.waitForTimeout(180);
      vpReport[w] = await page.evaluate((vw) => {
        const isVis = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        };
        const wall = document.querySelector('.card-wall');
        const cols = wall ? getComputedStyle(wall).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
        const side = document.querySelector('.pc-sidebar');
        const sideW = side ? Math.round(side.getBoundingClientRect().width) : 0;
        const smallTaps = [...document.querySelectorAll('button, .tool-card, .mood-rec-card')].filter((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 && r.height < 47.5;
        }).length;
        return {
          overflow: document.documentElement.scrollWidth - vw,
          mobileNav: isVis('.mobile-tabbar'),
          tabletTopNav: isVis('.tablet-topnav'),
          shelfStrip: isVis('.shelf-strip'),
          pcSidebar: isVis('.pc-sidebar'),
          sideW,
          cols,
          smallTaps,
        };
      }, w);
    }

    const ok320 = vpReport[320].overflow <= 2 && vpReport[320].smallTaps === 0;
    const ok390 = vpReport[390].overflow <= 2 && vpReport[390].smallTaps === 0 && vpReport[390].mobileNav && !vpReport[390].pcSidebar;
    const ok820 = vpReport[820].overflow <= 2 && vpReport[820].smallTaps === 0 && !vpReport[820].mobileNav && vpReport[820].tabletTopNav && vpReport[820].cols === 3;
    const ok1280 = vpReport[1280].overflow <= 2 && vpReport[1280].smallTaps === 0 && !vpReport[1280].mobileNav && !vpReport[1280].shelfStrip
      && vpReport[1280].pcSidebar && vpReport[1280].sideW >= 240 && vpReport[1280].cols >= 3;

    check(
      '8. 四档视口布局（320/390/820/1280 三端原生结构、触区≥48px与零横向溢出）',
      errors.length === 0 && ok320 && ok390 && ok820 && ok1280,
      `320(ov=${vpReport[320].overflow},taps=${vpReport[320].smallTaps}) 390(ov=${vpReport[390].overflow},taps=${vpReport[390].smallTaps},mNav=${vpReport[390].mobileNav},side=${vpReport[390].pcSidebar}) 820(ov=${vpReport[820].overflow},taps=${vpReport[820].smallTaps},mNav=${vpReport[820].mobileNav},tNav=${vpReport[820].tabletTopNav},cols=${vpReport[820].cols}) 1280(ov=${vpReport[1280].overflow},taps=${vpReport[1280].smallTaps},mNav=${vpReport[1280].mobileNav},strip=${vpReport[1280].shelfStrip},side=${vpReport[1280].pcSidebar}/${vpReport[1280].sideW}px,cols=${vpReport[1280].cols})`,
    );

    /* 9. 审阅修复回归：整卡热区（开始玩 >）可点击、#albumView 间距与顶栏重置、G2 家长角标题、音效双键同步 */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LOBBY_URL, { waitUntil: 'load' });
    await page.waitForTimeout(160);

    /* 9a & 9b: 整卡热区点击 .gcard-go-txt 命中 .gcard-link 并记 open_game，点 .card-speak 不跳转；#albumView gap>0 且 .lobby-top 无多余顶部 padding */
    const cardAndLayout = await page.evaluate(() => {
      const album = document.getElementById('albumView');
      const albumCs = getComputedStyle(album);
      const albumGap = parseFloat(albumCs.rowGap || albumCs.gap || '0') || 0;
      const topCs = getComputedStyle(document.querySelector('.lobby-top'));
      const topPad = parseFloat(topCs.paddingTop || '0') || 0;
      const topMarginBottom = parseFloat(topCs.marginBottom || '0') || 0;

      const card = document.querySelector('.gcard[data-game-id="a1"]');
      const link = card.querySelector('a.gcard-link');
      const goTxt = card.querySelector('.gcard-go-txt');
      const speakBtn = card.querySelector('.card-speak');
      goTxt.scrollIntoView({ block: 'center' });
      const gr = goTxt.getBoundingClientRect();
      const sr = speakBtn.getBoundingClientRect();
      const hitGo = document.elementFromPoint(gr.left + gr.width / 2, gr.top + gr.height / 2);
      const hitSpeak = document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);

      let navigatedOnGo = false;
      link.addEventListener('click', (e) => { navigatedOnGo = true; e.preventDefault(); }, { once: true });
      hitGo.click();
      const evtsAfterGo = ((window.__telemetry && window.__telemetry.events) || []).filter((e) => e.type === 'open_game' && e.gameId === 'a1').length;

      let navigatedOnSpeak = false;
      link.addEventListener('click', (e) => { navigatedOnSpeak = true; e.preventDefault(); }, { once: true });
      hitSpeak.click();
      const evtsAfterSpeak = ((window.__telemetry && window.__telemetry.events) || []).filter((e) => e.type === 'open_game' && e.gameId === 'a1').length;

      return {
        albumGap,
        topPad,
        topMarginBottom,
        goHitsLink: hitGo === link,
        speakHitsBtn: hitSpeak === speakBtn || speakBtn.contains(hitSpeak),
        navigatedOnGo,
        trackedGo: evtsAfterGo >= 1,
        noNavOnSpeak: !navigatedOnSpeak && evtsAfterSpeak === evtsAfterGo,
      };
    });

    /* 9c: 仅预置 eq_g2（属于 g2 抗挫与自信），家长角应显示「抗挫与自信」而非「交友与边界」 */
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('eq_g2', '1');
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(140);
    await page.locator('[data-view-btn="parent"]:visible').first().click();
    await page.waitForTimeout(100);
    const parentG2 = await page.evaluate(() => {
      const txt = (document.getElementById('parentView')?.textContent || '');
      return { hasG2Title: txt.includes('抗挫与自信'), hasWrongG1: txt.includes('交友与边界') };
    });

    /* 9d: #soundBtn 与 #setSound 双向同步（aria-pressed + aria-label） */
    await page.locator('#settingsBtn').click();
    await page.waitForTimeout(100);
    const soundSync = await page.evaluate(() => {
      const topBtn = document.getElementById('soundBtn');
      const setBtn = document.getElementById('setSound');
      const snap = () => ({
        topPressed: topBtn.getAttribute('aria-pressed'),
        topLabel: topBtn.getAttribute('aria-label'),
        setPressed: setBtn.getAttribute('aria-pressed'),
      });
      const s0 = snap();
      setBtn.click();
      const s1 = snap();
      topBtn.click();
      const s2 = snap();
      return {
        s0, s1, s2,
        sync1: s1.topPressed === s1.setPressed && s1.topPressed !== s0.topPressed && s1.topLabel !== s0.topLabel,
        sync2: s2.topPressed === s2.setPressed && s2.topPressed === s0.topPressed && s2.topLabel === s0.topLabel,
      };
    });

    const pass9 = errors.length === 0
      && cardAndLayout.goHitsLink && cardAndLayout.speakHitsBtn && cardAndLayout.navigatedOnGo && cardAndLayout.trackedGo && cardAndLayout.noNavOnSpeak
      && cardAndLayout.albumGap >= 12 && cardAndLayout.topPad === 0 && cardAndLayout.topMarginBottom === 0
      && parentG2.hasG2Title && !parentG2.hasWrongG1
      && soundSync.sync1 && soundSync.sync2;
    check(
      '9. 审阅修复回归（整卡开始玩热区 / albumView间距 / G2家长角分册名 / 音效双键同步）',
      pass9,
      `goLink=${cardAndLayout.goHitsLink}/${cardAndLayout.navigatedOnGo}, speakNoNav=${cardAndLayout.noNavOnSpeak}, gap=${cardAndLayout.albumGap}px, topPad=${cardAndLayout.topPad}, g2Title=${parentG2.hasG2Title}/!g1=${!parentG2.hasWrongG1}, soundSync=${soundSync.sync1 && soundSync.sync2}`,
    );

    /* 10. 音效开关 eq_sound 持久化（关闭→打开→重载后保持开启且落盘 '1'，兼容旧 'true' 恢复） */
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(140);
    await page.locator('#soundBtn').click();
    await page.waitForTimeout(60);
    const soundOffState = await page.evaluate(() => ({
      isOn: window.SFX.isOn(),
      ls: localStorage.getItem('eq_sound'),
    }));
    await page.locator('#soundBtn').click();
    await page.waitForTimeout(60);
    const soundOnState = await page.evaluate(() => ({
      isOn: window.SFX.isOn(),
      ls: localStorage.getItem('eq_sound'),
    }));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(140);
    const soundAfterReload = await page.evaluate(() => ({
      isOn: window.SFX.isOn(),
      ls: localStorage.getItem('eq_sound'),
      pressed: document.getElementById('soundBtn')?.getAttribute('aria-pressed'),
    }));
    await page.evaluate(() => { localStorage.setItem('eq_sound', 'true'); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(140);
    const legacyTrueRecover = await page.evaluate(() => ({
      isOn: window.SFX.isOn(),
    }));
    const pass10 = errors.length === 0
      && soundOffState.isOn === false && soundOffState.ls === '0'
      && soundOnState.isOn === true && soundOnState.ls === '1'
      && soundAfterReload.isOn === true && soundAfterReload.ls === '1' && soundAfterReload.pressed === 'true'
      && legacyTrueRecover.isOn === true;
    check(
      '10. 音效开关 eq_sound 持久化（关→开→重载仍开且落盘 1，旧 true 自动恢复）',
      pass10,
      `off=${soundOffState.isOn}/${soundOffState.ls}, on=${soundOnState.isOn}/${soundOnState.ls}, reload=${soundAfterReload.isOn}/${soundAfterReload.ls}/pressed=${soundAfterReload.pressed}, legacyTrue=${legacyTrueRecover.isOn}`,
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n共 ${results.length} 项断言，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
