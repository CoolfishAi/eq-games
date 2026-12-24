# eq-games · Figma 设计系统与全量 51 页整合设计文档

> 日期：2026-12-24  
> 项目：`eq-games`（心情小乐园 · 1 个大厅 + 50 款儿童情商小游戏，共 51 页）  
> 目标文件：`https://www.figma.com/design/6XuDCGualkYDfL95ktHplC/eg-games`（File Key: `6XuDCGualkYDfL95ktHplC`）  
> 基线版本：线上运行版 **v2「糖果闯关」**（以 `tools/src/` 与 `games/src/` 为唯一代码真源）  
> 选定方案：**方案三**（完整设计系统 + 全量 51 页可编辑组件实例还原；确认口径 `1A, 2A`）  
> 状态：定稿待审批

---

## 1. 背景与设计意图（Intent & Why）

`eq-games` 目前全部 51 个单文件 HTML 页面均运行在 v2「糖果闯关」UI 系统上，但项目一直没有对应的 Figma 设计稿。本次工作的核心意图有两点：

1. **补齐权威设计稿，保障全站一致性**：把散落在 CSS/JS 与 51 个 HTML 源码中的颜色、字体、间距、圆角、阴影、图标、插画素材、母版组件与页面结构，全部收敛进同一个可编辑的 Figma 设计文件中，作为功能、页面、UI 与组件一致性的单一视觉基准。
2. **支撑后续风格演进与主题修改**：所有组件与页面均以 Figma Variables、Text/Effect Styles、主组件（Component Sets，含原生 `SLOT`）和实例（Instances）构建——未来无论是微调糖果风格，还是整体演进到新风格（如仓库草案中的 v3 暖绘本），都可以通过修改变量或新增主题 Mode 实现色彩、字体、圆角、描边与立体厚度的全稿联动，而无需逐页重画。

---

## 2. 目标、非目标与反目标

### 2.1 目标（Goals）
- **完整可换肤 Foundations**：建立与 `tools/src/tokens-candy.css` 一一对应的 **5 个 Figma Variable Collections**（含合理 Scopes、语义 Alias、Web CSS `var(--*)` Code Syntax）、12 套 Text Styles 与 8 套 Effect Styles，并在画布上呈现清晰的可视化规范展板。
- **完整可复用资产层**：
  - 将 `tools/src/ui.js` 中全部 **22 枚 SVG 图标** 以原生可编辑矢量组件导入，支持 `INSTANCE_SWAP`。
  - 将 `tools/assets/` 中全部 **46 张真实 WebP 素材**（12 表情头像 + 6 全身姿势 + 28 道具）通过 `upload_assets` 真实上传至 Figma 并封装为可复用素材组件。
- **完整母版与跨页组件库**：覆盖 `tools/src/components.css` 全部 12 组系统组件（Part A）以及大厅与 G1–G20 跨页高频复用模式（Part B），构建为带 Variants、Component Properties（`TEXT` / `BOOLEAN` / `INSTANCE_SWAP` / `VARIANT` / 原生 `SLOT`）与变量绑定的主组件集。
- **全量 51 页可编辑还原（116 个完整屏幕帧）**：
  - **大厅与共享游戏态（16 帧）**：完整还原大厅手机端 7 屏（地图未签到、地图已签到、情绪签到 Sheet、关卡预告 Sheet、成就、家长、设置）、`1024px+` 桌面宽屏版式（容器 620px）以及共享游戏态（Feedback Good/Soft、结算 3/2/1 星与朗读、Toast 三态、矮横屏提示层）。
  - **全部 50 款游戏（100 帧，已确认口径 1A）**：
    - 8 款首屏即玩法游戏（`a1, a5, b1, b2, c2, c4, c5, c6`）：1 个主玩法帧；
    - 42 款带封面/规则页游戏：`Cover + Play` 2 帧；
    - 8 款产出/周报/导出型游戏（`a2, b2, b4, e1, f1, f2, f3, f4`）：额外补充 1 个专属产出/周报/导出结果帧。
- **可追溯的一致性盘点（已确认口径 2A）**：忠实还原线上源码实际运行配色（包括 `b3/b4/b5` 当前所挂 `data-brand="a"/"f"/"e"`），并在 `00 Cover & Guide` 与 `06 Games · B` 顶部醒目列出漂移审计清单，便于后续代码与设计同步收口。

### 2.2 非目标（Non-Goals）
- **不落 v3 暖绘本方案**：本次严格以线上运行的 **v2 糖果闯关** 为基线（但在 Variable 架构上为后续新增主题 Mode 留好完整扩展位）。
- **不修改任何项目代码**：不改动 `games/`、`tools/` 或 `design/` 下的源码与构建产物。
- **不做原型交互连线与 Code Connect 文件**：不配置 Prototype 点击跳转连线；项目为零依赖纯 HTML/CSS/JS，不生成 React/TS 的 `.figma.tsx` Code Connect 文件（以 Variable 的 `WEB` Code Syntax `var(--*)` 与组件 `description` 中的 CSS 类名映射承担代码对接）。
- **不穷举同一游戏内部的全部题号与重复标准结算**：每款多题型游戏只还原具有代表性的第 1 幕/核心玩法态；复用 `UI.mountResult` 的标准结算统一收敛在 `04 Lobby & Shared States` 展示，其余 9 款无独立导出卡的非标简化结语不单占帧位。

### 2.3 反目标（Anti-Goals：即便交付也算失败）
- **贴整页截图充当设计稿**：严禁将 `design/screenshots/*.png` 或任何整屏光栅图直接粘贴作为页面内容；`screenshots/` 仅作视觉核对参考。
- **脱离系统的硬编码画板**：页面里大面积手画静态矩形、硬编码 hex 色值、脱离主组件实例的散装按钮/卡片/选项，导致后续改变量无法联动。
- **变量污染与模式越界**：变量保留 `ALL_SCOPES`、语义层重复写死色值而非 Alias、或超出学生/专业版 4 Mode 上限导致创建失败。
- **文字裁切、字体缺失或重叠**：因未加载字体、行高不足或缺少 Auto Layout 导致中文乱码/截断/元素重叠。

---

## 3. 硬约束与现状核验（Constraints）

| 约束项 | 实测事实与规范要求 |
| --- | --- |
| 目标 Figma 文件 | `6XuDCGualkYDfL95ktHplC`（Design 模式），当前完全空白（仅 `Page 1`，0 节点/变量/样式/已订阅库）。 |
| Figma 账号配额 | `whoami` 实测为 `student`（教育/专业版），**单个 Variable Collection 最多 4 个 Mode**。因此主题集合预留最多 4 个 Mode，而 7 个章节品牌色建成 7 组语义变量（`brand/a/*` … `brand/g/*`）。 |
| Figma 字体可用性 | `listAvailableFontsAsync()` 实测：`PingFang SC`、`HarmonyOS Sans SC`、`Microsoft YaHei` 均不在 Figma 服务端字库中；**`Noto Sans SC` 完整可用**（含 `Thin / Light / DemiLight / Regular / Medium / Bold / Black`）。全稿统一采用 **`Noto Sans SC`**（CSS `400→Regular`、`700/800→Bold`、`900→Black`）。 |
| Figma 原生 `SLOT` 支持 | 经 `plugin-api-standalone.d.ts` 核实：`component.createSlot()` 与 `SlotNode` 为原生支持 API，可用于 `Card`、`BottomSheet`、`GameTile` 容器插槽。 |
| 代码真源以 `tools/src/` 为准 | `design/tokens/` 比 `tools/src/` 略旧（缺少最近提交的 `1024px` `--wrap-max: 620px`、`.node .nm` 节点主题名、`.grid` 宽屏 3 列与 `.app > .wrap` 修正）。所有令牌与组件规格以 `tools/src/` 和 `games/src/` 最新源码为准。 |
| 资产数量核实 | `tools/src/ui.js` 共 **22 枚** SVG 图标（含后增的 `think` 与 `question`）；`tools/assets/manifest.json` 共 **46 张** 正式 WebP（12 表情 + 6 姿势 + 28 道具；不上传未引用的备选稿）。 |
| 写操作执行纪律 | 所有 `use_figma` 写操作必须**严格串行**执行，单次脚本不超过 100 KiB JSON，单次只切换 1 次页面；使用磁盘状态账本持久化所有创建 ID，确保全量 51 页构建可断点续跑与幂等校验。 |

---

## 4. 方案比选（Approaches Considered）

| 方案 | 核心内容 | 权衡与取舍 |
| --- | --- | --- |
| 方案一：完整设计系统 + 大厅全视图 + 7 组典型游戏原型 | Foundations + 资产 + 12 组组件 + 大厅 4 视图 + 约 8–10 个抽象玩法原型页 | 体量轻、维护省心，但不包含全部 50 款游戏的逐页画稿 |
| 方案二：方案一 + 全量 51 页截图总览页 | 在方案一基础上加一页 51 页实拍截图功能地图 | 能看全功能清单，但 50 款游戏总览卡片不可编辑也无法变量联动 |
| **方案三（已选定）：完整设计系统 + 全量 51 页可编辑组件实例还原** | Foundations + 22 图标 + 46 素材 + 母版/跨页组件库 + 大厅全视图/宽屏 + **全部 50 款游戏均用主组件实例与绑定变量逐页构建**（口径 1A+2A） | 构建工程量最大，需按章节拆页与分批串行执行；但实现 **100% 全站一致性核对**，且全站任意一页均可直接编辑与全局换肤 |

---

## 5. 已定设计规格（The Decided Design）

### 5.1 Figma 文件页面结构（13 页，共 116 个屏幕帧）

原有默认空白 `Page 1` 重命名为 `00 Cover & Guide` 复用，不留无用空页：

| 序号 | 页面名称 | 内容范围 | 预计画板/主体规模 |
| --- | --- | --- | --- |
| 01 | `00 Cover & Guide` | 文件封面卡（1600×960）、目录导航、v2 设计原则、字体映射说明、`b3/b4/b5` 品牌色漂移审计清单、后续换肤（新增 Theme Mode）指南 | 1 封面 + 1 规范说明板 |
| 02 | `01 Foundations` | 色彩展板（中性面/墨色/糖果色/语义色/A–G 品牌组）、字体阶梯展板、间距与触区展板、圆角与立体厚度/阴影展板、动效参数表 | 5 块规范展板 |
| 03 | `02 Icons & Assets` | 22 枚 24×24 SVG 图标主组件 + 12 枚表情头像组件 + 6 枚全身姿势组件 + 28 枚道具组件 | 68 个主组件 |
| 04 | `03 Components` | **Part A**: 母版 CSS 12 组完整 Component Sets 与独立主组件；**Part B**: 跨页高频复用组件（大厅成就/设置卡 + G1–G20 通用封面/进度/操作栏） | ~42 个 Component / Component Set |
| 05 | `04 Lobby & Shared States` | 大厅手机端（390px）7 屏 + 大厅桌面端（1280px，容器 620px）+ 共享游戏态（Feedback Good/Soft、结算 3/2/1 星与朗读、Toast 三态、矮横屏提示 844×390） | 16 个屏幕帧 |
| 06 | `05 Games · A 认识情绪` | `a1`–`a6`（`a1, a5` 仅 Play；`a2, a3, a4, a6` Cover+Play；`a2` 补情绪词图鉴卡） | 11 帧 |
| 07 | `06 Games · B 表达沟通` | `b1`–`b5`（`b1, b2` 仅 Play；`b3, b4, b5` Cover+Play 且忠实保留实际 `data-brand="a"/"f"/"e"` 并顶部标注漂移；`b2` 补 7天周报、`b4` 补五格漫画预览） | 10 帧 |
| 08 | `07 Games · C 换位思考` | `c1`–`c6`（`c2, c4, c5, c6` 仅 Play；`c1, c3` Cover+Play） | 8 帧 |
| 09 | `08 Games · D 调节冷静` | `d1`–`d5`（全部 Cover+Play） | 10 帧 |
| 10 | `09 Games · E 冲突合作` | `e1`–`e4`（全部 Cover+Play；`e1` 补和平协议卡） | 9 帧 |
| 11 | `10 Games · F 家里一起练` | `f1`–`f4`（全部 Cover+Play；`f1` 感恩相册、`f2` 会议纪要、`f3` 长辈记忆相册、`f4` 家务周报各补 1 帧） | 12 帧 |
| 12 | `11 Games · G1 社交成长 (1-10)` | `g1`–`g10`（全部 Cover+Play） | 20 帧 |
| 13 | `12 Games · G2 社交成长 (11-20)` | `g11`–`g20`（全部 Cover+Play） | 20 帧 |

---

### 5.2 Variables、Text Styles 与 Effect Styles 架构

> **工程决定（我方拍板）**：将原先的 4 个 Variable Collection 拆分为 **5 个集合**——把视口断点（`Layout / Viewport`）与主题形状/间距（`Theme / Shape & Spacing`）解耦。这样未来新增如 `Storybook v3` 等 Theme Mode 时，可以同时切换色彩、字体、圆角（`18→16 / 24→20`）、描边粗细（`2→1.5`）与硬底边厚度（`5→3 / 0`），不会与手机/桌面断点 Mode 冲突或撞上 4 Mode 上限。

#### A. 5 个 Variable Collections（严格遵守 4-Mode 配额与作用域规范）

1. **`Primitives`（Mode: `Value`）**
   - 存放全部原始色值（全部 `scopes = []`，隐藏于设计属性选择器，仅作为语义层 Alias 源头）：
     - 天空与中性：`sky/50` `#F3FBFF`、`sky/100` `#E4F3FF`、`sky/200` `#DCE7F2`、`slate/0` `#FFFFFF`、`slate/50` `#F2F6FA`、`slate/100` `#E3E9F0`、`slate/150` `#E6ECF2`、`slate/200` `#CFD9E4`、`slate/250` `#D3DCE6`、`slate/300` `#A9B6C4`、`slate/400` `#8C9AA8`、`slate/600` `#5B6B7C`、`slate/800` `#2B3A4A`、`lock/bg` `#EDF1F6`、`lock/line` `#E0E7EE`、`lock/ink` `#B7C2CE`、`star/dim` `#DCE6EF`、`progress/track` `#E8EEF5`
     - 糖果色系与品牌原色：`green/*`（`#E8F8DC`/`#D7FFB8`/`#A8E86A`/`#7BDA20`/`#58CC02`/`#46A302`/`#3E7A00`）、`blue/*`（`#E2F4FE`/`#B9E6FF`/`#8FDDFF`/`#5EC8F5`/`#3FC4FF`/`#1CB0F6`/`#1490C9`/`#0B6E9E`）、`yellow/*`（`#FFF6DC`/`#FFE79B`/`#FFC800`/`#DEA600`/`#9A6B00`/`#8A6A00`）、`purple/*`（`#F4E8FF`/`#CE82FF`/`#A65FD6`）、`violet/*`（`#F3E9FE`/`#DCC0FB`/`#A78BFA`/`#A45CF5`/`#6A2BB0`）、`pink/*`（`#FFE9F1`/`#FBD9E5`/`#F2C2D5`/`#FFC2D8`/`#FF6FA5`/`#E05086`/`#C0396E`）、`red/*`（`#FFE9E9`/`#FFB4B4`/`#FF4B4B`/`#DC3A3A`）、`orange/*`（`#FFF0DC`/`#FFE9C7`/`#FFD79B`/`#FFB020`/`#FF9600`/`#FF7A45`/`#D98C0C`/`#D97C00`/`#A85E00`/`#8A5A00`）、`teal/*`（`#E4FAF7`/`#9EEBE2`/`#14C4B0`/`#0A7469`）、`emerald/*`（`#E8F7EF`/`#A7E8C4`/`#2FA36B`/`#166534`）。
2. **`Theme / Color`（Mode 1: `Candy v2`，预留 3 个主题 Mode 位）**
   - 全部通过 `VARIABLE_ALIAS` 指向 `Primitives`，设置精准 `scopes` 与 `WEB` Code Syntax（`var(--*)`）：
     - 背景与表面（`FRAME_FILL`, `SHAPE_FILL`）：`bg/a` (`var(--bg-a)`), `bg/b` (`var(--bg-b)`), `surface/default` (`var(--surface)`), `surface/subtle` (`var(--surface-2)`), `surface/disabled`, `surface/lock`, `surface/track`
     - 描边与底边（`STROKE_COLOR`, `EFFECT_COLOR`, `FRAME_FILL`）：`border/line` (`var(--line)`), `border/edge` (`var(--line-d)`), `border/paper-edge` (`var(--paper-edge)`), `border/focus` (`var(--focus)`), `border/disabled`
     - 文字墨色（`TEXT_FILL`, `SHAPE_FILL`）：`ink/primary` (`var(--ink)`), `ink/secondary` (`var(--ink-2)`), `ink/muted` (`var(--ink-3)`), `ink/inverse` (`var(--ink-inv)`), `ink/disabled`, `ink/yellow` (`var(--c-yellow-ink)`)
     - 按钮与功能色：`btn/primary` (`var(--btn)`), `btn/primary-edge` (`var(--btn-d)`), `btn/on-brand` (`var(--on-brand)`), `btn/blue` (`var(--c-blue)`), `btn/blue-edge` (`var(--c-blue-d)`), `btn/blue-tint` (`var(--c-blue-t)`), `btn/warm` (`var(--c-orange)`), `btn/warm-edge` (`var(--c-orange-d)`)
     - 反馈与语义色：`semantic/ok` (`var(--ok)`), `semantic/ok-deep` (`var(--ok-deep)`), `semantic/ok-tint` (`var(--ok-tint)`), `semantic/good-bg`, `semantic/soft-bg`, `semantic/soft-ink`, `semantic/soft-btn`, `semantic/soft-edge`, `semantic/calm` (`var(--calm)`), `semantic/warm` (`var(--warm)`), `semantic/warm-tint` (`var(--warm-tint)`), `semantic/warn` (`var(--warn)`), `semantic/miss` (`var(--miss)`), `semantic/danger` (`var(--c-red)`), `semantic/danger-deep` (`var(--c-red-d)`), `semantic/danger-tint` (`var(--c-red-t)`), `semantic/star` (`var(--c-yellow)`), `semantic/star-deep` (`var(--c-yellow-d)`), `semantic/star-tint` (`var(--c-yellow-t)`), `semantic/star-dim`, `semantic/purple` (`var(--c-purple)`), `semantic/purple-deep` (`var(--c-purple-d)`), `semantic/purple-tint` (`var(--c-purple-t)`)
     - 七组章节品牌色（`brand/a/{face,deep,soft,tint}` … `brand/g/{face,deep,soft,tint}` 共 28 项，加默认 `brand/*` 指向 `brand/a/*`）。
3. **`Theme / Shape & Spacing`（Mode 1: `Candy v2`，预留 3 个主题 Mode 位）**
   - 间距（`GAP`）：`sp/1`=`4`、`sp/2`=`8`、`sp/3`=`12`、`sp/4`=`16`、`sp/5`=`20`、`sp/6`=`24`、`sp/8`=`32`、`sp/10`=`40`、`sp/12`=`48`
   - 触区（`WIDTH_HEIGHT` / `GAP`）：`tap/min`=`48`、`tap/comfort`=`56`、`tap/gap`=`10`
   - 圆角（`CORNER_RADIUS`）：`radius/xs`=`8`、`radius/sm`=`12`、`radius/md`=`18`、`radius/lg`=`24`、`radius/xl`=`28`、`radius/pill`=`999`
   - 立体描边与硬底边参数（支持未来换肤改厚薄）：`stroke/default`=`2`（`STROKE_FLOAT`）、`edge/btn`=`5`（`EFFECT_FLOAT`）、`edge/btn-pressed`=`2`（`EFFECT_FLOAT`）、`edge/card`=`5`（`EFFECT_FLOAT`）。
4. **`Theme / Typography`（Mode 1: `Candy v2`，预留 3 个主题 Mode 位）**
   - `font/family`（STRING: `"Noto Sans SC"`, `scopes: ["FONT_FAMILY"]`）
   - 字号（FLOAT, `scopes: ["FONT_SIZE"]`）：`fs/display`=`28`、`fs/h1`=`25`、`fs/h2`=`21`、`fs/body`=`17`、`fs/sm`=`15`、`fs/xs`=`14`、`fs/micro`=`13`、`fs/num-lg`=`32`、`fs/num-xl`=`44`
5. **`Layout / Viewport`（Mode 1: `Mobile 390`, Mode 2: `Desktop 1024+`）**
   - `layout/wrap-max`（Mobile `430`, Desktop `620`，`WIDTH_HEIGHT`，`var(--wrap-max)`）
   - `layout/gutter`（Mobile `16`, Desktop `16`，`GAP`，`var(--gutter)`）

#### B. Text Styles（12 套，统一 `Noto Sans SC`）
- `Display/28 Black`（28px / Black / 132% / -0.6px）
- `Heading/H1 25 Black`（25px / Black / 135% / -0.5px）
- `Heading/H2 21 Black`（21px / Black / 132% / -0.3px）
- `Heading/Chapter 23 Black`（23px / Black / 125% / -0.4px）
- `UI/Button 18 Black`（18px / Black / 100% / +0.6px）
- `Body/17 Regular`（17px / Regular / 162%）
- `Body/17 Bold`（17px / Bold / 162%）
- `Body/Small 15 Bold`（15px / Bold / 162%）
- `Caption/XS 14 Black`（14px / Black / 145%）
- `Caption/Micro 13 Bold`（13px / Bold / 135%）
- `Decor/Num 32 Black`、`Decor/Num 44 Black`

#### C. Effect Styles（8 套，颜色与硬底边偏移量均绑定变量）
- 柔和投影：`Elevation/sh-1`（`0 2 6 -2 rgba(43,58,74,0.10)`）、`Elevation/sh-2`（`0 8 20 -12 rgba(43,58,74,0.28)`）、`Elevation/sh-3`（`0 16 34 -18 rgba(43,58,74,0.34)`）
- 硬底边立体阴影（`color` 绑定 `Theme / Color`，`offsetY` 绑定 `Theme / Shape & Spacing` 的 `edge/*`）：
  - `HardEdge/Primary`（`0 edge/btn 0 btn/primary-edge`）
  - `HardEdge/Blue`（`0 edge/btn 0 btn/blue-edge`）
  - `HardEdge/Warm`（`0 edge/btn 0 btn/warm-edge`）
  - `HardEdge/Neutral`（`0 edge/card 0 border/edge`）
  - `HardEdge/Pressed`（`0 edge/btn-pressed 0 btn/primary-edge`）

---

### 5.3 图标与素材组件化（`02 Icons & Assets`）

- **22 枚原生 SVG 图标组件**：从 `tools/src/ui.js` 的 `SYM` 精确提取（`flame, star, gear, check, lock, close, heart, sound, mute, map, trophy, user, sparkle, play, refresh, clock, book, left, right, bulb, think, question`），按 24×24 viewBox 用 `figma.createNodeFromSvg` 导入为可编辑矢量路径，封装为 22 个独立 `COMPONENT`（`Icon/<name>`），默认绑定 `ink/primary`，通过 `INSTANCE_SWAP` 复用。
- **46 张真实 WebP 素材组件**：通过 `upload_assets` 上传 `tools/assets/` 下全部 46 张 WebP（12 `cat-*` 240×240 + 6 `cat-pose-*` 480×480 + 28 `prop-*` 200×200），分别封装为 46 个固定比例 `COMPONENT`（`Asset/Cat/<emo>`、`Asset/Pose/<pose>`、`Asset/Prop/<prop>`，`scaleMode: "FIT"`）。

---

### 5.4 组件库规格（`03 Components`）

> **工程决定（我方拍板）**：
> 1. **品牌色组件采用防重置变体**：对所有直接消费 `--brand` 的组件（`ChapterCard`、`ParentTip`、`FeedbackBlock`、`ArtSlot`、`Tag`、`SheetGoal`、`OptionItem`）直接建好 `A–G` 分组变体（每个组件集均控制在 ≤14 个变体，其中 `OptionItem` 仅选中态随分组变色，故合计 11 变体），避免易被切变体冲掉的实例级填色覆盖，且 100% 保持对 `Theme / Color` 换肤 Mode 的响应。
> 2. **容器组件启用 Figma 原生 `SLOT`**：`Card`、`BottomSheet`、`GameTile` 通过 `component.createSlot()` 提供原生内容插槽，让不同游戏与弹层内容可以直接放进真实组件实例内部而不拆散（Detach）。
> 3. **拆分为 Part A（1:1 映射 `components.css`）+ Part B（跨页高频模式）**：在保证与 `components.css` 清晰对照的同时，把大厅统计/徽章/设置卡与 G1–G20 共享封面/阶段条/操作栏也组件化，进一步提升 51 页一致性。

#### Part A · 母版 CSS 组件（01–12 组，1:1 映射 `tools/src/components.css`）
1. **按钮组**：`Button`（`Variant=Primary|Blue|Ghost|Warm` × `State=Default|Pressed|Disabled`，12 变体；含 `Label` TEXT、`HasIcon` BOOLEAN、`Icon` INSTANCE_SWAP）、`SpeakButton`、`BackButton`、`CloseButton`
2. **导航与 HUD 组**：`Topbar`、`HudPill`（`Type=Flame|Coin|Char`）、`IconButton`（`Icon` INSTANCE_SWAP）、`HudBar`、`TabBar`（`Active=Map|Achievements|Parent`）
3. **章节与地图组**：`AvatarBadge`（`Size=78|60|52`）、`ProgressBar`（`Variant=Chapter|Play|Mini`）、`ChapterCard`（`Group=A..G`，7 变体）、`MapNode`（`State=Done|Now|Default|Lock`）、`MapBubble`（`Variant=Floating|Flat`）
4. **游戏核心组**：`PlayHead`（`HasHearts=True|False`）、`AskHeader`（`HasSpeak=True|False`）、`GameTile`（`State=Default|Selected|Correct|Wrong`，内含 `SLOT`）、`CoachCat`
5. **反馈与弹层组**：`FeedbackBar`（`Tone=Good|Soft`）、`SheetGoal`（`Group=A..G`，7 变体）、`BottomSheet`（含右上 `CloseButton` + 标题 + `SLOT` 内容区 + 可选底部 `Button`）、`Toast`（`Tone=Default|Ok|Gentle`）
6. **结算组**：`StarRating`（`Stars=1|2|3`）、`ScorePill`、`ResultView`（`Stars=3|2|1` × `HasSpeak=False|True`，6 变体）
7. **表单与内容组**：`Card`（`Variant=Default|Art`，内含 `SLOT`）、`OptionItem`（`State=Default|Selected-A..G|Correct|Wrong|Dimmed`，11 变体；含可选图标/头像位）、`Chip`（`State=Default|Selected`）、`TextInput`（`State=Default|Focused`）、`CheckboxRow`（`Checked=False|True`）、`Tag`（`Tone=Neutral|Brand-A..G`，8 变体）、`ParentTip`（`Group=A..G`，7 变体）、`FeedbackBlock`（`Group=A..G`，7 变体）、`StepIndicator`（`Variant=Steps|Dots`）、`ArtSlot`（`Size=72|132` × `Group=A..G`，14 变体）、`EmptyState`

#### Part B · 跨页高频复用模式（大厅与 G1–G20 共享块）
- **大厅组件**：`MoodBar`（`State=Unchecked|Checked`）、`AchStatCard`（成就三列数字卡）、`AchBadgeCard`（`State=On|Off`）、`SettingRow`（`Type=ToggleOn|ToggleOff|Danger`）
- **G1–G20 共享骨架组件**：`CoverLead`（G 组标准封面头部：角色/道具位 + 标题 + 说明）、`StageBar`（顶部题号/圆点进度条 `.stagebar`/`.rdots`）、`BottomActBar`（底部固定操作栏 `.bottomact`/`.actbar`）

---

### 5.5 全量 51 页还原策略（大厅 + 50 款游戏）

#### 1. 大厅与共享状态（`04 Lobby & Shared States`，16 帧）
- **大厅手机端（390px，7 屏）**：`01 Map (Default)`、`02 Map (Mood Checked)`、`03 Mood Check-in Sheet`、`04 Stage Preview Sheet`、`05 Achievements`、`06 Parent Guide`、`07 Settings`
- **大厅桌面宽屏（1280×900，1 屏）**：应用 `Layout / Viewport = Desktop 1024+`（容器 620px + 径向光晕背景）
- **共享游戏态（8 屏）**：`Feedback Good`、`Feedback Soft`、`Result 3-Star`、`Result 2-Star`、`Result 1-Star`、`Result With Speak`、`Toast States`、`Landscape Guard (844×390)`

#### 2. 全部 50 款游戏（`05 Games · A` ～ `12 Games · G2`，100 帧）
- **确定性源码抽取（0 编造文案）**：执行前先运行一个存放于 scratch 目录的 Node 解析脚本，批量扫描全部 50 个 `games/src/<dir>/index.html`，提取真实标题、所属章节、实际 `data-brand`、所用素材键、封面文案/CTA、主玩法首屏题干/选项/控件/陪练猫台词，以及 8 款专属产出卡的数据结构，输出为结构化 JSON 供 Figma 构建脚本读取。
- **排布与命名**：每款游戏占一行（Row），行头标注 `<编号> <游戏名> · <目录名> · data-brand=<x>`，从左到右排列：`Cover`（390×844，42 款）→ `Play`（390×844，全部 50 款）→ `Output / Report`（390×844，8 款专属产出卡：`a2, b2, b4, e1, f1, f2, f3, f4`）。
- **特型画布与工具控件**：对 `a3` 四象限仪、`a4` 身体热区、`a6` 表情镜、`b2` 天气周报、`b4` 五格漫画、`d2` 呼吸瓶、`d5` 情绪温度计、`e1` 和平桌五步棋、`e4` 搭塔、`f1` 感恩罐等交互画布，全部使用原生 Figma 矢量形状 + Auto Layout + 变量绑定 + 上传的真实 WebP 实例搭建，保持 100% 可编辑。
- **`b3 / b4 / b5` 漂移忠实还原（口径 2A）**：三者归入 `06 Games · B 表达沟通`，画板内部忠实采用源码实际 `data-brand`（`b3=a 粉 / b4=f 橙 / b5=e 紫`），并在该页顶部及 `00 Cover & Guide` 明确挂出漂移审计卡片。

---

## 6. 质量验收标准（Definition of Done）与留给实现者的决策

### 6.1 验收标准
1. **变量与样式**：**5 个 Variable Collections** 全部创建完毕，Primitives `scopes=[]`，Semantic 全部 Alias 至 Primitives 且具备精准 Scopes 与 `WEB` `var(--*)` Code Syntax；12 套 Text Styles 与 8 套 Effect Styles（硬底边绑定颜色与 `edge/*` 偏移量变量）全部就位。
2. **资产完整性**：22 枚 SVG 图标组件全部为可编辑矢量路径；46 张 WebP 素材全部真实上传并封装为组件，0 空白占位图。
3. **组件质量**：Part A（12 组母版）与 Part B（跨页模式）均以 `COMPONENT` / `COMPONENT_SET` 存在，容器组件（`Card`/`BottomSheet`/`GameTile`）具备原生 `SLOT`，品牌变体完整且每个集合 ≤14 变体，视觉属性绑定 Variables/Styles，所有文本使用 `Noto Sans SC` 零报错。
4. **全量 51 页覆盖与真可编辑性**：13 个页面全部落位，包含大厅 8 帧 + 共享态 8 帧 + 50 款游戏共 **100 个游戏帧**（总计 **116 个完整屏幕帧**）；通过脚本审计确认主要 UI 均由主组件实例与绑定变量构成，**0 整页光栅截图冒充**。
5. **视觉走查通过**：对 13 个页面均执行视觉截图检查，修复所有文字截断、元素重叠、留白异常或对比度问题后收尾。

### 6.2 留给实现者的决策（Left to the Builder）
- 单次 `use_figma` 批处理的粒度划分（例如每批创建 2–4 款游戏或 1 组组件，确保 JSON 远小于 100 KiB 且失败可安全重试）。
- 状态账本文件（存放于会话 scratch 目录）的具体 JSON schema 与断点续跑辅助脚本写法。
- 规范展板（`01 Foundations`、`00 Cover & Guide`）和游戏章节页内行/列间距的具体像素值（保持视觉整齐易读即可）。
- 游戏内特型小控件（如 `a3` 象限坐标点、`d5` 温度计刻度条、`e4` 积木塔）的具体内部图层命名，只需满足可编辑、绑定变量且与代码视觉一致。
