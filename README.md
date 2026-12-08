# 儿童情商小游戏 · eq-games

51 个可直接双击打开的单文件 HTML 页面（大厅 + 50 款游戏），零外部依赖、零网络请求、无构建框架。全部运行在 v2「糖果闯关」UI 系统上。

## 快速开始

```bash
node tools/sync.mjs                  # 全量构建（改母版后必须跑）
node tools/sync.mjs a1-emotion-match # 单页构建（连带重建大厅）
node tools/check.mjs                 # 质量门，默认 strict
node tools/audit.mjs                 # 320/390 窄屏审计
node tools/report.mjs --md           # 体积报表 → 产物体积报表.md
```

当前状态：`check` 51 页 0 失败，`audit` 51 页 × 两档 0 问题，`sync --verify` 往返 0 不一致。

## 目录

```
games/            产物（直接打开，别手改）
games/index.html  大厅 · 关卡地图
games/<dir>/      50 款游戏的产物
games/src/        唯一真源，51 个 index.html
tools/src/        母版三件：tokens-candy.css / components.css / ui.js
tools/assets/     51 项 webp + manifest.json
tools/*.mjs       构建、校验、审计、报表
design-samples/   早期方向样稿，已归档
```

**规则：只改 `games/src/` 和 `tools/src/`，`games/` 下的文件由 `sync.mjs` 生成，手改会被下次构建覆盖。**

## 大厅的四个视图

大厅（`games/src/index.html`）一个文件里有四个视图，底部 tabbar 和 HUD 齿轮切换，共用同一个 `#achView` 容器：

| 视图 | 入口 | 说明 |
| --- | --- | --- |
| 关卡地图 | tabbar「闯关」 | 已开启的章节画完整地图，未开启的折叠成一条虚线预告条 |
| 成就 | tabbar「成就」 | 通关数 / 星星 / 连续天数 + 七枚章节徽章 |
| 家长 | tabbar「家长」 | 按玩得最多的章节给两条在家做法 |
| 设置 | HUD 齿轮 | 音效、朗读、清空进度（点两次才执行） |

切视图靠隐藏 `mapOnly`（intro / nav / board / cta）实现，`backToMap()` 统一还原。

**星级怎么来**：`ui.js` 的 `mountResult` 每次结算写一条 `eq_stars_<目录>`（取历史最高），大厅汇总；通关但无星级记录的老进度按 1 星保底，升级不会让已有进度缩水。

## 构建器的工作方式

`sync.mjs` 是双轨的：只有 `<body data-ui="v2">` 的页面才注入糖果母版（成组插在页面 `<style>` 之前），其余页面走 legacy 逐字节等价路径。现在 51 页全是 v2，legacy 分支保留只为兜底。

素材不做全量内联，而是按 `<body data-need="...">` 只注入该页用到的图。键名规则：含连字符的原样取，`happy` / `think` 这类不带前缀的补 `cat-` 前缀；姿势必须写全，如 `cat-pose-cheer`。

页面接入 v2 的四个属性：

```html
<body data-ui="v2" data-brand="a" data-need="happy,cat-pose-stand">
```

`data-brand` 取 `a`–`g` 七组品牌色（粉/黄/青/蓝/紫/橙/绿）。

## 质量门

`check.mjs` 十七项检查，除体积预算外任一不过即失败：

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

直接跑是 strict，`--soft` 把失败降级为告警（只用于调试），`--src` 校验源码，`--quiet` 只输出结论。

几个容易踩的坑：

- `tap-target` 用子串匹配 `height:`，连 `min-height` 也会命中；图标类元素用 `aspect-ratio:1` 代替 `height` 最省事。
- `token-only` 对 `box-shadow` 和 `border-radius` 都严格，`@keyframes` 和伪元素里也不行。
- 埋点必须逐字写成 `window.__telemetry = { gameId: '<仅小写字母数字下划线>', version: 1, events: [] }`。

## 体积报表

`report.mjs` 统计每页产物实际字节、素材占用、占预算比，`--md` 写出 `产物体积报表.md`。

当前：51 页共 12434.6KB，均值 243.8KB，最大 `e1-peace-table` 379.6KB，最小 `d2-breathing-bottle` 167.5KB，素材库 51 项 512.5KB，超预算 0 个。

预算定在 420KB：单页要能在地铁弱网下打开，而最大的页面已经用掉 90%，再紧就没有改动余地。

## 窄屏审计

`audit.mjs` 用 Playwright 跑 320 / 390 两档，检查横向溢出、元素右边缘越界、运行时错误、空屏。`--shot` 出图到 `tools/audit-shots/`。

Playwright 不属于项目依赖（项目本身零依赖），脚本按候选路径动态加载，可用 `EQ_PW` 环境变量指定 `playwright-core` 位置。

越界检测会跳过祖先带 `overflow-x: auto/scroll` 的元素，否则横向滑动列表（大厅章节行、呼吸页的胶囊）全是误报。

## UI 系统

- `tokens-candy.css` — 颜色、圆角、阴影、字号令牌；`body[data-brand]` 切七套品牌色
- `components.css` — HUD、章节卡、关卡节点、选项卡、反馈条、结算页、底部弹窗、Toast；末尾含 `@media (max-width:360px)` 窄屏收紧块
- `ui.js` — 舞台运行时：`UI.stage/screen/feedback/result/mountResult/confetti/speak/toast/progress/hearts/sheet/...`，以及素材取用 `UI.pose/avatar/asset/icon`

取素材时注意返回类型不一样：`UI.pose('stand')`、`UI.asset(key)`、`UI.mascot(emo)` 返回的是 **data URI 字符串**，`UI.avatar(emo)`、`UI.img(src)`、`UI.icon(name)` 返回的是**标签字符串**。往 `innerHTML` 里塞 URI 会变成一坨文本节点把页面撑爆，要写成 `UI.img(UI.pose('stand'))`。

页面自己必须定义三条布局：`#screen{display:flex;flex-direction:column;flex:1}`、`.midwrap`、`.bottomact`（`position:sticky;bottom:0;margin-top:auto`）。这三条在母版里没有，缺了就会出现居中失效或按钮浮空。

气泡要分清两种：`.bubble` 是**绝对定位**的节点小标签（地图节点上那个「开始」），`white-space:nowrap`、不参与排版；正文里要用 `.bubble--flat`，它在文档流里、可换行、可多行。把 `.bubble` 当正文块写，文字会横向溢出去、整个块会脱离布局。

素材：12 个头部表情（240×240）、7 个全身姿势（480×480）、32 个道具（200×200）。表情是头部特写，铺页面要包圆形头像框，否则会硬切出平边；开场和结算用全身姿势图更自然。

## 相关文档

- `情商小游戏开发进度表.md` — 逐章开发记录、30 页玩法机制表、各批验收数据
- `产物体积报表.md` — 每页体积明细
- `UI优化方案.md` — 改版前的诊断
- `G组游戏开发指南.md`、`G组游戏开发任务清单.md` — G 组 20 款的口径与选题