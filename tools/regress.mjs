/**
 * 一键回归：全站源码守卫 + 浏览器端到端回归（适配 v3 奶油绘本架构）
 * 用法：node tools/regress.mjs
 * 退出码 0 全通过，1 有失败
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const G = ROOT + '\\games\\';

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
  try { ({ chromium } = await import('playwright-core')); } catch {
    console.error('找不到 playwright-core，请设置 EQ_PW 指向其 index.js');
    process.exit(2);
  }
}

function findChrome() {
  const candidates = [process.env.EQ_CHROME, chromium.executablePath()];
  const pwCache = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : '';
  if (pwCache && fs.existsSync(pwCache)) {
    const num = (s) => parseInt(s.replace(/\D+/g, ''), 10) || 0;
    const dirs = fs.readdirSync(pwCache)
      .filter((d) => d.startsWith('chromium-'))
      .sort((a, b) => num(b) - num(a));
    for (const d of dirs) {
      candidates.push(path.join(pwCache, d, 'chrome-win64', 'chrome.exe'));
    }
  }
  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  );
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

const EXE = findChrome();
if (!EXE) {
  console.error('找不到 Chromium/Chrome 可执行文件，请设置 EQ_CHROME');
  process.exit(2);
}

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

// 6b. g4 冗余「再练一次」按钮已删：源码不许再出现 #again 元素或其绑定残留
if (!/id="again"/.test(g4src) && !/getElementById\(['"]again['"]\)/.test(g4src) && !/\$\(['"]again['"]\)/.test(g4src)) ok('源码 g4 无冗余 again 按钮');
else bad('源码 g4 无冗余 again 按钮', '仍残留 #again 元素或 again 绑定');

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

// 14. sheet 竞态：关闭弹层的延迟清空定时器，在新 sheet 打开前必须作废，不能误清新内容
if (/_sheetClearTimer/.test(ui) && /clearTimeout\(_sheetClearTimer\)/.test(ui) && /mask\.innerHTML = '<div class="sheet"/.test(ui)) {
  ok('源码 sheet 重开作废旧清空定时器');
} else {
  bad('源码 sheet 重开作废旧清空定时器', 'closeSheet/sheet 未持有定时器句柄或未在重开前 clearTimeout');
}

// 15. b5 录音定时器：停录与 8 秒上限处都必须 clearInterval，切走守卫不清流
const b5src = read(G + 'src\\b5-voice-theater\\index.html');
if (/clearInterval\(state\.recTimer\)/.test(b5src) && /state\.recSec >= 8/.test(b5src) && /getTracks\(\)\.forEach\(function\(t\)\{ t\.stop\(\)/.test(b5src)) ok('源码 b5 录音定时器清理+流释放');
else bad('源码 b5 录音定时器清理+流释放', '停录/上限未清 interval，或未释放录音流');

// 16. 全站扫：任何页面都不许「拿 data-i 去索引没打乱的那个数组」
{  const forbidden = ['reframe[parseInt', 'ways[parseInt', 'items[parseInt', 'options[parseInt', 'steps[parseInt', 'parts[parseInt'];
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

// 17. 大厅条目 / src 目录 / 产物目录 / 落盘主键 四方一致：无悬空、无重复、无键漂移
{
  const lobby = read(G + 'index.html');
  const lobbyIds = [...lobby.matchAll(/id:'([a-z0-9]+)'/g)].map(m => m[1]);
  const lobbyDirs = [...lobby.matchAll(/dir:'([^']+)'/g)].map(m => m[1]);
  const srcDirs = fs.readdirSync(G + 'src', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const prodDirs = fs.readdirSync(G, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== 'src').map(d => d.name);
  const dup = arr => [...new Set(arr.filter((x, i) => arr.indexOf(x) !== i))];
  const diff = (a, b) => a.filter(x => !b.includes(x));
  const keyPrefixes = new Set();
  srcDirs.forEach(n => {
    const t = read(G + 'src\\' + n + '\\index.html');
    for (const m of t.matchAll(/setItem\('eq_([a-z0-9_]+)'/g)) keyPrefixes.add(m[1].split('_')[0]);
  });
  const problems = [];
  if (lobbyIds.length !== lobbyDirs.length) problems.push(`大厅 id/dir 条数不等 ${lobbyIds.length}/${lobbyDirs.length}`);
  if (dup(lobbyIds).length) problems.push('大厅 id 重复: ' + dup(lobbyIds).join(','));
  if (dup(lobbyDirs).length) problems.push('大厅 dir 重复: ' + dup(lobbyDirs).join(','));
  if (diff(lobbyDirs, srcDirs).length) problems.push('大厅有/src缺: ' + diff(lobbyDirs, srcDirs).join(','));
  if (diff(srcDirs, lobbyDirs).length) problems.push('src有/大厅缺: ' + diff(srcDirs, lobbyDirs).join(','));
  if (diff(lobbyDirs, prodDirs).length) problems.push('大厅有/产物缺: ' + diff(lobbyDirs, prodDirs).join(','));
  if (diff(prodDirs, lobbyDirs).length) problems.push('产物有/大厅缺: ' + diff(prodDirs, lobbyDirs).join(','));
  if (diff(lobbyIds, [...keyPrefixes]).length) problems.push('大厅id无落盘键: ' + diff(lobbyIds, [...keyPrefixes]).join(','));
  if (diff([...keyPrefixes], lobbyIds).length) problems.push('落盘键无大厅id: ' + diff([...keyPrefixes], lobbyIds).join(','));
  if (!problems.length) ok('四方目录与落盘键一致', `大厅${lobbyIds.length}/src${srcDirs.length}/产物${prodDirs.length}/落盘${keyPrefixes.size}`);
  else bad('四方目录与落盘键一致', problems.join(' ; '));
}

// 18. manifest 登记的素材 file 必须在磁盘存在：文件丢失时 sync 静默跳过、页面回落 calm 且不报错
{
  const man = JSON.parse(read(ROOT + '\\tools\\assets\\manifest.json'));
  const missing = [];
  for (const [k, v] of Object.entries(man)) {
    if (!fs.existsSync(ROOT + '\\tools\\assets\\' + v.file)) missing.push(k + ' -> ' + v.file);
  }
  if (!missing.length) ok('素材清单 file 磁盘存在', Object.keys(man).length + ' 项');
  else bad('素材清单 file 磁盘存在', missing.join(' , '));
}

// 19. 下标型判题：best 必须落在 opts 长度内，同题选项文案不得重复（g10 重复 / g8 越界同类）
{
  const dirs19 = fs.readdirSync(G + 'src', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const prob = [];
  let count = 0;
  dirs19.forEach(n => {
    const t = read(G + 'src\\' + n + '\\index.html');
    for (const m of t.matchAll(/opts:\[([^\]]*)\],\s*best:(\d+)/g)) {
      count++;
      const opts = [...m[1].matchAll(/'([^']*)'/g)].map(x => x[1]);
      const best = parseInt(m[2], 10);
      const dup = opts.filter((x, i) => opts.indexOf(x) !== i);
      if (best < 0 || best >= opts.length) prob.push(`${n}: best=${best} 越界(n=${opts.length})`);
      if (dup.length) prob.push(`${n}: 选项重复 ${dup.join('|')}`);
    }
  });
  if (!prob.length) ok('源码 下标答案合法+选项不重复', count + ' 条');
  else bad('源码 下标答案合法+选项不重复', prob.join(' ; '));
}

// 20. 页面/JS 引用的素材必须登记在 manifest：未登记素材会被 sync 静默跳过、页面回落 calm 且不报错
{
  const man20 = new Set(Object.keys(JSON.parse(read(ROOT + '\\tools\\assets\\manifest.json'))));
  const dirs20 = fs.readdirSync(G + 'src', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  const dangling = [];
  let refCount = 0;
  dirs20.forEach(n => {
    const t = read(G + 'src\\' + n + '\\index.html');
    for (const m of t.matchAll(/data-need="([^"]*)"/g)) {
      m[1].split(',').map(s => s.trim()).filter(Boolean).forEach(k => {
        if (!k.includes('-')) return; // 无连字符为情绪名，走 cat- 前缀映射
        refCount++;
        if (!man20.has(k)) dangling.push(`${n} need -> ${k}`);
      });
    }
    for (const m of t.matchAll(/asset\(['"]([^'"]+)['"]\)/g)) {
      refCount++;
      if (!man20.has(m[1])) dangling.push(`${n} asset -> ${m[1]}`);
    }
  });
  if (!dangling.length) ok('源码 引用素材已登记 manifest', refCount + ' 处');
  else bad('源码 引用素材已登记 manifest', dangling.join(' ; '));
}

// 21. dev-assets 开发预览路径表必须覆盖 manifest 全部 key 且映射文件在磁盘存在（否则 kit 页预览时图标空 src）
{
  const man21 = JSON.parse(read(ROOT + '\\tools\\assets\\manifest.json'));
  const devSrc = read(ROOT + '\\tools\\assets\\dev-assets.js');
  const devJson = JSON.parse(devSrc.slice(devSrc.indexOf('{'), devSrc.lastIndexOf('}') + 1));
  const manKeys = Object.keys(man21);
  const prob = [];
  manKeys.forEach(k => { if (!devJson[k]) prob.push(k + ' 缺映射'); });
  Object.keys(devJson).forEach(k => { if (!man21[k]) prob.push(k + ' 不在 manifest'); });
  Object.entries(devJson).forEach(([k, p]) => {
    const fp = ROOT + '\\tools\\assets\\' + p.replace('../assets/', '');
    if (!fs.existsSync(fp)) prob.push(k + ' -> ' + p + ' 文件不存在');
  });
  if (!prob.length) ok('源码 dev-assets 覆盖 manifest', manKeys.length + ' 项');
  else bad('源码 dev-assets 覆盖 manifest', prob.join(' ; '));
}

// 22. 页面调用的 UI.icon('x') 必须都在 ui.js 的 SYM 里：名字写错时只渲染一个空白 svg，不报错也不掉字
{
  const uiSrc = read(ROOT + '\\tools\\src\\ui.js');
  const symBlock = uiSrc.slice(uiSrc.indexOf('var SYM'), uiSrc.indexOf('var spriteReady'));
  const defined = new Set([...symBlock.matchAll(/^\s{4}([a-z]+):/gm)].map(m => m[1]));
  const pages = [G + 'index.html'].concat(
    fs.readdirSync(G + 'src', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => G + 'src\\' + d.name + '\\index.html')
  );
  const probs = [];
  let usedN = 0;
  pages.forEach(f => {
    for (const m of read(f).matchAll(/icon\(\s*'([a-z0-9_-]+)'/g)) {
      usedN++;
      if (!defined.has(m[1])) probs.push(f.split('\\games\\')[1] + ' -> ' + m[1]);
    }
  });
  const uniq = [...new Set(probs)];
  if (!uniq.length) ok('源码 图标名都在精灵表内', usedN + ' 处 / ' + defined.size + ' 个图标');
  else bad('源码 图标名都在精灵表内', uniq.slice(0, 8).join(' ; '));
}

// 23. 大厅 9 分册齐全 + 56 项唯一非空练习名（≤10 字）+ ages/pain/tip/art 字段完整
{
  const lobby23 = read(G + 'index.html');
  const shelves = [...lobby23.matchAll(/shelf:'([a-z0-9]+)'/g)].map(m => m[1]);
  const wantShelves = ['a', 'b', 'c', 'd', 'e', 'f', 'g1', 'g2', 'g3'];
  const entries = [...lobby23.matchAll(/\{\s*id:'([a-z0-9]+)',\s*no:'[^']+',\s*name:'([^']*)',\s*age:'[^']+',\s*ages:\[([^\]]*)\],\s*desc:'[^']*',\s*pain:'([^']*)',\s*tip:'([^']*)',\s*art:'([^']*)',\s*dir:'([^']+)'\s*\}/g)];
  const names = entries.map(e => e[2]);
  const dup = [...new Set(names.filter((x, i) => names.indexOf(x) !== i))];
  const long = entries.filter(e => e[2].length > 10).map(e => e[1] + ':' + e[2]);
  const emptyName = entries.filter(e => !e[2].trim()).map(e => e[1]);
  const missingMeta = entries.filter(e => !e[3].trim() || !e[4].trim() || !e[5].trim() || !e[6].trim()).map(e => e[1]);
  const problems = [];
  if (JSON.stringify(shelves) !== JSON.stringify(wantShelves)) problems.push(`分册不匹配: ${shelves.join(',')}`);
  if (entries.length !== 56) problems.push(`条目数 ${entries.length} ≠ 56`);
  if (dup.length) problems.push('名称重复: ' + dup.join(','));
  if (long.length) problems.push('名称超 10 字: ' + long.join(','));
  if (emptyName.length) problems.push('名称为空: ' + emptyName.join(','));
  if (missingMeta.length) problems.push('缺 ages/pain/tip/art: ' + missingMeta.join(','));
  if (!problems.length) ok('源码 大厅 9 分册与 56 项元数据齐全', `${shelves.length} 册 / ${entries.length} 关`);
  else bad('源码 大厅 9 分册与 56 项元数据齐全', problems.join(' ; '));
}

// 24. 响应式布局：tokens --wrap-max 在 ≥768px 为 820px、≥1024px 为 1120px；.book-spread ≥768px 双栏；a1 #board ≥1024px 三列
{
  const tokens = read(ROOT + '\\tools\\src\\tokens-candy.css');
  const a1src = read(G + 'src\\a1-emotion-match\\index.html');
  const problems = [];
  if (!/@media\s*\(min-width:\s*768px\)\{[^}]*:root\{[^}]*--wrap-max:\s*820px/.test(tokens)) problems.push('令牌缺 ≥768px --wrap-max:820px');
  if (!/@media\s*\(min-width:\s*1024px\)\{[^}]*:root\{[^}]*--wrap-max:\s*1120px/.test(tokens)) problems.push('令牌缺 ≥1024px --wrap-max:1120px');
  if (!/@media\s*\(min-width:\s*768px\)\{[\s\S]*?\.book-spread\{[^}]*grid-template-columns:1\.05fr 1fr/.test(comp)) problems.push('母版缺 ≥768px .book-spread 双栏');
  if (!/@media\s*\(min-width:\s*1024px\)\{[^}]*#board\{grid-template-columns:repeat\(3,1fr\)\}/.test(a1src)) problems.push('a1 缺 ≥1024px #board 3 列');
  if (!problems.length) ok('源码 v3 响应式容器与对开绘本适配');
  else bad('源码 v3 响应式容器与对开绘本适配', problems.join(' ; '));
}

// 25. 大厅三端导航同步 + 视角切换 + 跨分册筛选
{
  const lobby25 = read(G + 'index.html');
  const problems = [];
  if (!/function setActiveView\(view\)/.test(lobby25)) problems.push('缺 setActiveView 函数');
  if (!/querySelectorAll\('\[data-view-btn\]'\)/.test(lobby25)) problems.push('缺 [data-view-btn] 三端同步');
  if (!/mobileNav/.test(lobby25) || !/tabletNav/.test(lobby25) || !/sideViews/.test(lobby25)) problems.push('缺手机/iPad/PC 三端导航容器');
  if (!/function applyRole\(/.test(lobby25) || !/data-role-btn="parent"/.test(lobby25) || !/data-role-btn="child"/.test(lobby25)) problems.push('缺孩子/家长视角切换');
  if (!/data-filter/.test(lobby25) || !/filter-groups/.test(lobby25)) problems.push('缺跨分册全局筛选');
  if (!problems.length) ok('源码 大厅三端视图同步/双视角/跨册筛选');
  else bad('源码 大厅三端视图同步/双视角/跨册筛选', problems.join(' ; '));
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

// 用例 A：g17 第二关窄屏不裁（v3 直入第一关，无阻塞封面）
for (const [w, h, tag] of [[390, 844, '390'], [320, 700, '320']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'g17-good-sport\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(300);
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

// 用例 A2：g17 第三关「一小局比赛」点对 happy×3 → 结算落盘 eq_g17
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g17-good-sport\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(250);
    // 第一关：拍手达标 → 这一关到这里
    for (let i = 0; i < 14; i++) {
      const clap = await p.$('#clapBtn');
      if (clap && await clap.isVisible().catch(() => false) && !(await clap.isDisabled().catch(() => true))) { await clap.click(); await p.waitForTimeout(100); }
      const done = await p.$('#clapDone');
      if (done && await done.isVisible().catch(() => false)) { await done.click(); await p.waitForTimeout(300); break; }
    }
    // 第二关：掷骰直到出现「下一关」
    for (let i = 0; i < 12; i++) {
      const next = await p.$('button:has-text("下一关")');
      if (next && await next.isVisible().catch(() => false)) { await next.click(); await p.waitForTimeout(300); break; }
      const roll = await p.$('#roll');
      if (roll && await roll.isVisible().catch(() => false)) { await roll.click(); await p.waitForTimeout(550); }
    }
    // 第三关：点对 happy ×3
    for (let k = 0; k < 3; k++) {
      await p.evaluate(() => document.querySelector('#skillArea button[data-f="happy"]')?.click());
      await p.waitForTimeout(200);
    }
    const see = await p.$('button:has-text("看看结果")');
    if (see && await see.isVisible().catch(() => false)) { await see.click(); await p.waitForTimeout(400); }
    const title = await p.evaluate(() => document.querySelector('#resultHost h1')?.textContent || '');
    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g17'); } catch (e) { return false; } });
    if (/输得起/.test(title) && saved) ok('g17 第三关赢路到结算落盘', title.trim());
    else bad('g17 第三关赢路到结算落盘', `title=${title} saved=${saved}`);
  } catch (e) { bad('g17 第三关赢路到结算落盘', e.message.slice(0, 50)); }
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

// 用例 C：g18 走完 8 条约定，存折图标不失控 + 落盘 eq_g18（v3 直入 + 原地 echo）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g18-promise-keeper\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(250);

    let guard = 0;
    while (guard++ < 220) {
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
          done: !!q('#bank') && q('#bank').querySelectorAll('.row').length > 0
        };
      });
      if (st.done) break;
      if (st.sheet) {
        await p.evaluate(() => {
          const fb = document.querySelector('.feedback');
          const btn = [...fb.querySelectorAll('button')].filter(x => !x.classList.contains('close')).pop();
          if (btn) btn.click();
        });
        await p.waitForTimeout(240); continue;
      }
      if (st.steps.length) {
        let moved = false;
        for (const s of st.steps) {
          await p.evaluate(t => {
            const el = [...document.querySelectorAll('#stepsZ button')].find(e => e.getAttribute('data-s') === t && !e.classList.contains('on'));
            if (el) el.click();
          }, s);
          await p.waitForTimeout(90);
          const on = await p.evaluate(t => !!([...document.querySelectorAll('#stepsZ button')].find(e => e.getAttribute('data-s') === t) || {}).classList?.contains('on'), s);
          if (on) { moved = true; break; }
        }
        if (!moved) break;
        continue;
      }
      if (st.rem) { await p.evaluate(() => document.querySelector('#remZ button')?.click()); await p.waitForTimeout(160); continue; }
      if (st.fix.length) { await p.evaluate(() => document.querySelector('#fixZ button')?.click()); await p.waitForTimeout(160); continue; }
      if (st.next) { await p.evaluate(() => document.querySelector('#next').click()); await p.waitForTimeout(180); continue; }
      break;
    }

    const r = await p.evaluate(() => {
      const rows = document.querySelectorAll('#bank .row').length;
      const svg = document.querySelector('#bank svg');
      const w = svg ? Math.round(svg.getBoundingClientRect().width) : 0;
      let saved = false;
      try { saved = !!localStorage.getItem('eq_g18'); } catch (e) {}
      return { rows, svgW: w, saved };
    });
    if (r.rows === 8 && r.svgW > 0 && r.svgW <= 28 && r.saved) ok('g18 存折 8 条 & 图标 ≤28px', JSON.stringify(r));
    else bad('g18 存折 8 条 & 图标 ≤28px', JSON.stringify(r));
  } catch (e) { bad('g18 存折', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 D：g4 每一幕的内容宽度一致（v3 #stageTheme / #stageSteps / #stageResult 等宽撑满）
for (const [w, h, want] of [[390, 844, 358], [320, 700, 288]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'g4-brave-steps\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    const widths = await p.evaluate(() => {
      const views = ['stageTheme', 'stageSteps', 'stageResult'].map(id => document.getElementById(id)).filter(Boolean);
      const keep = views.map(v => v.style.display);
      const out = [];
      views.forEach((v, i) => {
        views.forEach((x, j) => { x.style.display = j === i ? '' : 'none'; });
        const box = v.querySelector('.book-spread, .g4-compare');
        if (box) out.push(Math.round(box.getBoundingClientRect().width));
      });
      views.forEach((v, i) => { v.style.display = keep[i]; });
      return out;
    });
    const uniq = [...new Set(widths)];
    if (widths.length === 3 && uniq.length === 1 && uniq[0] === want) ok(`g4 ${w} 各幕等宽`, 'width=' + uniq[0]);
    else bad(`g4 ${w} 各幕等宽`, JSON.stringify(widths));
  } catch (e) { bad(`g4 ${w} 各幕等宽`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 L：g4 走到结算，主/次按钮在位可见，冗余 #again 已不存在
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g4-brave-steps\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('#themes button')?.click());
    await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#scale button')?.click());
    await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#toSteps')?.click());
    await p.waitForTimeout(250);
    for (let i = 0; i < 16; i++) {
      const atResult = await p.evaluate(() => !!document.querySelector('#resultHost .result'));
      if (atResult) break;
      const skip = await p.$('#skipBreathe');
      if (skip && await skip.isVisible().catch(() => false)) { await skip.click(); await p.waitForTimeout(200); continue; }
      const rm = await p.$('#remeasure');
      if (rm && await rm.isVisible().catch(() => false)) { await rm.click(); await p.waitForTimeout(300); continue; }
      const lit = await p.evaluate(() => {
        const bb = [...document.querySelectorAll('#fb button')].find(x => /我做到了/.test(x.textContent));
        if (bb) { bb.click(); return true; } return false;
      });
      if (!lit) {
        const sk = await p.$('#fb button:has-text("今天先到这里")');
        if (sk) { await sk.click(); await p.waitForTimeout(300); }
      }
      await p.waitForTimeout(250);
    }
    const r = await p.evaluate(() => {
      const vis = e => !!e && e.offsetParent !== null;
      return {
        next: vis(document.querySelector('#eqNext')),
        retry: vis(document.querySelector('#eqRetry')),
        again: !!document.querySelector('#again'),
      };
    });
    if (r.next && r.retry && !r.again) ok('g4 结算双按钮在位、无冗余 again');
    else bad('g4 结算双按钮在位、无冗余 again', JSON.stringify(r));
  } catch (e) { bad('g4 结算双按钮在位、无冗余 again', e.message.slice(0, 50)); }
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

// 用例 G：g8 差办法必须被拒、好办法必须被收（v3 直入 + 原地 echo）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g8-wait-master\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(250);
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

// 用例 I：g3 点「标签是好办法」的那一句必须被收（v3 直入 + 原地 echo，无需弹窗确认）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g3-me-yesterday\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start')?.click());
    await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('#feels button').click());
    await p.waitForTimeout(300);
    await p.evaluate(() => { if (document.querySelector('.feedback.show #eqFbBtn')) document.querySelector('#eqFbBtn').click(); });
    await p.waitForTimeout(250);
    const goodText = await p.evaluate(() => {
      const C = CONFIG.compares[state.idx];
      const btn = [...document.querySelectorAll('#opts button')].find(b => C.reframe.find(x => x.t === b.innerText.trim())?.good);
      const t = btn.innerText.trim(); btn.click(); return t;
    });
    await p.waitForTimeout(350);
    const st = await p.evaluate(() => ({ next: !document.querySelector('#next').disabled, fb: document.querySelector('#fb').innerText.trim() }));
    if (st.next && st.fb.length) ok('g3 好办法被收', goodText.slice(0, 12));
    else bad('g3 好办法被收', JSON.stringify(st));
  } catch (e) { bad('g3 好办法被收', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 J：g7 探测器走完 10 张观察 + 求助三句，结算落盘 eq_g7
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'g7-friend-detector\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector('#start').click());
    await p.waitForTimeout(300);
    for (let round = 0; round < 50; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#resultHost .result'));
      if (end) break;
      // 反馈弹层确认（仅弹层显示时点）
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('#eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(300); continue; }
      }
      // 下一张优先，避免重复点已 disabled 的 verdict
      const next = await p.evaluate(() => {
        const btn = document.getElementById('next');
        if (btn && btn.offsetParent !== null) { btn.click(); return true; }
        return false;
      });
      if (next) { await p.waitForTimeout(300); continue; }
      // s2 求助句按 CONFIG.help 顺序
      const pool = await p.evaluate(() => {
        const want = CONFIG.help[state.seenP];
        const btn = [...document.querySelectorAll('#ppool button')].find(x => x.getAttribute('data-p') === want);
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (pool) { await p.waitForTimeout(300); continue; }
      // 坏场景补 act 选项
      const act = await p.evaluate(() => {
        const btn = document.querySelector('#actsZ button');
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (act) { await p.waitForTimeout(300); continue; }
      // s1 判题 verdict
      const verdict = await p.evaluate(() => {
        const btn = document.querySelector('#verdicts button');
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (verdict) { await p.waitForTimeout(300); continue; }
      break;
    }
    const title = await p.evaluate(() => document.querySelector('#resultHost h1, #resultHost .lt')?.textContent || '');
    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_g7'); } catch (e) { return false; } });
    const over = await measureOverflow(p);
    if (/观察员|聪明/.test(title) && saved && !over.length) ok('g7 探测器到结算落盘', title.trim());
    else bad('g7 探测器到结算落盘', `title=${title} saved=${saved} over=${JSON.stringify(over)}`);
  } catch (e) { bad('g7 探测器到结算落盘', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 K：a2 词汇收集逐卡选 best 词，结算落盘 eq_a2
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'a2-emotion-words\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(300);
    const start = await p.$('#startBtn');
    if (start && await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(280); }
    for (let round = 0; round < 60; round++) {
      const end = await p.evaluate(() => !!document.querySelector('#againBtn') || !!document.querySelector('.bigcount'));
      if (end) break;
      const fbOpen = await p.evaluate(() => !!document.querySelector('.feedback.show'));
      if (fbOpen) {
        const fb = await p.$('.feedback.show #eqFbBtn');
        if (fb && await fb.isVisible().catch(() => false)) { await fb.click(); await p.waitForTimeout(300); continue; }
      }
      const picked = await p.evaluate(() => {
        const best = (state.list[state.idx] || {}).best;
        const btn = [...document.querySelectorAll('#words>button')].find(x => x.innerText.trim() === best);
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (picked) { await p.waitForTimeout(500); continue; }
      await p.waitForTimeout(150);
    }
    const title = await p.evaluate(() => (document.getElementById('screen') || {}).innerText?.slice(0, 30));
    const saved = await p.evaluate(() => { try { return !!localStorage.getItem('eq_a2'); } catch (e) { return false; } });
    const over = await measureOverflow(p);
    if (/星球|收集|图鉴/.test(title) && saved && !over.length) ok('a2 词汇收集到结算落盘', title.trim());
    else bad('a2 词汇收集到结算落盘', `title=${title} saved=${saved} over=${JSON.stringify(over)}`);
  } catch (e) { bad('a2 词汇收集到结算落盘', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 M：大厅三端导航高亮同步（手机底栏/iPad顶栏/PC侧栏）+ 双视角切换 + 跨分册筛选
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await p.goto('file:///' + (G + 'index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(400);
    const snapViews = () => p.evaluate(() => ({
      mobile: document.querySelector('#mobileNav [data-view-btn].on')?.getAttribute('data-view-btn') || null,
      tablet: document.querySelector('#tabletNav [data-view-btn].on')?.getAttribute('data-view-btn') || null,
      side: document.querySelector('#sideViews [data-view-btn].on')?.getAttribute('data-view-btn') || null,
      albumHidden: document.getElementById('albumView').hidden,
      stickersHidden: document.getElementById('stickersView').hidden,
      parentHidden: document.getElementById('parentView').hidden
    }));
    await p.click('#mobileNav [data-view-btn="stickers"]'); await p.waitForTimeout(150);
    const s1 = await snapViews();
    await p.click('#mobileNav [data-view-btn="parent"]'); await p.waitForTimeout(150);
    const s2 = await snapViews();
    await p.click('#mobileNav [data-view-btn="album"]'); await p.waitForTimeout(150);
    const s3 = await snapViews();

    // 孩子/家长视角切换
    await p.click('[data-role-btn="parent"]'); await p.waitForTimeout(120);
    const roleP = await p.evaluate(() => ({
      role: document.body.dataset.role,
      noteVis: getComputedStyle(document.querySelector('.gcard .parent-note')).display !== 'none'
    }));
    await p.click('[data-role-btn="child"]'); await p.waitForTimeout(120);
    const roleC = await p.evaluate(() => ({
      role: document.body.dataset.role,
      noteHid: getComputedStyle(document.querySelector('.gcard .parent-note')).display === 'none'
    }));

    // 跨分册全局筛选
    await p.click('[data-filter="5-7"]'); await p.waitForTimeout(150);
    const flt = await p.evaluate(() => ({
      groups: document.querySelectorAll('.filter-group').length,
      cards: document.querySelectorAll('.gcard').length
    }));
    await p.click('[data-filter="all"]'); await p.waitForTimeout(150);
    const back = await p.evaluate(() => ({
      groups: document.querySelectorAll('.filter-group').length,
      cards: document.querySelectorAll('.gcard').length
    }));

    const navSyncOk = s1.mobile === 'stickers' && s1.tablet === 'stickers' && s1.side === 'stickers' && !s1.stickersHidden
      && s2.mobile === 'parent' && s2.tablet === 'parent' && s2.side === 'parent' && !s2.parentHidden
      && s3.mobile === 'album' && s3.tablet === 'album' && s3.side === null && !s3.albumHidden;
    const roleOk = roleP.role === 'parent' && roleP.noteVis && roleC.role === 'child' && roleC.noteHid;
    const filterOk = flt.groups >= 2 && flt.cards >= 10 && back.groups === 0 && back.cards > 0;

    if (navSyncOk && roleOk && filterOk) ok('大厅三端导航同步+双视角+跨册筛选', `groups=${flt.groups},cards=${flt.cards}`);
    else bad('大厅三端导航同步+双视角+跨册筛选', JSON.stringify({ s1, s2, s3, roleP, roleC, flt, back }));
  } catch (e) { bad('大厅三端导航同步+双视角+跨册筛选', e.message.slice(0, 50)); }
  await p.close();
}

// 用例 L：宽屏 1280 & 1440 —— a1 对开双栏 + #board 三列 + 大厅 PC 侧栏与 ≥3 列 + 零横向溢出
for (const [w, h] of [[1280, 844], [1440, 900]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto('file:///' + (G + 'a1-emotion-match\\index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(300);
    const a1Geo = await p.evaluate(() => {
      const app = document.querySelector('.app,.wrap');
      const spread = document.querySelector('.book-spread');
      const grid = document.querySelector('#board');
      const spreadCols = spread ? getComputedStyle(spread).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
      const boardCols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
      return { appW: Math.round(app.getBoundingClientRect().width), spreadCols, boardCols, over: document.documentElement.scrollWidth - innerWidth };
    });

    await p.goto('file:///' + (G + 'index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.waitForTimeout(300);
    const lobbyGeo = await p.evaluate(() => {
      const side = document.querySelector('.pc-sidebar');
      const sideCs = side ? getComputedStyle(side) : null;
      const sideW = side ? Math.round(side.getBoundingClientRect().width) : 0;
      const wall = document.querySelector('.card-wall');
      const wallCols = wall ? getComputedStyle(wall).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
      return {
        sideVis: !!sideCs && sideCs.display !== 'none' && sideW >= 240,
        sideW, wallCols,
        over: document.documentElement.scrollWidth - innerWidth
      };
    });

    const a1Ok = a1Geo.appW === 1120 && a1Geo.spreadCols === 2 && a1Geo.boardCols === 3 && a1Geo.over <= 1;
    const lobbyOk = lobbyGeo.sideVis && lobbyGeo.wallCols >= 3 && lobbyGeo.over <= 1;
    if (a1Ok && lobbyOk) ok(`宽屏 ${w} a1对开三列+大厅侧栏`, `a1=${a1Geo.appW}/${a1Geo.spreadCols}x${a1Geo.boardCols} lobby=side${lobbyGeo.sideW}/${lobbyGeo.wallCols}col`);
    else bad(`宽屏 ${w} a1对开三列+大厅侧栏`, JSON.stringify({ a1Geo, lobbyGeo }));
  } catch (e) { bad(`宽屏 ${w} a1对开三列+大厅侧栏`, e.message.slice(0, 50)); }
  await p.close();
}

// 用例 M：规则养成新三页 F5 电视约定（双签名立约 -> 收尾缓冲 -> 关机结算落盘与特权券兑换）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'f5-screen-pact/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('#rkSignKid'); await p.click('#rkSignParent');
    await p.click('#startPact'); await p.waitForTimeout(200);
    await p.click('#askMore'); await p.waitForTimeout(120);
    await p.click('#offNow'); await p.waitForTimeout(150);
    await p.click('#claimBtn'); await p.waitForTimeout(200);
    await p.click('#resultHost [data-rk-shop]'); await p.waitForTimeout(150);
    await p.click('[data-rk-buy="c_tv"]'); await p.waitForTimeout(150);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_f5'),
      star: localStorage.getItem('eq_stars_f5-screen-pact'),
      coupons: (JSON.parse(localStorage.getItem('eq_rule_bank') || '{}').coupons || []).length,
      dialog: document.querySelector('#eq-sheet [role="dialog"]')?.getAttribute('aria-modal') || '',
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (st.eq && st.star === '3' && st.coupons === 1 && st.dialog === 'true' && st.over <= 1 && errs.length === 0)
      ok('f5 电视约定立约到关机结算+特权券兑换', `star=${st.star},coupons=${st.coupons}`);
    else bad('f5 电视约定立约到关机结算+特权券兑换', JSON.stringify({ st, errs }));
  } catch (e) { bad('f5 电视约定立约到关机结算+特权券兑换', e.message.slice(0, 60)); }
  await p.close();
}

// 用例 N：规则养成新三页 F6 作业小火箭（3格燃料点火 -> 抗干扰诱惑后拉回 -> 着陆复盘落盘）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'f6-homework-launch/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('[data-task="1"]'); await p.click('#toPad');
    await p.click('#fuelBtn'); await p.click('#fuelBtn'); await p.click('#fuelBtn');
    await p.waitForTimeout(1300);
    await p.evaluate(() => { state.flySec = 2; renderFlyProgress(); });
    await p.click('[data-tempt="eraser"]'); await p.waitForTimeout(80);
    await p.click('[data-solve="eraser"]'); await p.click('[data-solve="water"]');
    await p.evaluate(() => { const b = document.getElementById('landBtn'); if (b) b.style.display = 'flex'; });
    await p.click('#landBtn'); await p.waitForTimeout(100);
    await p.click('[data-why="0"]'); await p.waitForTimeout(100);
    await p.click('#claimBtn'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_f6'),
      star: localStorage.getItem('eq_stars_f6-homework-launch'),
      refocus: state.refocus,
      solved: Object.keys(state.solved).length,
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (st.eq && st.star === '3' && st.refocus === 2 && st.solved === 2 && st.over <= 1 && errs.length === 0)
      ok('f6 作业小火箭点火+抗干扰拉回通关落盘', `refocus=${st.refocus}`);
    else bad('f6 作业小火箭点火+抗干扰拉回通关落盘', JSON.stringify({ st, errs }));
  } catch (e) { bad('f6 作业小火箭点火+抗干扰拉回通关落盘', e.message.slice(0, 60)); }
  await p.close();
}

// 用例 O：规则养成新三页 F7 习惯印章（漏掉不扣分走修复小桥盖接回章 -> 集满兑换与结算落盘）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'f7-habit-stamp/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('#openBook');
    await p.click('#doDay'); await p.waitForTimeout(80);
    await p.click('#missDay'); await p.waitForTimeout(80);
    await p.click('[data-hook="0"]'); await p.waitForTimeout(100);
    await p.click('#minDo'); await p.waitForTimeout(80);
    await p.click('[data-celeb="0"]'); await p.waitForTimeout(150);
    await p.click('#goShop'); await p.waitForTimeout(120);
    await p.click('[data-rk-buy="c_tv"]'); await p.waitForTimeout(120);
    await p.click('#eqSheetX'); await p.waitForTimeout(380);
    await p.click('#finishWeek'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_f7'),
      star: localStorage.getItem('eq_stars_f7-habit-stamp'),
      marks: state.marks.length,
      fix: countFix(),
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (st.eq && st.star === '3' && st.marks === 4 && st.fix === 1 && st.over <= 1 && errs.length === 0)
      ok('f7 习惯漏签修复接回章+周结算落盘', `marks=${st.marks},fix=${st.fix}`);
    else bad('f7 习惯漏签修复接回章+周结算落盘', JSON.stringify({ st, errs }));
  } catch (e) { bad('f7 习惯漏签修复接回章+周结算落盘', e.message.slice(0, 60)); }
  await p.close();
}

// 用例 P：沟通与体谅 B6 想法过桥工程师（分拣信息差 -> 拆揣测炸弹问事实 -> 双向通桥入话夹结算落盘）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'b6-brain-bridge/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('#startBridge');
    for (const bkey of ['me', 'her', 'both', 'me']) {
      await p.click(`[data-brain="${bkey}"]`);
      await p.waitForTimeout(60);
    }
    await p.click('#toStep2'); await p.waitForTimeout(80);
    await p.click('[data-q="1"]'); await p.waitForTimeout(80);
    await p.click('#toSay'); await p.waitForTimeout(80);
    await p.click('[data-say="1"]'); await p.waitForTimeout(120);
    const phraseSaved = await p.evaluate(() => EmpathyKit.getPhrases().length >= 1);
    await p.click('#claimBtn'); await p.waitForTimeout(200);
    await p.click('[data-ek-phrases]'); await p.waitForTimeout(150);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_b6'),
      star: localStorage.getItem('eq_stars_b6-brain-bridge'),
      dialog: document.querySelector('#eq-sheet [role="dialog"]')?.getAttribute('aria-modal') || '',
      over: document.documentElement.scrollWidth - innerWidth
    }));
    await p.click('#eqSheetX'); await p.waitForTimeout(380);
    if (st.eq && st.star === '3' && phraseSaved && st.dialog === 'true' && st.over <= 1 && errs.length === 0)
      ok('b6 想法过桥分拣提问通桥+暖心话夹落盘', `star=${st.star}`);
    else bad('b6 想法过桥分拣提问通桥+暖心话夹落盘', JSON.stringify({ st, phraseSaved, errs }));
  } catch (e) { bad('b6 想法过桥分拣提问通桥+暖心话夹落盘', e.message.slice(0, 60)); }
  await p.close();
}

// 用例 Q：沟通与体谅 B7 三双鞋走一走（Step In 视角感受 -> Step Out 双选核实真相 -> Step Back 双赢说法落盘）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'b7-three-shoes/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('#startWalk');
    await p.click('[data-v="0"]'); await p.waitForTimeout(60);
    await p.click('[data-f="0"]'); await p.waitForTimeout(60);
    await p.click('[data-a="0"]'); await p.click('[data-a="1"]');
    await p.click('#askVerify'); await p.waitForTimeout(100);
    const verified = await p.evaluate(() => state.verified === true);
    await p.click('#toBack'); await p.waitForTimeout(80);
    await p.click('[data-n="0"]'); await p.waitForTimeout(80);
    await p.click('[data-s="0"]'); await p.waitForTimeout(120);
    await p.click('#claimBtn'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_b7'),
      star: localStorage.getItem('eq_stars_b7-three-shoes'),
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (st.eq && st.star === '3' && verified && st.over <= 1 && errs.length === 0)
      ok('b7 三双鞋三步视角核实双赢话术落盘', `star=${st.star},verified=${verified}`);
    else bad('b7 三双鞋三步视角核实双赢话术落盘', JSON.stringify({ st, verified, errs }));
  } catch (e) { bad('b7 三双鞋三步视角核实双赢话术落盘', e.message.slice(0, 60)); }
  await p.close();
}

// 用例 R：沟通与体谅 B8 一句话两颗心（挑刺词 -> 选对方需要 -> 三格暖心话组装 -> 允许说否检验落盘）
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto('file:///' + (G + 'b8-two-hearts/index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await p.click('#startSoft');
    await p.click('[data-w="0"]'); await p.click('[data-w="1"]'); await p.click('[data-w="4"]');
    await p.click('[data-nd="0"]'); await p.waitForTimeout(80);
    await p.click('#toMic'); await p.waitForTimeout(80);
    await p.click('[data-slot="0"][data-oi="0"]'); await p.waitForTimeout(50);
    await p.click('[data-slot="1"][data-oi="0"]'); await p.waitForTimeout(50);
    await p.click('[data-slot="2"][data-oi="0"]'); await p.waitForTimeout(80);
    await p.click('#toTest'); await p.waitForTimeout(80);
    await p.click('[data-t="0"]'); await p.waitForTimeout(120);
    const toneClose = await p.evaluate(() => document.querySelectorAll('.ek-heartcard.tone-close').length === 2);
    await p.click('#claimBtn'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => ({
      eq: !!localStorage.getItem('eq_b8'),
      star: localStorage.getItem('eq_stars_b8-two-hearts'),
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (st.eq && st.star === '3' && toneClose && st.over <= 1 && errs.length === 0)
      ok('b8 挑刺三格暖心话+请求说否检验落盘', `star=${st.star},toneClose=${toneClose}`);
    else bad('b8 挑刺三格暖心话+请求说否检验落盘', JSON.stringify({ st, toneClose, errs }));
  } catch (e) { bad('b8 挑刺三格暖心话+请求说否检验落盘', e.message.slice(0, 60)); }
  await p.close();
}

await b.close();

const fail = results.filter(r => !r.pass);
results.forEach(r => console.log((r.pass ? '[PASS] ' : '[FAIL] ') + r.name + (r.extra ? '  ' + r.extra : '')));
console.log('\n共 ' + results.length + ' 项，失败 ' + fail.length + ' 项');
process.exit(fail.length ? 1 : 0);