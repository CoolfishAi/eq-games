/** 静态检查：:hover 规则必须包在 @media (hover:hover) 里，否则触屏上点完会粘住 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILES = ['components.css', 'tokens-candy.css', 'design-tokens.css'].map(f => path.join(HERE, 'src', f));
const LEGACY = new Set(['design-tokens.css']); // 已不参与任何页面，只报告不判失败

let fatal = 0;
for (const FILE of FILES) {
  const name = path.basename(FILE);
  const lines = fs.readFileSync(FILE, 'utf8').split(/\r?\n/);
  let brace = 0, mediaAt = -1;
  const naked = [], inside = [];

  lines.forEach((ln, idx) => {
    if (/@media\s*\(\s*hover\s*:\s*hover\s*\)/.test(ln)) {
      mediaAt = brace + (ln.includes('{') ? 1 : 0);
    }
    if (/:hover/.test(ln) && !/@media/.test(ln)) {
      (mediaAt > 0 && brace >= mediaAt ? inside : naked).push({ line: idx + 1, sel: ln.trim().slice(0, 70) });
    }
    for (const ch of ln) {
      if (ch === '{') brace++;
      else if (ch === '}') { brace--; if (mediaAt > 0 && brace < mediaAt) mediaAt = -1; }
    }
  });

  const tag = LEGACY.has(name) ? '（冻结，不参与页面）' : '';
  console.log(`${name}${tag}: :hover ${inside.length + naked.length} 条，受保护 ${inside.length}，裸露 ${naked.length}`);
  naked.forEach(n => console.log(`   ✗ L${n.line}  ${n.sel}`));
  if (!LEGACY.has(name)) fatal += naked.length;
}
console.log(fatal === 0 ? '✓ 活跃样式表全部受 (hover:hover) 保护' : `✗ 活跃样式表有 ${fatal} 条裸露`);
process.exitCode = fatal ? 1 : 0;