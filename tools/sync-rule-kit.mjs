#!/usr/bin/env node
/**
 * 将共享组件层 tools/src/rule-kit.{css,js} 内联到规则养成系列页面源码中，
 * 再运行 node tools/sync.mjs 即可构建出自包含产物。
 *
 * 用法：
 *   node tools/sync-rule-kit.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const SRC = path.join(ROOT, 'tools', 'src');
const PAGES = ['f5-screen-pact', 'f6-homework-launch', 'f7-habit-stamp'];

const css = fs.readFileSync(path.join(SRC, 'rule-kit.css'), 'utf8').trimEnd();
const js = fs.readFileSync(path.join(SRC, 'rule-kit.js'), 'utf8').trimEnd();

const cssBlock = `<style id="rule-kit-css">\n${css}\n</style>`;
const jsBlock = `<script id="rule-kit-js">\n${js}\n</script>`;

for (const dir of PAGES) {
  const file = path.join(ROOT, 'games', 'src', dir, 'index.html');
  if (!fs.existsSync(file)) { console.warn(`跳过（不存在）：${dir}`); continue; }
  let html = fs.readFileSync(file, 'utf8');

  if (/<style id="rule-kit-css">[\s\S]*?<\/style>/.test(html)) {
    html = html.replace(/<style id="rule-kit-css">[\s\S]*?<\/style>/, () => cssBlock);
  } else if (html.includes('<!-- RULE-KIT-CSS -->')) {
    html = html.replace('<!-- RULE-KIT-CSS -->', cssBlock);
  } else {
    html = html.replace('</head>', `${cssBlock}\n</head>`);
  }

  if (/<script id="rule-kit-js">[\s\S]*?<\/script>/.test(html)) {
    html = html.replace(/<script id="rule-kit-js">[\s\S]*?<\/script>/, () => jsBlock);
  } else if (html.includes('<!-- RULE-KIT-JS -->')) {
    html = html.replace('<!-- RULE-KIT-JS -->', jsBlock);
  } else {
    html = html.replace(/<script>\s*\n?window\.__telemetry/, `${jsBlock}\n<script>\nwindow.__telemetry`);
  }
  fs.writeFileSync(file, html, 'utf8');
  console.log(`已内联 RuleKit → games/src/${dir}/index.html`);
}
