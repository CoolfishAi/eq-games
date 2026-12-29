#!/usr/bin/env node
/**
 * 将共享组件层 tools/src/empathy-kit.{css,js} 内联到沟通与体谅系列页面源码中，
 * 再运行 node tools/sync.mjs 即可构建出自包含产物。
 *
 * 用法：
 *   node tools/sync-empathy-kit.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const SRC = path.join(ROOT, 'tools', 'src');
const PAGES = ['b6-brain-bridge', 'b7-three-shoes', 'b8-two-hearts'];

const css = fs.readFileSync(path.join(SRC, 'empathy-kit.css'), 'utf8').trimEnd();
const js = fs.readFileSync(path.join(SRC, 'empathy-kit.js'), 'utf8').trimEnd();

const cssBlock = `<style id="empathy-kit-css">\n${css}\n</style>`;
const jsBlock = `<script id="empathy-kit-js">\n${js}\n</script>`;

for (const dir of PAGES) {
  const file = path.join(ROOT, 'games', 'src', dir, 'index.html');
  if (!fs.existsSync(file)) { console.warn(`跳过（不存在）：${dir}`); continue; }
  let html = fs.readFileSync(file, 'utf8');

  if (/<style id="empathy-kit-css">[\s\S]*?<\/style>/.test(html)) {
    html = html.replace(/<style id="empathy-kit-css">[\s\S]*?<\/style>/, () => cssBlock);
  } else if (html.includes('<!-- EMPATHY-KIT-CSS -->')) {
    html = html.replace('<!-- EMPATHY-KIT-CSS -->', cssBlock);
  } else {
    html = html.replace('</head>', `${cssBlock}\n</head>`);
  }

  if (/<script id="empathy-kit-js">[\s\S]*?<\/script>/.test(html)) {
    html = html.replace(/<script id="empathy-kit-js">[\s\S]*?<\/script>/, () => jsBlock);
  } else if (html.includes('<!-- EMPATHY-KIT-JS -->')) {
    html = html.replace('<!-- EMPATHY-KIT-JS -->', jsBlock);
  } else {
    html = html.replace(/<script>\s*\n?window\.__telemetry/, `${jsBlock}\n<script>\nwindow.__telemetry`);
  }
  fs.writeFileSync(file, html, 'utf8');
  console.log(`已内联 EmpathyKit → games/src/${dir}/index.html`);
}
