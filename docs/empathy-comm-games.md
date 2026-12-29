# 沟通与体谅专题：B6~B8 游戏、共享组件与素材设计文档

> 目标：帮助孩子提升「沟通能力、不只站在自己角度考虑问题、换位思考、体谅身边人」。
> 归属：现有 B 分册「表达沟通」（`shelf: 'b'`），B 册由 5 款扩为 8 款，全站由 53 款扩为 **56 款**（9 分册不变）。
> 分支：`feat/empathy-comm-games`

---

## 1. 为什么放在 B 册，以及和现有游戏的边界

B 册原有 5 款解决的是「我怎么把感受说出来」：

| 已有游戏 | 解决什么 | 与 B6~B8 的区别 |
|---|---|---|
| B1 我信息广播站 | 「你总是→我感到/我希望」句式改写 | 只练说话句式，不处理「对方脑子里的信息和我不同」 |
| B2 情绪天气预报 | 表达自己的情绪状态 | 偏自我表达 |
| B3 绘本小剧场 / B4 五格漫画 | 故事里换角色体会 | 依赖虚构绘本角色，离真实亲子/同伴冲突稍远 |
| B5 声音情绪剧场 | 听语气辨情绪 | 训练听觉通道，不训练行为推断 |

C 册「换位思考」虽然已有 C1 换位眼镜、C3 三只耳朵、C5 心理理论故事接龙、C6 安慰实验室，但 C1/C5 偏「读故事写独白」，C3/C6 偏「倾听与安慰」。很多孩子真正的卡点在于：**冲突发生当下，默认别人跟自己知道的一样多、把自己脑补的恶意当事实，或者把换位思考误以为「要委屈自己、全都顺着别人」**。

因此 B6~B8 各自锁定一个清晰机制，不重复 C 册和 B1：

| 编号与名称 | 目录 | 治什么卡点 | 对标成熟方案 | 核心机制 |
|---|---|---|---|---|
| **B6 想法过桥工程师**（7 字） | `b6-brain-bridge` | 「他明明知道，还故意不理我」——默认别人都知道自己的想法 | Social Thinking® 2025 Thinkable **Brain Bridger** + Selman 角色采择理论（信息差） | 信息分拣进谁的脑瓜 → 拆「揣测炸弹」选事实问句 → 把我的想法送过桥（三行金句） |
| **B7 三双鞋走一走**（7 字） | `b7-three-shoes` | 只看自己委屈、把第一印象当全部真相；或把换位思考当成忍让 | Harvard Project Zero **Step In, Step Out, Step Back** 思维惯例 | 橘鞋 Step In 推测 → 蓝鞋 Step Out 选 2 个核实问题找真相 → 粉鞋 Step Back 回看视角变化并选双赢说法 |
| **B8 一句话两颗心**（6 字） | `b8-two-hearts` | 只顾自己说痛快，开口就是贴标签、下命令，不顾对方听到后的感受 | 马歇尔·卢森堡 **NVC 非暴力沟通**（观察/需要/请求 + 请求 vs 命令检验） | 小镊子挑 3 个刺词 → 替对方选需要卡 → 三格小话筒组装 → 「她可以说不吗」检验 |

---

## 2. 市面成熟方案对标与出处

### 2.1 Brain Bridger（搭桥者）— Social Thinking® 2025 Thinksheet Bundle
- 来源 URL：`https://uploads.brandlive.com/6706597c-e9cb-4872-83e4-60542d84794b/1754929439073/Final_TPT_Thinksheet_Bundle2025.pdf`
- 官方要点：
  1. 每个人脑子里装的信息不同，我知道的 ≠ 对方知道的；
  2. 第一座桥往往搭不通，因为信息没过去；
  3. 桥搭不通时，可以主动「要信息 / 补信息」，而不是直接判定对方是坏人；
  4. 把「自己的想法」清晰送到对方的「想法桥」上。
- 游戏化落地（B6）：
  - 第 1 幕「信息分拣台」：4 张「信息小货箱」分到「只有我知道 / 只有对方知道 / 大家都知道」。故意设置经典陷阱卡（如「我刚才在她背后喊了三声」——孩子以为喊过对方就知道，实际对方戴耳机没听见，答案仍是 `只有我知道`）。
  - 第 2 幕「拆揣测炸弹」：把「她不理我 = 她讨厌我、故意气我」标成揣测炸弹，3 选 1 挑「不带标签、只问事实」的问句，答对后桥墩亮起并弹出真相。
  - 第 3 幕「双向通桥」：3 选 1 挑既表达自己委屈、又给对方台阶和具体小办法的话，生成三行通桥金句卡。
- 辅证理论 Selman 社会角色采择（1973 原始论文）：`https://files.eric.ed.gov/fulltext/ED081486.pdf`
  - 6~8 岁处于「社会信息视角采择」阶段，正需要反复练「我刚才以为他知道，其实他不知道」；8~12 岁进入自我反思与第三方协调，B6 的分拣 + 双赢话术同时覆盖 6~12 岁。

### 2.2 Step In, Step Out, Step Back — Harvard Project Zero 官方思维惯例
- 来源 URL：`https://pz.harvard.edu/sites/default/files/2025-06/Step%20In%20-%20Step%20Out%20-%20Step%20Back_0.pdf`
- 官方三步核心含义：
  - **Step In（走进去）**：站在对方角度推测TA可能的感受、想法与处境——但承认这只是基于有限信息的推测；
  - **Step Out（走出来）**：退出来问「要真正了解TA，我还需要知道什么信息？」通过提问、观察、倾听去核实，警惕第一印象；
  - **Step Back（退回来）**：回看自己的视角与立场发生了什么变化，并思考双方如何共处。
- 游戏化落地（B7）：
  - 严格保留官方「Step In 是有限推测」的提示语（「这一步我们只是猜一猜，不一定全对哦，猜完记得去核实」）——避免市面上常见的「猜对对方心思就得分」反模式（那会误导孩子以为靠猜就够，不用真的沟通核实）。
  - 强制 **Step Out 走双鞋核实**：必须选满 2 个真实了解对方的行动（如「问一句你刚才是不是很想认封面上的字？」「观察她的表情和动作」），才揭晓真相，不可跳过核实直接猜结局。
  - **Step Back 反忍让设计**：要求选「既体谅她、也不委屈自己」的话术（例：「我刚才正看到关键一页，书被抽走时吓了一跳」「你是看到封面上小兔子好奇」「我们先一起把这页读完，再轮流看小兔子，好吗」）。孩子学会的是**双赢表达**，而不是「什么都让着弟弟妹妹/别人」。
  - 左栏「橘鞋—蓝鞋—粉鞋」三双鞋步进条实时点亮，直观映射三个认知步骤。

### 2.3 NVC 非暴力沟通 — Rosenberg 官方与欧盟/QUEST 教学指南
- Rosenberg NVC 官方第三章（观察与评价分离）：
  `https://nonviolentcommunication.com/wp-content/uploads/2024/12/nvc3-chapter3.pdf`
- 欧盟 NVC 培训课程（摄像机/麦克风观察法；豺狗语言）：
  `https://ec.europa.eu/programmes/erasmus-plus/project-result-content/898f8736-4068-4847-894f-fdfde9b35999/Course_in_English.pdf`
- QUEST NVC 教师指南（真感受 vs 伪装成感受的想法 `I feel ignored`）：
  `https://quest-eu.org/wp-content/uploads/2025/12/NVC-Guidelines.pdf`
- Every need deserves action 小学 NVC 练习（抽感受/需要卡共鸣）：
  `https://euges-cologne-projects.eu/.cm4all/uproc.php/0/EQUITY/Project%20Results/IO3/English/Group%203/Additional%20Material/Elementary%20School/Every%20need%20deserves%20action_IO3_EN.pdf?cdp=a&_=18873833658`
- GAZE AT 同理倾听练习：
  `https://euges-cologne-projects.eu/.cm4all/uproc.php/0/EQUITY/Project%20Results/IO3/English/Group%203/GAZE%20AT_different%20ways%20of%20communication_EN.pdf?cdp=a&_=18862e33730`
- 游戏化落地（B8）：
  1. **挑刺词**：8 个词块里挑出 3 个「贬低、贴标签、下死命令」的刺词（如「画这么难看！」「全都听我的」），事实词保留。点到非刺词给温和提示（「这是在说事情本身，不是刺哦」），不扣分不惩罚。
  2. **替她选需要卡**：挑完刺后问「她此刻最需要什么」，引导发现双方的需要相通（都想被尊重、被理解、把事做好，而不是谁赢谁输）。
  3. **三格小话筒组装**：分别选「① 事实镜头（摄像机拍到的）」「② 双方需要（我的 + 她的）」「③ 具体可商量的请求」的正确项，3 格全对即实时生成并展示三行话术卡。
  4. **请求还是命令的灵魂检验**：对方给出犹豫回答（如「我还想先把太阳光芒涂完，不想现在换……」），孩子 3 选回应。只有「允许对方暂时不同意 + 商量一个折中节奏」算通关；「情感要挟（我都好好说了你还不同意）」与「压抑讨好说反话（行行行都听你的）」都会给出具体反馈并留在原题重选。
  - 左栏「我的心 / 她的心」双心卡颜色随步骤变化：冷色戒备（`tone-cold`）→ 暖色放松（`tone-warm`）→ 两颗心贴在一起发光（`tone-close`）。

### 2.4 其他参考来源
- Social Thinking 官方产品目录（Superflex、We Thinkers!、Rock Brain）：
  `https://www.socialthinking.com/interactive-product-catalog`
- UCA Superflex 讲义（Rock Brain 钻牛角尖、Group Plan 团体计划）：
  `https://uca.edu/csd/files/2019/02/2019-Spring-Conference-handout-1.pdf`
- 《The Group Plan》社交语言词汇表（Kari Zweber Palmer）：
  `https://cdnsm5-ss2.sharpschool.com/UserFiles/Servers/Server_1037294/File/2024%20Loker%20Schoolwide%20Social%20Language.pdf`

---

## 3. 场景与题库一览（每款 3 个高代入日常场景）

### B6 想法过桥工程师
1. **妹妹没理我**：喊妹妹搭城堡三声没回应（耳机里放故事开到第三格）。信息卡：我心里委屈 / 耳机放什么 / 地毯上的积木 / 我在背后喊过三声（陷阱）。
2. **同桌拿走画笔**：准备画太阳的黄笔被同桌拿去画黑板报（老师放学前要太阳、只剩一支粗黄笔、以为我还没拧开笔帽）。
3. **爸爸改了约定**：期待去科技馆，爸爸临时改去商场修家电。真相：爸爸接临时通知家电只今天有空修，担心修好天晚才先去了商场。

### B7 三双鞋走一走
1. **妹妹抽走绘本**：正看最喜欢的绘本被妹妹一把抽走。第一印象「她就是故意抢我的东西」。核实后真相：妹妹刚学会认「兔」字，兴奋想认封面上的字，以为姐姐愿意跟她一起看。
2. **好朋友组队没喊我**：体育课自由组队，好朋友先被别人拉走了。核实后真相：对方以为你已经跟小明一组了（你们刚一起走过来），也不好意思中途丢下别人。
3. **奶奶总问饿不饿**：足球赛赢了想分享，奶奶只问冷不冷饿不饿。理解后：奶奶习惯用「吃饱穿暖」表达心疼与爱，拉她坐下讲进球时她听得眼睛发亮。

### B8 一句话两颗心
1. **小组画海报**：嫌同桌涂的大海颜色不一样、拿起橡皮说狠话 → 改成一起补大海边角、让同桌选太阳光蓝还是深蓝。
2. **请妈妈陪做手工**：妈妈刚下班洗碗，孩子说「你从来不陪我、立刻过来」 → 改成体谅妈妈累了、请她洗完这个盘子陪剪十分钟并约定闹钟。
3. **值日表漏了名**：同桌漏写自己名字，以为被排挤 → 只讲看到的空格子、体谅抄一整列容易看花、请对方补名并一起核对。

---

## 4. 共享组件层 EmpathyKit（不改母版 6 文件）

文件位置与 RuleKit 同构：
- 源码：`tools/src/empathy-kit.css`、`tools/src/empathy-kit.js`
- 同步脚本：`tools/sync-empathy-kit.mjs`（幂等内联进 B6/B7/B8 三个 `games/src` 页面的 `<!-- EMPATHY-KIT-CSS -->` 与 `<!-- EMPATHY-KIT-JS -->` 占位符）

### 4.1 跨游戏成长闭环：心语小树苗 + 暖心话夹
- **账户存储（localStorage）**：
  - `eq_heart_tree`：`{ total, realSaid }`，只加不减。每片叶子计入 `total`，每满 **12 片叶子开 1 朵花**（开花触发 `UI.confetti()` 与庆祝 toast）。
  - `eq_heart_phrases`：数组 `{ id, text, fromName, spoken, ts }`，按 `id` 去重更新，上限保留 50 条。
- **游戏内奖励与真实生活奖励区分**：
  - 游戏内完成练习 → `addLeaves(6)`，自动把当关练会的话术通过 `addPhrase` 存进话夹；
  - 打开「我的暖心话夹」（`UI.sheet` 弹层，带 `role="dialog" aria-modal="true"` 和关闭按钮 `#eqSheetX`）：
    - 每张卡有「读给我听」（TTS 朗读示范）；
    - 有「我对家人说过啦（+1叶）」按钮，孩子点它代表**真人对真人说过了**，`realSaid + 1` 并额外长 1 片叶子，卡片标记「已对家人说过啦」。
  - 设计意图：把「游戏里会选」迁移到「生活里真敢说」。卡片下方常驻家长小提示，建议家长今晚挑一张卡玩「一人说一句带刺的话、另一人换成暖心话」的角色互换小游戏。

### 4.2 共享 UI 构件
- `treeBarHTML()`：心语小树苗顶栏（叶子数、开花数、暖心话夹入口及条数）。
- `dualHeartsHTML({ meLabel, meText, youLabel, youText, tone })`：两颗心双栏状态卡（B8 核心视觉）。
- `phraseCardHTML(lines, title)`：三行金句话术卡（自带序号徽章与「读给我听」按钮）。
- 样式纪律：全部 `.ek-*` 自定义类、仅用 `var(--*)` 令牌、按钮 `min-height:48px`、hover 包在 `@media (hover:hover) and (pointer:fine)`、支持 `prefers-reduced-motion: reduce`。

---

## 5. 专属软陶素材（3 枚，透明底 WebP）

延续项目小猫糖果画册与软陶黏土质感，透明背景生成、裁 alpha 边界居中（8% 安全边距），导出 200×200 WebP（各约 6KB）与 512×512 PNG 预览：

| 素材 Key | 画面内容 | 用途 |
|---|---|---|
| `prop-brain-bridge` | 橙色与蓝白色两个脑袋之间架起蜂蜜黄拱桥，桥上放粉色爱心 | B6 主视觉与封面、真相卡小图标 |
| `prop-three-shoes` | 橘色、蓝色、粉色三双带纽扣的软陶小鞋子并排 | B7 封面主视觉 |
| `prop-heart-mic` | 粉白条纹小话筒、黄色手柄，顶端一枚粉色爱心 | B8 封面主视觉与结算贴纸 |

- 已同步写入：`tools/assets/`、`design/assets/`（`.webp`），更新两边 `manifest.json` 与 `tools/assets/dev-assets.js`。
- 体积保护：B6~B8 页面通过 `data-need` 按需内联（单页 273~286KB，远低于 420KB 预算）；大厅卡片 `art` 复用大厅已有的 `prop-bulb` / `prop-heart` / `prop-mic`，因此大厅产物控制在 **354.8KB**（≤360KB 硬上限）。

---

## 6. 工程接入与数据落盘

- 大厅 `games/src/index.html`：
  - B 册标题 `表达沟通`，副标题改为「把心里的话说清楚，把别人的心听进来」，新增 B6/B7/B8 卡片（名称 ≤10 字、无重名，`art` 字段齐全）；
  - 全站文案 `53` 更新为 `56`。
- 游戏结算与落盘（满足大厅「双 key」规则）：
  - 通关写 `localStorage.setItem('eq_b6' / 'eq_b7' / 'eq_b8', ...)`；
  - `UI.mountResult` 自动写 `eq_stars_b6-brain-bridge` / `eq_stars_b7-three-shoes` / `eq_stars_b8-two-hearts` = `'3'`（结算页不传 `mode:'tool'`，正常撒花与贴纸卡）；
  - 埋点：`window.__telemetry = { gameId: 'b6' / 'b7' / 'b8', version: 1, events: [] }`，含 `start / answer / feedback / end / exit` 五种事件。
- 每页标配：`UI.parentTip`（家长锦囊）、`UI.setNarrate`（听一听朗读引导，不自动播放）、左上退出按钮关闭图标。

---

## 7. 测试与质量门结果（全部通过）

| 检查项 | 结果 |
|---|---|
| `node tools/sync-empathy-kit.mjs` + `node tools/sync.mjs` | 57 页全部 v2 构建成功 |
| `node tools/sync.mjs --verify` | 往返校验不一致 **0** 页 |
| `node tools/check.mjs --quiet` | 57 个页面，19 条规则失败 **0** 项 |
| `node tools/check-hover.mjs` | 活跃样式表全部受 `(hover:hover)` 保护，exit 0 |
| `node tools/regress.mjs` | 原 51 项 + 新增 3 项 B6/B7/B8 E2E = **54 项全部通过** |
| `node tools/test-v3-lobby.mjs` | **10/10** 通过（含 56 项唯一清单、354.8KB 预算、四档视口） |
| `node tools/test-v3-benchmarks.mjs` | **10/10** 通过 |
| `node tools/test-v3-sensitive.mjs` | **45/45** 通过 |
| `node tools/test-v3-master.mjs` | **9/9** 通过 |
| `node tools/a11y.mjs` | 57 页未发现键盘不可达或焦点异常 |
| `node tools/truncate.mjs` | 57 页裁字 **0** 页 |
| `node tools/audit.mjs` | 57 页 × 320/390/820/1280 四档，无横向溢出、越界或运行时错误 |

新增回归用例（Playwright 真浏览器点击全流程）：
- **B6**：点完 4 张信息卡分拣 → 选事实问句 → 选双赢表达 → 验证话术已入话夹 → 领贴纸后打开话夹弹窗并检查 `aria-modal="true"` → 检查 `eq_b6`、三星落盘、零横向溢出、0 pageerror。
- **B7**：Step In 视角与感受 → Step Out 选 2 个核实问题点 `#askVerify`（断言 `state.verified === true`）→ Step Back 视角变化与双赢说法 → 检查 `eq_b7`、三星落盘、零横向溢出、0 pageerror。
- **B8**：挑 3 个刺词（索引 0/1/4）→ 选对方需要卡 → 三格话筒各选对 → 请求检验选对 → 断言两颗心处于 `tone-close` → 检查 `eq_b8`、三星落盘、零横向溢出、0 pageerror。

---

## 8. 边界说明与建议后续动作

1. **工程能力边界**：以上验证均在桌面 Chromium（Playwright）完成；iOS Safari、Android 厂商浏览器、真实触屏多指操作、TTS 真机音色与弱网表现仍需真机或人工试玩核验。
2. **专业边界**：本专题为社交情绪技能训练（非临床心理治疗）。若用于心理课程或机构采购，建议与 G 组一样纳入心理专业人员的语义审校环节；其中涉及原生家庭的冲突场景（如「奶奶只问饿不饿」）已在家长锦囊里提示「爱的表达方式不同」，避免引导孩子否定长辈的爱。
3. **Figma 同步**：当前三款已在代码与浏览器原型中完整落地；Figma 文件 `07 Games B · 表达沟通` 页面尚未补画 B6~B8 静态画板（用户偏好先确认原型效果再画或合并 main 时同步处理）。
