# 心情小乐园 v3 暖绘本「心情画册」UI 与交互重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `eq-games` 全站 51 页（大厅 + 50 款游戏）从 v2「糖果闯关」升级为 v3「1A 奶油绘本 · 心情画册」，完成暖绘本视觉焕新、三端原生画册大厅、50 款游戏去测验化与对开绘本舞台改造，以及贴纸收集纪念结算。

**Architecture:** 沿用现有「源码真源 `games/src/` + 母版三件 `tools/src/{tokens-candy.css,components.css,ui.js}` + `node tools/sync.mjs` 构建 51 个独立单文件 HTML」架构（保持 `data-ui="v2"` 轨道原地升级，减少分支维护）。先通过构建器移除全站 0 调用的 `art-core.js` 释放 50.7KB/页体积裕量，再自底向上按「母版层 → 大厅 → 3 类标杆原型 → 47 页分批收口（含敏感主题专项豁免）→ 质量门与设计归档刷新」交付，每一阶段均独立通过静态检查与 Playwright 四档视口实测。

**Tech Stack:** 原生 HTML5 / CSS3（CSS Custom Properties、Grid/Flex、Container/Media Queries）/ Vanilla ES5-ES6 JS、Node.js ESM 工具链（`sync.mjs` / `check.mjs` / `audit.mjs` / `a11y.mjs` / `truncate.mjs` / `regress.mjs`）、`playwright-core`（本地位于 `tools/node_modules/playwright-core/index.js`，仅测试期使用，产物零依赖）。

**Spec:** [docs/superpowers/specs/2026-12-24-storybook-ui-v3-design.md](file:///d:/CoolfishAi/eq-games/docs/superpowers/specs/2026-12-24-storybook-ui-v3-design.md)

## Global Constraints

- 产物形态：51 个自包含单文件 HTML，零外部脚本/样式/字体/图片请求，`color-scheme: light` 防止强制深色反色。
- 单页体积：每页硬上限 ≤ 420KB（大厅目标 ≤ 360KB）；`tools/assets/manifest.json` 复用现有 46 个 WebP，不新增位图素材。
- 色彩与形状：1A 奶油绘本令牌唯一真源（`--bg-a:#FFFBF4`、`--bg-b:#F7EFE2`、`--bg-fade:rgba(247,239,226,.94)`、`--ink:#3D3028`、`--ink-2:#756458`、`--ink-3:#8D7B6E`、`--btn:#5B9F6E`、`--btn-d:#447E54`），零冷蓝硬编码（`228,243,255` / `243,251,255`），页面 `<style>` 严禁重定义系统类。
- 图标与零 emoji：全站 UI 零系统 emoji（`check.mjs` `emoji` 0 违规），全部通过 `UI.icon(name)` 调用 `ui.js` 24×24 SVG 精灵。
- 可读与触控：正文 ≥ 14px，可点控件高度 ≥ 48px，所有 `:hover` 必须包在 `@media (hover:hover) and (pointer:fine)`，`prefers-reduced-motion: reduce` 全量降级。
- 埋点与存储：`window.__telemetry` 五时机不变；现有 `eq_<id>` / `eq_mood` / `eq_sound` / `eq_tts` / `eq_streak` / `eq_stars_<dir>` 向前兼容；`PENDING_REVIEW = []` 内容安全闸门机制保留。
- 敏感主题豁免：`G7`、`G14`、`G15` 保留安全开场页 `s0`、始终可见临床/成人边界提示（`data-keep-visible="true"`）、`G7` 锁定中性 `calm` 猫脸、`G15` 禁止自动朗读与真实姓名不落盘。
- Windows PowerShell 执行说明：多命令用 `;` 并检查 `$LASTEXITCODE`；Task 1 会将本地 `tools/node_modules/playwright-core/index.js` 加入 `audit.mjs` 与 `a11y.mjs` 候选路径，之后所有 Playwright 工具均免环境变量直跑。

## Review Focus

以下 5 类边界输入/失效模式是真实用户最容易踩到的坑，均已拆成明确断言钉入对应任务的测试步骤中：

1. **Storage 禁用或损坏数据（iOS 无痕 / 微信禁 Storage / `eq_mood` 含非法 JSON）** — `UI.role()`、大厅心情台/贴纸本及 `UI.mountResult()` 必须 0 报错、默认回退 `child` 视角与空心情（钉入 Task 2、Task 3）。
2. **老用户进度无缝转贴纸（仅存旧 `eq_<id>`、无任何 v3 新键）** — 贴纸本必须直接由 `eq_<id>` 推导点亮数量与徽章状态，老进度 0 缩水（钉入 Task 3）。
3. **跨分册筛选状态切换（如在 E 章点 `5-7岁` 或 `亲子共玩`，再点回 `全部` 或点左侧目录分册）** — 跨全站返回按分册分组的非空结果，切回 `全部`/分册后精准恢复单分册画册，手机/iPad/PC 三端零空白死锁（钉入 Task 3）。
4. **320px 超窄屏长文案回应卡（>16 字）与原 `100dvh` 页面在 820px/1280px 宽屏** — 超窄屏自动退回单列舒展卡且 0 静默裁字（`truncate.mjs` 0 页），宽屏对开绘本不截断底部按钮（钉入 Task 2、Task 4、Task 5）。
5. **敏感主题安全防回退与弹层键盘焦点陷阱** — `UI.parentTip()` 不得隐藏带 `data-keep-visible="true"` 的 `G14`/`G15` 临床提示，`G7` 欺凌卡不得触发笑脸，`G15` 禁止自动 `UI.speak()`，「家长锦囊」抽屉 Esc 关闭必须归还焦点至触发按钮（钉入 Task 2、Task 7）。

---

## File Structure

| 文件 / 目录 | 职责与改动边界 |
| --- | --- |
| `.gitignore` | 新增 `.superpowers/` 忽略规则 |
| `tools/sync.mjs` | `injectV2()` 移出 0 调用的 `art-core.js`（保留 `injectLegacy()` 与 `stripAll()`） |
| `tools/check.mjs` | 更新合法令牌色集合为 1A 奶油绘本、新增禁止冷蓝渐变残留检查 `cold-blue-fade`、补充 v3 系统类名 |
| `tools/audit.mjs`、`tools/a11y.mjs` | 内置 `tools/node_modules/playwright-core/index.js` 候选路径；`audit.mjs` 视口从 `[320, 390]` 扩展至 `[320, 390, 820, 1280]` |
| `tools/src/tokens-candy.css` | 保留文件名避免牵动派生脚本，令牌值全面升级为 1A 奶油绘本 + `--bg-fade` + 三端 `--wrap-max` |
| `tools/src/components.css` | 绘本页眉 `.play-head`、对开绘本 `.book-spread/.book-left/.book-right`、回应卡 `.choice-cards/.ccard`、原地回响 `.echo-box`、贴纸结算 `.keepsake`、家长抽屉 `.parent-drawer`、PC 伴读 `.pc-whisper` |
| `tools/src/ui.js` | `SYM` 增补 10 枚 SVG 图标；新增 `UI.role()`、`UI.parentTip()`、`UI.openParentDrawer()`、`UI.setNarrate()`、`UI.echo()`；升级 `UI.feedback()` 与 `UI.mountResult()` 贴纸纪念卡 |
| `games/src/index.html` | 彻底重构大厅：50 项含 `ages/pain/tip/art/shelf` 元数据、心情台原地 3 推荐、随时工具条、9 分册、跨全站年龄/亲子筛选、孩子/家长视角切换、贴纸本、家长角、设置、三端原生布局 |
| `games/src/<50 dirs>/index.html` | 分 Task 4（3 标杆）、Task 5（全站冷蓝/`100dvh`/17 自绘结算）、Task 6A/6B（24 情境剧场）、Task 7（3 敏感页豁免）、Task 8A/8B（20 探索与工具页）收口 |
| `tools/test-v3-master.mjs` / `tools/test-v3-lobby.mjs` | Task 2 / Task 3 新增的自动化验证脚本（验证母版 API、三端大厅、Review Focus 边界） |
| `tools/regress.mjs` | Task 9 同步更新 #23–#25 与浏览器用例 L/M 为 v3 断言 |
| `design/`、`产物体积报表.md`、`README.md` | Task 9 刷新派生 JSON/CSV、体积报表与 v3 文档说明 |

---

### Task 1: 构建器瘦身（去死代码 `art-core.js`）与四档审计工具升级

**Files:**
- Modify: `.gitignore`
- Modify: `tools/sync.mjs:33-42,145-175`
- Modify: `tools/audit.mjs:24-44`、`tools/a11y.mjs:27-35`
- Modify: `tools/check.mjs:55-90,260-290`
- Test: 命令行验收 `sync.mjs` / `check.mjs` / `audit.mjs`

**Interfaces:**
- Consumes: 现有 `games/src/**` 与 `tools/assets/manifest.json`
- Produces:
  - `sync.mjs`: `injectV2()` 仅注入 `sfx.js` + `ui.js`（不再注入 `art-core.js`），每页立减 ~50.7KB，`--verify` 往返 0 不一致
  - `audit.mjs`: 默认审计 `[320, 390, 820, 1280]` 四档，支持 `--widths=320,390` 参数覆盖，自动识别 `tools/node_modules/playwright-core/index.js`
  - `check.mjs`: 新增 `cold-blue-fade` 检查项（先 `--soft` 告警，Task 5 清零后转硬失败）与 v3 奶油绘本色板白名单

- [ ] **Step 1: 验证移除前的基准状态与冷蓝残留基线**

Run:
```powershell
node tools/report.mjs; node -e "const fs=require('fs'); console.log('hasArtInLobby:', fs.readFileSync('games/index.html','utf8').includes('id=\"eq-art\"'))"
```
Expected: `hasArtInLobby: true`，大厅与 50 页仍包含 `eq-art` 块（约 50.7KB/页）。

- [ ] **Step 2: 更新 `.gitignore` 并提交设计稿与本计划**

在 `.gitignore` 末尾追加 `.superpowers/`，暂存 `.gitignore`、`docs/superpowers/specs/2026-12-24-storybook-ui-v3-design.md`、`docs/superpowers/plans/2026-12-24-storybook-ui-v3.md`。

- [ ] **Step 3: 改造 `tools/sync.mjs` 移出 v2 路径的 `art-core.js`**

在 `tools/sync.mjs` 中将 `BASE_SCRIPT` 拆分为 `V2_BASE_SCRIPT = [{ id: 'eq-sfx', file: 'sfx.js' }]` 供 `injectV2()` 使用；保留 `LEGACY_MODULES` 中的 `art-core.js` 与 `BLOCK_IDS` 中的 `'eq-art'`（确保旧产物反向抽取与重构建自动剥离历史 `eq-art` 块）。

- [ ] **Step 4: 升级 `tools/audit.mjs` 与 `tools/a11y.mjs` 支持本地 Playwright 路径及四档视口**

在 `tools/audit.mjs` 与 `tools/a11y.mjs` 的 `PW_CANDIDATES` 均加入 `path.join(ROOT, 'tools', 'node_modules', 'playwright-core', 'index.js')`；将 `audit.mjs` 默认 `WIDTHS` 更新为 `[320, 390, 820, 1280]`（支持 `--widths=320,390,820,1280` CLI 参数覆盖），高分辨率输出日志清晰标注四档。

- [ ] **Step 5: 更新 `tools/check.mjs` 预置 1A 奶油绘本色板与 `cold-blue-fade` 规则**

在 `tools/check.mjs` 中：
1. 增补 `STORYBOOK_HEX` 集合（含 spec §5.1 全部中性纸面、暖可可墨字、主按钮及 7 组主题色）并纳入 `hard-color` / `token-only` 白名单；
2. 增补 `SYSTEM_CLASSES` 新系统类：`'book-spread'`, `'book-left'`, `'book-right'`, `'choice-cards'`, `'ccard'`, `'echo-box'`, `'keepsake'`, `'parent-drawer'`, `'pc-whisper'`；
3. 新增 soft 检查项 `cold-blue-fade`（检测页面 `<style>` 中 `228,\s*243,\s*255` 或 `243,\s*251,\s*255`），Task 5 全量清零后转硬失败。

- [ ] **Step 6: 运行全量构建与四门验收**

Run:
```powershell
node tools/sync.mjs; if ($LASTEXITCODE -ne 0) { exit 1 }; node tools/sync.mjs --verify; node tools/check.mjs --src --quiet; node tools/check.mjs --quiet; node tools/audit.mjs a1-emotion-match; node tools/audit.mjs index
```
Expected:
- 51 页重建成功，每页体积减少约 50KB，`games/index.html` 不再含 `id="eq-art"`；
- `sync --verify` 0 不一致，`check` 0 失败（仅 `cold-blue-fade` 以 soft 告警列出待清理的 29 页）；
- `audit.mjs` 四档（320/390/820/1280）正常运行且退出码 0。

- [ ] **Step 7: Commit**

```powershell
git add .gitignore docs/superpowers/ tools/sync.mjs tools/audit.mjs tools/a11y.mjs tools/check.mjs games/
git commit -m "chore(v3): 归档设计方案与计划，移除零引用 art-core 并扩展四档审计"
```

---

### Task 2: 母版层 v3 升级（1A 奶油绘本令牌、绘本组件、对开舞台与贴纸运行时）

**Files:**
- Modify: `tools/src/tokens-candy.css`
- Modify: `tools/src/components.css`
- Modify: `tools/src/ui.js`
- Create: `tools/test-v3-master.mjs`（一次性回归并保留为常驻母版单测）

**Interfaces:**
- Consumes: Task 1 的 `sync.mjs` 与 `check.mjs` 规则
- Produces（供大厅及 50 页游戏调用的精确契约）:
  - CSS 令牌（`tokens-candy.css`）:
    - 中性面：`--bg-a:#FFFBF4`、`--bg-b:#F7EFE2`、`--bg-fade:rgba(247,239,226,.94)`、`--surface:#FFFFFF`、`--surface-2:#FAF4EA`、`--line:#EDE2D3`、`--line-d:#DFD0BC`
    - 文字：`--ink:#3D3028`、`--ink-2:#756458`、`--ink-3:#8D7B6E`、`--ink-inv:#FFFFFF`、`--focus:#3F7D56`
    - 主按钮与语义：`--btn:#5B9F6E`、`--btn-d:#447E54`、`--ok:#5B9F6E`、`--ok-deep:#2E6B42`、`--ok-tint:#EEF7F0`、`--warm:#DDA23B`、`--warm-deep:#8A5E14`、`--warm-tint:#FDF4DF`、`--calm:#4E9A8A`、`--c-blue:#5B97C9`、`--c-blue-d:#3F76A6`、`--c-blue-t:#EAF3FA`
    - 7 组品牌色 `body[data-brand="a".."g"]` 及 `.g-a`..`.g-g` 精确对齐 spec §5.1
    - 响应式宽度：`--wrap-max: 430px`（默认）、`≥768px: 820px`、`≥1024px: 1120px`
  - CSS 系统类（`components.css`）:
    - `.book-spread` / `.book-left` / `.book-right`（`<768px` 单列，`≥768px` 1.05fr/1fr 对开绘本含居中柔和书脊线）
    - `.choice-cards` / `.ccard`（`.picked` / `.soft` 态；`≤360px` 长文案自动 `.choice-cards--stack` 或媒体查询 1 列不裁字）
    - `.echo-box`（`.show` / `.warm` 态，原地柔光故事回响）
    - `.keepsake` / `.sticker-badge` / `.sticker-stamp` / `.parent-chat-card`（3D 贴纸结算卡，零三星）
    - `.parent-drawer` / `.pc-whisper`（`.pc-whisper` 仅在 `@media (min-width:1024px)` 且 `body[data-role="parent"]` 时显示）
  - JS 运行时（`ui.js`）:
    - `UI.icon(name, cls)` 新增 10 枚 SVG：`sticker`, `parent`, `tools`, `home`, `eye`, `chat`, `leaf`, `sun`, `walk`, `bookopen`（总计 32 枚，零 emoji）
    - `UI.role(nextRole?) -> 'child'|'parent'`：读写 `localStorage['eq_role']`（Storage 抛异常静默返回 `'child'`）并同步 `document.body.dataset.role`
    - `UI.parentTip(opts)`：`opts = { title?: string, text?: string, items?: string[], autoCollect?: boolean }`；在 `.play-head` 右侧挂载「家长锦囊」按钮（触区 ≥48px），点击调用 `UI.openParentDrawer()`（含 `role="dialog"` + `aria-modal="true"` + Esc 关闭 + 焦点归还）；若 `autoCollect !== false`，自动收纳页面内不带 `data-keep-visible="true"` 的 `.parent`/`.pnote`/`.parentnote`/`.tipcard` 文本进入抽屉并在 PC 家长视角渲染 `.pc-whisper`
    - `UI.setNarrate(textOrFn)`：传入非空字符串或回调时在 `.play-head` 挂载按需「听一听」胶囊按钮；传入 `null` 隐藏
    - `UI.echo(host, { kind: 'good'|'soft', emo?, title, text })`：原地渲染故事回响（同时兼容现有 `UI.feedback(o)`——升级为暖绘本柔卡，不再出现刺眼荧光绿/红叉，保留 `#eqFbBtn` ID 与 `onAction` 兼容现有 15 页调用与回归脚本）
    - `UI.mountResult(host, o)`：渲染 `.keepsake` 3D 贴纸纪念卡（支持可选 `o.stickerKey` 默认 `cat-pose-cheer`、`o.mode === 'tool'` 工具陪伴模式、`o.parentChat` 亲子延伸提问无传参时按 `body[data-brand]` 自动给 1 句默认提问），保留 `#eqNext` / `#eqRetry` / `#eqSpeak` ID 与 `recordStars`/`recordStreak` 向前兼容，**不渲染 `.stars` 三星打分**

- [ ] **Step 1: 编写母版自动化失败测试 `tools/test-v3-master.mjs`**

创建 `tools/test-v3-master.mjs`（用本地 `playwright-core` 加载临时页面或真实产物验证），包含以下断言（覆盖 Review Focus #1、#4、#5）：
1. `UI.role()` 在禁用 `window.localStorage`（覆盖抛 `SecurityError`）下不报错且返回 `'child'`、`document.body.dataset.role === 'child'`；
2. `UI.parentTip()` 挂载「家长锦囊」按钮，点击打开抽屉后焦点落入关闭按钮，按 `Escape` 关闭并把焦点归还给「家长锦囊」触发按钮；
3. 页面同时存在普通 `.pnote` 与 `<div class="parentnote" data-keep-visible="true">临床边界</div>` 时，前者被收纳进抽屉，后者保持 `offsetParent !== null` 始终可见；
4. `UI.mountResult(host, { title: '学会啦', sub: '很棒', onNext, onRetry })` 渲染 `.keepsake` 与 `.sticker-stamp`、不包含 `.stars`、自动补全默认 `.parent-chat-card`、并在 Storage 禁用下 0 报错；
5. `UI.setNarrate('测试朗读')` 挂载 `.head-narrate`，`UI.setNarrate(null)` 移除；
6. 10 枚新图标 `UI.icon(...)` 全部存在对应 `<symbol id="i-...">`；
7. 320px 视口下 `.choice-cards` 含 20 字选项时 `scrollWidth <= 320` 且无裁字。

- [ ] **Step 2: 运行测试验证其失败**

Run: `node tools/test-v3-master.mjs`
Expected: FAIL（`UI.role is not a function` / `UI.parentTip is not a function`）。

- [ ] **Step 3: 升级 `tools/src/tokens-candy.css`**

按 spec §5.1 替换全部色值、阴影、圆角与 `--bg-fade`；背景光晕改为暖杏/柔鼠尾草极淡渐变；`≥768px` 设 `--wrap-max: 820px`，`≥1024px` 设 `--wrap-max: 1120px`；保持全部旧令牌变量名存在（如 `--c-green` 映射 `#5B9F6E`、`--c-yellow` 映射 `#DDA23B` 等）避免 50 页 `var(...)` 悬空；保持 `color-scheme: light` 与 `prefers-reduced-motion: reduce` 完整。

- [ ] **Step 4: 升级 `tools/src/components.css`**

1. 柔化全部旧组件（`.btn` 3px 鼠尾草绿底边、`.card` 1.5px 暖纸边 + `--sh-2`、`.opt`/`.tile`/`.chip` 柔和奶油质感），所有 `:hover` 严格包在 `@media (hover:hover) and (pointer:fine)`；
2. 升级 `.play-head` 为绘本页眉样式（兼容旧 `.close` + `.pbar` + 新增 `.head-narrate` / `.head-parent` 按钮，所有按钮高度 ≥48px）；
3. 新增 `.book-spread` / `.book-left` / `.book-right`（`<768px` 单列；`≥768px` 对开双栏 + `::after` 柔和书脊线）、`.choice-cards` / `.ccard`（`≤360px` 长卡自动单列）、`.echo-box`、`.keepsake` / `.sticker-badge` / `.sticker-stamp` / `.parent-chat-card`、`.parent-drawer`、`.pc-whisper`（仅 `min-width:1024px` + `body[data-role="parent"]` 显式展示）；
4. 保留 `#resultHost .result` 外壳类名兼容，使其内部呈现 `.keepsake` 布局（保持 `regress.mjs` 用例查找 `.result` 不破）。

- [ ] **Step 5: 升级 `tools/src/ui.js`**

实现 `Interfaces -> Produces` 中的全部新图标与新 API（`UI.role`、`UI.parentTip`、`UI.openParentDrawer`、`UI.setNarrate`、`UI.echo`），升级 `UI.feedback` 与 `UI.mountResult`（保留 `#eqNext`/`#eqRetry`/`#eqSpeak`/`#eqFbBtn` 与 `recordStars`/`recordStreak`，`mountResult` 生成 `.result.keepsake` 贴纸纪念卡且不再渲染 `.stars`）；在 `DOMContentLoaded` 初始化 `UI.role()`；保留 `coverNarrate()` 兼容。

- [ ] **Step 6: 构建并运行母版单测与静态检查**

Run:
```powershell
node tools/sync.mjs; node tools/test-v3-master.mjs; node tools/check.mjs --quiet; node tools/check-hover.mjs
```
Expected: `test-v3-master.mjs` 全部 PASS，`check.mjs` 0 失败，`check-hover.mjs` 0 违规。

- [ ] **Step 7: Commit**

```powershell
git add tools/src/ tools/test-v3-master.mjs games/
git commit -m "feat(母版): 升级 1A 奶油绘本令牌、对开绘本组件与贴纸运行时"
```

---

### Task 3: 大厅全量重构（`games/src/index.html`：三端画册、心情台、9 分册与跨全站筛选）

**Files:**
- Modify: `games/src/index.html`
- Create: `tools/test-v3-lobby.mjs`

**Interfaces:**
- Consumes: Task 2 的 1A 令牌、`components.css`、`UI.icon`、`UI.role`、`UI.speak`、`UI.toast`、`UI.sheet`
- Produces:
  - 50 项完整 `GAMES` 清单（9 分册：`a..f` + `g1 交友与边界(6)` / `g2 抗挫与自信(7)` / `g3 成长与日常(7)`；每项具备 `{ id, no, name, age, ages, desc, pain, tip, art, dir }`；`G7`/`G14`/`G15` 的 `pain`/`tip` 严格取自已审校原文；保留 `const PENDING_REVIEW = []` 与 `isReview()`/`liveItems()`）
  - 跨页持久化键：`eq_role`（`'child'|'parent'`）、`eq_mood`（6 心情当天有效）、只读推导贴纸状态（源自现有 `eq_<id>`）
  - 三大视图统一状态同步 `setActiveView('album'|'stickers'|'parent'|'settings')`（手机底栏 / iPad 顶栏 / PC 左侧目录栏三处高亮同步）

- [ ] **Step 1: 编写大厅自动化失败测试 `tools/test-v3-lobby.mjs`**

创建 `tools/test-v3-lobby.mjs`（Playwright 加载 `games/index.html`），覆盖 spec §5.2 与 Review Focus #1、#2、#3：
1. 产物断言：大厅文件大小 `≤ 360KB`（硬上限 `420KB`），`GAMES` 覆盖全部 50 个唯一 `id`/`dir`，零 emoji，无 `.map` / `svg.road` 蛇形地图残留；
2. 心情台原地推荐：首次打开**不自动弹遮罩**；点击 `生气` 心情圆牌，原地出现 3 张推荐卡（含 `呼吸魔法瓶`），点击推荐卡链接直达 `./d2-breathing-bottle/index.html`（不经过中间 sheet）；
3. 随时工具条：展示 D2/D5/A3/F1/F2 共 5 项工具直达入口；
4. 跨全站年龄/亲子筛选（Review Focus #3）：先切换到 E 章（冲突合作），再点击 `5-7岁`，页面切换为跨全站分组视图且命中卡片数 ≥ 10、零空屏；点击 `亲子共玩` 命中 F 组及标注亲子共玩项；再点 `全部` 或点任意分册，准确恢复该单分册卡片墙；
5. 双视角切换与持久化：切到「家长视角」后每张卡片显示 `.parent-note` 且 `localStorage['eq_role'] === 'parent'`；切回「孩子视角」露出卡片朗读按钮；
6. 老进度无缝转贴纸（Review Focus #2）：预置 `localStorage.setItem('eq_a1', '1')`、`eq_d2` 与损坏的 `eq_mood = '{bad'`，刷新不报错，打开「贴纸本」视图显示已收集 `2 / 50` 且 `a1`/`d2` 贴纸呈点亮态；
7. Storage 禁用降级（Review Focus #1）：阻断 `window.localStorage` 访问，页面 0 `pageerror` 且正常交互；
8. 四档视口布局（`320 / 390 / 820 / 1280`）：
   - `390px`：手机底栏可见，无 PC 侧栏，零横向溢出；
   - `820px`（iPad）：手机底栏隐藏，顶部横向主导航可见，卡片墙为 3 列，零横向溢出；
   - `1280px`（PC）：手机底栏与横滑分册隐藏，左侧 260px 目录栏可见，卡片墙 ≥ 3 列，零横向溢出。

- [ ] **Step 2: 运行测试验证其失败**

Run: `node tools/test-v3-lobby.mjs`
Expected: FAIL（旧大厅仍为蛇形地图、自动弹签到、无 9 分册与三端布局）。

- [ ] **Step 3: 重写 `games/src/index.html`**

按 spec §5.2 实现完整新版大厅：
- `<body data-brand="a" data-ui="v2" data-need="happy,angry,sad,fear,wronged,calm,cat-pose-cheer,prop-thermometer,prop-extinguisher,prop-sun,prop-jar,prop-table,prop-bulb,prop-mic,prop-heart">`（15 张 WebP，精准控体积 ≤ 360KB）；
- 完整补齐 50 款游戏的 `ages`、`pain`、`tip`、`art`（`G7`/`G14`/`G15` 严格使用审校文档已定安全话术；`亲子共玩` 标 `family` 覆盖 F 组 + `a3,a6,b2,b3,c4,d2,d5,e1,e4,g6,g8,g13,g14,g15,g18`）；
- 所有图标走 `UI.icon(...)`，零 emoji；所有按钮触区 ≥ 48px，正文 ≥ 14px；保留全部埋点（`start`/`mood_checkin`/`open_game`/`end`/`exit`）与设置页（音效/朗读/二次确认清空进度）。

- [ ] **Step 4: 构建并运行大厅全量验收**

Run:
```powershell
node tools/sync.mjs lobby; node tools/test-v3-lobby.mjs; node tools/check.mjs --src --quiet; node tools/check.mjs --quiet; node tools/audit.mjs index; node tools/a11y.mjs
```
Expected: `test-v3-lobby.mjs` 全绿，`audit.mjs index` 320/390/820/1280 四档 0 溢出，`check` 与 `a11y` 0 失败。

- [ ] **Step 5: Commit**

```powershell
git add games/src/index.html games/index.html tools/test-v3-lobby.mjs
git commit -m "feat(大厅): 重构 1A 奶油绘本三端画册大厅、心情台、9分册与贴纸本"
```

---

### Task 4: 三类标杆游戏样板改造（`g1-friend-quest`、`a1-emotion-match`、`d2-breathing-bottle`）

**Files:**
- Modify: `games/src/g1-friend-quest/index.html`（情境剧场标杆）
- Modify: `games/src/a1-emotion-match/index.html`（翻牌探索标杆）
- Modify: `games/src/d2-breathing-bottle/index.html`（日常冷静工具标杆）
- Create: `tools/test-v3-benchmarks.mjs`

**Interfaces:**
- Consumes: Task 2 母版 `.book-spread`/`.book-left`/`.book-right`、`.choice-cards`/`.ccard`、`.echo-box`、`UI.parentTip`、`UI.setNarrate`、`UI.mountResult`
- Produces: 三套可直接复制到其余 47 页的标准化 DOM 结构范式（情境剧场 / 翻牌探索 / 冷静工具）

- [ ] **Step 1: 编写 3 页标杆端到端失败测试 `tools/test-v3-benchmarks.mjs`**

用 Playwright 在 `320 / 390 / 820 / 1280` 视口验证：
1. `g1-friend-quest`：打开即处于第一幕故事舞台（不拦截在静态说明页），`820px`/`1280px` 下 `.book-spread` 为 2 列，`parent` 视角下 `1280px` 左页露出 `.pc-whisper`；点选回应卡触发小猫换图与原地 `.echo-box`；走完全流程进入 `.keepsake` 贴纸结算页且落盘 `eq_g1`、无 `.stars`、0 溢出；
2. `a1-emotion-match`：`820px`/`1280px` 下左页展示小猫与情绪收集袋、右页展示翻牌桌；顶栏保留 `0 / 12` 计数 + 朗读 + 家长锦囊；配完进入 `.keepsake` 结算落盘 `eq_a1`；
3. `d2-breathing-bottle`：顶栏保留 `#vibeBtn` + 家长锦囊，文案无“过关/闯关”，`820px`/`1280px` 左页呼吸魔法瓶画布 + 右页模式选择与操作按钮；完成/随时收好进入工具陪伴纪念态（无三星）且保留 `state.view === 'closing' || state.ended` 防重入与零次文案。

- [ ] **Step 2: 运行测试验证其失败**

Run: `node tools/test-v3-benchmarks.mjs`
Expected: FAIL（三页尚无 `.book-spread`、`g1` 仍在 `s0` 静态说明页）。

- [ ] **Step 3: 改造 `games/src/g1-friend-quest/index.html`**

移除静态说明页 `s0` 阻断（默认直进第一幕），改为绘本页眉 + `UI.parentTip` + `UI.setNarrate`；舞台套 `.book-spread`（左页角色大头像 + 情境气泡 + PC `.pc-whisper`；右页 `.choice-cards` 2×2 回应卡 + 原地 `.echo-box` + 底部翻页键）；清掉冷蓝 `.actbar` 渐变改用 `var(--bg-fade)`，`≥768px` 解除 `#app{height:100dvh;overflow:hidden}`；结算走新版 `UI.mountResult` 贴纸纪念卡（`stickerKey: 'cat-pose-cheer'`）。

- [ ] **Step 4: 改造 `games/src/a1-emotion-match/index.html`**

顶栏升级为绘本页眉（保留 `#cnt` 与 `UI.setNarrate` + `UI.parentTip`）；将主体改为 `.book-spread`（左页 `.book-left` 放小猫头像、提示气泡与情绪收集袋；右页 `.book-right` 放 `#board` 暖纸配对板，手机 2 列、宽屏 3 列）；结算走新版贴纸纪念卡。

- [ ] **Step 5: 改造 `games/src/d2-breathing-bottle/index.html`**

顶栏保留 `#vibeBtn` + `UI.parentTip`（豁免自动/按钮朗读避免呼吸噪音）；去“闯关/过关”措辞，改为「随时冷静工具」；呼吸与选模式页套 `.book-spread`（左页暖舒缓呼吸瓶画布 + 小猫；右页 4 场景芯片 + 吸停呼节拍 + 操作按钮，支持随时“收好魔法瓶”）；保持 `state.view === 'closing' || state.ended` 与“先停下来，也是一个开始”零次文案，结算传 `mode: 'tool'`。

- [ ] **Step 6: 构建并验收 3 页标杆**

Run:
```powershell
node tools/sync.mjs g1-friend-quest a1-emotion-match d2-breathing-bottle; node tools/test-v3-benchmarks.mjs; node tools/check.mjs --quiet; node tools/audit.mjs g1-friend-quest; node tools/audit.mjs a1-emotion-match; node tools/audit.mjs d2-breathing-bottle; node tools/a11y.mjs; node tools/truncate.mjs
```
Expected: 全部 0 失败、0 溢出、0 裁字。

- [ ] **Step 7: Commit**

```powershell
git add games/src/g1-friend-quest/ games/src/a1-emotion-match/ games/src/d2-breathing-bottle/ games/g1-friend-quest/ games/a1-emotion-match/ games/d2-breathing-bottle/ tools/test-v3-benchmarks.mjs
git commit -m "feat(标杆): 完成 G1/A1/D2 三类对开绘本与去测验化样板改造"
```

---

### Task 5: 全站历史硬伤清零（28 页冷蓝渐变 + 22 页宽屏 `100dvh` + 17 页自绘结算统一贴纸化）

**Files:**
- Modify: 其余 28 页含硬编码 `rgba(228,243,255,...)` / `rgba(243,251,255,...)` 的源码文件
- Modify: 其余 22 页含 `height:100dvh;overflow:hidden` 的源码文件
- Modify: 17 页自绘结算文件（`a2, a6, b3, b4, b5, c3, d1, d3, d5, e1, e2, e3, e4, f1, f2, f3, f4`）
- Modify: `tools/check.mjs`（将 `cold-blue-fade` 从 soft 升为 hard 阻断）

**Interfaces:**
- Consumes: Task 2 的 `var(--bg-fade)`、`.keepsake`、`UI.mountResult`
- Produces: 全站 51 页 0 冷蓝残留、0 宽屏 `100dvh` 裁切、50/50 游戏全部统一为贴纸/工具纪念结算（无一页残留三星打分）

- [ ] **Step 1: 确认待清理清单并验证 `cold-blue-fade` 当前告警数**

Run: `node tools/check.mjs | Select-String "冷蓝|cold-blue-fade"`
Expected: 列出剩余 28 页含冷蓝硬编码渐变（G1 已在 Task 4 清理）。

- [ ] **Step 2: 批量替换剩余 28 页冷蓝渐变为 `var(--bg-fade)` 并升级 `check.mjs` 为硬阻断**

把所有 `.bottomact` / `.actbar` 中的 `rgba(228,243,255,...)` / `rgba(243,251,255,...)` 替换为 `linear-gradient(180deg, transparent 0%, var(--bg-fade) 44%, var(--bg-b) 100%)`；将 `tools/check.mjs` 中 `cold-blue-fade` 的 `soft` 参数去掉，转为硬失败门禁。

- [ ] **Step 3: 解除其余 22 页在 `≥768px` 宽屏下的 `height:100dvh; overflow:hidden` 硬截断**

在剩余 22 页中（`b5, c3, f2` 与 `g2–g20`），为 `@media (min-width:768px)` 添加 `#app{height:auto;min-height:100vh;overflow:visible}`，确保平板/PC 对开绘本不被裁剪且手机端滚动行为不变。

- [ ] **Step 4: 统一 17 页自绘结算为贴纸/工具纪念态**

逐页收口 `a2, a6, b3, b4, b5, c3, d1, d3, d5, e1, e2, e3, e4, f1, f2, f3, f4` 的结算视图：
- 保留每页独有产物功能（`b4` 五格漫画长图导出、`f1` 感恩罐纸条预览、`f2` 家庭会议纪要复制、`f3` 长辈感谢卡导出、`a2` 词汇收集计数）；
- 外壳与徽章统一接入 `.keepsake` / `UI.mountResult`（工具与家庭类 `d5/f1/f2/f3/f4` 传 `mode:'tool'`），彻底清除“过关/星级打分”视觉，保持每页 `eq_<id>` 落盘与 `regress.mjs` 用例 K（`a2` 含 `#againBtn`/`.bigcount` 或同步约定）不破。

- [ ] **Step 5: 全量构建与四档验收**

Run:
```powershell
node tools/sync.mjs; node tools/sync.mjs --verify; node tools/check.mjs --src --quiet; node tools/check.mjs --quiet; node tools/audit.mjs; node tools/a11y.mjs; node tools/truncate.mjs
```
Expected: 51 页 0 失败、0 冷蓝残留、51 页 × 4 档（320/390/820/1280）0 溢出 0 裁字。

- [ ] **Step 6: Commit**

```powershell
git add tools/check.mjs games/src/ games/
git commit -m "refactor(全站): 清零冷蓝硬编码与宽屏截断，统一 17 页自绘结算为贴纸纪念态"
```

---

### Task 6A: 情境剧场类 A / C / D 组 9 款深度去测验化

**Files:**
- Modify: `games/src/a2-emotion-words/index.html`
- Modify: `games/src/a5-situation-guess/index.html`
- Modify: `games/src/c1-perspective/index.html`
- Modify: `games/src/c2-face-detective/index.html`
- Modify: `games/src/c3-active-listening/index.html`
- Modify: `games/src/c5-tom-story/index.html`
- Modify: `games/src/c6-comfort-lab/index.html`
- Modify: `games/src/d3-emotion-extinguisher/index.html`
- Modify: `games/src/d4-reframe/index.html`

**Interfaces:**
- Consumes: Task 4 `g1-friend-quest` 的情境剧场 `.book-spread` + `.choice-cards` + `.echo-box` + `UI.parentTip` + `UI.setNarrate` 范式
- Produces: 9 页全部完成对开绘本与去测验化升级，保留原有全部判定、乱序与 `eq_<id>` 埋点

- [ ] **Step 1: 按 `g1` 样板改造 `a2, a5, c1, c2, c3, c5, c6, d3, d4`**

逐页执行 4 项改造：
1. 去静态考卷封面：默认直进第一幕（`a2`/`c1` 保留难度切换轻胶囊置入舞台顶部而非拦截首屏）；
2. 接入 `.book-spread`：左页呈现故事/情境卡 + 大尺寸小猫动态表情 + PC `.pc-whisper`；右页呈现 `.choice-cards` 回应卡（替代竖排灰白 `.opt` 考题条，保持 `a5` 证据句与 `c1` 换位眼镜槽位键盘 Enter/Space 可达）；
3. 反馈柔和化：`a2`/`a5`/`c2`/`c5` 的 `UI.feedback` 配合原地 `.echo-box` 柔光故事回响，不打断阅读；
4. 挂接 `UI.parentTip`（复用各自或大厅对应的精简家长建议）与 `UI.setNarrate`（挂入统一页眉「听一听」）。

- [ ] **Step 2: 构建并运行批次回归（静态 + 四档 + 无障碍 + 裁字 + 现有 `walk-*` 走查）**

Run:
```powershell
node tools/sync.mjs a2-emotion-words a5-situation-guess c1-perspective c2-face-detective c3-active-listening c5-tom-story c6-comfort-lab d3-emotion-extinguisher d4-reframe; node tools/check.mjs --quiet; node tools/a11y.mjs; node tools/truncate.mjs; foreach ($g in 'a2-emotion-words','a5-situation-guess','c1-perspective','c2-face-detective','c3-active-listening','c5-tom-story','c6-comfort-lab','d3-emotion-extinguisher','d4-reframe') { node tools/audit.mjs $g; if ($LASTEXITCODE -ne 0) { exit 1 } }
```
Expected: 9 页全部 0 失败、四档 0 溢出、0 键盘不可达、0 裁字、体积 ≤ 420KB（重点确认 `c2-face-detective` 远低于 420KB）。

- [ ] **Step 3: Commit**

```powershell
git add games/src/a2-emotion-words/ games/src/a5-situation-guess/ games/src/c1-perspective/ games/src/c2-face-detective/ games/src/c3-active-listening/ games/src/c5-tom-story/ games/src/c6-comfort-lab/ games/src/d3-emotion-extinguisher/ games/src/d4-reframe/ games/
git commit -m "feat(剧场): 完成 A/C/D 组 9 款情境类游戏去测验化与对开绘本改造"
```

---

### Task 6B: 情境剧场类 G 组非敏感 15 款深度去测验化

**Files:**
- Modify: `games/src/g2-try-again/index.html`、`g3-me-yesterday`、`g4-brave-steps`、`g5-school-ready`、`g6-sibling-feelings`、`g8-wait-master`、`g9-choice-forecast`、`g10-say-truth`、`g11-grandparent-love`、`g12-class-duty`、`g13-newyear-visits`、`g17-good-sport`、`g18-promise-keeper`、`g19-grit-flame`、`g20-stop-and-say`（共 15 页）

**Interfaces:**
- Consumes: Task 4 `g1-friend-quest` 标杆范式
- Produces: 15 页全部直进故事第一幕、接入 `.book-spread` 对开双栏、`.choice-cards`、原地 `.echo-box`、`UI.parentTip` 与贴纸结算，并严格维持 `regress.mjs` 全部既有业务不变式

- [ ] **Step 1: 按 `g1` 样板分两小批（G2–G10 7 页、G11–G20 8 页）改造 15 页源码**

每页同步守住以下既有回归不变式（不得破坏）：
- `g3` / `g8` / `g10` / `g13`：保持乱序数组判定（绝不拿 `data-i` 索引原数组）与拼句点完 `b.remove()`、`g10` 辨析保留 `#dilemmaText` 与 `data-h="true"/"false"`；
- `g4`：保持 `state.breathed` 真实条件徽章、不引入 `#again` 冗余按钮；
- `g8`：保持 `state.ended` 防重入与 `clearInterval(state.waitTimer)`；
- `g17`：保持三关递进、`#clapBtn`、输局零惩罚、Grit Meter 只升不降及 `.rounds > button` 三等分与图标尺寸；
- `g18`：保持存折图标尺寸、拉钩拆小步与补救三选。

- [ ] **Step 2: 构建并跑批次回归**

Run:
```powershell
node tools/sync.mjs; node tools/check.mjs --quiet; node tools/a11y.mjs; node tools/truncate.mjs; foreach ($g in 'g2-try-again','g3-me-yesterday','g4-brave-steps','g5-school-ready','g6-sibling-feelings','g8-wait-master','g9-choice-forecast','g10-say-truth','g11-grandparent-love','g12-class-duty','g13-newyear-visits','g17-good-sport','g18-promise-keeper','g19-grit-flame','g20-stop-and-say') { node tools/audit.mjs $g; if ($LASTEXITCODE -ne 0) { exit 1 } }
```
Expected: 15 页全部 0 失败、四档 0 溢出、0 裁字、0 键盘不可达。

- [ ] **Step 3: Commit**

```powershell
git add games/src/g*/ games/g*/
git commit -m "feat(G组): 完成 15 款非敏感成长游戏绘本剧场与对开双栏改造"
```

---

### Task 7: 敏感主题三页专项适配（`g7` / `g14` / `g15`，严守临床安全豁免）

**Files:**
- Modify: `games/src/g7-friend-detector/index.html`
- Modify: `games/src/g14-big-changes/index.html`
- Modify: `games/src/g15-body-owner/index.html`
- Create: `tools/test-v3-sensitive.mjs`

**Interfaces:**
- Consumes: Task 2 母版 `.book-spread`、`.choice-cards`、`UI.parentTip`（支持 `data-keep-visible="true"` 豁免）、`UI.mountResult`
- Produces: 三页完成 1A 奶油绘本换装与三端对开适配，同时 100% 守住已审校安全基线（Review Focus #5）

- [ ] **Step 1: 编写敏感主题安全防回退测试 `tools/test-v3-sensitive.mjs`**

创建 `tools/test-v3-sensitive.mjs`（Playwright 实测 390 / 820 / 1280 三档）：
1. `g7-friend-detector`：打开仍首显 `s0` 安全与跳过说明；进入辨别卡后任意点击负面行为卡，猫头像 `src` 始终保持 `cat-calm`（不切笑脸）；走完至贴纸结算落盘 `eq_g7`；
2. `g14-big-changes`：打开仍首显 `s0` 含「爸爸妈妈陪着」提醒；跳过宠物题仍真实移除；结算屏 `#parentNote` 带 `data-keep-visible="true"` 且 `offsetParent !== null` 始终可见（含亲人离世临床边界原话）；
3. `g15-body-owner`：打开仍首显 `s0` 身体界限开场；全程监听 `window.speechSynthesis.speak` 未被自动触发（仅手动点按钮可触发）；结算屏 `#parentNote` 带 `data-keep-visible="true"` 始终可见；写入 `localStorage` 不含信任名单真实姓名。

- [ ] **Step 2: 运行测试验证待改造项**

Run: `node tools/test-v3-sensitive.mjs`
Expected: FAIL（尚未接入 `.book-spread` 与 `data-keep-visible="true"` 标记）。

- [ ] **Step 3: 专项改造 `g7`、`g14`、`g15`**

三页统一套用 `.book-spread` 对开双栏、暖纸 `.choice-cards` 与贴纸结算，严格遵守 spec §5.3 敏感主题豁免条款：
- 保留 `s0` 安全开场（用暖绘本卡片轻柔呈现，不删除）；
- 为 `g14` / `g15` 临床/成人介入提示块加 `data-keep-visible="true"` 防止被 `UI.parentTip` 折叠；
- `g7` 锁定 `calm` 猫脸不切笑脸；`g15` 禁用自动朗读且延续非 PII 存储。

- [ ] **Step 4: 构建并跑敏感主题全检**

Run:
```powershell
node tools/sync.mjs g7-friend-detector g14-big-changes g15-body-owner; node tools/test-v3-sensitive.mjs; node tools/scan-sensitive.mjs; node tools/check.mjs --quiet; node tools/audit.mjs g7-friend-detector; node tools/audit.mjs g14-big-changes; node tools/audit.mjs g15-body-owner; node tools/a11y.mjs
```
Expected: `test-v3-sensitive.mjs` 全 PASS，`check` / `audit`（4 档）/ `a11y` 0 失败。

- [ ] **Step 5: Commit**

```powershell
git add games/src/g7-friend-detector/ games/src/g14-big-changes/ games/src/g15-body-owner/ games/g7-friend-detector/ games/g14-big-changes/ games/g15-body-owner/ tools/test-v3-sensitive.mjs
git commit -m "feat(敏感主题): 适配 G7/G14/G15 暖绘本与对开布局并固化安全豁免"
```

---

### Task 8A: 探索 / 拼搭 / 扮演类 12 款对开绘本改造

**Files:**
- Modify: `games/src/a4-body-signals/index.html`、`a6-emotion-mirror`、`b1-i-message`、`b3-story-theater`、`b4-five-panel-comic`、`b5-voice-theater`、`c4-kindness-box`、`d1-turtle-technique`、`e1-peace-table`、`e2-win-win-lab`、`e3-apology-steps`、`e4-tower-challenge`（共 12 页）

**Interfaces:**
- Consumes: Task 4 `a1-emotion-match` 的左情境/线索 + 右互动台 `.book-spread` 范式、`UI.parentTip`、`UI.setNarrate`
- Produces: 12 页全部升级为对开绘本双栏操作台，保留全部特殊交互（热区、摄像头降级、涂鸦 Canvas、录音释放、长按缩壳、重心搭塔、五步棋）

- [ ] **Step 1: 改造 12 页探索/拼搭/扮演游戏**

左页 `.book-left` 承载情境描述、角色头像、步骤线索或热区示意图；右页 `.book-right` 承载拼句块（`b1`/`e3`）、剧本台词（`b3`）、五格画布（`b4`）、配音台（`b5`，豁免页眉朗读并保留 `recTimer` 与 `getTracks().stop()`）、善意盲盒（`c4`）、缩壳长按区（`d1`）、和平桌五步与搭塔区（`e1`/`e2`/`e4`，保持 `e4` 无 `comtag` 且保留 `ended` 守卫）。接入 `UI.parentTip` 与绘本页眉。

- [ ] **Step 2: 构建并运行 12 页批次回归**

Run:
```powershell
node tools/sync.mjs a4-body-signals a6-emotion-mirror b1-i-message b3-story-theater b4-five-panel-comic b5-voice-theater c4-kindness-box d1-turtle-technique e1-peace-table e2-win-win-lab e3-apology-steps e4-tower-challenge; node tools/check.mjs --quiet; node tools/a11y.mjs; node tools/truncate.mjs; foreach ($g in 'a4-body-signals','a6-emotion-mirror','b1-i-message','b3-story-theater','b4-five-panel-comic','b5-voice-theater','c4-kindness-box','d1-turtle-technique','e1-peace-table','e2-win-win-lab','e3-apology-steps','e4-tower-challenge') { node tools/audit.mjs $g; if ($LASTEXITCODE -ne 0) { exit 1 } }
```
Expected: 12 页全部 0 失败、四档 0 溢出、0 裁字、`e1-peace-table` 体积 ≤ 420KB。

- [ ] **Step 3: Commit**

```powershell
git add games/src/ games/
git commit -m "feat(探索拼搭): 完成 A4/A6/B1/B3-B5/C4/D1/E1-E4 共 12 款对开绘本改造"
```

---

### Task 8B: 日常工具与家庭仪式类 8 款对开绘本改造

**Files:**
- Modify: `games/src/a3-mood-quadrant/index.html`、`b2-emotion-weather`、`d5-emotion-thermometer`、`f1-gratitude-jar`、`f2-family-meeting`、`f3-grandparent-memory`、`f4-chores-quest`、`g16-energy-dance`（共 8 页）

**Interfaces:**
- Consumes: Task 4 `d2-breathing-bottle` 的日常工具 `.book-spread` + `mode:'tool'` 范式、`UI.parentTip`
- Produces: 8 页全部去“闯关/过关”化，升级为双栏日常工具/家庭陪伴画布

- [ ] **Step 1: 改造 8 页工具与家庭仪式游戏**

统一标明随时可用工具定位、去掉“第 X 关/通关”词；`.book-spread` 左页放象限仪/天气表/温度计/感恩罐/议程卡/记忆相册/能量舞小猫，右页放操作表单与打卡控制；严守既有回归点：`f1` 保持每日 3 张满额禁用、`f2` 保持点议题卡即写入 `state.data.topic` 且不挂朗读、`g16` 保持 `.wrap{min-width:0}`。

- [ ] **Step 2: 构建并运行 8 页批次回归**

Run:
```powershell
node tools/sync.mjs a3-mood-quadrant b2-emotion-weather d5-emotion-thermometer f1-gratitude-jar f2-family-meeting f3-grandparent-memory f4-chores-quest g16-energy-dance; node tools/check.mjs --quiet; node tools/a11y.mjs; node tools/truncate.mjs; foreach ($g in 'a3-mood-quadrant','b2-emotion-weather','d5-emotion-thermometer','f1-gratitude-jar','f2-family-meeting','f3-grandparent-memory','f4-chores-quest','g16-energy-dance') { node tools/audit.mjs $g; if ($LASTEXITCODE -ne 0) { exit 1 } }
```
Expected: 8 页全部 0 失败、四档 0 溢出、0 裁字。

- [ ] **Step 3: Commit**

```powershell
git add games/src/ games/
git commit -m "feat(工具家庭): 完成 A3/B2/D5/F1-F4/G16 共 8 款工具与家庭页暖绘本改造"
```

---

### Task 9: 回归套件 `regress.mjs` 升级、全站 51 页总验收与设计归档刷新

**Files:**
- Modify: `tools/regress.mjs:240-300,720-775`
- Modify: `README.md`、`产物体积报表.md`
- Regenerate: `design/tokens/*`、`design/index.html`（通过既有 `design/export-*.mjs` 派生链路）

**Interfaces:**
- Consumes: Task 1–8 全部改造完成的 51 页产物与 `tools/test-v3-*.mjs`
- Produces: 全绿的 `regress.mjs`（v3 断言）、刷新后的设计系统机读快照与体积报表

- [ ] **Step 1: 升级 `tools/regress.mjs` 适配 v3 架构**

保留全部既有业务回归断言（#1–#22 与用例 A–K），仅更新与旧 v2 蛇形地图/620px 绑定的 3 条源码断言与 2 个浏览器用例：
- #23：改为校验 9 分册齐全、50 项唯一非空练习名 + `ages`/`pain`/`tip`/`art` 字段完整；
- #24：改为校验 `--wrap-max` 在 `≥768px` 为 `820px`、`≥1024px` 为 `1120px`、`.book-spread` 对开双栏与 `a1` 宽屏 3 列；
- #25 & 用例 M：改为校验大厅 `setActiveView` 在手机底栏 / iPad 顶栏 / PC 左侧目录三端的高亮同步，并校验孩子/家长视角切换与跨分册筛选；
- 用例 L：改为校验 `1280px` / `1440px` 宽屏下 `a1` 对开双栏宽度、`#board` 3 列、大厅左侧目录栏与 0 横向溢出。

- [ ] **Step 2: 刷新 `design/` 派生归档、体积报表与 `README.md`**

先将 `tools/src/{tokens-candy.css,components.css,ui.js}` 副本同步到 `design/tokens/`，并在 `design/export-tokens.mjs` 的 `semantic` 分桶列表增补 `'warm-deep'`，再执行派生与回读校验：

Run:
```powershell
Copy-Item tools/src/tokens-candy.css,tools/src/components.css,tools/src/ui.js design/tokens/ -Force; node tools/report.mjs --md; node design/export-tokens.mjs; node design/export-components.mjs; node design/export-mapping.mjs; node design/export-atlas.mjs; node design/export-csv.mjs
```
同步更新 `README.md` 的 UI 系统章节（标明已升级至 v3 1A 奶油绘本、移除 `art-core.js`、四档视口审计与大厅九分册/贴纸本）。

- [ ] **Step 3: 跑全站终极质量门（全部 10 项命令 0 失败）**

Run:
```powershell
node tools/sync.mjs --verify; node tools/check.mjs --src --quiet; node tools/check.mjs --quiet; node tools/check-hover.mjs; node tools/a11y.mjs; node tools/truncate.mjs; node tools/audit.mjs; node tools/regress.mjs; node tools/test-v3-master.mjs; node tools/test-v3-lobby.mjs; node tools/test-v3-benchmarks.mjs; node tools/test-v3-sensitive.mjs
```
Expected: 51 页往返 0 不一致、`check` 0 失败、`check-hover` 0 违规、`a11y` 0 不可达、`truncate` 0 裁字、`audit` 51 页 × 4 档（320/390/820/1280）0 溢出、`regress` 与全部 4 个 `test-v3-*.mjs` 套件 100% PASS。

- [ ] **Step 4: Commit**

```powershell
git add tools/regress.mjs README.md 产物体积报表.md design/
git commit -m "test(v3): 升级全站回归断言并刷新设计系统归档与体积报表"
```
