#!/usr/bin/env node
/**
 * 敏感主题覆盖面扫描（只报告，不判失败）
 *
 * 目的：审校闸门 PENDING_REVIEW 只管被点名的页面。如果新写的页面也讲了死亡、性、
 * 自伤、虐待这类主题，却没人给它挂闸门，就会绕过专业审校直接上架。
 * 这个脚本把"哪些页面碰到了敏感词"列出来，供人工判断是真主题还是普通用词。
 *
 * 用法：node tools/scan-sensitive.mjs
 * 退出码恒为 0 —— 词表命中不等于有问题（"同学都走了""被打断"都会命中），
 * 由人看上下文决定。
 *
 * 已知误报来源（2026-12-09 首次全量扫描确认）：
 *   "走了"  → 同学离开教室、玩具被拿走、转过这一程
 *   "被打"  → "被打断"（interruption）
 *   "摸"    → 摸摸头、摸桌面
 *   "死了"  → "路就堵死了"（比喻）
 *   "欺负"  → 认知重构练习里的反面假设（"他一定是故意欺负我"→ 这是要推翻的想法）
 */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'games', 'src');
const REVIEW = ['g7', 'g14', 'g15'];

const GROUPS = {
  '死亡 / 丧失': ['去世', '死亡', '葬礼', '墓地', '不在了', '永远离开', '离开人世'],
  '自伤 / 危机': ['自杀', '不想活', '伤害自己', '自残', '活不下去'],
  '身体 / 性': ['隐私部位', '脱衣服', '猥亵', '性侵', '泳衣', '背心裤衩'],
  '欺凌 / 暴力': ['欺凌', '霸凌'],
  '家庭变故': ['离婚', '爸妈分开', '父母分开', '单亲'],
  '疾病 / 医疗': ['癌症', '住院', '手术', '病重', '绝症', '化疗'],
  '虐待 / 家暴': ['家暴', '虐待', '打骂', '挨打', '被关起来'],
};

if (!fs.existsSync(SRC)) {
  console.error('找不到 ' + SRC);
  process.exit(0);
}

const dirs = fs.readdirSync(SRC, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);

function textOf(html) {
  let t = html.replace(/<style[\s\S]*?<\/style>/gi, ' ');
  t = t.replace(/<[^>]{1,200}?>/g, ' ');
  t = t.replace(/&[a-z]+;/gi, ' ');
  return t.replace(/\s+/g, ' ');
}

const rows = [];
let scoped = 0;

for (const d of dirs) {
  const f = path.join(SRC, d, 'index.html');
  if (!fs.existsSync(f)) continue;
  const text = textOf(fs.readFileSync(f, 'utf8'));
  const short = d.split('-')[0];
  const items = [];
  for (const [grp, words] of Object.entries(GROUPS)) {
    for (const w of words) {
      let i = text.indexOf(w), n = 0;
      while (i >= 0 && n < 3) {
        items.push({ grp, word: w, ctx: text.slice(Math.max(0, i - 28), i + w.length + 28).trim() });
        i = text.indexOf(w, i + w.length);
        n++;
      }
    }
  }
  if (!items.length) continue;
  if (REVIEW.includes(short)) scoped++;
  rows.push({ dir: d, short, gated: REVIEW.includes(short), items });
}

if (!rows.length) {
  console.log('✓ 未命中任何敏感主题词');
  process.exit(0);
}

console.log('');
for (const r of rows.sort((a, b) => Number(a.gated) - Number(b.gated))) {
  console.log(`【${r.dir}】${r.gated ? '已挂闸门' : '未挂闸门'}`);
  const byGrp = {};
  r.items.forEach(i => (byGrp[i.grp] = byGrp[i.grp] || []).push(i));
  for (const [g, list] of Object.entries(byGrp)) {
    console.log('  ' + g);
    list.slice(0, 3).forEach(i => console.log('    · ' + i.word + '  …' + i.ctx + '…'));
  }
}

const ungated = rows.filter(r => !r.gated);
console.log('');
console.log(`共扫 ${dirs.length} 页，命中 ${rows.length} 页（其中已挂闸门 ${scoped} 页，未挂闸门 ${ungated.length} 页）`);
console.log('提示：命中≠有问题。"走了""被打断""摸摸头"都会命中，请按上下文判断。');
if (ungated.length) {
  console.log('未挂闸门的页面里，如果有真正的敏感主题，应加入大厅 PENDING_REVIEW 并送审。');
}