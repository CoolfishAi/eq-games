#!/usr/bin/env node
/**
 * eq-games v3 母版层运行时与布局验收测试
 * 用法：node tools/test-v3-master.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const PAGE_FILE = path.join(ROOT, 'games', 'a1-emotion-match', 'index.html');
const PAGE_URL = 'file:///' + PAGE_FILE.replace(/\\/g, '/');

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

const NEW_ICONS = ['sticker', 'parent', 'tools', 'home', 'eye', 'chat', 'leaf', 'sun', 'walk', 'bookopen'];
const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await chromium.launch({ executablePath: CHROME });

try {
  /* 1. Storage 禁用场景 */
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
    await page.goto(PAGE_URL, { waitUntil: 'load' });
    await page.waitForTimeout(150);

    const res = await page.evaluate(() => {
      const hasRole = typeof window.UI?.role === 'function';
      const r = hasRole ? window.UI.role() : null;
      const bodyRole = document.body.dataset.role;
      let mountOk = false;
      let mountErr = '';
      try {
        const host = document.createElement('div');
        document.body.appendChild(host);
        window.UI.mountResult(host, { title: '收好了', sub: 'Storage 禁用测试', stickerKey: 'cat-pose-cheer' });
        mountOk = !!host.querySelector('.keepsake');
      } catch (e) {
        mountErr = e.message;
      }
      return { hasRole, r, bodyRole, mountOk, mountErr };
    });

    const pass = res.hasRole && res.r === 'child' && res.bodyRole === 'child' && res.mountOk && errors.length === 0;
    check(
      '1. Storage 禁用安全降级',
      pass,
      `role=${res.r}, dataset=${res.bodyRole}, keepsake=${res.mountOk}, mountErr=${res.mountErr || 'none'}, pageerrors=${errors.length}`,
    );
    await ctx.close();
  }

  /* 2-6. 常规桌面/移动测试页 */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(PAGE_URL, { waitUntil: 'load' });
    await page.waitForTimeout(150);

    /* 2. UI.parentTip() 挂载 .head-parent（≥48px）、打开 dialog、焦点进 #eqSheetX、Esc 关闭并还焦 */
    const tipInit = await page.evaluate(() => {
      if (typeof window.UI?.parentTip !== 'function') return { ok: false, reason: 'missing UI.parentTip' };
      const pnote = document.createElement('div');
      pnote.className = 'pnote';
      pnote.textContent = '普通家长提示：陪孩子慢慢说。';
      document.body.appendChild(pnote);

      const keep = document.createElement('div');
      keep.className = 'parentnote';
      keep.setAttribute('data-keep-visible', 'true');
      keep.textContent = '临床边界：如有持续困扰请咨询专业人员';
      document.body.appendChild(keep);

      const wrapKeep = document.createElement('div');
      wrapKeep.setAttribute('data-keep-visible', 'true');
      const innerNote = document.createElement('div');
      innerNote.className = 'tipcard';
      innerNote.textContent = '豁免容器内的提示保持可见';
      wrapKeep.appendChild(innerNote);
      document.body.appendChild(wrapKeep);

      window.UI.parentTip({ title: '家长锦囊', text: '试着用开放式问题聊聊刚才的选择。' });

      const btn = document.querySelector('.play-head .head-parent');
      const h = btn ? btn.getBoundingClientRect().height : 0;
      return {
        ok: !!btn,
        height: h,
        pnoteHidden: pnote.offsetParent === null && pnote.classList.contains('is-tucked'),
        keepVisible: keep.offsetParent !== null && !keep.classList.contains('is-tucked'),
        innerKeepVisible: innerNote.offsetParent !== null && !innerNote.classList.contains('is-tucked'),
      };
    });

    let drawerOk = false;
    let drawerDetail = tipInit.reason || `height=${Math.round(tipInit.height || 0)}px`;
    if (tipInit.ok) {
      await page.click('.play-head .head-parent');
      await page.waitForTimeout(160);
      const openState = await page.evaluate(() => {
        const dlg = document.querySelector('#eq-sheet.show .sheet[role="dialog"]');
        const x = document.getElementById('eqSheetX');
        const activeId = document.activeElement ? document.activeElement.id : '';
        const text = dlg ? dlg.textContent : '';
        return {
          hasDialog: !!dlg && dlg.getAttribute('aria-modal') === 'true',
          focusInX: !!x && activeId === 'eqSheetX',
          collectedText: text.includes('普通家长提示') && text.includes('开放式问题'),
          excludedKeep: !text.includes('临床边界'),
        };
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(140);
      const closedState = await page.evaluate(() => {
        const mask = document.getElementById('eq-sheet');
        const active = document.activeElement;
        return {
          closed: !mask || !mask.classList.contains('show'),
          focusReturned: !!active && active.classList.contains('head-parent'),
        };
      });
      drawerOk = tipInit.height >= 48 && openState.hasDialog && openState.focusInX && openState.collectedText && openState.excludedKeep && closedState.closed && closedState.focusReturned;
      drawerDetail = `h=${Math.round(tipInit.height)}px, dialog=${openState.hasDialog}, focusX=${openState.focusInX}, collected=${openState.collectedText}, exclKeep=${openState.excludedKeep}, closed=${closedState.closed}, focusBack=${closedState.focusReturned}`;
    }
    check('2. parentTip 抽屉与焦点管理', drawerOk, drawerDetail);

    /* 3. 普通 .pnote 隐藏，data-keep-visible="true"（及其子孙）保持可见 */
    check(
      '3. .pnote 收纳与 data-keep-visible 豁免',
      Boolean(tipInit.pnoteHidden && tipInit.keepVisible && tipInit.innerKeepVisible),
      `pnoteHidden=${tipInit.pnoteHidden}, keepVisible=${tipInit.keepVisible}, innerKeepVisible=${tipInit.innerKeepVisible}`,
    );

    /* 4. UI.mountResult() 贴纸纪念卡 & tool 模式 */
    const resCheck = await page.evaluate(() => {
      document.querySelectorAll('.confetti').forEach((el) => el.remove());
      const host = document.createElement('div');
      host.id = 'test-result-host';
      document.body.appendChild(host);

      window.UI.mountResult(host, { title: '太棒啦！', sub: '收集了一张贴纸' });
      const normal = {
        keepsake: !!host.querySelector('.keepsake'),
        stamp: !!host.querySelector('.sticker-stamp'),
        parentChat: !!host.querySelector('.parent-chat-card'),
        noStars: document.querySelector('.stars') === null,
        hasBtns: !!host.querySelector('#eqNext') && !!host.querySelector('#eqRetry'),
      };

      document.querySelectorAll('.confetti').forEach((el) => el.remove());
      window.UI.mountResult(host, { title: '小工具收好了', mode: 'tool' });
      const stampText = host.querySelector('.sticker-stamp')?.textContent || '';
      const tool = {
        hasToolStamp: stampText.includes('工具'),
        noConfetti: document.querySelector('.confetti') === null,
      };
      host.remove();
      document.querySelectorAll('.confetti').forEach((el) => el.remove());
      return { normal, tool };
    });
    check(
      '4. mountResult 贴纸卡与 tool 模式',
      resCheck.normal.keepsake && resCheck.normal.stamp && resCheck.normal.parentChat && resCheck.normal.noStars && resCheck.normal.hasBtns && resCheck.tool.hasToolStamp && resCheck.tool.noConfetti,
      JSON.stringify(resCheck),
    );

    /* 5. UI.setNarrate('你好') 与 UI.setNarrate(null) */
    const narCheck = await page.evaluate(() => {
      if (typeof window.UI?.setNarrate !== 'function') return { ok: false, reason: 'missing UI.setNarrate' };
      window.UI.setNarrate('你好');
      const btn = document.querySelector('.play-head .head-narrate');
      const h = btn ? btn.getBoundingClientRect().height : 0;
      let called = false;
      window.UI.setNarrate(() => { called = true; });
      const btn2 = document.querySelector('.play-head .head-narrate');
      if (btn2) btn2.click();
      window.UI.setNarrate(null);
      const removed = document.querySelector('.play-head .head-narrate') === null;
      return { ok: !!btn && h >= 48 && called && removed, h, called, removed };
    });
    check('5. setNarrate 挂载/回调/移除', narCheck.ok, JSON.stringify(narCheck));

    /* 6. 10 枚新图标均在 SVG 精灵中注册 */
    const iconCheck = await page.evaluate((names) => {
      const missing = [];
      for (const n of names) {
        window.UI.icon(n);
        const sym = document.getElementById('i-' + n);
        if (!sym || sym.tagName.toLowerCase() !== 'symbol') missing.push(n);
      }
      return { missing, total: names.length };
    }, NEW_ICONS);
    check(
      '6. 10 枚新图标精灵注册',
      iconCheck.missing.length === 0,
      iconCheck.missing.length ? `缺失: ${iconCheck.missing.join(', ')}` : `${iconCheck.total}/10 已注册`,
    );

    /* 7. 320px 视口下 .choice-cards 20 字选项单列无溢出与裁字 */
    await page.setViewportSize({ width: 320, height: 780 });
    await page.waitForTimeout(100);
    const choiceCheck = await page.evaluate(() => {
      const app = document.getElementById('app') || document.body;
      const box = document.createElement('div');
      box.className = 'choice-cards';
      const texts = [
        '我想先深呼吸三次，然后再慢慢告诉爸爸妈妈',
        '我愿意去安静角落坐一会儿，等心情变好一点',
      ];
      texts.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ccard';
        b.textContent = t;
        box.appendChild(b);
      });
      app.appendChild(box);

      const cs = getComputedStyle(box);
      const display = cs.display;
      const cols = cs.gridTemplateColumns ? cs.gridTemplateColumns.trim().split(/\s+/).length : 0;
      const scrollW = document.documentElement.scrollWidth;
      const cards = [...box.querySelectorAll('.ccard')].map((c) => {
        const r = c.getBoundingClientRect();
        return {
          rightOk: r.right <= 321,
          noClip: c.scrollWidth <= c.clientWidth + 1,
          heightOk: r.height >= 48,
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      });
      box.remove();
      return {
        display,
        cols,
        scrollW,
        cards,
        ok: display === 'grid' && cols === 1 && scrollW <= 320 && cards.every((c) => c.rightOk && c.noClip && c.heightOk),
      };
    });
    check('7. 320px .choice-cards 单列无溢出裁字', choiceCheck.ok, JSON.stringify(choiceCheck));

    /* 8. 补充检查：UI.echo 原地回响 & ≥1024px .pc-whisper 仅 parent 可见 */
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(80);
    const extraCheck = await page.evaluate(() => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const hasEcho = typeof window.UI?.echo === 'function';
      if (hasEcho) window.UI.echo(host, { kind: 'soft', emo: 'calm', title: '没关系', text: '再看看刚才的小表情' });
      const echoOk = !!host.querySelector('.echo-box.show.warm');

      const whisper = document.createElement('div');
      whisper.className = 'pc-whisper';
      whisper.textContent = '伴读提示';
      document.body.appendChild(whisper);

      const hasRole = typeof window.UI?.role === 'function';
      if (hasRole) window.UI.role('child');
      const childHidden = getComputedStyle(whisper).display === 'none';
      if (hasRole) window.UI.role('parent');
      const parentVisible = getComputedStyle(whisper).display === 'block';
      if (hasRole) window.UI.role('child');

      host.remove();
      whisper.remove();
      return { hasRole, hasEcho, echoOk, childHidden, parentVisible };
    });
    check(
      '8. UI.echo 原地回响与桌面端 .pc-whisper 角色控制',
      extraCheck.hasRole && extraCheck.hasEcho && extraCheck.echoOk && extraCheck.childHidden && extraCheck.parentVisible,
      JSON.stringify(extraCheck),
    );

    check('9. 页面无运行时报错', errors.length === 0, errors.length ? errors.join(' | ') : '0 pageerror');
    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n共 ${results.length} 项断言，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
