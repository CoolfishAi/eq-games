# G 组（社交与自我成长 · 20 款）开发指南与提示词

> 项目：`D:\CoolfishAi\eq-games` ｜ 更新：2026-12-07（v2：提示词对齐 v2 母版令牌/组件/API；v2.1：并入第二轮性格特质四款 G17–G20）
> 配套文档：《情商游戏课程清单与补充规划.md》（选题依据）、《情商小游戏开发进度表.md》（工程结构）
> 用途：G 组 20 款的统一开发流程、母版/大厅改动清单、母版速查表、逐款可投喂开发提示词。

---

## 一、统一开发流程 SOP（每款相同）

1. **建源码**：`games/src/<dir>/index.html` 单文件源码（不直接写 `games/<dir>/` 产物）。
2. **骨架**：`<body data-brand="g" data-ui="v2" data-need="<本页插画,逗号分隔>">`；母版由 `sync.mjs` 自动注入，源码只写排布与游戏逻辑，不引外部依赖、不重复定义母版组件。
3. **三段式**：规则页（`.screen` + `.art-scene` + `.btn--primary` 开始）→ 游戏 → 结算（`UI.mountResult`）。
4. **埋点五时机**：`start/answer/feedback/end/exit` 写 `window.__telemetry`；本机键 `eq_<小写id>`，只存本机。
5. **构建校验**：`node tools/sync.mjs` → `node tools/check.mjs --src` → `node tools/check.mjs` → `node tools/sync.mjs --verify`，三项全绿。
6. **冒烟**：320/390px 全流程，0 横向溢出、48px 触区。
7. **回归**：每批完成全量校验并更新《情商小游戏开发进度表.md》。

## 二、母版与大厅改动清单（第 0 批，一次性）

| 位置 | 改动 | 说明 |
| --- | --- | --- |
| `tools/src/tokens-candy.css` | 新增 `--group-g` + `--brand-g` 体系（`data-brand="g"` 需映射 `--brand/--brand-deep/--brand-soft/--brand-tint`） | 建议"成长绿"：deep 用深松绿（白字 ≥4.5:1），soft/tint 用浅豆绿；仿照 a~f 现有写法 |
| `tools/src/components.css` | `.g-g{background:var(--group-g)}` 仿照 `.g-a…g-f` | 分组头像底色 |
| `tools/check.mjs` | brand 合法集加 `g`；分组色白名单加 `--group-g` | 避免判 hard-color 失败 |
| `tools/src/art-core.js` | `THUMBS` 注册 `g1…g20` 键（各一枚程序化缩略图） | 大厅卡片封面依赖此映射，缺省回退 `empty` |
| `games/src/index.html` | `GAMES` 数组新增 `{ g:'G', brand:'g', title:'社交与自我成长', desc:'交朋友、面对失败，长出自己的力量', items:[…20 条…] }` | 每条 `{ id:'g1', no:'G1', name, age, desc, dir }`；分组导航自动渲染 |
| `games/src/index.html` | G 组章节头像插画 | 仿照其他组的脸定义 |

## 三、v2 母版速查表（写提示词前必读）

### 3.1 CSS 令牌（只用令牌，`check.mjs` hard-color 零容忍）

| 类别 | 可用令牌 |
| --- | --- |
| 品牌 | `--brand / --brand-deep / --brand-soft / --brand-tint`（随 `data-brand` 切换） |
| 状态色 | `--c-blue/-d/-t`、`--c-green/-d/-t`、`--c-orange/-d/-t`、`--c-pink/-d/-t`、`--c-purple/-d/-t`、`--c-red/-d/-t`、`--c-yellow/-d/-t` |
| 语义 | `--ok`、`--warn`、`--warm`、`--warm-tint`、`--calm` |
| 文字 | `--ink`（主）、`--ink-2`、`--ink-3`（弱）、`--ink-inv`（深底反白） |
| 面/纸 | `--surface`、`--surface-2`、`--paper-2`、`--edge`、`--sh-paper`、`--sh-edge` |
| 字号 | `--fs-micro / --fs-xs(14px) / --fs-sm / --fs-body / --fs-h1 / --fs-h2 / --fs-display / --fs-num-lg / --fs-num-xl` |
| 间距 | `--sp-1…--sp-12`、`--gutter`、`--wrap-max` |
| 触控 | `--tap-min`(48px)、`--tap-gap`、`--tap-comfort` |
| 动效 | `--dur-1…4`、`--ease-soft / --ease-out / --ease-pop / --ease-spring`；`view-enter` 进场类 |

### 3.2 组件类（components.css，源码只写排布）

| 用途 | 类 |
| --- | --- |
| 页面骨架 | `.app`、`.screen`、`.play-head`（含 `.pbar` 进度 + `.close` 退出）、`.topbar`、`.topline` |
| 按钮 | `.btn`、`.btn--primary`（主）、`.btn--ghost`（次）、`.btn--blue/--warm`、`.btn-row`；触区≥48px |
| 选项 | `.opts` + `.opt`（选中态 `.opt.on`） |
| 卡片 | `.card`、`.card--tap`（可点卡）、`.card--art`、`.tile`、`.grid(--3/--4/--row)` |
| 反馈 | `.fb`（页内反馈条）、`.bubble`（对话泡）、`.hint`（提示）、`.steps`（步骤条）、`.stars`、`.hearts`、`.score`、`.pill(--char/--coin/--flame)` |
| 弹层 | `.sheet` + `.sheet-mask`（底部面板）、`.toast(--gentle/--ok)` |
| 文本 | `.muted`、`.center`、`.big-count`（装饰大数字）、`.inp`（输入）、`.tag(--brand)`、`.chip` |
| 插画 | `.art`、`.art-face`、`.art-icon`、`.art-hero`、`.art-person`、`.art-scene`、`.art-thumb`、`.art-slot(--lg)`、`.avatar` |
| 其他 | `.back`（返回）、`.speak`（朗读钮）、`.parent`（家长引导区）、`.confetti`（撒花）、`.empty` |

### 3.3 JS API（v2 注入的全局对象）

| 对象 | API |
| --- | --- |
| `UI`（ui.js） | `UI.screen(id)`、`UI.hud(o)`、`UI.progress(n,total)`、`UI.stage(o)`、`UI.sheet(html)` / `UI.closeSheet()`、`UI.feedback({kind:'good'\|'soft', title, sub, cta, onAction})`、`UI.mountResult(host, {stars, title, sub, gains:[{icon,text}], nextText, retryText, onNext, onRetry})`（自带撒花）、`UI.confetti()`、`UI.speak(text)`、`UI.toast(text,kind)`、`UI.shuffle(arr)`、`UI.el(tag,cls,html)`、`UI.icon(name,cls)`、`UI.avatar(emo)` |
| `ART`（art-core.js） | `ART.face(key,variant,{defs,shoulders,skin…})`（表情 key 取页面 `CONFIG.defs`）、`ART.icon(name)`、`ART.symbol(name)`、`ART.person(opt)`、`ART.role(name,opt)`、`ART.scene(name,opt)`、`ART.thumb(gameId)` |
| `SFX`（sfx.js） | `SFX.play(name,{dur})`，name ∈ `click / tap / flip / correct / gentle / star / lamp / tick / draw / celebrate / breatheIn / breatheHold / breatheOut`；**禁止惩罚音**，"不对"一律用 `gentle` |
| 触感 | `buzz(HAP.tap / HAP.ok / HAP.flip / HAP.draw / HAP.star / HAP.calm)` |
| 朗读/提示 | `speak(text,{rate:0.92})`、`toast(msg,'ok'\|'gentle')` |
| 静音开关 | `soundToggleHTML` + `bindSoundToggle()`（母版已带 aria） |

### 3.4 可用插画名（写入 `data-need` 声明后打包）

- **角色 ROLES（12）**：`kid_a kid_b kid_c teen_a teen_b adult_a adult_b adult_c teacher_a parent_a grandparent_a sibling_a`
- **场景 SCENES（12）**：`lens ears blindbox gift jar turtle bottle peace star meeting empty sparkle`
- **图标 ICONS（精选）**：社交类 `handshake play_together hug hug2 thanks sorry_card gift treat talk think ask_help wait count leave change question eye peek`；课堂类 `backpack books pin pencil teacher hand clock agenda vote idea bulb refresh undo check back star lock heart plus close play boardgame reading park family movie flowers toy toy_bear`；生活类 `broom sock chair plant_pot lunch meal clothes_hanger ice detergent sandwich noodles toilet laundry_basket package note`；运动类 `running jump stretch cool_down water_drink breathe move rest walk pet`；既有游戏复用 `meal_box glasses emotion_cards speech_bubbles weather_sun megaphone shell_turtle magnifier jar_heart peace_chair chores_broom fire_extinguisher volume_on volume_off arrow_left arrow_right download trophy medal firework flag rocket thermometer tower mirror_face` 等
- **情绪脸**：表情参数（`eyes: curve/droop/half/narrow/wide/round/teary/closed/down/sparkle` + `mouth: smile/big/frown/smallfrown/flat/smallo/o/pout/smallsmile` + `brow: angry/sad` + `tear/cheek`）写在本页 `CONFIG.defs`，key 自定（如 `happy/sad/worried/proud/brave`）

### 3.5 交互反馈口径（16 款统一）

- 判对：`SFX.play('correct')` + `buzz(HAP.ok)` + `UI.feedback({kind:'good'})`
- "不合适"（**永不打叉**）：`SFX.play('gentle')` + `UI.feedback({kind:'soft', title:'这个办法会…', sub:'我们换一个试试'})`
- 完成/点亮：`SFX.play('lamp'|'star')`；结算 `SFX.play('celebrate')`（`mountResult` 自带 confetti）
- 朗读：题目与选项均接 `speak()`，顶部统一 `.speak` 按钮
- 触感：选项 `buzz(HAP.tap)`，判对 `buzz(HAP.ok)`，点亮 `buzz(HAP.star)`

## 四、逐款开发提示词（每款整段可投喂）

> 投喂方式：`三、v2 母版速查表 + 对应款提示词` 一起给 AI。提示词已到组件类/API 级。

---

### G1 交朋友闯关站

在 `games/src/g1-friend-quest/index.html` 开发"交朋友闯关站"，年龄 6-9 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,kid_c,handshake,play_together,hug,question,sparkle,star">`。
- 三屏（`.screen` 切换）：
  1. **规则页**：`.art-scene` 场景插画（`play_together`）+ `.hint` 三行规则（"第一关：学会加入大家。第二关：被拒绝也没关系。"）+ `.btn--primary`"开始闯关"。
  2. **第一关 入群四步**：6 段情境（`CONFIG.SCENES`：`scene` 文案 / `roles` 角色 / `steps` 正确顺序 / `replies` 鼓励话术）。`.art-person` 渲染 `roles`，情境文案 `.bubble`；四张步骤卡 `.card--tap`（观察大家的玩法 / 走近一点 / 学着一起玩 / 开口问"我可以一起玩吗"），点选排序，`.steps` 显示进度；排错不判错：`SFX.play('gentle')` + `.hint`"再看看第一步应该做什么"，可重排。
  3. **第二关 被拒绝应对**：情境收尾弹出"对方暂时不想玩"：先从 4 个情绪词选感受（`.opts`+`.opt`，**不计分**），`.bubble` 展示"被拒绝是因为'现在这个游戏满了'，不是你不好"；再从 3 张回应卡选（换一个游戏 / 邀请另一个人 / 自己先玩一会儿），选后 `UI.feedback({kind:'good', title:'你处理得很好', sub:replies})`。
- 每段完成：`SFX.play('lamp')` + 点亮一盏"友谊灯"（`.pill` 序列）。
- 结算：`UI.mountResult(host, {stars:3, title:'友谊灯全亮啦！', sub:'你已经知道怎么加入大家，也知道被拒绝时怎么做', gains:[{icon:'handshake',text:'入群四步'},{icon:'heart',text:'被拒绝也没关系'}]})`。
- 反馈细节：选项 `SFX.play('tap')+buzz(HAP.tap)`；题目与选项接 `speak()`；埋点 `eq_g1` 五时机。降级：用点选排序（无拖拽依赖）；无压力判定、可重玩。

---

### G2 失败也没关系

在 `games/src/g2-try-again/index.html` 开发"失败也没关系"，年龄 6-10 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,backpack,trophy,bulb,star,refresh">`。
- `CONFIG.CASES`：9 个失败情境分三档（游戏失败×3 / 比赛输了×3 / 考试考砸×3），每条：`story` 情境 / `feel` 4 个候选情绪词 / `thoughts` 3 张想法卡（1 张成长型"我还没学会"+2 张固定型）/ `actions` 3 张行动卡（再试一次 / 换个方法 / 请人帮忙）/ `talk` 三段句（考砸档专属："这次没考好…" / "我发现了…" / "我想试试…"）。
- 流程：
  1. 规则页：`.art-scene(sparkle)` + "失败是练习的样子"。
  2. 每情境三步：**选感受**（`.opts`，任意选择后展示"很多人都会这样想"，不判对错）→ **选想法卡**（`.card--tap` 三张；成长型点亮 `SFX.play('correct')+buzz(HAP.ok)`；固定型不给叉：`UI.toast('这句话像小刺猬，看看下一种想法','gentle')` 引导重选）→ **选行动卡**。
  3. 考砸档第四步："跟爸妈开口"句子拼图——三段句 `UI.shuffle` 乱序，点选排成完整句，排对 `SFX.play('correct')+buzz(HAP.ok)`。
  4. 每题推进"失败→进步"轨迹条（`.steps`）。
- 结算：`UI.mountResult({title:'九级台阶爬完啦', sub:'每一次跌倒都是一个台阶', gains:[{icon:'refresh',text:'再试一次'},{icon:'bulb',text:'换个方法'}]})`。
- 伦理硬要求：固定型想法卡与成长型样式完全一致（用 `--c-purple-t`/`--c-green-t` 区分但**不标红**）；感受选择不计分。
- 埋点 `eq_g2`；朗读全接；可重玩。

---

### G3 我只跟自己比

在 `games/src/g3-me-yesterday/index.html` 开发"我只跟自己比"，年龄 7-11 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_c,magnifier,star,heart,bulb,sparkle">`。
- `CONFIG.COMPARES`：6 段"别人家的孩子"情境（亲戚夸别人 / 同桌考更高 / 朋友先学会骑车…），字段：`situation` / `emotion` 4 候选 / `reframe` 2 选 1（"只跟昨天的我比"式 + 比较式）/ `rewrite` 比较式的改写引导文案。
- `CONFIG.SHINE`：闪光册 4 问（我最近学会的一件事 / 我勇敢的一次 / 我帮过谁的忙 / 我喜欢自己的哪一点），每问 `examples` 3 条示例句。
- 流程：
  1. 规则页："每个人有自己的时刻表"。
  2. 情境逐条：选感受（`.opts` 不判分）→ 认知重构二选一（`.card--tap` 两张；选比较式：`SFX.play('gentle')` + `.bubble` 展示 `rewrite`"这句话像小刺猬，我们换成……"，可重选）。
  3. 闪光册：4 问逐个 `.inp` 自由填写（可空跳过），每问下方示例句 `.hint`；完成后 `.card--art` 生成"我的闪光册"，`speak()` 朗读全文。
- 结算：`UI.mountResult({title:'闪光册做好了！', sub:'你不需要和别人一样棒', gains:[{icon:'star',text:'6 次小太阳'},{icon:'heart',text:'一本闪光册'}]})`；闪光册存 `localStorage['eq_g3']`。
- 验收：比较式想法不标红；`reframe` 正确项位置 `UI.shuffle` 随机；比较式文案禁止"你真差"式表述。
- 埋点 `eq_g3`；`.speak` 全接。

---

### G4 焦虑安抚小站

在 `games/src/g4-brave-steps/index.html` 开发"焦虑安抚小站"，年龄 5-9 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,adult_a,backpack,pillow,breathe,star,heart,check">`。
- `CONFIG.THEMES`：2 主题各 4 级勇气阶梯——怕黑【开小夜灯→留门缝→抱枕陪着→自己睡】、和大人分开【挥手说再见→一个小仪式（碰碰手心）→数到 10→再见面抱抱】；每级 `step` / `tip` 家长提示 / `feel` 完成后情绪词。
- `CONFIG.SCALE`：焦虑量尺 1-5 档，每档 `label`（"有点毛毛的"）+ `advice`；**任意档位都 OK**。
- 流程：
  1. 规则页："勇气是慢慢长出来的"。
  2. 主题选择（`.card--tap` 两张）。
  3. 量焦虑：1-5 量尺（`.opts` 五档大按钮；选择后 `UI.toast('好的，我们慢慢来','ok')`）。
  4. 勇气阶梯逐级点亮：展示 `step` + `.btn`"我做到了" → `SFX.play('lamp')+buzz(HAP.ok)` → 插入深呼吸跟练：呼吸圆 CSS 动画（scale 随 `--ease-soft`，吸气 4s / 呼气 6s）+ `SFX.play('breatheIn',{dur:4000})` → `SFX.play('breatheOut',{dur:6000})`。
  5. 重新量焦虑，对比展示"刚才 → 现在"（`.big-count` 两数字 + 箭头）。
- 结算：`UI.mountResult({title:'阶梯全亮！', sub:'你比开始时更勇敢了一点点', gains:[{icon:'star',text:'4 级勇气'},{icon:'heart',text:'量尺变轻'}]})`。
- 验收：量尺永不出现"高焦虑=坏"；可只做任意级即退出；呼吸跟练无音频也完整（视觉引导优先）；`tip` 放 `.parent` 区可朗读。
- 埋点 `eq_g4`。

---

### G5 幼小衔接第一课

在 `games/src/g5-school-ready/index.html` 开发"幼小衔接第一课"，年龄 5-7 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,teacher_a,backpack,hand,clock,books,desk,star">`。
- `CONFIG.SKILLS`：5 关，每关 `mission` / `cards` / `order` / `whisper` 悄悄话：
  1. 举手发言（紧张时对自己说："我先举手，说错也没关系"）
  2. 下课十分钟（先上厕所→喝水→准备下节课→再玩，顺序牌）
  3. 书包整理（清单配对：课本 / 水壶 / 作业本）
  4. 上课坐姿与倾听（听指令做动作模拟：眼睛看老师 / 手放好）
  5. 想上厕所或不舒服敢举手（"老师，我可以……"句式拼图）
- 交互映射：关 2/3 用 `.card--tap` 排序/配对；关 4 指令卡 + 三秒停顿后反馈；关 5 三段句式拼图（同 G2 做法）；每关结束 `UI.feedback({kind:'good', sub:whisper})`，`speak()` 朗读悄悄话。
- 每关点亮一枚"小学生勋章"（`.pill` + `ART.icon('medal')`），`SFX.play('star')+buzz(HAP.star)`。
- 结算：`UI.mountResult({title:'五枚勋章集齐！', sub:'你已经准备好了', gains:[{icon:'medal',text:'5 个小秘密'}]})`。
- 硬要求：**全流程无铃声、无倒计时、无失败态**（低龄焦虑保护）。
- 埋点 `eq_g5`；朗读全覆盖。

---

### G6 手足嫉妒变形记

在 `games/src/g6-sibling-feelings/index.html` 开发"手足嫉妒变形记"，年龄 5-10 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,sibling_a,kid_c,toy_bear,heart,check,sparkle,question">`。
- `CONFIG.CASES`：6 段手足情境（新玩具先给弟弟 / 妈妈陪妹妹写作业 / 哥哥玩我的积木 / 弟弟撕了我的画…），字段：`story` / `feel` 4 候选 / `steps` 嫉妒四步正确序【说出来 → 找原因 → 发现弟妹也有"得不到"的时候 → 做一件自己的事】/ `winwin` 2 个双赢小方案。
- 流程：每情境：选感受（`.opts` 不计分）→ 四步卡点选排序（`.steps`；错序 `SFX.play('gentle')` 提示重排）→ 选双赢方案（`.card--tap`；选中 `UI.feedback({kind:'good', sub:'这个办法你们俩都会开心'})`）。
- **模式开关**：规则页"我有弟弟妹妹 / 和好朋友玩"切换（`.chip` 双选），独生子女模式自动替换"弟弟妹妹→好朋友"，场景数据复用。
- 结算：四步口诀卡（`.card--art`）+ `UI.mountResult({title:'酸酸的变甜甜的', gains:[{icon:'heart',text:'嫉妒四步'}]})`；口诀可朗读。
- 硬要求：**禁止"要让着弟弟/妹妹"类单方让步话术**。
- 埋点 `eq_g6`。

---

### G7 真朋友探测器

在 `games/src/g7-friend-detector/index.html` 开发"真朋友探测器"，年龄 8-12 岁。⚠️ 上线前必须过心理专业审校（可先构建不上架）。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,kid_c,magnifier,shield,heart,check,question">`。（`shield` 若 ICONS 缺失，改申报 `lock` 并以 `ART.symbol` 绘制盾形）
- `CONFIG.SIGNALS`：10 张行为卡（分享秘密不外传 / 孤立某个同学 / 恶意玩笑 / 只让 TA 听话 / 帮助生病的同学…），字段：`behavior` / `isRealFriend` 布尔 / `clue` 识别线索 / `whattodo` 应对建议。
- `CONFIG.SCRIPTS`：求助三句话拼图（对朋友说 / 对老师说 / 对自己说）。
- 流程：规则页"真朋友让你做自己"→ 行为卡逐张翻开（`.card--tap` 翻面 + `SFX.play('flip')+buzz(HAP.flip)`）：判"真朋友 / 要小心"（`.opts` 两档；判错**不给叉**：`UI.toast('再看看这条线索','gentle')` + 展开 `clue` 引导重判）→ "要小心"卡追加选 `whattodo` → 最后"求助三句话"拼图。
- 结算：`UI.mountResult({title:'你是聪明的观察员', sub:'遇到伤害敢说，看见伤害愿帮', gains:[{icon:'lock',text:'10 条线索'}]})`。
- 硬要求：孤立/玩笑用中性描述、无暴力画面文字；应对建议以"告诉信任的大人"为主；话术零"受害者有责"倾向。
- 埋点 `eq_g7`。

---

### G8 等待与自控大师

在 `games/src/g8-wait-master/index.html` 开发"等待与自控大师"，年龄 5-9 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,wait,change,star,check,talk">`。
- `CONFIG.SCENES`：8 段情境（游戏到时间要停 / 排队等滑梯 / 等大人打完电话 / 想马上吃刚出锅的…），字段：`scene` / `strategies` 4 张策略卡（2 有效：自言自语"我可以先数数" / 找件小事做；2 低效：一直盯着 / 生气跺脚）/ `screen` 布尔（屏幕场景）/ `stop3` 停机三步【保存进度 → 说最后一句话 → 关屏做下一件事】。
- 流程：每情境选策略（低效卡：`SFX.play('gentle')` + `.bubble`"这个办法会越等越急，再想想"）；`screen:true` 场景追加"停机三步"点选排序，完成 `SFX.play('correct')+buzz(HAP.ok)`。
- 等待练习彩蛋：规则页后插入 30 秒"真实等待"体验（`.big-count` 倒数 + 页面静置），结束 `UI.toast('看，你等住了！','ok')`。
- 结算：策略背包（`.tile` 网格展示收集的有效策略）+ `UI.mountResult({title:'策略背包装满啦', sub:'等待和停下，都有办法', gains:[{icon:'wait',text:'8 种策略'}]})`。
- 硬要求：屏幕场景话术对齐防沉迷语境（"约定的时间到了就停"），不说教；低效策略不标红。
- 埋点 `eq_g8`。

---

### G9 后果预演机

在 `games/src/g9-choice-forecast/index.html` 开发"后果预演机"，年龄 8-12 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,teen_a,idea,question,bulb,check,refresh">`。
- `CONFIG.DILEMMAS`：6 个两难（捡到同学的限量卡 / 看到好朋友抄作业 / 答应帮忙和玩耍冲突…），字段：`scene` / `options` 3 个选择 / `outcomes` 每个选择的后果卡（`self` 对自己 1-2 条 + `others` 对别人 1-2 条）/ `reflect` 复盘问题。
- 流程（决策三步）：
  1. **选**：`.card--tap` 三选一（`SFX.play('tap')`）；
  2. **预判**：预演机动画（`.art-scene(star)` + 后果卡逐张弹出 `SFX.play('draw')`，`.fb` 分"对自己/对别人"两栏）；
  3. **复盘**：`reflect` 问题，`.inp` 自由输入或选模板句（"下次我会…"）。
  - "返回改选"按钮（`ART.icon('undo')`），**所有分支均可探索**，无唯一正确答案。
- 结算：三步口诀卡 + `UI.mountResult({title:'决策三步学会了', gains:[{icon:'bulb',text:'选择→预判→复盘'}]})`。
- 硬要求：后果不恐吓（禁"会被狠狠骂"式，用"大人会担心"式）。
- 埋点 `eq_g9`。

---

### G10 承认错误的勇气

在 `games/src/g10-say-truth/index.html` 开发"承认错误的勇气"，年龄 6-10 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,parent_a,sorry_card,heart,check,talk,hand">`。
- `CONFIG.ACCIDENTS`：5 段情境（碰倒花瓶 / 弄丢借的书 / 偷偷多拿了糖…），字段：`scene` / `fear` 4 个候选担心（怕挨骂 / 怕丢脸…） / `steps` 承认四步序【深呼吸 → 说真相 → 说感受 → 一起想办法】 / `sentence` 三段承认句拼图。
- `CONFIG.HELPVSREPORT`：4 道辨析题（求助 vs 打小报告），字段 `situation` / `answer` / `why`。
- 流程：每情境：选担心（**任意选择先共情**："大人也会怕，这很正常"，`.fb`）→ 四步点选排序 → 拼承认句（`SFX.play('correct')`）→ 番外辨析题（二选一；选错展示 `why` 温和解释，`SFX.play('gentle')`）。
- 结算：`UI.mountResult({title:'说出来，事情就变小了', gains:[{icon:'check',text:'承认四步'}]})`。
- 硬要求：家长角色文案全部温和（"妈妈会陪你一起想办法"）；辨析口径"求助 = 让事情变好，打小报告 = 让别人难堪"。
- 埋点 `eq_g10`。

---

### G11 隔代的爱

在 `games/src/g11-grandparent-love/index.html` 开发"隔代的爱"，年龄 7-12 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,grandparent_a,handshake,hug,heart,talk,thanks,gift">`。
- `CONFIG.MOMENTS`：5 段情境（奶奶总追着喂饭 / 爷爷不让做家务"你还小" / 外婆买太多零食…），字段：`story` / `grannyMind` 提示（"爷爷奶奶心里想的是…"）/ `say` 三段表达句拼图【先谢谢 → 说长大 → 给替代做法】/ `happyReply` 祖辈可能的开心回应。
- 流程：每情境：先看 `grannyMind`（`.bubble`，`SFX.play('tap')` 翻出）→ 三段句拼图（`UI.shuffle` 乱序，拼对 `SFX.play('correct')+buzz(HAP.ok)`）→ 展示 `happyReply`（`UI.feedback({kind:'good', sub:happyReply})`）。
- 结算：爱心信卡片（`.card--art`）可朗读；**放"去做长辈访谈"入口链接 `../f3-grandparent-memory/index.html`**（与 F3 配对："正向联结 + 差异沟通"）。
- 硬要求：全文禁止批评祖辈的表述；核心机制"温和表达 + 给替代做法"。
- 埋点 `eq_g11`。

---

### G12 值日生与班干部

在 `games/src/g12-class-duty/index.html` 开发"值日生与班干部"，年龄 7-11 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,teacher_a,broom,desk,hand,star,check">`。
- `CONFIG.MISSIONS`：3 关：
  1. 竞选失败（`feel` 4 候选 + 3 张自我对话卡选成长型"这次没选上，我下次还能试"，另两张温和引导重选）
  2. 值日嫌累（责任动机 + 小步拆解：点选"今天只负责摆桌椅"式微任务，完成 3 个微任务逐个点亮 `SFX.play('tap')`）
  3. 小组有人划水（4 句沟通语选温和有效句 + 2 个分工方案选双赢，`.opts`）
- 结算：三枚班级徽章 + `UI.mountResult({title:'班级因你更好', gains:[{icon:'star',text:'3 枚徽章'}]})`。
- 硬要求：**关 1 必须可跳过**（敏感孩子保护，入口标"先跳过"）；划水沟通禁告状导向（首选"我问问 TA 需不需要帮忙"）。
- 埋点 `eq_g12`。

---

### G13 春节走亲戚大冒险

在 `games/src/g13-newyear-visits/index.html` 开发"春节走亲戚大冒险"，年龄 6-11 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,grandparent_a,gift,question,heart,talk,flag,thanks">`。
- `CONFIG.EVENTS`：5 段春节情境（亲戚追问考了多少分 / 被逗"你是捡来的吧" / 被要求当众表演 / 压岁钱被说"帮你存着" / 不想被捏脸），字段：`scene` / `feel` 4 候选 / `polite` 三段应对句拼图【表情提示 + 一句话 + 台阶句】/ `parentTip` 给爸妈的悄悄话。
- 流程：每情境：选感受 → 拼礼貌应对句（拼图机制，`SFX.play('correct')`）→ 展示 `parentTip`（`.parent` 区，`speak()` 可朗读给家长听）。
- 结算：五福卡点亮 + `UI.mountResult({title:'勇敢又礼貌的你', gains:[{icon:'flag',text:'5 张福卡'}]})`。
- 硬要求：**逗弄应对不教忍让**——核心"我可以说出自己的感受"（如"叔叔这样问，我有点不舒服"）；考分追问给"模糊台阶句"（"下次告诉你好消息"）。
- 埋点 `eq_g13`。

---

### G14 变化适应营

在 `games/src/g14-big-changes/index.html` 开发"变化适应营"，年龄 6-11 岁。⚠️ 上线前必须过心理专业审校。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,backpack,handshake,heart,note,star,change">`。
- `CONFIG.CHANGES`：3 主题（`.card--tap` 选择）：
  1. 搬家转校：留念三件事（`.inp`）→ 新环境三发现（`.inp`）→ 交第一个朋友（复用 G1 入群四步微练习）
  2. 宠物离开：说再见 → 记忆盒（`.inp` 写一件事）→ "心里永远留着它"安抚文案
  3. 换老师/换座位：担心清单 → 新好处发现卡
  - 每环节 `step` / `memory` 引导 / `feel` 情绪词。
- 流程：主题逐环节推进；填写类可空跳过；每环节结束 `feel` 选择（不计分）+ `SFX.play('lamp')`。
- 结算："心里装着旧朋友，手里牵着新朋友"+ `UI.mountResult`。
- 硬要求：**丧失主题不回避悲伤、不催促"要开心"**（允许"难过没关系"文案）；入口提供"跳过宠物主题"。
- 埋点 `eq_g14`。

---

### G15 身体的小主人

在 `games/src/g15-body-owner/index.html` 开发"身体的小主人"，年龄 5-9 岁。⚠️ 上线前必须过心理专业审校（话术直白但不吓人）。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,adult_a,heart,check,lock,question,talk">`。
- `CONFIG.RULES`：3 个安全守则闯关：
  1. 私密部位认知（贴纸配对：把"背心裤衩盖住的地方"贴到泳衣示意图对应区域）
  2. 不舒服的接触任何人都可以说"不"（情境判断"可以说不 / 要告诉大人"；**情境必须包含熟人**，破除"熟人例外"误区）
  3. 秘密有好坏（"让你不舒服还要保密"的是坏秘密，必须告诉信任的大人）
  - 每关 `scene` / `okActions` / `why`。
- `trustList`：闯关后填"我的信任名单"（`.inp` 3-5 个可求助的大人）→ 生成安全守则卡（`.card--art`，`speak()` 可朗读）。
- 交互映射：判断正确 `SFX.play('correct')+buzz(HAP.ok)`；判断错（如"熟人就可以不用拒绝"）→ `SFX.play('gentle')` + `UI.toast(why,'gentle')` 引导重判。
- 结算：小超人徽章 + 守则卡 + `UI.mountResult({title:'你是身体的小主人', sub:'说"不"不是不礼貌', gains:[{icon:'lock',text:'3 条守则'}]})`。
- 硬要求：家长引导页（`.parent`）独立一屏"回家和孩子确认信任名单"；全文无恐吓性描述。
- 埋点 `eq_g15`。

---

### G16 身体活力释放

在 `games/src/g16-energy-dance/index.html` 开发"身体活力释放"，年龄 5-10 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,running,jump,stretch,cool_down,breathe,star">`。
- `CONFIG.MOVES`：6 组动作（生气跳绳【原地快踏+挥臂】/ 能量舞 / 风扇转圈 / 拉伸长颈鹿 / 甩甩手 / 月亮静躺【收尾】），每组 `name` / `icon`（ICONS：`running/jump/stretch/cool_down/breathe/rest`）/ `seconds` / `desc`。
- `CONFIG.FLOW`：动静流程——先选当前心情（生气 / 兴奋 / 烦 / 累，`.opts` 四档）→ 按心情推 2-3 组"动"→ **必收"月亮静躺"**。
- 交互映射：动作页为屏幕节拍器——大图标（`.art-icon` 放大）+ CSS 动画节拍（`animation-duration` 读 `--dur-3`、缓动 `--ease-soft`）+ 秒数倒计时（`.big-count`）；收尾静躺接呼吸圆（`SFX.play('breatheIn',{dur:4000})` → `breatheOut`）。
- 结算：`UI.mountResult({title:'动过了，心里松开了', gains:[{icon:'star',text:'活力释放'}]})`。
- 降级：无摄像头无体感；`prefers-reduced-motion` 下节拍动画改文字提示（"跟着数字拍手"）；任意动作可跳过直达静躺。
- 验收：无闪屏（≤3 次/秒）；动作说明家长可跟随。
- 埋点 `eq_g16`。

---

### G17 输得起训练营

在 `games/src/g17-good-sport/index.html` 开发"输得起训练营"，年龄 6-10 岁。**本款是全站唯一带竞争元素的游戏，输局零惩罚是最高优先级硬要求。**

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,kid_b,trophy,refresh,star,heart,check,flag">`。
- `CONFIG.ROUNDS`：三关递进（输得起三阶段）：
  1. **第一关 和自己比**：拍手节奏纪录局（跟练 3 次，每次展示"上次 × 本次"对比，`.big-count` 两个数字）；破没破纪录都发"进步星"（`SFX.play('star')+buzz(HAP.star)`），文案"你又在练习了，这就是赢"。
  2. **第二关 运气局**：掷骰子对战小怪兽（纯随机，页面明示"这一局看运气，谁先到都正常"）；胜负两分支均可继续。
  3. **第三关 技巧局**：短回合反应配对（可真输）；**每回合 ≤60 秒**，回合结束立即提供"再来一局？"入口（练恢复次数而非强度）。
- **输局统一流程**（三段，永远走完）：
  1. "停十秒"陪伴动画：呼吸圆 scale（`--ease-soft`，吸气 4s）+ `SFX.play('breatheIn',{dur:4000})`；期间无文字评判，只有陪伴文案"我陪你看一会儿"。
  2. 借句式卡三选（`.card--tap`）："我很失望，但我还想玩" / "我先休息一下，等会儿再来" / "下次我想赢，现在先说再见"；任选均 `UI.feedback({kind:'good'})`，并 `speak()` 朗读所选句式。
  3. 双出口等权重："再战"（`.btn--primary`）与"今天到这里"（`.btn--ghost`）并列，**视觉等重、无暗示**。
- 赢局口径：庆祝适度（`SFX.play('celebrate')` 仅结算一次），展示对手视角一句（`.bubble`"小怪兽说：刚才那局我也很努力！"——共情植入）。
- **Grit Meter**：顶部 `.pill` 进度只升不降——参与/坚持/照顾心情三类行为点亮，输局不扣。
- 结算：`UI.mountResult(host, {stars:3, title:'你是输得起的小选手', sub:'输了会难过很正常，难过之后还想再来，就是了不起', gains:[{icon:'trophy',text:'三关挑战'},{icon:'refresh',text:'再战精神'},{icon:'heart',text:'照顾了自己的心情'}]})`。
- 硬要求：全文禁"你输了"字样（统一"这一局对手先到"/"小怪兽赢了这一局"）；输局界面无哭泣脸、不变灰、无红色；`prefers-reduced-motion` 下呼吸动画改文字提示。
- 家长提示卡（`.parent`）：孩子输了先陪十秒，不说"没关系啦"，平静后问"想再来一次，还是先休息？"；大人偶尔当孩子面真输并示范"好，再来一局"。
- 埋点 `eq_g17` 五时机；朗读全接；可重玩。

---

### G18 承诺小管家

在 `games/src/g18-promise-keeper/index.html` 开发"承诺小管家"，年龄 6-10 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,parent_a,handshake,note,clock,check,heart,star">`。
- `CONFIG.PROMISES`：8 张承诺场景卡（"我看好这集动画就写作业" / "我说好玩 10 分钟就停" / "我答应帮妈妈拿快递"…），字段：`promise` / `steps` 拆解 2-3 小步（如【看一半提醒自己 → 集结束立刻关 → 走到书桌坐下】）/ `remind` 2 张提醒策略卡（沙漏 / 贴纸表 / 小闹钟 / 请人提个醒）/ `blockers` 1 个"可能卡住的地方" / `fix` 补救三选【说出来原因 → 请人帮一把 → 换个时间再试】。
- 三步闭环流程：
  1. **拉钩台**：选承诺卡（`.card--tap`）→ 小步点选排序（错序 `SFX.play('gentle')` + `.hint` 引导重排）→ 拉钩动画（两枚 `.art-icon` 相碰 + `SFX.play('lamp')+buzz(HAP.ok)`）。
  2. **提醒站**：从 `remind` 选一张提醒策略，`UI.feedback({kind:'good', sub:'好办法！小管家会帮你记住'})`。
  3. **卡住了怎么办**：展示 `blockers` 情景 → 补救三选（`.opts`；任选均温和肯定，固定旁白"没做到不是坏孩子，说出来就是勇敢"）。
- **平等契约彩蛋**（最后 1 关反转视角）："大人也会说话不算话"情景（爸爸答应周末去公园，加班没去成），孩子替大人选补救动作，文案"承诺是全家人的约定"。
- 信用存折：`.card--art` 生成"我的承诺存折"，只存"拆好的小步 + 选的提醒办法 + 补救锦囊"，**不记录任何失败条目**；存 `localStorage['eq_g18']`。
- 结算：`UI.mountResult({title:'承诺小管家上岗！', sub:'说到做到很棒，没做到时勇敢补上也一样棒', gains:[{icon:'handshake',text:'拉钩约定'},{icon:'clock',text:'提醒办法'},{icon:'heart',text:'补救锦囊'}]})`。
- 硬要求：单次承诺拆解 ≤3 小步（对齐"每天承诺不超过 3 件"的发展心理学口径）；全文禁"失信/说话不算话"式指责词（用"还没做到"替代）；补救路径不出现"被批评/被取消特权"后果。
- 家长区提示：与 F2 家庭会议增强（情绪公约）配对——"可以把承诺存折贴到家庭公约旁边"；大人同步践行"五分钟响应原则"。
- 埋点 `eq_g18`。

---

### G19 坚持小火苗

在 `games/src/g19-grit-flame/index.html` 开发"坚持小火苗"，年龄 6-10 岁。**与 G2 分工：G2 管"失败那一刻的情绪"，本款管"长任务不放弃"。**

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,rocket,star,refresh,check,idea,heart">`。（母版 ICONS 无 `fire`，小火苗用 `rocket`/`star` 代绘，勿申报 `fire`）
- `CONFIG.QUESTS`：3 个大任务，各拆 5 小步（可视化进度阶梯 `.steps`）：
  1. 100 块拼图（边框 → 角落 → 同色堆 → 大面积 → 最后一块）
  2. 种一颗豆子（埋种子 → 浇水 → 发芽 → 长叶 → 开花）
  3. 学跳绳连续 5 个（一个 → 两个 → 三个带过 → 四个 → 五个）
  - 每步字段：`step` / `tired` 布尔（**固定在第 3 步**插入"想放弃时刻"）。
- **"想放弃时刻"机制**（核心）：第 3 步弹出小火苗变暗动画 + 自我对话三选（`.card--tap`）："我先歇 10 秒再回来" / "我只差一点点了" / "请大人帮我一步"；任选均推进——休息选项进入 10 秒休息页（`.big-count` 倒数），**回来进度不减**；求助选项文案"求助也是坚持的一种办法"。
- **小火苗能量条只升不降**：`.pill` 能量格逐步点亮，休息、求助、再试都加分。
- 交互映射：每步完成 `SFX.play('tap')+buzz(HAP.tap)`；大节点（第 5 步）`SFX.play('star')+buzz(HAP.star)`；结算展示"起点→终点"全程轨迹，**不做用时排名**。
- 结算：`UI.mountResult({title:'小火苗烧得旺旺的', sub:'一步一步来，就是坚持', gains:[{icon:'fire',text:'3 个大任务'},{icon:'heart',text:'休息和求助都算数'}]})`。
- 降级：任意步可跳过（跳过即"今天先到这里"，进度保留 `localStorage['eq_g19']`，下次继续——**中断不惩罚**）；`prefers-reduced-motion` 下小火苗动画改静态图标 + 文字。
- 家长提示卡：把"想放弃时刻"的三句话教给孩子在现实中使用；参照 Iskorka 口径"每天 10 分钟，成功就收工"。
- 埋点 `eq_g19`。

---

### G20 停一下好好说

在 `games/src/g20-stop-and-say/index.html` 开发"停一下好好说"，年龄 5-9 岁。

- 骨架：`<body data-brand="g" data-ui="v2" data-need="kid_a,parent_a,wait,talk,heart,check,question,breathe">`。
- `CONFIG.SCENES`：6 段哭闹高频场景（积木被碰倒了 / 想再玩一会被拒绝 / 弟弟拿了我的蜡笔 / 说的要求没被听见 / 排队被插队 / 累了但还要练琴），每条双分支：
  - `cryPath`：哭闹路线 2-3 步结局（"哭了好久，蜡笔还是没拿回来，自己也累了"）——**结局中性**，只呈现"没解决问题"，无批评旁白；
  - `sayPath`：说话路线三步【停一下（呼吸圆 3s + `SFX.play('breatheIn',{dur:3000})`）→ 说出感觉和想要什么（"我很着急，因为…"句式，**对齐 B1 我信息结构**）→ 选一个具体做法】。
- 对比选择流程：每场景先自由探索——孩子可先走哭闹路线看结局，**再**一键切换"换说话的路试试"（`.btn` + `ART.icon('refresh')`，`SFX.play('flip')`）；**两条路都走完才算过关**，切换行为本身发"勇气星"（`SFX.play('star')+buzz(HAP.star)`）。
- 三步收口（每场景固定）："停-命名-选择"卡：① `.bubble`"先停一下"（呼吸圆 3s）→ ② 从 4 个情绪词选感受（`.opts`，**不计分**）→ ③ 二选一行动卡（如"请弟弟还给我" / "请大人帮忙说"）。
- 结算：口诀卡 `.card--art`（"哭可以，哭完我们再试试"，`speak()` 可朗读）+ `UI.mountResult({title:'两条路都走过了', sub:'哭是心里的话，好好说出来的话更有用', gains:[{icon:'wait',text:'停一下'},{icon:'talk',text:'说出来'},{icon:'heart',text:'6 个新办法'}]})`。
- 硬要求：**哭闹路线绝不演成"被批评/大人黑脸"**，旁白口径统一"哭可以，哭完我们再试试"；情绪词选择不计分；哭闹路线结局文案也要能朗读（低龄独立使用）。
- 降级：批次时间紧时，"停-命名-选择"三步可先以 D3 场景卡增强形式上线，游戏本体随后（清单文档已注明此轻量路径）。
- 埋点 `eq_g20`。

---

## 五、批次与验收清单

| 批次 | 范围 | 完成标准 |
| --- | --- | --- |
| 第 0 批（前置） | `--brand-g` 三色阶 + `.g-g` + `check.mjs` 白名单 + `THUMBS g1…g20` 注册 + 大厅 G 组条目 | `sync --verify`、`check` 全绿 |
| 第 1 批（P0） | G1–G6 + G17 输得起训练营 + G18 承诺小管家（八款） | 八款三项校验全绿 + 320/390 冒烟 + 大厅卡片/导航正常 |
| 第 2 批（P1） | G7–G12 + G19 坚持小火苗 + G20 停一下好好说（八款） | 同上 |
| 第 3 批（P2） | G13–G16（四款） | 同上 |
| 全量回归 | 30+20=50 页 | `check` 50/50、`sync --verify` 0 不一致、进度表更新 |

**审校闸门**：G7（反欺凌）、G14（丧失适应）、G15（身体界限）必须先过心理专业审校再并入大厅分组导航（可先构建不上架）。**G17（输赢主题）建议额外做一轮家长视角走查**：确认输局三段流程无任何惩罚暗示、"再战/结束"按钮等权重。

**跨款一致性检查**（每批回归人工过一遍）：
1. 所有"不合适选项"无红色/打叉样式，反馈一律 `SFX.play('gentle')` + `UI.feedback({kind:'soft'})`；
2. 情绪词选择全部不计分；结算全部 `UI.mountResult` + 鼓励文案；
3. `data-need` 声明的插画与实际调用一致（`check.mjs` 图标覆盖项通过）；
4. 每款规则页有"为什么玩"一句话（家长价值传达）；
5. 题库顺序经 `UI.shuffle` 打乱，结算页均有重玩入口。
6. **G17 专项**：全文检索"你输了/失败者"字样为零；输局三段流程（停十秒→借句式卡→双出口）完整；Grit Meter 无任何下降分支；除 G17 外全站仍无输赢机制。

---

*本指南与《情商游戏课程清单与补充规划.md》联动维护；母版 API 如有升级（art-core/ui/sfx），先更新第三节速查表再开发。*
