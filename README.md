# 儿童情商小游戏 · eq-games

51 个可直接双击打开的单文件 HTML 页面（大厅 + 50 款游戏），零外部依赖、零网络请求、无构建框架。全部运行在 **v3「1A 奶油绘本」UI 系统**上（构建注入标记沿用 `<body data-ui="v2">` 保持兼容）。

## 快速开始

```bash
node tools/sync.mjs                  # 全量构建（改母版后必须跑）
node tools/sync.mjs a1-emotion-match # 单页构建（连带重建大厅）
node tools/check.mjs                 # 质量门，默认 strict
node tools/audit.mjs                 # 320 / 390 / 820 / 1280 四档视口审计
node tools/a11y.mjs                  # 键盘可达性体检（伪可点元素 / 焦点异常）
node tools/truncate.mjs              # 静默裁字检测
node tools/regress.mjs               # 全站源码守卫 + 浏览器端到端回归
node tools/report.mjs --md           # 体积报表 → 产物体积报表.md
```

当前状态：`sync --verify` 51 页往返 0 不一致，`check`（源码/产物）51 页 0 失败，`check-hover` 0 违规，`a11y` 51 页 0 键盘不可达，`truncate` 51 页 0 裁字，`audit` 51 页 × 四档（320/390/820/1280）0 问题，`regress` 与 4 套 `test-v3-*.mjs` 专项套件 100% 通过。

## 目录

```
games/            产物（直接打开，别手改）
games/index.html  大厅 · 心情绘本画册（9 分册 × 50 关）
games/<dir>/      50 款游戏的产物
games/src/        唯一真源，51 个 index.html
tools/src/        母版三件：tokens-candy.css / components.css / ui.js（已移除旧 art-core.js）
tools/assets/     46 项 webp + manifest.json
tools/*.mjs       构建、校验、审计、回归、报表
design/           UI 设计系统归档：图册 index.html + UI设计系统.md + 页面/玩法态截图、素材与令牌副本、机读 tokens.json/components.json/mapping.json 与复刻 CSV 及派生/截图脚本
design-samples/   早期方向样稿，已归档
shots-*/ review-preview/ .ui-baseline/   历轮验收截图与审计报告，只读历史证据；清单见 design/UI设计系统.md 附录十一
```

**规则：只改 `games/src/` 和 `tools/src/`，`games/` 下的文件由 `sync.mjs` 生成，手改会被下次构建覆盖。**

## 大厅的四个视图与九分册画册

大厅（`games/src/index.html`）不再使用旧版蛇形闯关地图，改为面向家庭共读的**奶油绘本画册**，在单文件内提供四个视图（`#albumView` / `#stickersView` / `#parentView` / `#settingsView`），由 `setActiveView()` 统一同步三端原生导航高亮：手机端（`<768px`）底部三键导航、平板端（`768–1023px`）顶部横向导航、桌面端（`≥1024px`）左侧 260px 固定分册目录栏。

| 视图 | 入口 | 说明 |
| --- | --- | --- |
| 心情画册 | 导航「画册」 / 分册目录 | 顶部**今日心情台**（非弹窗，选中表情原地给出 3 张直达推荐卡）+ **随时能用的小工具**直达条（D2/D5/A3/F1/F2）+ **9 个主题分册**（A 认识情绪 / B 表达沟通 / C 换位思考 / D 调节冷静 / E 冲突合作 / F 家里一起练 / G1 交友与边界 / G2 抗挫与自信 / G3 成长与日常，共 50 项）+ 跨全站年龄/亲子筛选（全部 / 5-7岁 / 8-12岁 / 亲子共玩） |
| 心情贴纸本 | 导航「贴纸本」 | 只读推导既有 `eq_<id>` 落盘记录点亮 3D 心情贴纸（已收集数 / 陪伴天数 / 分册贴纸墙），老进度无缝继承 |
| 家长伴读角 | 导航「家长角」 | 按**完成关数最多**的分册给两条在家接话做法；本机不记录时间戳，文案如实写「玩得最多的是」而非「最近在练」 |
| 设置 | 顶栏齿轮 / 侧栏设置 | 音效、朗读、清空全部进度（二次点击确认，避免误触） |

**双视角切换**：顶栏提供「孩子视角 / 家长视角」分段开关（写入 `eq_role` 持久生效）。孩子视角卡片保留「听」一键朗读；家长视角在每张画册卡原地展开「适用场景 / 在家接话」伴读卡，并在桌面端游戏页左栏自动展开 `.pc-whisper` 伴读低语。

**进度的向后兼容**：贴纸本直接读取各游戏既有的 `eq_<id>` 落盘键，同时 `ui.js` 的 `mountResult` 继续维护 `eq_stars_<目录>`（取历史最高），升级不会让已有进度丢失或缩水。

## 构建器的工作方式

`sync.mjs` 是双轨的：`<body data-ui="v2">` 的页面会注入 v3「1A 奶油绘本」母版三件（`tokens-candy.css` / `components.css` / `ui.js`，成组插在页面 `<style>` 之前），其余页面走 legacy 逐字节等价路径。现在 51 页全部走注入路径，旧 `art-core.js` 已从全站和构建器移除。

素材不做全量内联，而是按 `<body data-need="...">` 只注入该页用到的图。键名规则：含连字符的原样取，`happy` / `think` 这类不带前缀的补 `cat-` 前缀；姿势必须写全，如 `cat-pose-cheer`。

页面接入母版的三个属性：

```html
<body data-ui="v2" data-brand="a" data-need="happy,cat-pose-stand">
```

`data-brand` 取 `a`–`g` 七组绘本柔和品牌色（暖杏粉 / 蜂蜜黄 / 青瓷绿 / 晴空蓝 / 薰衣草紫 / 暖橘 / 森林绿），仅用于页面柔和染色，主 CTA 恒定为鼠尾草绿。

## 质量门

`check.mjs` 十九项检查。四项是 soft（`asset-budget`、`token-only`、`shape-drift`、`timer-guard`），只告警不阻断；其余任一不过即失败：

| 项 | 抓什么 |
| --- | --- |
| `js-syntax` | 内联 script 能否解析 |
| `zero-dep` | 有没有外部 script/link 引用 |
| `telemetry` | 埋点结构 + 五个时机（start/answer/feedback/end/exit） |
| `emoji` | 页面文案里的 emoji 是否越界 |
| `deprecated-class` | 是否还在用旧版类名 |
| `hard-color` | CSS 里出现 hex（必须走令牌） |
| `min-font` | 字号小于 14px |
| `no-master` | 源码里混入了母版块 |
| `design` | v2 设计接入 |
| `tap-target` | 按钮类选择器高度小于 48px |
| `icons` | `UI.icon` 用的图标名是否存在 |
| `sys-class` | 页面 `<style>` 里私自定义系统类（`.btn` `.tile` `.chip` 等） |
| `stage` | 页面必须调用 `UI.stage/screen/feedback/result/...` 之一 |
| `asset-manifest` | `data-need` 里的键在 manifest 中不存在 |
| `asset-budget` | 单页体积（**只告警不失败**） |
| `token-only` | 裸 px 圆角、非 `var(--sh-*)` 的阴影 |
| `shape-drift` | 圆角取值偏离令牌梯度 |
| `timer-guard` | 延时回调里重新 `$()` 取已销毁的元素必须判空（抓真机走查那批切屏崩溃） |
| `need-cover` | `data-need` 声明的表情必须覆盖页面里 `mascot()` 实际用到的，否则静默回落成 `calm` |

直接跑是 strict，`--soft` 把失败降级为告警（只用于调试），`--src` 校验源码，`--quiet` 只输出结论。

除 `check.mjs` 外，完整质量门还包括：`sync.mjs --verify`（往返等价）、`check-hover.mjs`（触屏 hover 保护）、`a11y.mjs`（键盘可达性）、`truncate.mjs`（静默裁字检测）、`audit.mjs`（四档视口布局审计）、`regress.mjs`（全站源码守卫与端到端回归），以及 4 套 v3 专项验收套件（`test-v3-master.mjs` / `test-v3-lobby.mjs` / `test-v3-benchmarks.mjs` / `test-v3-sensitive.mjs`）。

几个容易踩的坑：

- `tap-target` 用子串匹配 `height:`，连 `min-height` 也会命中；图标类元素用 `aspect-ratio:1` 代替 `height` 最省事。
- `token-only` 对 `box-shadow` 和 `border-radius` 都严格，`@keyframes` 和伪元素里也不行。
- 埋点必须逐字写成 `window.__telemetry = { gameId: '<仅小写字母数字下划线>', version: 1, events: [] }`。

## 体积报表

`report.mjs` 统计每页产物实际字节、素材占用、占预算比，`--md` 写出 `产物体积报表.md`。

当前（移除 `art-core.js` 并升级 v3 后）：51 页共 10778.3KB，均值 211.3KB，最大 `index（大厅）` 323.7KB（游戏页最大 `c2-face-detective` 320.1KB），最小 `f1-gratitude-jar` 160.1KB，素材库 46 项 408.3KB，超预算 0 个。

预算定在 420KB：单页要能在地铁弱网下打开，当前最大单页仅占预算 77%，比改版前（389.0KB / 92%）留出更宽裕的弱网与演进空间。

## 弱网与离线实测

420KB 的单页预算是按"地铁弱网也能打开"定的，但前二十轮从没量过加载时间。`perf.mjs` 起本地静态服务，用 CDP 模拟两档蜂窝网络，测 51 页首屏：

| 档位 | FCP p50 | FCP p90 | 最慢页 | 超 3 秒 |
|---|---|---|---|---|
| Slow 4G（RTT 150ms / 1.6Mbps） | 1240ms | 1888ms | e1 2124ms | 0 页 |
| Fast 3G（RTT 562ms / 1.6Mbps） | 1644ms | 2208ms | e1 2552ms | 0 页 |

最重的 `e1-peace-table`（387KB）在 Fast 3G 下 2.5 秒出首屏。慢是因为它 5 步流程的素材最全，不是有冗余。

**数字要打折看**：本地服务 + CDP 限速没有 DNS、TLS 握手和丢包，真实蜂窝网络会更慢，所以这组数只是乐观下限。

另一件事也一并验了：`requests.mjs` 抓每页所有网络请求，**51 页每页只有 1 个请求（它自己的 HTML），外部域名 0 个**，点击两步交互后也不会临时拉资源。"单文件、零依赖、可离线"是真的，不是宣称。

FCP 有 50 页需要等 `load` 之后 700ms 才取得到——因为首屏内容是 JS 插进去的，不是静态 HTML 画出来的。

## 存储不可用时的表现

iOS 无痕模式会让 `localStorage.setItem` 抛 `QuotaExceededError`，部分微信容器直接禁掉 Storage。这里把全部读写都改成抛异常、以及让 `window.localStorage` 访问即抛，两档各测 51 页：

| 场景 | 报错 | 白屏 |
|---|---|---|
| 读写全部抛异常 | 0 页 | 0 页 |
| Storage 整体不可访问 | 0 页 | 0 页 |

页面照常打开、照常玩完，只是不记忆进度、星星和音效开关。`PREF.get` 有默认值兜底，写失败静默跳过。

这两档是用脚本先证明"补丁确实生效"之后才采信的——否则 0 报错可能只是因为补丁没打上。

## 刘海屏安全区

全站 51 页统一声明 `viewport-fit=cover`，因此顶部必须自己让出安全区，否则加到主屏幕全屏运行时 HUD 会被状态栏压住。

做法是在 `tokens-candy.css` 定义 `--safe-t:env(safe-area-inset-top,0px)`，`.app,.wrap` 的顶部内边距用它。做成变量是为了能被测试覆盖成确定值验算：注入 `44px` 后 51 页顶部全部精确下移 44px、零横向溢出、零报错。

没有刘海的设备上 `env()` 取 0，布局与改动前逐像素一致。

注意这个值只在**全屏运行**（加到主屏、微信全屏容器）时才非零；Safari 普通标签页里浏览器工具栏占位，它本来就是 0。

## 触屏行为

所有交互测试长期用的是鼠标 `click()`，而实际用户全用手指。补测了触摸：`hasTouch` 上下文下 51 页 tap 主入口 + 连点 3 次，**51/51 有视觉反馈，0 报错**。

同时修了两处触屏问题：`.opt:hover` 和 `.card--tap:hover` 原来没包在 `@media (hover:hover)` 里，触屏上点完会一直粘在 hover 态（选项边框亮蓝和选中态混淆）。现已归入媒体查询，桌面端行为不变。

`tools/check-hover.mjs` 是配套的静态检查，确认全站 `:hover` 都被保护。

## 减少动效与低端设备

系统开「减弱动态效果」时，51 页**全部静止**：正常模式下 24 页有动画，切到 reduce 后 0 页（连续帧像素差 0、`getAnimations()` 0 条）。两档都测是为了确认探针本身有效。

CPU 降速 4 倍（千元安卓平板档位）下：首屏出字 p50 122ms、最慢 209ms、超 5 秒 0 页；点击响应 p50 68ms。

对照弱网的 1240ms 可以得出：**瓶颈在网络，不在 CPU**。旧手机不会比新手机慢多少，地铁里会明显慢——优化的方向是压体积，不是压代码。

## 51 关全部开放（2026-12-09 起）

`games/` 下有 51 个关卡目录，大厅开放 51 关，没有入口限制。

原先 G7 真朋友探测器、G14 变化适应营、G15 身体的小主人这三关（社交伤害识别、失落适应、身体安全）挂在 `PENDING_REVIEW` 里，只做入口层面的屏蔽——页面照常构建、照常通过校验，只是大厅不给入口。

2026-12-09 项目负责人自行确认：24 项风险点的工程侧处置全部可接受，G14-1 死亡表述选用 C 方案（标题留白、正文直说）。据此清空 `PENDING_REVIEW`，三页上架，G 章由 17/17 变为 20/20。

**这次开放没有外部心理或教育专业人士参与。** `G组敏感主题心理专业审校材料清单.md` 第六节签署栏仍为空白，且不代填。开关保留在 `games/src/index.html` 的 `const PENDING_REVIEW = []`，把 id 填回数组、重跑 `node tools/sync.mjs` 即可重新锁定——机制没拆，随时可回退。

逐条风险点、16 个待确认问题、工程侧处置与那份材料的 PDF/预览包都在同目录下。二至五节的「审校结论」列现在记录的是项目负责人的确认（标注了"未经外部专业审校"），不是专业意见。

## 四档视口审计

`audit.mjs` 用 Playwright 默认跑 **320 / 390 / 820 / 1280 四档视口**（极窄手机 / 主流手机 / iPad 平板 / PC 桌面宽屏），检查横向溢出、元素右边缘越界、运行时错误、空屏。可用 `--widths=320,390` 指定子集，`--shot` 出图到 `tools/audit-shots/`。

Playwright 不属于项目依赖（项目本身零依赖），脚本按候选路径动态加载，可用 `EQ_PW` 环境变量指定 `playwright-core` 位置、用 `EQ_CHROME` 指定浏览器路径（默认自动扫描最新 `ms-playwright/chromium-*`）。

越界检测会跳过祖先带 `overflow-x: auto/scroll` 的元素，否则横向滑动列表（大厅分册条、小工具条、呼吸页的胶囊）全是误报。

## 朗读覆盖

50 个游戏页里 48 个有朗读，靠两种既有范式：

- **按钮式** — `.speak` 按钮（`UI.icon('sound') + '听一听'`），文字情境题的标配，孩子想听再点
- **自动式** — 进新步骤就 `UI.speak(text)` 读一次，用于选项是图形、文字必须念出来的页面

`UI.speak` 读 `eq_tts`（关闭即静默），设备不支持时只提示一次「这台设备不支持朗读」。

图形/动作型页面（如叠叠塔、呼吸瓶的操作提示）刻意不加朗读，念出来是噪音；`b5` 声音剧场自带 `speechSynthesis` 念台词、`f2` 家庭会议是家长主持的工具，两页都不加。

## 键盘可达性体检

`a11y.mjs` 跑 51 页查两类问题：**伪可点元素**（`cursor:pointer` 或绑了 `onclick`，却不是 `button`/`a`/`input`，也没有 `tabindex` 或 `role="button"` —— 鼠标能点、键盘永远够不着）和**焦点异常**（Tab 到的元素不可见、跑出视口、被压住、没有焦点环）。`--shot` 出图到 `tools/a11y-shots/`。

判据故意只认 `cursor:pointer` 和 `onclick`，不认 `data-i`：很多纯展示行也带 `data-i`，用它判断会一片误报。

弹层（`UI.sheet` / `UI.stage`）已经声明 `role="dialog"` + `aria-modal="true"`，所以真的实现了模态行为：打开时焦点进关闭按钮，Esc 关闭，关闭后焦点归还触发按钮。

写页面时的规矩：**凡是能点的地方就用 `<button>`**，原生按钮的 Tab 与 Enter/Space 浏览器全包了。确实要用 `div` / `span` 的（句子线索、槽位这类），必须补 `role="button" tabindex="0"` + 自己处理 Enter/Space——只加 `tabindex` 的话能聚焦但按 Enter 没反应，比不能聚焦更让人迷惑。

## 跨内核验收

项目一直宣称"单文件、浏览器直开"，但长期只在 Chromium 上验过。家长最可能的打开方式是 iPhone 微信的内置浏览器，那是 WKWebView（Safari 内核），必须单独验。

用 Playwright 的 WebKit 和 Firefox 各跑 51 页（脚本 `probe.mjs`，需要 `playwright-core` 1.65 以上才认 webkit-2388 / firefox-1572 这两个二进制），检查 `pageerror`、横向溢出、`data-ui="v2"` 是否注入、以及 `speechSynthesis` / `AudioContext` / `localStorage` 是否存在。

结果：**两个内核各 51 页，报错 0、横向溢出 0、未注入 0**。同一页在三个内核里的 `body.scrollHeight` 完全一致（比值 1.000），说明版式没有因为内核不同而变形。

截图像素比对有 15–28% 的差异，查下来是字体光栅化：字体栈首选 `PingFang SC`，Windows 上没有这个字，Chromium 和 WebKit 各自回退并用不同的光栅化引擎，字形边缘逐像素不同。iOS 真机有 PingFang SC，不会出现这个差异。**所以这个数字不能当作"渲染不一致"的证据，能当证据的是高度一致 + 无溢出 + 无报错。**

顺带验出一个降级路径：Playwright 的 WebKit 构建里 `speechSynthesis` 和 `AudioContext` 都是 `undefined`，而 51 页照样零报错——说明 `UI.speak` 的能力检测和 `SFX` 的 `AudioContext || webkitAudioContext` 兜底是真的管用。

已知盲区已补：`audit.mjs` 只查"横向溢出"，查不出"文字被 `overflow:hidden` 裁掉"。新增 `tools/truncate.mjs` 补这一类——判据是直接承载文字的元素、`overflow` 为 `hidden`/`clip`、又不是 `text-overflow:ellipsis`（省略号是有意的），且 `scrollWidth`/`scrollHeight` 超出 1px 以上。51 页跑下来检出 0 页。检测器自身做过正反自测（横裁、竖裁各一个必抓，省略号和放得下的各一个必跳过）。运行需要 `EQ_PW` 指向 `playwright-core`（项目本身零依赖）。

## UI 系统（v3 · 1A 奶油绘本）

v3 全面升级为「1A 奶油绘本」视觉与交互体系（保留既有令牌名与 `<body data-ui="v2">` 注入开关，已彻底移除旧 `art-core.js`）：

- `tokens-candy.css` — 暖奶油纸面（`#FFFBF4` / `#F7EFE2`）、暖可可墨（`#3D3028`）、鼠尾草绿主 CTA（`#5B9F6E`）、圆角/阴影/字号令牌；`body[data-brand="a"–"g"]` 切七套绘本柔和主题色；三档响应容器 `--wrap-max`（手机 `430px` / 平板 `≥768px` `820px` / 桌面 `≥1024px` `1120px`）；末尾含 `(prefers-reduced-motion:reduce)` 降级块；`:root` 首行声明 `color-scheme:light`，构建器同步补 `<meta name="color-scheme" content="light">`，专挡 Android Chrome 的「强制深色」反色
- `components.css` — 12 组绘本组件：对开绘本舞台 `.book-spread`（`<768px` 单列纵排、`≥768px` `1.05fr 1fr` 双栏对开 + 书页中缝）、绘本回应卡 `.choice-cards` / `.ccard`（320px 自动单列不裁字）、原地故事回响 `.echo-box`、贴纸纪念卡 `.keepsake` / `.sticker-badge` / `.parent-chat-card`、页眉伴读与朗读键 `.head-narrate` / `.head-parent`、家长锦囊抽屉 `.parent-drawer` 与桌面伴读低语 `.pc-whisper`、HUD/按钮/表单/弹层；末尾含三档响应断点、横屏提示与窄屏收紧
- `ui.js` — 舞台运行时：`UI.echo`（原地故事回响）、`UI.setNarrate`（页眉常驻朗读按钮）、`UI.parentTip`（家长锦囊抽屉，自动收纳普通 `.pnote` 并豁免 `data-keep-visible="true"` 临床安全边界声明）、`UI.role`（`child` / `parent` 双视角读写与降级）、`UI.mountResult`（贴纸纪念卡结算与 `mode:'tool'` 静默工具收尾，同时保留 `eq_stars_<目录>` 向后兼容）、`UI.confetti/speak/toast/progress/hearts/sheet/...`，以及素材取用 `UI.pose/avatar/asset/icon`（含 `sticker`/`parent`/`tools`/`home`/`eye`/`chat`/`leaf`/`sun`/`walk`/`bookopen` 等 10 枚新绘本图标精灵）

取素材时注意返回类型不一样：`UI.pose('stand')`、`UI.asset(key)`、`UI.mascot(emo)` 返回的是 **data URI 字符串**，`UI.avatar(emo)`、`UI.img(src)`、`UI.icon(name)` 返回的是**标签字符串**。往 `innerHTML` 里塞 URI 会变成一坨文本节点把页面撑爆，要写成 `UI.img(UI.pose('stand'))`。

页面舞台约定：优先采用母版 `.book-spread`（左页 `.book-left` 放角色/情景/进度与 `.pc-whisper`，右页 `.book-right` 放回应卡 `.choice-cards`、原地回响 `.echo-box` 与主按钮）；需要自排布的页面保持 `#screen{display:flex;flex-direction:column;flex:1}` 与无溢出约束。

气泡要分清两种：`.bubble` 是**绝对定位**的小标签，`white-space:nowrap`、不参与排版；正文里要用 `.bubble--flat`，它在文档流里、可换行、可多行。把 `.bubble` 当正文块写，文字会横向溢出去、整个块会脱离布局。

素材：12 个头部表情（240×240）、6 个全身姿势（480×480）、28 个道具（200×200），共 46 项 webp。表情是头部特写，铺页面要包圆形头像框，否则会硬切出平边；开场和结算用全身姿势图更自然。

## 相关文档

- `情商小游戏开发进度表.md` — 逐章开发记录、30 页玩法机制表、各批验收数据
- `产物体积报表.md` — 每页体积明细
- `UI优化方案.md` — 改版前的诊断
- `G组游戏开发指南.md`、`G组游戏开发任务清单.md` — G 组 20 款的口径与选题