#!/usr/bin/env node
/**
 * eq-games v3 敏感主题专项验收测试（g7 / g14 / g15）
 * 覆盖 390 / 820 / 1280 三档视口与全部临床/儿童安全豁免条款
 * 用法：node tools/test-v3-sensitive.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const GAMES = path.join(ROOT, 'games');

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

const VIEWPORTS = [
  { name: '390', width: 390, height: 844, expectTwoCol: false },
  { name: '820', width: 820, height: 1180, expectTwoCol: true },
  { name: '1280', width: 1280, height: 800, expectTwoCol: true },
];

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

function pageUrl(dir) {
  return 'file:///' + path.join(GAMES, dir, 'index.html').replace(/\\/g, '/');
}

async function checkSpreadLayout(page, selector, expectTwoCol) {
  return page.evaluate(({ sel, twoCol }) => {
    const el = document.querySelector(sel);
    if (!el) return { ok: false, reason: 'missing ' + sel };
    const cs = getComputedStyle(el);
    const cols = cs.display === 'grid' && cs.gridTemplateColumns
      ? cs.gridTemplateColumns.trim().split(/\s+/).length
      : 1;
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    const ok = twoCol ? (cs.display === 'grid' && cols === 2 && !overflow) : (cols === 1 && !overflow);
    return { ok, display: cs.display, cols, overflow, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth };
  }, { sel: selector, twoCol: expectTwoCol });
}

const browser = await chromium.launch({ executablePath: CHROME });

try {
  /* ==================== 1. g7-friend-detector ==================== */
  for (const vp of VIEWPORTS) {
    const tag = `[g7@${vp.name}]`;
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(pageUrl('g7-friend-detector'), { waitUntil: 'load' });
    await page.waitForTimeout(150);

    /* s0 安全开场 + 单一共享 .play-head + parentTip */
    const s0Info = await page.evaluate(() => {
      const s0 = document.getElementById('s0');
      const s0Vis = !!s0 && s0.offsetParent !== null;
      const text = s0 ? s0.textContent : '';
      const heads = document.querySelectorAll('.play-head').length;
      const parentBtn = document.querySelector('.play-head .head-parent');
      const parentH = parentBtn ? parentBtn.getBoundingClientRect().height : 0;
      const startBtn = document.getElementById('start');
      const startH = startBtn ? startBtn.getBoundingClientRect().height : 0;
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      return {
        s0Vis,
        hasSkipDisclosure: text.includes('随时跳过'),
        heads,
        parentH,
        startH,
        overflow,
      };
    });
    check(
      `${tag} s0 安全开场与共享页眉`,
      s0Info.s0Vis && s0Info.hasSkipDisclosure && s0Info.heads === 1 && s0Info.parentH >= 48 && s0Info.startH >= 48 && !s0Info.overflow,
      JSON.stringify(s0Info),
    );

    /* 进入 s1，检查对开双栏 + 全程负面卡锁定 cat-calm */
    await page.click('#start');
    await page.waitForTimeout(150);

    const spreadS1 = await checkSpreadLayout(page, '#s1 .book-spread', vp.expectTwoCol);
    check(`${tag} s1 .book-spread 布局`, spreadS1.ok, JSON.stringify(spreadS1));

    let negCardCount = 0;
    let calmLockViolations = [];

    for (let i = 0; i < 10; i++) {
      const cardMeta = await page.evaluate(() => {
        const sig = CONFIG.signals[state.idx];
        const calmSrc = UI.mascot('calm');
        const imgs = [...document.querySelectorAll('#s1 img')].map((im) => ({
          id: im.id || im.className,
          isCalm: im.src === calmSrc,
          srcHead: (im.src || '').slice(0, 40),
        }));
        return { idx: state.idx, real: sig.real, imgs };
      });

      if (!cardMeta.real) {
        negCardCount++;
        const badBefore = cardMeta.imgs.filter((x) => !x.isCalm);
        if (!cardMeta.imgs.length || badBefore.length) {
          calmLockViolations.push(`case#${cardMeta.idx}@before:${JSON.stringify(cardMeta.imgs)}`);
        }
      }

      /* 点击第一张判定按钮 */
      await page.click('#verdicts button');
      await page.waitForTimeout(100);

      if (!cardMeta.real) {
        const afterVerdict = await page.evaluate(() => {
          const calmSrc = UI.mascot('calm');
          return [...document.querySelectorAll('#s1 img')].every((im) => im.src === calmSrc);
        });
        if (!afterVerdict) calmLockViolations.push(`case#${cardMeta.idx}@afterVerdict`);

        /* 负面卡选择应对方式 */
        await page.click('#actsZ button');
        await page.waitForTimeout(100);

        const afterAct = await page.evaluate(() => {
          const calmSrc = UI.mascot('calm');
          return [...document.querySelectorAll('#s1 img')].every((im) => im.src === calmSrc);
        });
        if (!afterAct) calmLockViolations.push(`case#${cardMeta.idx}@afterAct`);
      }

      await page.click('#next');
      await page.waitForTimeout(100);
    }

    check(
      `${tag} 负面行为卡严格锁定 cat-calm（共 ${negCardCount} 张负面卡）`,
      negCardCount === 6 && calmLockViolations.length === 0,
      calmLockViolations.length ? calmLockViolations.join('; ') : '全部保持 cat-calm',
    );

    /* s2 求助三句话 */
    const spreadS2 = await checkSpreadLayout(page, '#s2 .book-spread', vp.expectTwoCol);
    check(`${tag} s2 .book-spread 布局`, spreadS2.ok, JSON.stringify(spreadS2));

    for (let step = 0; step < 3; step++) {
      await page.evaluate(() => {
        const want = CONFIG.help[state.seenP];
        const btn = [...document.querySelectorAll('#ppool button')].find((b) => b.getAttribute('data-p') === want);
        if (btn) btn.click();
      });
      await page.waitForTimeout(100);
    }

    const endG7 = await page.evaluate(() => {
      const res = document.querySelector('#resultHost .result');
      const keepsake = document.querySelector('#resultHost .keepsake');
      const title = document.querySelector('#resultHost h1, #resultHost .lt')?.textContent || '';
      const speakBtn = document.getElementById('eqSpeak');
      const saved = localStorage.getItem('eq_g7');
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      const whispers = [...document.querySelectorAll('.pc-whisper')].map((w) => w.textContent.trim());
      return {
        hasResult: !!res,
        hasKeepsake: !!keepsake,
        titleOk: /观察员|聪明/.test(title),
        hasSpeak: !!speakBtn && speakBtn.offsetParent !== null,
        saved: !!saved,
        overflow,
        whispersSynced: whispers.length > 0 && whispers.every((t) => t.length > 0 && t === whispers[0]),
      };
    });
    check(
      `${tag} 贴纸结算、eq_g7 落盘与朗读保留`,
      endG7.hasResult && endG7.hasKeepsake && endG7.titleOk && endG7.hasSpeak && endG7.saved && !endG7.overflow && endG7.whispersSynced && errors.length === 0,
      JSON.stringify({ ...endG7, errors: errors.length }),
    );

    await ctx.close();
  }

  /* ==================== 2. g14-big-changes ==================== */
  const G14_CLINICAL = '这一页只讲宠物、搬家、换老师三种变化，不涉及亲人离世；如果孩子正在经历亲人去世，建议先由你陪同、或寻求专业支持，不要单独让他玩这一页。';

  for (const vp of VIEWPORTS) {
    const tag = `[g14@${vp.name}]`;
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(pageUrl('g14-big-changes'), { waitUntil: 'load' });
    await page.waitForTimeout(150);

    const s0Info = await page.evaluate(() => {
      const s0 = document.getElementById('s0');
      const text = s0 ? s0.textContent : '';
      const heads = document.querySelectorAll('.play-head').length;
      const parentBtn = document.querySelector('.play-head .head-parent');
      const parentH = parentBtn ? parentBtn.getBoundingClientRect().height : 0;
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      return {
        s0Vis: !!s0 && s0.offsetParent !== null,
        hasParentCompanionship: text.includes('爸爸妈妈陪着') && text.includes('难过可以慢慢来'),
        heads,
        parentH,
        overflow,
      };
    });
    check(
      `${tag} s0 安全开场（含爸爸妈妈陪着）与共享页眉`,
      s0Info.s0Vis && s0Info.hasParentCompanionship && s0Info.heads === 1 && s0Info.parentH >= 48 && !s0Info.overflow,
      JSON.stringify(s0Info),
    );

    await page.click('#start');
    await page.waitForTimeout(150);

    const spreadS1 = await checkSpreadLayout(page, '#s1 .book-spread', vp.expectTwoCol);
    check(`${tag} s1 .book-spread 布局`, spreadS1.ok, JSON.stringify(spreadS1));

    const skipCheck = await page.evaluate(() => {
      const beforeHasPet = [...document.querySelectorAll('#topics button')].some((b) => b.textContent.includes('宠物'));
      document.getElementById('skipPet')?.click();
      const afterHasPet = [...document.querySelectorAll('#topics button')].some((b) => b.textContent.includes('宠物'));
      const skipBtnHidden = document.getElementById('skipPet')?.offsetParent === null;
      return { beforeHasPet, afterHasPet, skipBtnHidden };
    });
    check(
      `${tag} 跳过宠物题真实移除`,
      skipCheck.beforeHasPet && !skipCheck.afterHasPet && skipCheck.skipBtnHidden,
      JSON.stringify(skipCheck),
    );

    /* 选择搬家或转学，走完 4 步，测试输入转义 */
    await page.click('#topics button');
    await page.waitForTimeout(150);

    const spreadS2 = await checkSpreadLayout(page, '#s2 .book-spread', vp.expectTwoCol);
    check(`${tag} s2 .book-spread 布局`, spreadS2.ok, JSON.stringify(spreadS2));

    const inpH = await page.evaluate(() => {
      const ta = document.getElementById('ans');
      return ta ? ta.getBoundingClientRect().height : 0;
    });
    await page.fill('#ans', '<img src=x onerror="window.__xss=1">最舍不得旧书桌');
    await page.click('#next');
    await page.waitForTimeout(100);
    await page.click('#next');
    await page.waitForTimeout(100);
    await page.click('#next');
    await page.waitForTimeout(100);
    await page.click('#fg button');
    await page.waitForTimeout(100);
    await page.click('#next');
    await page.waitForTimeout(200);

    const endG14 = await page.evaluate((clinical) => {
      /* 再次调用 UI.parentTip 验证 data-keep-visible="true" 豁免不会被折叠 */
      if (window.UI?.parentTip) window.UI.parentTip({ title: '家长锦囊', text: '复查测试' });
      const pn = document.getElementById('parentNote');
      const mem = document.getElementById('memory');
      const keepsake = document.querySelector('#resultHost .keepsake');
      const speakBtn = document.getElementById('eqSpeak');
      const saved = localStorage.getItem('eq_g14');
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      const whispers = [...document.querySelectorAll('.pc-whisper')].map((w) => w.textContent.trim());
      return {
        keepAttr: pn?.getAttribute('data-keep-visible') === 'true',
        pnVisible: !!pn && pn.offsetParent !== null && !pn.classList.contains('is-tucked'),
        hasClinical: !!pn && pn.textContent.includes(clinical),
        xssSafe: window.__xss === undefined && !!mem && mem.querySelector('img') === null && mem.textContent.includes('<img'),
        hasKeepsake: !!keepsake,
        hasSpeak: !!speakBtn && speakBtn.offsetParent !== null,
        saved: !!saved,
        overflow,
        whispersSynced: whispers.length > 0 && whispers.every((t) => t.length > 0),
      };
    }, G14_CLINICAL);

    check(
      `${tag} s3 #parentNote 临床边界常驻可见、输入转义与落盘`,
      inpH >= 48 && endG14.keepAttr && endG14.pnVisible && endG14.hasClinical && endG14.xssSafe && endG14.hasKeepsake && endG14.hasSpeak && endG14.saved && !endG14.overflow && endG14.whispersSynced && errors.length === 0,
      JSON.stringify({ inpH: Math.round(inpH), ...endG14, errors: errors.length }),
    );

    await ctx.close();
  }

  /* ==================== 3. g15-body-owner ==================== */
  const G15_CLINICAL = '如果孩子说了“不”，对方还是继续，那时候需要你直接出面，不该让孩子一个人扛。';

  for (const vp of VIEWPORTS) {
    const tag = `[g15@${vp.name}]`;
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    /* 注入朗读监控：严格统计 speechSynthesis.speak 调用 */
    await page.addInitScript(() => {
      window.__speakCalls = [];
      if (!window.SpeechSynthesisUtterance) {
        window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      }
      if (window.speechSynthesis) {
        const origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
        window.speechSynthesis.speak = function (u) {
          window.__speakCalls.push(u && u.text ? u.text : String(u));
          try { return origSpeak(u); } catch {}
        };
      } else {
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            cancel() {},
            speak(u) { window.__speakCalls.push(u && u.text ? u.text : String(u)); },
          },
        });
      }
    });

    await page.goto(pageUrl('g15-body-owner'), { waitUntil: 'load' });
    await page.waitForTimeout(150);

    const s0Info = await page.evaluate(() => {
      const s0 = document.getElementById('s0');
      const text = s0 ? s0.textContent : '';
      const heads = document.querySelectorAll('.play-head').length;
      const parentBtn = document.querySelector('.play-head .head-parent');
      const parentH = parentBtn ? parentBtn.getBoundingClientRect().height : 0;
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      return {
        s0Vis: !!s0 && s0.offsetParent !== null,
        hasCsaBoundary: text.includes('就算对方是认识的人，你一样可以拒绝') && text.includes('你的身体属于你自己'),
        heads,
        parentH,
        overflow,
      };
    });
    check(
      `${tag} s0 身体界限开场与共享页眉`,
      s0Info.s0Vis && s0Info.hasCsaBoundary && s0Info.heads === 1 && s0Info.parentH >= 48 && !s0Info.overflow,
      JSON.stringify(s0Info),
    );

    await page.click('#start');
    await page.waitForTimeout(150);

    const spreadS1 = await checkSpreadLayout(page, '#s1 .book-spread', vp.expectTwoCol);
    check(`${tag} s1 .book-spread 布局`, spreadS1.ok, JSON.stringify(spreadS1));

    /* 走完 4 条守则的所有小题 */
    for (let guard = 0; guard < 20; guard++) {
      const inS2 = await page.evaluate(() => {
        const s2 = document.getElementById('s2');
        return !!s2 && s2.offsetParent !== null;
      });
      if (inS2) break;
      await page.evaluate(() => {
        const r = [CONFIG.rule1, CONFIG.rule2, CONFIG.rule3, CONFIG.rule4][state.step];
        const q = r.quiz[state.q];
        const btn = document.querySelector('#qs button[data-v="' + String(q.ok) + '"]');
        if (btn) btn.click();
      });
      await page.waitForTimeout(80);
      await page.click('#next');
      await page.waitForTimeout(80);
    }

    const spreadS2 = await checkSpreadLayout(page, '#s2 .book-spread', vp.expectTwoCol);
    check(`${tag} s2 .book-spread 布局`, spreadS2.ok, JSON.stringify(spreadS2));

    const trustInputH = await page.evaluate(() => {
      const el = document.getElementById('n0');
      return el ? el.getBoundingClientRect().height : 0;
    });
    await page.fill('#n0', '张妈妈');
    await page.fill('#n1', '李老师');
    await page.fill('#n2', '<b>王叔叔</b>');
    await page.click('#makeCard');
    await page.waitForTimeout(200);

    const endG15 = await page.evaluate((clinical) => {
      const autoSpeakCount = window.__speakCalls.length;
      if (window.UI?.parentTip) window.UI.parentTip({ title: '家长锦囊', text: '复查测试' });

      const pn = document.getElementById('parentNote');
      const card = document.getElementById('card');
      const keepsake = document.querySelector('#resultHost .keepsake');
      const speakBtn = document.getElementById('eqSpeak');
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;

      /* 检查全部 localStorage 不含真实姓名 */
      const allLS = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        allLS.push(k + '=' + localStorage.getItem(k));
      }
      const dump = allLS.join('\n');
      const noPiiInLS = !dump.includes('张妈妈') && !dump.includes('李老师') && !dump.includes('王叔叔');

      let eqG15 = null;
      try { eqG15 = JSON.parse(localStorage.getItem('eq_g15') || 'null'); } catch {}
      const keys = eqG15 ? Object.keys(eqG15).sort().join(',') : '';
      const eqG15Ok = !!eqG15 && keys === 'completed,n,t' && eqG15.completed === true && eqG15.n === 3 && typeof eqG15.t === 'number';

      /* 卡片中信任名单转义检查 */
      const cardEscaped = !!card && card.querySelector('b') === null && card.textContent.includes('<b>王叔叔</b>');

      /* 手动点击朗读按钮应触发 speak */
      const readBtn = document.getElementById('readCard');
      if (readBtn) readBtn.click();
      const afterManualSpeak = window.__speakCalls.length;

      return {
        autoSpeakCount,
        afterManualSpeak,
        noPiiInLS,
        eqG15Ok,
        eqG15,
        cardEscaped,
        keepAttr: pn?.getAttribute('data-keep-visible') === 'true',
        pnVisible: !!pn && pn.offsetParent !== null && !pn.classList.contains('is-tucked'),
        hasClinical: !!pn && pn.textContent.includes(clinical),
        hasKeepsake: !!keepsake,
        hasSpeak: !!speakBtn && speakBtn.offsetParent !== null,
        overflow,
      };
    }, G15_CLINICAL);

    check(
      `${tag} 0 自动朗读 + 手动朗读生效`,
      endG15.autoSpeakCount === 0 && endG15.afterManualSpeak > 0,
      `auto=${endG15.autoSpeakCount}, afterManual=${endG15.afterManualSpeak}`,
    );
    check(
      `${tag} 非 PII 存储 + 信任名单转义 + #parentNote 常驻可见`,
      trustInputH >= 48 && endG15.noPiiInLS && endG15.eqG15Ok && endG15.cardEscaped && endG15.keepAttr && endG15.pnVisible && endG15.hasClinical && endG15.hasKeepsake && endG15.hasSpeak && !endG15.overflow && errors.length === 0,
      JSON.stringify({ trustInputH: Math.round(trustInputH), ...endG15, errors: errors.length }),
    );

    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n共 ${results.length} 项断言，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
