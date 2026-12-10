/**
 * 一键回归：把 18.66–18.68 修掉的四处问题固化成断言
 * 用法：node regress.mjs
 * 退出码 0 全通过，1 有失败
 */
import { chromium } from 'playwright-core';
import fs from 'fs';

const EXE = 'C:\\Users\\C5\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const ROOT = 'D:\\CoolfishAi\\eq-games';
const G = ROOT + '\\games\\';
const results = [];
const ok = (name, extra) => results.push({ pass: true, name, extra });
const bad = (name, extra) => results.push({ pass: false, name, extra });

/* ---------- 源码断言（不启动浏览器） ---------- */
const read = p => fs.readFileSync(p, 'utf8');

// 1. icon() 必须带 viewBox 与 1em 兜底
const ui = read(ROOT + '\\tools\\src\\ui.js');
const iconLine = (ui.match(/function icon[\s\S]{0,600}?<\/svg>';/) || [''])[0];
if (iconLine.includes('viewBox="0 0 24 24"') && iconLine.includes('width="1em"')) ok('源码 icon 兜底');
else bad('源码 icon 兜底', '缺 viewBox 或 width="1em"');

// 2. f2 议题卡点选即写入
const f2 = read(G + 'src\\f2-family-meeting\\index.html');
const topicBlock = (f2.match(/querySelectorAll\('\[data-topic\]'\)[\s\S]{0,600}?\}\);/g) || [''])[0];
if (/state\.data\.topic\s*=/.test(topicBlock)) ok('源码 f2 议题点选生效');
else bad('源码 f2 议题点选生效', 'onclick 里没有写 state.data.topic');

// 3. g17 chip 三等分 & g18 存折图标有尺寸
const g17src = read(G + 'src\\g17-good-sport\\index.html');
if (/\.rounds > button\{[^}]*flex:1 1 0/.test(g17src) && /\.rounds > button svg\{[^}]*width/.test(g17src)) ok('源码 g17 chip 均分+图标尺寸');
else bad('源码 g17 chip 均分+图标尺寸');

const g18src = read(G + 'src\\g18-promise-keeper\\index.html');
if (/\.bank \.row > span:first-child svg\{[^}]*width/.test(g18src)) ok('源码 g18 存折图标尺寸');
else bad('源码 g18 存折图标尺寸');

// 4. g16 wrap 有 min-width:0
const g16src = read(G + 'src\\g16-energy-dance\\index.html');
if (/\.wrap\{[^}]*min-width:0/.test(g16src)) ok('源码 g16 wrap 收缩');
else bad('源码 g16 wrap 收缩');

// 5. 组件层：.wrap 作为 flex 子项要撑满，不能被 margin:0 auto 吸成内容宽
const comp = read(ROOT + '\\tools\\src\\components.css');
if (/\.screen > \.wrap\{[^}]*align-self:stretch/.test(comp)) ok('源码 .wrap 撑满交叉轴');
else bad('源码 .wrap 撑满交叉轴', 'components.css 缺少 .screen > .wrap{align-self:stretch}');

// 6. g4 呼吸徽章按实际发生给
const g4src = read(G + 'src\\g4-brave-steps\\index.html');
if (/state\.breathed=true/.test(g4src) && /state\.breathed\s*\n?\s*\?/.test(g4src)) ok('源码 g4 徽章按实际');
else bad('源码 g4 徽章按实际', '缺少 state.breathed 或条件徽章');

// 7. g10 辨析：情景独立成卡，两颗按钮文案必须不同
const g10src = read(G + 'src\\g10-say-truth\\index.html');
if (/id="dilemmaText"/.test(g10src) && /data-h="true">这是在求助</.test(g10src) && /data-h="false">这不是求助</.test(g10src)) ok('源码 g10 辨析两选项不同');
else bad('源码 g10 辨析两选项不同', '仍是两个相同文案的按钮或缺情景卡');

// 8. g10 拼句文案不该留字段占位符（原「/book 被我弄丢了」）
if (!/\/book /.test(g10src)) ok('源码 g10 拼句无占位符');
else bad('源码 g10 拼句无占位符', 'parts 里还留着 /book ');

// 9. g10 / g13 拼句点完即移出池子，避免成品句子出现两遍
const g13src = read(G + 'src\\g13-newyear-visits\\index.html');
if (/state\.slot\.push\(p\); b\.remove\(\);/.test(g10src) && /state\.slot\.push\(p\); b\.remove\(\);/.test(g13src)) ok('源码 拼句点完移除');
else bad('源码 拼句点完移除', 'g10 或 g13 仍是 disabled 保留');

// 10. e4 塔身：重心标签不许浮在塔上（会压住上层积木），落塔期间不许再叠块
const e4src = read(G + 'src\\e4-tower-challenge\\index.html');
if (!/comtag/.test(e4src) && /if \(state\.busy \|\| state\.ended\) return;/.test(e4src)) ok('源码 e4 重心标签不压块+落塔守卫');
else bad('源码 e4 重心标签不压块+落塔守卫', 'comtag 回来了或 place() 缺 ended 守卫');

// 11. g8 选项乱序后必须按乱序数组判定；收尾只能一次、跳过等待要停掉计时器
const g8src = read(G + 'src\\g8-wait-master\\index.html');
if (/var w=opts\[/.test(g8src) && !/S\(\)\.ways\[parseInt/.test(g8src)) ok('源码 g8 选项按乱序判定');
else bad('源码 g8 选项按乱序判定', '仍在用原始 ways 下标');
if (/if\(state\.ended\) return;/.test(g8src) && /state\.waitTimer\)\{ clearInterval/.test(g8src)) ok('源码 g8 收尾守卫+清计时器');
else bad('源码 g8 收尾守卫+清计时器', 'finish 缺 ended 守卫或 waitSkip 没清 interval');

// 12. d2 收尾屏不许被二次启动；一次都没做完也要有像样的文案
const d2src = read(G + 'src\\d2-breathing-bottle\\index.html');
if (/state\.view === 'closing' \|\| state\.ended/.test(d2src) && /先停下来，也是一个开始/.test(d2src)) ok('源码 d2 收尾只启动一次+零次文案');
else bad('源码 d2 收尾只启动一次+零次文案');

// 13. g3 同样踩过「乱序渲染 + 原数组下标判定」，改成取乱序后的 opts
const g3src = read(G + 'src\\g3-me-yesterday\\index.html');
if (/var o=opts\[parseInt/.test(g3src) && !/reframe\[parseInt/.test(g3src)) ok('源码 g3 选项按乱序判定');
else bad('源码 g3 选项按乱序判定', '仍在用 reframe 原下标');

// 14. 全站扫：任何页面都不许「拿 data-i 去索引没打乱的那个数组」
{
  const forbidden = ['reframe[parseInt', 'ways[parseInt', 'items[parseInt', 'options[parseInt', 'steps[parseInt', 'parts[parseInt'];
  const dirsG = fs.readdirSync(G + 'src', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const hit = [];
  dirsG.forEach(n => {
    const t = read(G + 'src\\' + n + '\\index.html');
    if (!/data-i="/.test(t) || !/UI\.shuffle/.test(t)) return;
    forbidden.forEach(tok => { if (t.indexOf(tok) >= 0) hit.push(n + ':' + tok); });
  });
  if (!hit.length) ok('全站乱序下标扫描', dirsG.length + ' 页无命中');
  else bad('全站乱序下标扫描', hit.join(' , '));
}

/* ---------- 浏览器断言 ---------- */
const b = await chromium.launch({ executablePath: EXE });

const measureOverflow = async p => p.evaluate(() => {
  const vw = innerWidth;
  const inScroller = e => {
    let n = e.parentElement;
    while (n && n !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      n = n.parentElement;
    }
    return false;
  };
  const over = [];
  document.querySelectorAll('body *').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width > 30 && r.height > 8 && r.right > vw + 1.5 && !inScroller(e)) over.push((e.className || '').toString().slice(0, 20));
  });
  return over.slice(0, 3);
});

// 用例 A：g17 第二关窄屏不裁
for (const [w, h, tag] of [[390, 844, '390'], [320, 700, '320']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'g17-good-sport\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(600);
    for (let i = 0; i < 14; i++) {
      const dis = await p.evaluate(() => { const el = document.getElementById('clapBtn'); return !el || el.disabled; });
      if (dis) break;
      await p.evaluate(() => document.getElementById('clapBtn').click());
      await p.waitForTimeout(90);
    }
    await p.evaluate(() => [...document.querySelectorAll('#s1 button')].find(x => x.textContent.includes('这一关到这里'))?.click());
    await p.waitForTimeout(900);
    const over = await measureOverflow(p);
    const wrapW = await p.evaluate(() => Math.round(document.querySelector('#s1 .wrap').getBoundingClientRect().width));
    if (!over.length && wrapW <= w - 30) ok(`g17 ${tag} 第二关不裁`, 'wrap=' + wrapW);
    else bad(`g17 ${tag} 第二关不裁`, 'wrap=' + wrapW + ' over=' + JSON.stringify(over));
  } catch (e) { bad(`g17 ${tag} 第二关不裁`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 B：g16 窄屏不裁
for (const [w, h, tag] of [[390, 844, '390'], [320, 700, '320']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'g16-energy-dance\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(700);
    const over = await measureOverflow(p);
    if (!over.length) ok(`g16 ${tag} 心情屏不裁`);
    else bad(`g16 ${tag} 心情屏不裁`, JSON.stringify(over));
  } catch (e) { bad(`g16 ${tag} 心情屏不裁`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 C：g18 走完 8 条约定，存折图标不失控
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g18-promise-keeper\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(600);

    let guard = 0;
    while (guard++ < 200) {
      const st = await p.evaluate(() => {
        const q = s => document.querySelector(s);
        const vis = e => !!e && e.offsetParent !== null;
        const fb = q('.feedback');
        const steps = [...document.querySelectorAll('#stepsZ button')].filter(e => vis(e) && !e.classList.contains('on'));
        const rem = [...document.querySelectorAll('#remZ button')].filter(e => vis(e) && !e.disabled);
        const fix = [...document.querySelectorAll('#fixZ button')].filter(e => vis(e) && !e.disabled);
        return {
          sheet: !!fb && fb.classList.contains('show'),
          steps: steps.map(e => e.getAttribute('data-s')),
          rem: rem.length, fix: fix.map(e => e.getAttribute('data-t')),
          next: vis(q('#next')),
          done: !!q('#bank') && q('#bank').children.length > 0
        };
      });
      if (st.done) break;
      if (st.sheet) {
        await p.evaluate(() => {
          const fb = document.querySelector('.feedback');
          const btn = [...fb.querySelectorAll('button')].filter(x => !x.classList.contains('close')).pop();
          if (btn) btn.click();
        });
        await p.waitForTimeout(320); continue;
      }
      if (st.steps.length) {
        let moved = false;
        for (const s of st.steps) {
          await p.evaluate(t => {
            const el = [...document.querySelectorAll('#stepsZ button')].find(e => e.getAttribute('data-s') === t && !e.classList.contains('on'));
            if (el) el.click();
          }, s);
          await p.waitForTimeout(150);
          const on = await p.evaluate(t => !!([...document.querySelectorAll('#stepsZ button')].find(e => e.getAttribute('data-s') === t) || {}).classList?.contains('on'), s);
          if (on) { moved = true; break; }
        }
        if (!moved) break;
        continue;
      }
      if (st.rem) { await p.evaluate(() => document.querySelector('#remZ button')?.click()); await p.waitForTimeout(420); continue; }
      if (st.fix.length) { await p.evaluate(() => document.querySelector('#fixZ button')?.click()); await p.waitForTimeout(320); continue; }
      if (st.next) { await p.evaluate(() => document.querySelector('#next').click()); await p.waitForTimeout(480); continue; }
      break;
    }

    const r = await p.evaluate(() => {
      const rows = document.querySelectorAll('#bank .row').length;
      const svg = document.querySelector('#bank svg');
      const w = svg ? Math.round(svg.getBoundingClientRect().width) : 0;
      return { rows, svgW: w };
    });
    if (r.rows === 8 && r.svgW > 0 && r.svgW <= 28) ok('g18 存折 8 条 & 图标 ≤28px', JSON.stringify(r));
    else bad('g18 存折 8 条 & 图标 ≤28px', JSON.stringify(r));
  } catch (e) { bad('g18 存折', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 D：g4 每一屏的内容宽度一致（.wrap 撑满）
for (const [w, h, want] of [[390, 844, 358], [320, 700, 288]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'g4-brave-steps\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    const widths = await p.evaluate(() => {
      const screens = [...document.querySelectorAll('.screen')];
      const keep = screens.map(s => s.className);
      const out = [];
      screens.forEach((s, i) => {
        screens.forEach((x, j) => { if (j !== i) x.classList.remove('on'); });
        s.classList.add('on');
        const w = s.querySelector('.wrap');
        if (w) out.push(Math.round(w.getBoundingClientRect().width));
      });
      screens.forEach((s, i) => { s.className = keep[i]; });
      return out;
    });
    const uniq = [...new Set(widths)];
    if (uniq.length === 1 && uniq[0] === want) ok(`g4 ${w} 各屏等宽`, 'wrap=' + uniq[0]);
    else bad(`g4 ${w} 各屏等宽`, JSON.stringify(widths));
  } catch (e) { bad(`g4 ${w} 各屏等宽`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 E：e4 七层塔身（14 块）重心标签不压块、上身顶到列号前留白、不越界
for (const [w, h, tag] of [[390, 844, '390'], [320, 700, '320']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'e4-tower-challenge\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(300);
    for (let i = 0; i < 7; i++) {
      await p.evaluate(() => [...document.querySelectorAll('.ins')].find(x => x.dataset.k === 'middle').click());
      await p.waitForTimeout(80);
      await p.evaluate(() => document.querySelectorAll('.colbtn')[2].click());
      await p.waitForTimeout(1000);
    }
    const r = await p.evaluate(() => {
      const bl = [...document.querySelectorAll('.block')].map(x => x.getBoundingClientRect());
      const nums = document.querySelector('.nums').getBoundingClientRect();
      return { blocks: bl.length, tags: document.querySelectorAll('.comtag').length, gap: Math.round(Math.min(...bl.map(x => x.top)) - nums.bottom) };
    });
    const over = await measureOverflow(p);
    if (r.blocks === 14 && r.tags === 0 && r.gap >= 2 && !over.length) ok(`e4 ${tag} 七层塔身不压块`, 'gap=' + r.gap);
    else bad(`e4 ${tag} 七层塔身不压块`, JSON.stringify(r) + ' over=' + JSON.stringify(over));
  } catch (e) { bad(`e4 ${tag} 七层塔身不压块`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 F：e4 落塔动画期间抢点，不许再叠一块（曾把「搭到第 1 层」记成第 2 层）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'e4-tower-challenge\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(300);
    await p.evaluate(() => [...document.querySelectorAll('.ins')].find(x => x.dataset.k === 'follow').click());
    await p.waitForTimeout(80);
    await p.evaluate(() => document.querySelectorAll('.colbtn')[0].click());
    await p.waitForTimeout(1000);
    const before = await p.evaluate(() => state.level);
    await p.evaluate(() => {
      const i = [...document.querySelectorAll('.ins')][0]; if (i) i.click();
      const c = document.querySelectorAll('.colbtn')[2]; if (c) c.click();
    });
    await p.waitForTimeout(240);
    const after = await p.evaluate(() => state.level);
    if (before === after) ok('e4 落塔抢点不叠块', 'level=' + after);
    else bad('e4 落塔抢点不叠块', before + '→' + after);
  } catch (e) { bad('e4 落塔抢点不叠块', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 G：g8 差办法必须被拒、好办法必须被收（乱序下标错位的老毛病）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g8-wait-master\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(350);
    const badText = await p.evaluate(() => {
      const S = CONFIG.scenes[state.idx];
      const btn = [...document.querySelectorAll('#opts button')].find(b => { const w = S.ways.find(x => x.t === b.innerText.trim()); return w && !w.good; });
      btn.click(); return btn.innerText.trim();
    });
    await p.waitForTimeout(320);
    const afterBad = await p.evaluate(() => ({ fb: document.querySelector('#fb').innerText.trim(), locked: document.querySelector('#opts').dataset.locked }));
    await p.evaluate(() => {
      const S = CONFIG.scenes[state.idx];
      const btn = [...document.querySelectorAll('#opts button')].find(b => { const w = S.ways.find(x => x.t === b.innerText.trim()); return w && w.good; });
      btn.click();
    });
    await p.waitForTimeout(320);
    const afterGood = await p.evaluate(() => ({ fb: document.querySelector('#fb').innerText.trim(), locked: document.querySelector('#opts').dataset.locked }));
    if (afterBad.fb === '' && !afterBad.locked && afterGood.fb.indexOf('收进背包') >= 0 && afterGood.locked === '1') ok('g8 差办法被拒+好办法被收', badText);
    else bad('g8 差办法被拒+好办法被收', JSON.stringify({ afterBad, afterGood }));
  } catch (e) { bad('g8 差办法被拒+好办法被收', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 H：d2 一次都没做完，结算不许写「呼吸了 0 次」
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'd2-breathing-bottle\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#startBtn').click());
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#doneBtn').click());
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#skipBtn').click());
    await p.waitForTimeout(650);
    const t = await p.evaluate(() => document.querySelector('#screen').innerText.replace(/\s+/g, ' '));
    if (t.indexOf('先停下来') >= 0 && t.indexOf('呼吸了 0 次') < 0) ok('d2 零次收尾文案');
    else bad('d2 零次收尾文案', t.slice(0, 40));
  } catch (e) { bad('d2 零次收尾文案', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 I：g3 点「标签是好办法」的那一句必须被收（曾 4/6 例被拒）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g3-me-yesterday\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#feels button').click());
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#eqFbBtn').click());
    await p.waitForTimeout(450);
    const goodText = await p.evaluate(() => {
      const C = CONFIG.compares[state.idx];
      const btn = [...document.querySelectorAll('#opts button')].find(b => C.reframe.find(x => x.t === b.innerText.trim())?.good);
      const t = btn.innerText.trim(); btn.click(); return t;
    });
    await p.waitForTimeout(400);
    const st = await p.evaluate(() => ({ next: !document.querySelector('#next').disabled, fb: document.querySelector('#fb').innerText.trim() }));
    if (st.next && st.fb.length) ok('g3 好办法被收', goodText.slice(0, 12));
    else bad('g3 好办法被收', JSON.stringify(st));
  } catch (e) { bad('g3 好办法被收', e.message.slice(0, 50)); }
  await p.close();
}

await b.close();

const fail = results.filter(r => !r.pass);
results.forEach(r => console.log((r.pass ? '[PASS] ' : '[FAIL] ') + r.name + (r.extra ? '  ' + r.extra : '')));
console.log('\n共 ' + results.length + ' 项，失败 ' + fail.length + ' 项');
process.exit(fail.length ? 1 : 0);