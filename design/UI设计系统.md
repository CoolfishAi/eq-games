# 心情小乐园 · UI 设计系统（v2 糖果闯关）

> 项目：`eq-games` 儿童情商小游戏（大厅 + 50 款单文件 HTML 小游戏）
> 适用版本：v2「糖果闯关」UI 系统，覆盖全部 51 个页面
> 受众：6–12 岁儿童，移动端竖屏优先，家长陪同使用
> 产物形态：零外部依赖、零网络请求、无构建框架的静态单文件页面
> 配套文件：`screenshots/`（51 张页面首屏 + 45 张玩法态截图）、`kit/`（组件与结算状态截图）、`assets/`（表情/姿势/道具素材）、`tokens/`（令牌 CSS + 母版 JS 只读副本）、`index.html`（可浏览图册）

---

## 一、设计定位与原则

### 1.1 产品定位

面向 6–12 岁儿童的情商培养小游戏合集，按 7 个能力分组组织关卡：认识情绪、表达沟通、换位思考、调节冷静、冲突合作、家里一起练、社交与成长。大厅是一张「关卡地图」，游戏页是统一骨架长出的玩法变体。

### 1.2 视觉基调

- **糖果闯关**：冷白天空底色 + 高饱和糖果色 + 硬底边立体按钮，整体像一款轻量儿童闯关游戏，而不是后台表单。
- **情绪安全优先**：反馈只有「对」与「再试试」两种语气，不出现红色叉号、失败惩罚贴标签；答错用暖黄提示，鼓励再试。
- **儿童可读**：正文不小于 14px，标题层级分明，触区不小于 48px，图标与插画承担主要表意。

### 1.3 核心设计原则

1. **主 CTA 恒绿**：主按钮永远是糖果绿 `--c-green`，分组色只做页面染色（章节卡、进度、标题、强调），避免七个分组出现七种按钮。
2. **令牌唯一来源**：颜色、圆角、阴影、字号、间距、动效全部走 CSS 变量；页面源码不得重定义系统类、不得写散装色值。
3. **组件母版复用**：按钮、HUD、章节卡、地图、卡牌、反馈条、结算、弹层、表单等「型」只在母版定义，页面只决定内容与判定。
4. **触屏优先**：最小触区 48px、舒适触区 56px；硬底边用 `box-shadow` 实现（不用 `border-bottom`），按下下沉时不改变盒模型高度、不抖动。
5. **降级收口**：`prefers-reduced-motion`、窄屏、横屏、安全区、焦点可见等适配统一在母版处理，页面不各写一份。

---

## 二、色彩系统

### 2.1 中性面（冷白天空）

| 令牌 | 色值 | 用途 |
| --- | --- | --- |
| `--bg-a` | `#F3FBFF` | 页面主背景（天空浅蓝） |
| `--bg-b` | `#E4F3FF` | 背景渐变下段、光晕 |
| `--paper` / `--paper-2` | 同 `--bg-a` / `--bg-b` | 旧名兼容 |
| `--paper-edge` | `#DCE7F2` | 旧名兼容描边 |
| `--surface` | `#FFFFFF` | 卡片、按钮、弹层底色 |
| `--surface-2` | `#F2F6FA` | 次级容器、选项底 |
| `--line` | `#E3E9F0` | 一级描边 |
| `--line-d` | `#CFD9E4` | 二级描边（硬底边） |

### 2.2 文字（冷蓝墨，不用纯黑）

| 令牌 | 色值 | 用途 |
| --- | --- | --- |
| `--ink` | `#2B3A4A` | 正文 / 标题主文字 |
| `--ink-2` | `#5B6B7C` | 次要文字、说明 |
| `--ink-3` | `#8C9AA8` | 辅助文字、占位、未解锁 |
| `--ink-inv` | `#FFFFFF` | 深色底上的反白文字 |
| `--focus` | `#0B6E9E` | 键盘焦点环 |

### 2.3 糖果功能色（face / deep / tint 三色成套）

| 令牌 | 面色 | 硬底边·深 | 浅底 | 用途 |
| --- | --- | --- | --- | --- |
| `--c-green` | `#58CC02` | `#46A302` | `#E8F8DC` | 主 CTA、正确、完成态 |
| `--c-blue` | `#1CB0F6` | `#1490C9` | `#E2F4FE` | 流程推进、当前关、选中 |
| `--c-yellow` | `#FFC800` | `#DEA600` | `#FFF6DC` | 星星、奖励 |
| `--c-purple` | `#CE82FF` | `#A65FD6` | `#F4E8FF` | 装饰 |
| `--c-pink` | `#FF6FA5` | `#E05086` | `#FFE9F1` | A 组、温柔强调 |
| `--c-red` | `#FF4B4B` | `#DC3A3A` | `#FFE9E9` | 生命值 |
| `--c-orange` | `#FF9600` | `#D97C00` | `#FFF0DC` | 连续天数 |
| `--c-yellow-ink` | `#8A6A00` | — | — | 黄底上的专用文字（对比度 4.7:1） |

### 2.4 语义色

| 令牌 | 色值 | 用途 |
| --- | --- | --- |
| `--calm` | `#14C4B0` | 平静 / 舒缓 |
| `--warm` | `#FF9600` | 温和提示 |
| `--warn` | `#FF7A45` | 警示 |
| `--miss` | `#A78BFA` | 错过 / 未中 |
| `--ok` / `--ok-deep` / `--ok-tint` | `#58CC02` / `#3E7A00` / `#E8F8DC` | 正确成套 |
| `--warm-tint` | `#FFF0DC` | 暖色浅底 |

### 2.5 七组分组品牌色（只染色，不染主按钮）

| 分组 | 名称 | face | deep | soft | tint |
| --- | --- | --- | --- | --- | --- |
| A | 认识情绪 | `#FF6FA5` | `#C0396E` | `#FFC2D8` | `#FFE9F1` |
| B | 表达沟通 | `#FFC800` | `#9A6B00` | `#FFE79B` | `#FFF6DC` |
| C | 换位思考 | `#14C4B0` | `#0A7469` | `#9EEBE2` | `#E4FAF7` |
| D | 调节冷静 | `#1CB0F6` | `#0B6E9E` | `#B3E4FB` | `#E2F4FE` |
| E | 冲突合作 | `#A45CF5` | `#6A2BB0` | `#DCC0FB` | `#F3E9FE` |
| F | 家里一起练 | `#FF9600` | `#A85E00` | `#FFD79B` | `#FFF0DC` |
| G | 社交与成长 | `#2FA36B` | `#166534` | `#A7E8C4` | `#E8F7EF` |

> 分组色通过 `body[data-brand="x"]` 或区块作用域类 `.g-a … .g-g` 注入；大厅色点 `--group-a … --group-g` 与上表同源。

### 2.6 机器可读令牌（`tokens/tokens.json`）

`tokens/tokens.json` 由 `design/export-tokens.mjs` 从 `tokens-candy.css` 解析派生，供复刻到其他端直接取用：按 `neutral / ink / candy / button / semantic / radius / shadow / font / spacing / motion` 分桶，另含七组 `brandGroups`（face/deep/soft/tint）与 `groupDots` 色点。该文件是派生快照，**真源仍是 CSS**；改令牌后重跑 `node design/export-tokens.mjs` 刷新，脚本会回读比对、不一致即报错退出。

---

## 三、字号与排版

### 3.1 字号阶梯（面向 6–12 岁，正文不低于 14px）

| 令牌 | 字号 | 用途 |
| --- | --- | --- |
| `--fs-display` | 28px | 结算大标题「过关啦！」 |
| `--fs-h1` | 25px | 游戏页题干 |
| `--fs-h2` | 21px | 章节名、弹层标题 |
| `--fs-body` | 17px | 正文、选项 |
| `--fs-sm` | 15px | 说明、家长引导语 |
| `--fs-xs` | 14px | 辅助信息、标签（下限） |
| `--fs-micro` | 13px | 角标、元信息 |
| `--fs-num-lg` | 32px | 装饰性大数字（计时/温度计/灯，需标注装饰用途） |
| `--fs-num-xl` | 44px | 特大装饰数字 |

### 3.2 行高与字体

- 行高：`--lh-tight` 1.32（标题）、`--lh-body` 1.62（正文）、`--lh-loose` 1.78（长文）。
- 字体栈：`"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`。
- 字重：标题/按钮 900，强调 800，正文 400；标题字距收紧 -0.2~-0.6px。

---

## 四、间距、布局与触区

### 4.1 间距阶梯

| 令牌 | 值 | 令牌 | 值 |
| --- | --- | --- | --- |
| `--sp-1` | 4px | `--sp-5` | 20px |
| `--sp-2` | 8px | `--sp-6` | 24px |
| `--sp-3` | 12px | `--sp-8` | 32px |
| `--sp-4` | 16px | `--sp-10` | 40px |
| | | `--sp-12` | 48px |

### 4.2 布局与触区

- `--wrap-max`：430px（手机版式最大宽度，平板/桌面居中，两侧留白给光晕）。
- `--gutter`：16px 页面左右边距。
- `--tap-min`：48px 最小可点高度；`--tap-comfort`：56px 按钮舒适高度；`--tap-gap`：10px 可点元素间距。
- 安全区：顶部 `--safe-t: env(safe-area-inset-top, 0px)`；底部留白计入 `env(safe-area-inset-bottom)`。

---

## 五、圆角、阴影与描边

### 5.1 圆角阶梯

| 令牌 | 值 | 典型用途 |
| --- | --- | --- |
| `--r-xs` | 8px | 标签、气泡尾巴角 |
| `--r-sm` | 12px | 提示条 |
| `--r-md` | 18px | 按钮、选项、输入框 |
| `--r-lg` | 24px | 卡片、章节卡、陪练气泡 |
| `--r-xl` | 28px | 大容器 |
| `--r-pill` | 999px | 胶囊、进度条、HUD 药丸 |
| `--r-hand` | 24px | 旧名兼容，收敛为 `--r-lg` |

### 5.2 阴影

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--sh-1` | `0 2px 6px -2px rgba(43,58,74,.10)` | 轻投影 |
| `--sh-2` | `0 8px 20px -12px rgba(43,58,74,.28)` | 卡片悬浮 |
| `--sh-3` | `0 16px 34px -18px rgba(43,58,74,.34)` | 弹层/toast |
| `--sh-edge` | `0 5px 0 var(--btn-d)` | 按钮硬底边 |
| `--sh-paper` | `none` | v2 取消纸感内描边 |

### 5.3 立体厚度规范

- 按钮/选项/卡牌：2px 一级描边 `--line` + 4~6px 硬底边 `--line-d`（或语义深色）。
- 按下态：硬底边收窄为 2~3px，元素下沉 2~3px；悬停（仅精确指针）提亮 1.05 或上浮 1~2px。

---

## 六、动效系统

### 6.1 时长与缓动

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--dur-1` | 90ms | 按下、悬停 |
| `--dur-2` | 220ms | 颜色/描边/弹层淡入 |
| `--dur-3` | 380ms | 视图过渡、进度条 |
| `--dur-4` | 700ms | 慢速氛围 |

- `--ease-out`：`cubic-bezier(.22,.61,.36,1)` 出场
- `--ease-in`：`cubic-bezier(.55,.06,.68,.19)` 退场
- `--ease-soft`：`cubic-bezier(.4,0,.2,1)` 通用
- `--ease-spring`：`cubic-bezier(.34,1.4,.64,1)` 轻微回弹
- `--ease-pop`：`cubic-bezier(.2,1.5,.42,1)` 弹起/星星

### 6.2 关键帧

| 动画 | 说明 |
| --- | --- |
| `bob` | 头像/当前节点上下浮动 6px，循环 |
| `jump` | 结算吉祥物跳跃 + 轻微摇摆 |
| `starIn` | 星星从 0.4 缩放到 1，逐个延迟 150ms 弹出 |
| `pop` | 配对成功放大 1.07 回弹 |
| `shake` | 答错左右晃动 320ms |
| `viewIn` | 新视图从下移 10px 淡入 |
| `bounce` | 加载三圆点依次弹跳 |
| `fall` | 撒花两侧下落、旋转 540° |

> 降级：`prefers-reduced-motion: reduce` 下所有动画/过渡收口为近 0，撒花与噪点背景关闭。

---

## 七、组件库（母版 12 组）

> 系统类只在 `tokens/components.css` 定义；页面 `<style>` 重定义同名类会被校验拦下。截图见 `kit/kit-*.png`。

### 7.0 机器可读组件清单（`tokens/components.json`）

`tokens/components.json` 由 `design/export-components.mjs` 从 `components.css` 解析派生，供复刻到其他端直接取用：按母版 12 个分组（`01 布局 … 12 动效`）归组，每个基础组件记录 `base`（基础类）、`section`（分组号）、`variants`（`--xxx` 变体）、`states`（链式状态修饰，如 `.sel / .ok / .now`）、`pseudo`（`:active / :hover / :disabled` 等伪类）、`tokens`（引用到的令牌）与 `rules`（命中规则数）。该文件是派生快照，**真源仍是 CSS**；改组件后重跑 `node design/export-components.mjs` 刷新，脚本会回读比对——JSON 内任一类名在母版 CSS 中查不到即报错退出，重跑结果幂等。

**令牌—组件对照（`tokens/mapping.json`）**：由 `design/export-mapping.mjs` 关联上述两份清单生成，按组件回填其引用令牌的取值与分桶（`neutral / ink / candy / button / semantic / radius / shadow / font / spacing / motion`）。当前覆盖 96 个组件、60 个被引用令牌，**0 个未命中**；`brand / brand-deep / brand-soft / brand-tint` 为随 `body[data-brand]` 切换的作用域别名，取值见 `brandGroups`。注意 `--btn / --btn-d` 是指向糖果绿的语义别名（值为 `var(--c-green) / var(--c-green-d)`），映射保持引用关系、不二次改写。改令牌或组件后重跑 `node design/export-mapping.mjs` 刷新，已命中取值与 `tokens.json` 不一致即报错退出，重跑幂等。

图册 `index.html` 的「组件·令牌」段（`#atlas`）由 `design/export-atlas.mjs` 把上述数据内联渲染（纯静态页不能 fetch 本地 JSON，故与页面图鉴同口径内联）；`design/export-csv.mjs` 另导出两份跨端复刻用 CSV——`tokens.csv`（桶 / 令牌 / 取值，含品牌组与色点）与 `components-mapping.csv`（分组 / 组件 / 变体 / 状态 / 令牌 / 桶 / 取值），UTF-8 带 BOM，Excel 可直接打开。刷新链路为 `export-tokens → export-components → export-mapping → export-atlas → export-csv`，各步均回读校验、重跑幂等。

### 7.1 布局与顶部条

- `.app / .wrap`：最大宽度 430px 居中，纵向 flex，底部留出安全区。
- `.screen`：视图容器，`.on` 为可见态。
- `header / .topbar / .top`：返回 · 标题 · 声音槽横向排列；标题省略号截断。
- `.back / .back-link`：胶囊返回键，白底 + 两级描边。
- 文本辅助：`.center` `.muted` `.hint`。

### 7.2 按钮

| 类名 | 说明 |
| --- | --- |
| `.btn` | 唯一主 CTA，高 56px，字号 18/900，糖果绿 + 5px 绿硬底边 |
| `.btn--blue` | 流程推进 / 次要 CTA，蓝色 |
| `.btn--primary` | 主品牌色按钮（少用，仅「确认 / 开始」这类） |
| `.btn--ghost / .btn--plain` | 次按钮，白底描边，灰硬底边 |
| `.btn--warm` | 暖橙语义按钮 |
| `[disabled]` | 灰底 `#E6ECF2`、灰字 `#A9B6C4`、禁点 |
| `.btn-row` | 并排按钮行，间距 12px，最小宽 140px |

### 7.3 HUD（顶部状态行）

- `.hud`：连续天数、星星、角色、设置，最多四项。
- `.pill`：白色胶囊信息条；`.pill--flame` 橙色连续天数；`.pill--coin` 黄星星；`.pill--char` 角色徽章（内嵌圆裁头像）。
- `.icon-btn`：42px 方形圆角图标键（设置等）。

### 7.4 章节卡

- `.chapter`：左文右头像横排，白底到品牌浅色渐变，两级描边 + 6px 底边。
- 文字层级：章号（品牌深色小字、字距 1.2px）→ 章名（23px/900）→ 进度条 → 元信息（已完成 x/y、年龄段）。
- `.avatar`：78px 圆形裁切头像，3px 白边，浮动动画；窄屏收紧到 60px。
- `.progress`：16px 胶囊进度条，绿色渐变 + 顶部高光 + 内阴影底边。

### 7.5 关卡地图

- `.map`：相对定位，高 468px；SVG 贝塞尔虚线路线 + 绝对定位节点。
- `.node`：78px 圆节点；`.done` 绿底白勾；`.now` 92px 蓝底脉动 + 双层光晕；`.lock` 灰锁不可点。
- `.node .lb`：节点编号贴在下沿。
- `.bubble`：当前节点上方「开始」气泡，带下尾巴；`.bubble--flat` 文档流正文气泡变体。

### 7.6 游戏页骨架

- `.play-head`：关闭键 + 进度条 + 生命值红心。
- `.close`：40px 圆形灰关闭键。
- `.pbar`：16px 绿色进度条（起始 `(当前+1)/总数`）。
- `.hearts`：红心生命，`.off` 灰化。
- `.ask`：题干区居中，`.sub` 副标题，`.speak` 蓝色胶囊「听题目」朗读键。
- `.grid / .grid--3 / .grid--4 / .grid--row`：卡牌网格（2/3/4 列或纵向），间距 10–14px。
- `.tile`：1:1 卡牌，白底两级描边 + 6px 底边；四态：默认 / `.sel`（蓝框外发光上浮）/ `.ok`（绿底去阴影）/ `.bad`（红框晃动）/ `.pair`（配对弹跳）。
- `.sticky`：底部固定区，渐变遮罩；`.tabbar` 底部三键导航（闯关/成就/家长）。

### 7.7 反馈条

- `.feedback`：底部升起半屏条；`.good` 浅绿正确（勾图标）；`.soft` 暖黄再试（星星图标，不出现红叉）。
- `.feedback .em`：46px 圆形图标底；标题 19/900，说明 14/800；内置按钮高 52px。

### 7.8 结算页

- `.result`：纵向居中，可滚动。
- `.mascot`：欢呼全身像，按高度定尺 200px，跳跃动画 + 投影。
- `.stars`：三颗黄星逐个弹出，`.dim` 灰星。星级 1–3 均可通过，不出现失败态；灰星 `#DCE6EF`。
- 标题 display 28 绿深色；说明 15/800；`.score` 胶囊成绩条（星星/连续天数/用时）；`.actions` 纵向双按钮（主「继续下一关」+ 次「再玩一次」）。
- 可选 `.speak`：仅当传入 `speakText` 才出现蓝色「读给我听」朗读按钮，位于成绩条上方。
- `.confetti`：撒花只落两侧 0–26vw / 74–98vw，不糊角色脸。

**状态样例（`kit/`）**：`kit-fb.png` 三星 + 奖励条完整样例；`kit-result-2star.png` 二星（一颗灰星）；`kit-result-1star.png` 一星（两颗灰星）；`kit-result-speak.png` 三星 + 朗读按钮。结算由 `UI.mountResult(host, { stars, title, sub, gains, speakText, nextText, retryText, onNext, onRetry })` 挂载。

### 7.9 弹层（半屏 Sheet）

- `.sheet-mask`：暗色遮罩 42% 黑，底部对齐。
- `.sheet`：圆角 26px 只做上两角，从底部升起；右上角 `.close`；`.goal` 品牌浅色目标卡（52px 小头像 + 一句话）；家长引导语折叠在卡内。

### 7.10 表单与选项（旧资产换皮）

| 类名 | 说明 |
| --- | --- |
| `.card` | 白卡，24px 圆角，轻投影 + 两级描边；`.card--tap` 可点下沉；`.card--art` 图文横排 |
| `.opt` | 列表选项，48px 触区，灰底两级描边；`.on/.sel` 品牌色反白；`.ok` 绿；`.no/.bad` 红；`.dim` 42% 透明 |
| `.opts` | 选项纵向列表，间距 12px |
| `.chip` | 胶囊筛选键；`.on/.sel` 浅蓝底蓝字蓝边 |
| `.inp / .sel / input / textarea` | 输入框，聚焦蓝边 + 3px 浅蓝光晕 |
| `.chk` | 复选行，24px 勾选框，绿色 accent |
| `.tag` / `.tag--brand` | 小标签 |
| `.parent / .tip` | 家长引导语，品牌浅底 + 4px 左边条 |
| `.fb` | 反馈块，浅底 + 品牌左边条 |
| `.steps / .bar / .dots` | 进度指示三形态：圆点步阶 / 横条 / 小圆点 |
| `.group-nav` | 分组横向滑动导航，隐藏滚动条 |

### 7.11 杂项

- `.toast`：底部浮起胶囊提示，`.toast--ok` 绿深色、`.toast--gentle` 灰。
- `.empty` 空状态：`.empty-art` 96px 插画位、`.empty-title`、`.empty-sub`。
- `.loading`：三圆点弹跳。
- `.view-enter` / `.stage`：视图与舞台过渡。
- 插画槽：`.art-thumb` 64px、`.art-big` 120px、`.art-hero` 180px；`.art-slot` 72px 浅底槽，`.art-slot--lg` 132px 大槽。
- 分组作用域：`.g-a … .g-g` 在区块内覆盖品牌色变量。

### 7.12 陪练猫

- `.coach`：`flex:1` 吸收剩余空白，垂直居中；`img` 96×96 全身猫；`.cb` 白色气泡（左下角改小圆角，尾巴朝猫）。
- 文案与当前题目情绪对齐（落选配平静 +「没选上不代表你不好」，不能配自豪）。
- ≤360px：猫收紧到 76px，气泡字号降为 14px。

---

## 八、图标与插画素材

### 8.1 SVG 图标精灵（20 枚，currentColor 着色）

`flame` 火焰 · `star` 星星 · `gear` 设置 · `check` 对勾 · `lock` 锁 · `close` 关闭 · `heart` 红心 · `sound` 声音 · `mute` 静音 · `map` 地图 · `trophy` 奖杯 · `user` 人物 · `sparkle` 星星闪光 · `play` 播放 · `refresh` 重玩 · `clock` 时钟 · `book` 书本 · `left` / `right` 箭头 · `bulb` 灯泡

- 图标统一 24×24 viewBox，通过 `UI.icon(name)` 输出 `<use href="#i-…">`；界面内不使用 emoji，全部走该精灵。

### 8.2 猫咪与道具素材（透明底 webp，存于 `assets/`）

| 类别 | 数量 | 规格 | 说明 |
| --- | --- | --- | --- |
| 表情头像 `cat-*` | 12 | 240×240 | 开心/难过/生气/惊讶/害怕/委屈/自豪/害羞/平静/兴奋/失望/感动 |
| 姿势整身 `cat-pose-*` | 7 | 480 全身 | 站/招手/思考/指/欢呼/难过/跺脚 |
| 道具 `prop-*` | 32 | 200 见方 | 灯泡、星星、火焰、奖杯、晴雨雷云、灭火器、呼吸瓶、温度计、感恩罐、纸条、积木、天平、耳朵、眼镜、爱心、气球、盲盒、和平桌、道歉卡、麦克风、房子、日历、相框、拖把等 |

- 头像图统一 240×240 透明 webp，卡牌内 `object-fit:contain`，素材自带方形留白，并排时大小一致。
- 加载时按页面 `data-need` 只内联该页用到的素材子集；未命中素材回落 `calm` 表情。
- 素材清单：`assets/manifest.json`（键名、文件名、尺寸、体积），共登记 **51 个正式素材**（12 表情 + 7 姿势 + 32 道具）。
- 备选稿：`prop-fog-v2`、`prop-rainbow-v2`、`prop-snow-v2` 为迭代留存稿，页面 `data-need` 未引用、未列入 manifest，仅供对照，不参与运行时内联。

---

## 九、响应式、无障碍与适配

### 9.1 断点与横屏

- **≤360px**（iPhone SE 一类）：HUD 与章节卡收紧间距、头像 60px、药丸缩小。
- **≥600px**（平板/桌面）：内容仍按 430px 手机版式居中， body 背景换成径向光晕，避免两侧纯色像没加载完。
- **矮横屏**（`orientation:landscape` 且高 ≤520px）：整屏覆盖「请把手机竖过来」提示，不硬做横屏布局。

### 9.2 无障碍

- 所有可点元素触区 ≥48px；`focus-visible` 显示 3px 蓝色焦点环 + 3px 偏移。
- 图标按钮带 `aria-label`；插画 `alt` 留空装饰、表意图带说明。
- 文字对比度：黄底专用文字 `--c-yellow-ink` 达 4.7:1；不用纯黑纯灰。
- `prefers-reduced-motion` 全量降级；颜色不只靠红/绿单通道传达状态（配合图标与文字）。

### 9.3 工程约束

- 零外部依赖：不许外链脚本、外链图、`@import`；素材内联或走本机清单。
- 单页产物体积 ≤420KB；埋点五时机齐全，记录仅存本机、不上云。
- 正文不小于 14px；系统类只在母版定义；图标名必须在精灵内；定时器回调取元素必须判空。

### 9.4 归档基线核验快照

本归档对应当前 `games/` 产物版本，2026-12-10 复跑四门质量门均为 0 问题：

| 质量门 | 命令 | 结果 |
| --- | --- | --- |
| 静态检查 | `node tools/check.mjs --quiet` | 51 页，失败 0 项 |
| 横向溢出/运行时错误 | `node tools/audit.mjs` | 320/390 两档，溢出/越界/报错 0 |
| 无障碍 | `node tools/a11y.mjs` | 键盘不可达/焦点异常 0 |
| 静默裁字 | `node tools/truncate.mjs` | 裁字 0 页 |
| 产物往返校验 | `node tools/sync.mjs --verify` | 51 页重建后与产物逐字节一致，不一致 0 页 |

> 浏览器驱动：`EQ_CHROME` 指向打包 Chromium 可执行文件；`audit.mjs` / `a11y.mjs` 的 `EQ_PW` 指向 playwright-core 的 `index.js`，`truncate.mjs` 的 `EQ_PW` 指向其目录（脚本自行拼接 `/index.mjs`）。未设时脚本按内置候选路径加载。

**副本保真度**：`tokens/` 内 3 份 CSS + 3 份母版 JS（`ui.js` 舞台运行时、`art-core.js` SVG 插画库、`sfx.js` 合成音效）与 `tools/src/` 真源逐字节一致（SHA1）；`assets/` 54 张 webp 与 `tools/assets/` 逐字节一致，素材 `manifest.json` 哈希相同。其中 manifest 登记 51 个正式素材，另 3 个 `*-v2.webp` 为未引用备选稿（见 8.2）；源目录的 `dev-assets.js` 与 `prop-rainbow.webp.tmp` 为开发辅助/临时文件，未纳入归档。

**文档与母版一致性**：本文档列出的色值、字号、间距、圆角、阴影、动效时长与缓动令牌与 `tokens-candy.css` 逐项一致；组件清单派生自 `tokens/components.json`（96 个基础组件、114 个基础/变体类名、12 个分组）。按选择器上下文逐类比对，母版 127 个选择器类名（含状态修饰）在 JSON 中全部收录，**无漏收、无多余**，脚本回读校验通过；`mapping.json` 将 96 个组件引用的 60 个令牌全部解析到取值与分桶，**0 个未命中**；8 个关键帧（`bob/jump/starIn/pop/shake/viewIn/bounce/fall`）均在母版定义；8.1 的 20 枚图标名在 `ui.js` 精灵中齐全。无废弃类名、拼写漂移或缺失资源。

---

## 十、页面图鉴索引

51 张首屏截图位于 `screenshots/`，套件分段截图位于 `kit/`，可在 `index.html` 图册中按分组浏览。

### 10.1 截图状态说明

每个游戏页存在两种主状态：**封面/设置态**（首屏，半屏预告弹层 + 主 CTA）与**玩法态**（点击主 CTA 后进入的关卡交互视图）。归档按此分别出图，视口统一 390×844 @2x。

| 状态 | 命名 | 数量 | 说明 |
| --- | --- | --- | --- |
| 封面首屏 | `<id>.png` | 51（大厅 1 + 游戏 50） | 页面打开后的第一屏 |
| 玩法态 | `<id>-play.png` | 45 | 点击主 CTA（`#eqStageGo` 或页面主按钮）后进入的第一关交互视图 |
| 首屏即玩法 | 复用封面图 | 5 | 打开即为玩法棋盘，无独立封面，封面图即代表玩法态 |

**首屏即玩法（5）**：`a1-emotion-match` 情绪脸谱翻翻乐 · `a5-situation-guess` 情境猜心机 · `c2-face-detective` 表情竞猜小侦探 · `c5-tom-story` 心理理论故事接龙 · `c6-comfort-lab` 安慰话术实验室。

**输入/选择型关卡（3）**：`b1-i-message` 我信息广播站 · `b2-emotion-weather` 情绪天气预报 · `f1-gratitude-jar` 感恩罐家庭版。这三关主按钮需先放置句子块 / 选天气符号 / 填称呼，点击直接提交会弹 `.toast` 校验提示；`shoot-blocked.mjs` 用最小交互（放一块、选一项、填称呼）解锁到第一屏交互视图后补拍，未提交最终答案。

> 逐关真实通关后的结算页由 `UI.mountResult` 动态挂载到 `#resultHost`，需玩完关卡才生成，通用脚本不自动通关；母版结算组件的各星级与朗读按钮状态已用模拟数据渲染补拍，样例见 `kit/kit-fb.png`、`kit-result-1star.png`、`kit-result-2star.png`、`kit-result-speak.png`。

清单文件：`screenshots/manifest.json`（封面）、`screenshots/manifest-play.json`（玩法态，含 `clicked / advanced / alreadyPlay / duplicate / blocked / unlocked` 判定与点击前后指标）。

| 分组 | 页面数 | 页面 |
| --- | --- | --- |
| 大厅 | 1 | `lobby` 大厅 · 关卡地图 |
| A · 认识情绪 | 6 | a1 情绪脸谱翻翻乐 · a2 情绪星球词汇收集 · a3 心情象限仪 · a4 身体信号侦探 · a5 情境猜心机 · a6 情绪魔法镜 |
| B · 表达沟通 | 5 | b1 我信息广播站 · b2 情绪天气预报 · b3 绘本小剧场 · b4 五格情绪漫画 · b5 声音情绪剧场 |
| C · 换位思考 | 6 | c1 换位眼镜 · c2 表情竞猜小侦探 · c3 三只耳朵倾听局 · c4 善意任务盲盒 · c5 心理理论故事接龙 · c6 安慰话术实验室 |
| D · 调节冷静 | 5 | d1 乌龟缩壳大挑战 · d2 呼吸魔法瓶 · d3 情绪灭火器 · d4 想法变变变 · d5 情绪温度计 |
| E · 冲突合作 | 4 | e1 和平桌五步棋 · e2 双赢实验室 · e3 道歉四步闯关 · e4 合作搭塔挑战 |
| F · 家里一起练 | 4 | f1 感恩罐家庭版 · f2 家庭会议小主持人 · f3 长辈记忆收藏馆 · f4 家务合作闯关 |
| G · 社交与成长 | 19 | g1 交朋友闯关站 · g2 失败也没关系 · g3 我只跟自己比 · g4 焦虑安抚小站 · g5 幼小衔接第一课 · g6 手足嫉妒变形记 · g7 真朋友探测器 · g8 等待与自控大师 · g9 后果预演机 · g10 承认错误的勇气 · g11 隔代的爱 · g12 值日生与班干部 · g13 春节走亲戚大冒险 · g14 变化适应营 · g15 身体的小主人 · g16 身体活力释放 · g17 输得起训练营 · g18 承诺小管家 · g19 坚持小火苗 · g20 停一下好好说 |

### 目录结构

```
design/
├── UI设计系统.md              本文件：完整设计令牌、组件、素材与规范
├── index.html                 可浏览 UI 图册（令牌 + 套件截图 + 51 页图鉴 + 玩法态入口）
├── shoot.mjs                  封面首屏截图脚本（复跑：node design/shoot.mjs）
├── shoot-play.mjs             玩法态截图脚本（复跑：node design/shoot-play.mjs）
├── shoot-blocked.mjs          输入/选择型关卡解锁补拍脚本（复跑：node design/shoot-blocked.mjs）
├── shoot-result.mjs           结算组件状态补拍脚本（复跑：node design/shoot-result.mjs）
├── export-tokens.mjs           派生 tokens.json（复跑：node design/export-tokens.mjs，回读校验一致）
├── export-components.mjs       派生 components.json（复跑：node design/export-components.mjs，回读校验一致）
├── export-mapping.mjs          派生 mapping.json 令牌-组件对照（复跑：node design/export-mapping.mjs，回读校验一致）
├── export-atlas.mjs           把组件-令牌数据内联进 index.html 对照表（复跑：node design/export-atlas.mjs，回读校验一致）
├── export-csv.mjs             派生 tokens.csv / components-mapping.csv 复刻对照表（复跑：node design/export-csv.mjs，回读校验一致）
├── screenshots/               51 张封面 + 45 张玩法态 390×844 @2x 截图 + manifest.json / manifest-play.json
├── kit/                       套件页整页 + 组件分段 + 结算星级/朗读状态样例截图
├── assets/                    12 表情 + 7 姿势 + 32 正式道具 webp（另 3 个 *-v2 备选稿）+ manifest.json
└── tokens/                    母版只读副本 + 机读派生快照 tokens.json / components.json / mapping.json 与复刻 CSV tokens.csv / components-mapping.csv：tokens-candy.css / components.css / 旧版 v1 / ui.js / art-core.js / sfx.js
```

### 复跑截图

```bash
node design/shoot.mjs                 # 全量封面：大厅 + 50 游戏 + 套件页
node design/shoot.mjs lobby a1-...    # 仅指定页面
node design/shoot-play.mjs            # 全量玩法态：点击主 CTA 后截第二屏
node design/shoot-play.mjs a2-...     # 仅指定页面
node design/shoot-blocked.mjs         # 解锁输入/选择型关卡并补拍其玩法态
node design/shoot-result.mjs          # 渲染结算组件各星级/朗读状态并补拍
node design/export-tokens.mjs         # 从母版 CSS 派生 tokens.json 并回读校验
node design/export-components.mjs     # 从母版 CSS 派生 components.json 并回读校验
node design/export-mapping.mjs         # 关联两份清单派生 mapping.json 令牌-组件对照并回读校验
node design/export-atlas.mjs           # 把组件-令牌数据内联进 index.html 对照表并回读校验
node design/export-csv.mjs            # 派生 tokens.csv / components-mapping.csv 复刻对照表并回读校验
```

> 脚本按候选路径动态加载 `playwright-core`；找不到时设环境变量 `EQ_PW` 指向其 `index.js`（`truncate.mjs` 需指向目录），`EQ_CHROME` 指定打包 Chromium 可执行文件。

---

## 十一、附录：历轮验收证据目录（只读）

下列目录位于项目根或 `tools/`、**不在 `design/` 归档内**，是历轮开发过程留下的验收截图与审计报告，仅作历史证据留存，**只读不删**；当前 UI 基线以本 `design/` 归档为准。表中除注明可再生产物外，均为历轮留存，不再复跑。

| 目录 | 截图 | 附带报告 / 文件 | 验收主题 |
| --- | --- | --- | --- |
| `shots-autoplay/` | 38 | `audit.log` · `report.json` · `run-all.log` | 自动通关流程回放，`fail-*` 为流程中断截图 |
| `shots-dark/` | 8 | `report.json` | 浅色 / 明暗对照（`*-dark` / `-light`） |
| `shots-kernel/` | 35 | `diff.json` · `report.json` · `truncate.json` | 内核布局与截断审计（Chromium 实拍） |
| `shots-perf/` | 0 | `cpu/degrade/motion/requests/safe/touch.json` · `report.json` | 性能与降级指标（纯数据，无截图） |
| `shots-review/` | 12 | — | 人工复审页面对照截图 |
| `shots-review16/` | 88 | `packet_text.txt` · `report.json` · `sensitive-scan.json` · `touch-degrade.json` | 第 16 批复审：敏感主题扫描 + 触控降级 |
| `shots-safe/` | 3 | — | 安全 / 舒缓主题页面截图 |
| `shots-touch/` | 6 | — | 触区与触控交互验收 |
| `shots-tts/` | 41 | `cover.json` · `report.json` · `spoken.json` | 朗读（TTS）分步验收 |
| `review-preview/` | 0 | `g7/g14/g15` 预览 HTML · `index.html` | 复审页面静态预览 |
| `.ui-baseline/` | 7 | — | 早期 UI 基线对照截图 |
| `tools/audit-shots/` | 5 | — | 窄屏审计历史出图（可再生产物）：`audit.mjs --shot` 在异常页生成；现存 5 张为 12/7 遗留，当前基线审计 0 异常 |

> 另有 `design-samples/` 为早期方向样稿，已归档；如需复原某一轮验收现场，按上表报告 JSON 中的页面 id 回查对应 `games/<id>/` 产物。
