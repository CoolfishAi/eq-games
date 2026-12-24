# eq-games Figma Design System & 51-Page Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete, editable, theme-switchable **v2「糖果闯关」** design system and all **51 product pages (116 screens)** of `eq-games` into Figma file `6XuDCGualkYDfL95ktHplC` (`eg-games`).

**Architecture:** Extract real copy, component usage, brand mappings, 22 SVG icons, and 46 WebP assets from live codebase sources (`tools/src/`, `tools/assets/`, `games/src/`) into deterministic JSON in the conversation scratch directory. Construct the Figma file strictly bottom-up and sequentially across 13 pages: 5 Variable Collections + 12 Text Styles + 8 Effect Styles → 22 SVG Icon Components + 46 Uploaded WebP Asset Components → ~42 Master/Cross-Page Component Sets (with native `SlotNode`s and reset-safe `A–G` brand variants) → Lobby & Shared States (16 screens) → all 50 Games across 8 chapter pages (100 screens), persisting every created Figma ID in an on-disk state ledger for idempotency and verification.

**Tech Stack:** Figma MCP (`use_figma`, `upload_assets`, `get_screenshot`, `get_metadata`), Node.js (source extraction & upload scripts in scratch dir), live HTML/CSS/JS source (`tools/src/`, `games/src/`, `tools/assets/`).

**Spec:** [2026-12-24-figma-ui-system-design.md](file:///d:/CoolfishAi/eq-games/docs/superpowers/specs/2026-12-24-figma-ui-system-design.md)

---

## Global Constraints

- **Target file & session:** File Key `6XuDCGualkYDfL95ktHplC` (Design mode); reuse active `sessionId` (`fd5a6d93-ca05-4733-8669-d4be626f212a`) on every Figma MCP tool call.
- **Skill logging:** Every `use_figma` call passes `skillNames: "figma-use,figma-generate-library"` (for foundations/assets/components) or `"figma-use,figma-generate-library,figma-generate-design"` (for screen composition).
- **Zero repo source mutation:** Do not modify any files under `games/`, `tools/`, or `design/`. All temporary extraction/upload scripts and the state ledger live in `<artifactDir>/scratch/` (`C:/Users/C5/.gemini/antigravity/brain/3eefffb2-e1b5-44b1-a8fc-96c26b5fd308/scratch/`).
- **4-mode plan limit:** Figma account tier is `student` (max 4 modes/collection). Use 5 collections: `Primitives` (`Value`), `Theme / Color` (`Candy v2`), `Theme / Shape & Spacing` (`Candy v2`), `Theme / Typography` (`Candy v2`), `Layout / Viewport` (`Mobile 390`, `Desktop 1024+`).
- **Typography:** All text nodes and Text Styles use **`Noto Sans SC`** (`Regular` for CSS 400, `Bold` for 700/800, `Black` for 900); always `await figma.loadFontAsync(...)` before any text write; wrapping text uses `textAutoResize = "HEIGHT"` + explicit fixed width (`resize()` before `layoutSizing*`).
- **Variable discipline:** `Primitives` uses `scopes = []`; all semantic variables alias `Primitives` via `{ type: "VARIABLE_ALIAS", id }`, carry explicit non-`ALL_SCOPES` scopes, and set `WEB` code syntax `var(--*)` matching `tools/src/tokens-candy.css`.
- **Sequential & retry-safe `use_figma`:** Never parallelize mutating `use_figma` calls; switch pages (`await figma.setCurrentPageAsync(page)`) at most once per call; keep JSON payload < 100 KiB; return all created/mutated node IDs + counts/bounds and record them immediately in `state-ledger.json`.
- **Hard deliverable gate:** Zero flattened full-page screenshots (`design/screenshots/*.png` is visual reference only). Every screen is composed of editable text, native vectors, bound Variables/Styles, and real `INSTANCE`s of `02 Icons & Assets` and `03 Components`.
- **Confirmed scope (`1A, 2A`):** 13 pages, 116 screens total (16 Lobby/Shared + 100 Game frames: 8 play-first + 42 Cover+Play + 8 custom output/report cards for `a2, b2, b4, e1, f1, f2, f3, f4`). `b3/b4/b5` live in `06 Games · B` keeping their live runtime `data-brand` (`a`/`f`/`e`) with explicit drift audit notes.

## Review Focus

1. **Theme Mode propagation gap:** Adding a second mode to `Theme / Color` or `Theme / Shape & Spacing` fails to update hard-edge shadows, strokes, or brand-tinted widgets if any paint/stroke/effect is hardcoded instead of variable-bound → pinned in **Task 2**, **Task 6**, and **Task 14** (temporary mode-switch smoke test).
2. **Variant switch resets brand color:** Switching `OptionItem` or `ParentTip` variant snaps back to Group A pink on Chapters B–G → pinned in **Task 6** (dedicated `A–G` brand variants on all 7 `--brand` components, ≤14 variants each, bound to `brand/a..g/*`).
3. **CJK text clipping, zero-width collapse, or fallback to Inter:** Text nodes collapse to vertical threads or silently render in Inter → pinned in **Task 5–13** (automated return check asserting `fontFamily === "Noto Sans SC"` and `width > 0` on all created text nodes + screenshot inspection).
4. **Slot insertion failure or instance detachment:** Populating `Card`/`BottomSheet`/`GameTile` `SlotNode`s detaches the master or drops children → pinned in **Task 6** (slot instantiation self-test) and **Task 7–14** (`INSTANCE` audit verifying linked masters and 0 detached wrappers).
5. **Broken/stretched WebP assets or accidental full-screen raster:** Any of the 46 WebPs fails upload, stretches (`FILL` instead of `FIT`), or a screen contains a full-frame raster → pinned in **Task 4** (46/46 `imageHash` + `scaleMode: "FIT"` check) and **Task 14** (whole-file raster bounds audit ensuring no image fill ≥ 350×700).

---

## Scratch Artifacts & File Structure

All helper scripts and persistent state live under `SCRATCH = C:/Users/C5/.gemini/antigravity/brain/3eefffb2-e1b5-44b1-a8fc-96c26b5fd308/scratch/`:

- `SCRATCH/extract-source.mjs` — Reads `tools/src/tokens-candy.css`, `tools/src/ui.js`, `tools/assets/manifest.json`, `games/src/index.html`, and all 50 `games/src/<dir>/index.html`; emits validated JSON manifests.
- `SCRATCH/extracted-icons.json` — Exact 22 SVG strings (`24×24` viewBox + explicit `width="24" height="24"`).
- `SCRATCH/extracted-assets.json` — Exact 46 WebP metadata entries (`key`, `category`, `filePath`, `w`, `h`).
- `SCRATCH/extracted-games.json` — Structured data for all 50 games (`id`, `no`, `name`, `chapter`, `runtimeBrand`, `hasDrift`, `hasCover`, `hasCustomOutput`, `customOutputTitle`, `assetsUsed`, `coverData`, `playData`, `outputData`) + Lobby config.
- `SCRATCH/upload-webp.mjs` — POSTs local WebP bytes from `tools/assets/` to `upload_assets` single-use URLs with `Content-Type: image/webp` and validates HTTP 200 responses.
- `SCRATCH/state-ledger.json` — Persistent source of truth mapping every created Figma entity name → `{ id, key? }`, plus `completedTasks` and `qaScreenshots`.

---

### Task 1: Source Extraction Pipeline & State Ledger Initialization

**Files:**
- Create: `SCRATCH/extract-source.mjs`
- Create: `SCRATCH/extracted-icons.json`, `SCRATCH/extracted-assets.json`, `SCRATCH/extracted-games.json`, `SCRATCH/state-ledger.json`

**Interfaces:**
- Consumes: `tools/src/ui.js`, `tools/assets/manifest.json`, `games/src/index.html`, `games/src/*/index.html`
- Produces:
  - `SCRATCH/extracted-icons.json`: `Array<{ name: string, svg: string }>` (length = 22)
  - `SCRATCH/extracted-assets.json`: `Array<{ key: string, category: 'cat'|'pose'|'prop', file: string, absPath: string, w: number, h: number }>` (length = 46)
  - `SCRATCH/extracted-games.json`: `{ lobby: LobbySpec, games: GameSpec[50], stats: { totalGames: 50, playFirst: 8, coverAndPlay: 42, customOutputs: 8, totalGameFrames: 100 } }`
  - `SCRATCH/state-ledger.json`: initialized empty ledger with `fileKey`, `sessionId`, `pages`, `collections`, `modes`, `variables`, `textStyles`, `effectStyles`, `icons`, `assets`, `components`, `screens`, `completedTasks: []`.

- [ ] **Step 1: Write `SCRATCH/extract-source.mjs`**
  Parse `SYM` from `tools/src/ui.js` into 22 complete `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">` strings (replacing `currentColor` with `#2B3A4A`). Parse `tools/assets/manifest.json` into 46 entries verifying every file exists on disk. Parse `GAMES` and `MOODS` from `games/src/index.html` plus every `games/src/<dir>/index.html` to extract exact `<title>`, `data-brand`, `data-need`, cover lead/instructions/parentTip/CTA, play stage prompt/options/cards/controls/coach text, and custom output specs for `a2, b2, b4, e1, f1, f2, f3, f4`. Pin the 8 play-first IDs (`a1, a5, b1, b2, c2, c4, c5, c6`) and assert `totalGameFrames === 100`.
- [ ] **Step 2: Run extraction and verify exact manifest assertions**
  Run: `node "C:/Users/C5/.gemini/antigravity/brain/3eefffb2-e1b5-44b1-a8fc-96c26b5fd308/scratch/extract-source.mjs"`
  Expected: Exit code 0; stdout confirms `icons=22`, `assets=46` (12 cat + 6 pose + 28 prop, 0 missing files), `games=50`, `frames=100` (`A:11 B:10 C:8 D:10 E:9 F:12 G1:20 G2:20`), `drift=[b3:a, b4:f, b5:e]`, and every game has non-empty title, prompt, and UI elements.
- [ ] **Step 3: Initialize `SCRATCH/state-ledger.json`**
  Write initial ledger JSON with `fileKey: "6XuDCGualkYDfL95ktHplC"`, `sessionId: "fd5a6d93-ca05-4733-8669-d4be626f212a"`, and mark `"task-1-extract"` complete.

---

### Task 2: 13-Page Skeleton, 5 Variable Collections, 12 Text Styles & 8 Effect Styles

**Files:**
- Modify: `SCRATCH/state-ledger.json` (persist `pages`, `collections`, `modes`, `variables`, `textStyles`, `effectStyles`)

**Interfaces:**
- Consumes: `tools/src/tokens-candy.css` values from Spec §5.2
- Produces (in `state-ledger.json`):
  - `pages`: map of all 13 exact page names → `pageId`
  - `collections` & `modes`: IDs for `Primitives`, `Theme / Color`, `Theme / Shape & Spacing`, `Theme / Typography`, `Layout / Viewport`
  - `variables`: map of every variable name → `variableId`
  - `textStyles`: map of 12 style names → `styleId`
  - `effectStyles`: map of 8 style names → `styleId`

- [ ] **Step 1: Create the 13-page document structure**
  Run sequential `use_figma` (`skillNames: "figma-use,figma-generate-library"`): rename existing `Page 1` (`0:1`) to `00 Cover & Guide`, create pages 02–13 in exact Spec §5.1 order (`01 Foundations` through `12 Games · G2 社交成长 (11-20)`), idempotent by name. Return `{ pages }` and save to `state-ledger.json`.
- [ ] **Step 2: Create `Primitives` + `Theme / Color` Variable Collections**
  Run `use_figma`: create `Primitives` (mode `Value`, all ~62 raw color primitives from Spec §5.2 with `scopes = []`) and `Theme / Color` (mode `Candy v2`, all semantic surface/border/ink/btn/semantic + 28 `brand/a..g/*` + 4 default `brand/*` variables aliased via `VARIABLE_ALIAS` to `Primitives`, explicit scopes, and `WEB` `var(--*)` code syntax). Return collection/mode/variable IDs and save to `state-ledger.json`.
- [ ] **Step 3: Create `Theme / Shape & Spacing`, `Theme / Typography`, and `Layout / Viewport` Collections**
  Run `use_figma`: create `Theme / Shape & Spacing` (mode `Candy v2`: `sp/1..12`, `tap/min|comfort|gap`, `radius/xs..pill`, `stroke/default=2`, `edge/btn=5`, `edge/btn-pressed=2`, `edge/card=5`), `Theme / Typography` (mode `Candy v2`: `font/family="Noto Sans SC"`, `fs/display..num-xl`), and `Layout / Viewport` (modes `Mobile 390` & `Desktop 1024+`: `layout/wrap-max = 430 / 620`, `layout/gutter = 16`). Bind `WEB` code syntax and precise scopes. Return IDs and save to `state-ledger.json`.
- [ ] **Step 4: Create 12 Text Styles & 8 Effect Styles (with variable-bound hard edges)**
  Run `use_figma`: load `Noto Sans SC` (`Regular`, `Medium`, `Bold`, `Black`), create all 12 Text Styles (Spec §5.2B) and all 8 Effect Styles (Spec §5.2C: `Elevation/sh-1..3` + `HardEdge/Primary|Blue|Warm|Neutral|Pressed` with `setBoundVariableForEffect` binding `color` to `Theme / Color` and `offsetY` to `Theme / Shape & Spacing` `edge/*`). Save IDs to `state-ledger.json`.
- [ ] **Step 5: Verify Foundations integrity (Review Focus #1 check)**
  Run read-only `use_figma` audit asserting: 13 pages, 5 collections, 0 variables with `ALL_SCOPES`, 100% of `Primitives` have `scopes.length === 0`, 100% of `Theme / Color` values are `VARIABLE_ALIAS`, 12 Text Styles (`Noto Sans SC`), 8 Effect Styles (5 `HardEdge/*` have `boundVariables.color` and `boundVariables.offsetY`).

---

### Task 3: `00 Cover & Guide` and `01 Foundations` Visual Specimen Boards

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record cover/foundation frame IDs)

**Interfaces:**
- Consumes: `pages`, `variables`, `textStyles`, `effectStyles` from `state-ledger.json`
- Produces: Complete documented Cover (`00 Cover & Guide`) and 5 visual token specimen boards (`01 Foundations`)

- [ ] **Step 1: Build `00 Cover & Guide` page**
  Run `use_figma` switching once to `00 Cover & Guide`: create 1600×960 File Cover frame (`eq-games · 心情小乐园 UI Design System v2 糖果闯关`, showing 7 chapter brand chips, page stats `13 Pages · 51 Screens · 116 Frames`) + side-by-side Guide board containing: 13-page Table of Contents, 5 Core Design Principles, Typography Substitution note (`PingFang SC → Noto Sans SC`), **`b3/b4/b5` Brand Drift Audit Card** (`b3=a / b4=f / b5=e` vs Lobby Chapter B), and Theme-Mode Switching How-To (adding a 2nd mode on `Theme / Color`, `Theme / Shape & Spacing`, `Theme / Typography`). All fills/text/radii/shadows bound to Variables & Styles.
- [ ] **Step 2: Build `01 Foundations` 5 Specimen Boards**
  Run `use_figma` switching once to `01 Foundations`: build 5 Auto Layout specimen boards placed cleanly left-to-right:
  1. `01 Colors` (Neutral/Ink swatches, Candy 7-color face/deep/tint matrix, Semantic colors, A–G Brand Group 4-swatch rows — every swatch fill bound to its semantic variable + hex & `var(--*)` label).
  2. `02 Typography` (all 12 Text Styles rendered with real Chinese sample text, size/weight/line-height specs).
  3. `03 Spacing & Touch Targets` (`sp/1..12` visual bars, `tap/min 48px` & `tap/comfort 56px` boxes, `layout/wrap-max` 430 vs 620 spec).
  4. `04 Radii, Strokes & Shadows` (`radius/xs..pill` cards, `stroke/default 2px`, all 8 Effect Styles applied to live cards).
  5. `05 Motion Reference` (`dur-1..4`, 5 cubic-bezier easings, 8 keyframes table + `prefers-reduced-motion` rule).
- [ ] **Step 3: Visual QA screenshots of `00 Cover & Guide` & `01 Foundations`**
  Call `get_screenshot` on the cover/guide frames and Foundations boards; inspect for text clipping, overlap, contrast, and clean alignment. Apply targeted fix if any defect appears.

---

### Task 4: `02 Icons & Assets` — 22 SVG Icon Components & 46 Uploaded WebP Asset Components

**Files:**
- Create: `SCRATCH/upload-webp.mjs`
- Modify: `SCRATCH/state-ledger.json` (persist `icons[22]` and `assets[46]` component IDs)

**Interfaces:**
- Consumes: `SCRATCH/extracted-icons.json`, `SCRATCH/extracted-assets.json`, `pages["02 Icons & Assets"]`, `variables["ink/primary"]`
- Produces:
  - `state-ledger.json -> icons`: 22 `Icon/<name>` component IDs (`24×24`, editable vector paths)
  - `state-ledger.json -> assets`: 46 `Asset/Cat/<emo>` (12), `Asset/Pose/<pose>` (6), `Asset/Prop/<prop>` (28) component IDs (`scaleMode: "FIT"`, real uploaded WebP fills)

- [ ] **Step 1: Import all 22 SVG icons as editable `COMPONENT`s on `02 Icons & Assets`**
  Run `use_figma` switching once to `02 Icons & Assets`: build section frame `Icons (22 · 24×24 SVG)`, loop over the 22 extracted SVG strings, call `figma.createNodeFromSvg(svg)`, convert/wrap each into a `24×24` `COMPONENT` named `Icon/<name>` (with `description: "UI.icon('<name>') · 24×24 SVG sprite"`), bind vector fills/strokes to `ink/primary` variable, arrange in a tidy 6-column grid with labels outside the component bounds. Return all 22 IDs and save to `state-ledger.json`.
- [ ] **Step 2: Create 46 placeholder target `COMPONENT` frames for WebP assets**
  Run `use_figma` switching once to `02 Icons & Assets`: create 3 neatly spaced section frames (`Cat Expressions · 12 (240×240)`, `Cat Poses · 6 (480×480)`, `Props · 28 (200×200)`). Inside each, create exact-sized `COMPONENT` frames (`120×120` display box for `Asset/Cat/*` and `Asset/Prop/*`, `160×160` display box for `Asset/Pose/*`, `clipsContent = false`, `fills = []`, deterministic name + `description` with manifest key & dimensions) arranged in tidy labeled grids. Return the ordered array of 46 component `nodeIds` matching `extracted-assets.json` order.
- [ ] **Step 3: Upload all 46 WebP files directly into the 46 target `COMPONENT` nodes**
  Call `upload_assets` once (`fileKey`, `sessionId`, `currentPageId: pages["02 Icons & Assets"]`, `count: 46`, `nodeIds: [46 component IDs]`, `scaleMode: "FIT"` — within the 60-asset single-call limit!). Write and run `SCRATCH/upload-webp.mjs` to POST all 46 local `.webp` files from `tools/assets/` to their returned upload URLs with `Content-Type: image/webp` and assert 46/46 HTTP 2xx responses.
- [ ] **Step 4: Structural + Visual QA of `02 Icons & Assets` (Review Focus #5 check)**
  Run read-only `use_figma` on `02 Icons & Assets` verifying: 22/22 `Icon/*` components contain vector paths (`VECTOR`/`ELLIPSE`), 46/46 `Asset/*` components have a non-empty `IMAGE` fill with `imageHash` and `scaleMode === "FIT"`. Save all 68 IDs to `state-ledger.json`. Take `get_screenshot` of the Icons & Assets sections to confirm crisp rendering and zero blank/distorted tiles.

---

### Task 5: `03 Components` — Part A Core Interactive, Navigation, Chapter & Game Components (Groups 01–06)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (persist component & component-set IDs + property keys)

**Interfaces:**
- Consumes: `pages["03 Components"]`, `variables`, `textStyles`, `effectStyles`, `icons`, `assets` from `state-ledger.json`
- Produces (on `03 Components`, Part A Groups 01–06):
  - `Button` (12 variants: `Variant=Primary|Blue|Ghost|Warm × State=Default|Pressed|Disabled`; props: `Label` TEXT, `HasIcon` BOOLEAN, `Icon` INSTANCE_SWAP)
  - `SpeakButton`, `BackButton`, `CloseButton`
  - `Topbar`, `HudPill` (`Type=Flame|Coin|Char`), `IconButton` (`Icon` INSTANCE_SWAP), `HudBar`, `TabBar` (`Active=Map|Achievements|Parent`)
  - `AvatarBadge` (`Size=78|60|52`), `ProgressBar` (`Variant=Chapter|Play|Mini`), `ChapterCard` (`Group=A..G`, 7v), `MapNode` (`State=Done|Now|Default|Lock`, 4v), `MapBubble` (`Variant=Floating|Flat`, 2v)
  - `PlayHead` (`HasHearts=True|False`, 2v), `AskHeader` (`HasSpeak=True|False`, 2v), `GameTile` (`State=Default|Selected|Correct|Wrong`, 4v + native `SLOT`), `CoachCat`

- [ ] **Step 1: Build Groups 01–02 (Buttons & Chrome) on `03 Components`**
  Run `use_figma` switching once to `03 Components`: create section containers with clear headers (`Part A · 01–02 Navigation & Buttons`), construct `Button` (12-variant set with grid layout, `HardEdge/*` styles, `stroke/default`, `radius/md`, `UI/Button 18 Black`), `SpeakButton`, `BackButton`, `CloseButton`, `Topbar`, `IconButton`. Add `component.description` mapping exact CSS classes. Return all IDs + component property keys and save to `state-ledger.json`.
- [ ] **Step 2: Build Groups 03–05 (HUD, TabBar, ChapterCard, Map) on `03 Components`**
  Run `use_figma` switching once to `03 Components`: construct `HudPill` (3v), `HudBar`, `TabBar` (3v), `AvatarBadge` (3v using `Asset/Cat/happy`), `ProgressBar` (3v), `ChapterCard` (7v `Group=A..G`, bound to `brand/a..g/*`, nesting `ProgressBar` & `AvatarBadge`), `MapNode` (4v `Done|Now|Default|Lock` with `.lb` & `.nm` labels), `MapBubble` (2v `Floating|Flat`). Arrange every variant set in non-overlapping grids and resize cleanly. Return IDs and save to `state-ledger.json`.
- [ ] **Step 3: Build Group 06 (Game Core) on `03 Components`**
  Run `use_figma` switching once to `03 Components`: construct `PlayHead` (2v nesting `CloseButton`, `ProgressBar`, `Icon/heart` ×3), `AskHeader` (2v nesting `SpeakButton`), `GameTile` (4v `Default|Selected|Correct|Wrong` with native `createSlot()` named `"Content"`), and `CoachCat` (nesting `Asset/Pose/stand` + speech bubble `.cb`). Return IDs + slot names and save to `state-ledger.json`.

---

### Task 6: `03 Components` — Part A Feedback/Result/Forms (Groups 07–12) & Part B Cross-Page Patterns + Full Library QA

**Files:**
- Modify: `SCRATCH/state-ledger.json` (complete `components` dictionary)

**Interfaces:**
- Consumes: `pages["03 Components"]`, foundations, icons, assets, and Task 5 components from `state-ledger.json`
- Produces (on `03 Components`, completing all ~42 components):
  - Groups 07–09: `FeedbackBar` (`Tone=Good|Soft`), `SheetGoal` (`Group=A..G`, 7v), `BottomSheet` (with native `SLOT` `"Body"` + optional `Button`), `Toast` (`Tone=Default|Ok|Gentle`), `StarRating` (`Stars=1|2|3`), `ScorePill`, `ResultView` (`Stars=3|2|1 × HasSpeak=False|True`, 6v)
  - Groups 10–12: `Card` (`Variant=Default|Art` + native `SLOT` `"Body"`), `OptionItem` (`State=Default|Selected-A..G|Correct|Wrong|Dimmed`, 11v), `Chip` (`State=Default|Selected`), `TextInput` (`State=Default|Focused`), `CheckboxRow` (`Checked=False|True`), `Tag` (`Tone=Neutral|Brand-A..G`, 8v), `ParentTip` (`Group=A..G`, 7v), `FeedbackBlock` (`Group=A..G`, 7v), `StepIndicator` (`Variant=Steps|Dots`), `ArtSlot` (`Size=72|132 × Group=A..G`, 14v), `EmptyState`
  - Part B (Cross-Page Patterns): `MoodBar` (`State=Unchecked|Checked`), `AchStatCard`, `AchBadgeCard` (`State=On|Off`), `SettingRow` (`Type=ToggleOn|ToggleOff|Danger`), `CoverLead`, `StageBar`, `BottomActBar`

- [ ] **Step 1: Build Groups 07–09 (Feedback, Sheet, Toast, Result)**
  Run `use_figma` on `03 Components`: construct `FeedbackBar` (2v), `SheetGoal` (7v `Group=A..G`), `BottomSheet` (using `createSlot()` for `"Body"`, `CloseButton`, `Button`), `Toast` (3v), `StarRating` (3v), `ScorePill`, `ResultView` (6v nesting `Asset/Pose/cheer`, `StarRating`, `SpeakButton`, `ScorePill`, `Button` ×2). Return IDs and save to `state-ledger.json`.
- [ ] **Step 2: Build Groups 10–12 (Forms, Options, Brand-Tinted Content)**
  Run `use_figma` on `03 Components`: construct `Card` (2v with `createSlot()` `"Body"`), `OptionItem` (11v `Default|Selected-A..G|Correct|Wrong|Dimmed`, bound to `brand/a..g/*`), `Chip` (2v), `TextInput` (2v), `CheckboxRow` (2v), `Tag` (8v `Neutral|Brand-A..G`), `ParentTip` (7v `Group=A..G`), `FeedbackBlock` (7v `Group=A..G`), `StepIndicator` (2v), `ArtSlot` (14v `Size=72|132 × Group=A..G`), `EmptyState`. Return IDs and save to `state-ledger.json`.
- [ ] **Step 3: Build Part B Cross-Page Patterns (Lobby & G1–G20 Chrome)**
  Run `use_figma` on `03 Components`: construct `MoodBar` (2v), `AchStatCard`, `AchBadgeCard` (2v), `SettingRow` (3v `ToggleOn|ToggleOff|Danger`), `CoverLead` (G-series cover top header), `StageBar` (progress dots + step label), `BottomActBar` (sticky action bar container nesting `Button`). Return IDs and save to `state-ledger.json`.
- [ ] **Step 4: Structural, Slot & Visual QA of `03 Components` (Review Focus #2, #3, #4 checks)**
  Run read-only `use_figma` audit on `03 Components` verifying: all ~42 component sets/components exist, max variant count per set ≤ 14, all `Noto Sans SC` text nodes have `width > 0`, `Card`/`BottomSheet`/`GameTile` expose valid `SLOT` nodes (plus brief create-and-delete smoke test instantiating `Card` and appending a child into its `SLOT` to confirm zero errors). Take `get_screenshot` across Part A & Part B sections; fix any overlapping variants or clipped text before proceeding.

---

### Task 7: `04 Lobby & Shared States` (16 Complete Editable Screens)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record all 16 screen frame IDs)

**Interfaces:**
- Consumes: `pages["04 Lobby & Shared States"]`, `extracted-games.json -> lobby`, all master components & assets from `state-ledger.json`
- Produces: 16 complete screens organized into 3 clean rows:
  - Row 1 — Lobby Mobile (`390×844` or auto-height): `01 Map (Default)`, `02 Map (Mood Checked)`, `03 Mood Check-in Sheet`, `04 Stage Preview Sheet`, `05 Achievements`, `06 Parent Guide`, `07 Settings`
  - Row 2 — Lobby Desktop (`1280×900`, `Layout / Viewport = Desktop 1024+` with centered `620px` container + radial glow): `08 Lobby Desktop (1024px+)`
  - Row 3 — Shared Game States: `09 Feedback Good`, `10 Feedback Soft`, `11 Result 3-Star`, `12 Result 2-Star`, `13 Result 1-Star`, `14 Result With Speak`, `15 Toast States`, `16 Landscape Guard (844×390)`

- [ ] **Step 1: Build Lobby Mobile Screens 01–04 (Map & Sheets)**
  Run `use_figma` (`skillNames: "figma-use,figma-generate-library,figma-generate-design"`) switching once to `04 Lobby & Shared States`: compose screens `01`–`04` entirely from instances of `HudBar`, `MoodBar`, `Chip`, `ChapterCard`, `MapNode` (with SVG dashed winding road path), `MapBubble`, `Button`, `TabBar`, `BottomSheet` (populating `SLOT` with 4 mood `OptionItem`s on `03`, and `SheetGoal` + `ParentTip` + `Button` on `04`). Return IDs & bounds; save to `state-ledger.json`.
- [ ] **Step 2: Build Lobby Mobile Screens 05–07 & Desktop Screen 08**
  Run `use_figma` on `04 Lobby & Shared States`: compose `05 Achievements` (`HudBar`, 3× `AchStatCard`, 7× `AchBadgeCard`, tip card, `TabBar=Achievements`), `06 Parent Guide` (`HudBar`, top-chapter `ChapterCard`, 2× `ParentTip`, privacy lockline, `TabBar=Parent`), `07 Settings` (`Topbar`, 3× `SettingRow`), and `08 Lobby Desktop (1280×900)` binding `Layout / Viewport` mode `Desktop 1024+` on the 620px inner container. Return IDs; save to `state-ledger.json`.
- [ ] **Step 3: Build Shared Game States 09–16**
  Run `use_figma` on `04 Lobby & Shared States`: compose `09 Feedback Good`, `10 Feedback Soft` (over live game background), `11`–`14` Result screens (`ResultView` 3/2/1-Star & With-Speak), `15 Toast States` (`Default`/`Ok`/`Gentle`), and `16 Landscape Guard` (`844×390` matching CSS media query text "请把手机竖过来"). Return IDs; save to `state-ledger.json`.
- [ ] **Step 4: Structural + Visual QA of `04 Lobby & Shared States`**
  Verify instance coverage, `Noto Sans SC`, and `width > 0` via returned evidence; take `get_screenshot` of the 3 rows and compare visually against `design/screenshots/lobby.png` and `design/kit/kit-*.png`; fix any layout/spacing defect before moving to game chapters.

---

### Task 8: `05 Games · A 认识情绪` (6 Games · 11 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record Group A frame IDs)

**Interfaces:**
- Consumes: `pages["05 Games · A 认识情绪"]`, `extracted-games.json` (`a1`–`a6`), all components & assets from `state-ledger.json`
- Produces: 6 neatly labeled game rows (`390×844` screens, `brand/a/*` pink):
  - `a1-emotion-match`: Play (1 frame: `PlayHead`, `AskHeader`, 2×4 `GameTile` grid mixing `Asset/Cat/*` & emotion word tiles)
  - `a2-emotion-words`: Cover + Play + Output (`情绪词图鉴` collected word cards) (3 frames)
  - `a3-mood-quadrant`: Cover + Play (editable vector 2D Pleasantness×Energy 4-quadrant coordinate board with `Asset/Cat/*` markers) (2 frames)
  - `a4-body-signals`: Cover + Play (body signal hotspot diagram + `CoachCat`) (2 frames)
  - `a5-situation-guess`: Play (1 frame: scenario card + `OptionItem` list + `SpeakButton`)
  - `a6-emotion-mirror`: Cover + Play (mirror frame + expression card + `Asset/Cat/*` prompt) (2 frames)

- [ ] **Step 1: Build `a1`, `a2` (incl. Output), and `a3` (6 frames)**
  Run `use_figma` on `05 Games · A 认识情绪` using exact copy & assets from `extracted-games.json`, instantiating master components & `Asset/*` components with Group A brand variants. Save IDs to `state-ledger.json`.
- [ ] **Step 2: Build `a4`, `a5`, and `a6` (5 frames)**
  Run `use_figma` on `05 Games · A 认识情绪` completing rows 4–6. Save IDs to `state-ledger.json`.
- [ ] **Step 3: Visual & Structural QA of `05 Games · A`**
  Verify frame count = 11, all fonts `Noto Sans SC`, zero clipped text; call `get_screenshot` on `05 Games · A` and cross-check against `design/screenshots/a*.png`; apply targeted fix if needed.

---

### Task 9: `06 Games · B 表达沟通` (5 Games · 10 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record Group B frame IDs)

**Interfaces:**
- Consumes: `pages["06 Games · B 表达沟通"]`, `extracted-games.json` (`b1`–`b5`), all components & assets
- Produces: Top drift-audit notice banner (`b3=a / b4=f / b5=e` per confirmed 2A) + 5 game rows (10 frames):
  - `b1-i-message`: Play (sentence-builder slots + draggable word `Chip`s, brand B) (1 frame)
  - `b2-emotion-weather`: Play (weather `prop-sun/rain/bolt/cloud/rainbow/wind` selector) + Output (`7天家庭情绪周报` 7-day grid card, brand B) (2 frames)
  - `b3-story-theater`: Cover + Play (role-play script bubbles + role switcher, faithful `data-brand="a"`) (2 frames)
  - `b4-five-panel-comic`: Cover + Play (5-panel storyboard slots + drawing canvas box) + Output (`五格情绪漫画长图预览`, faithful `data-brand="f"`) (3 frames)
  - `b5-voice-theater`: Cover + Play (tone/voice cards + `SpeakButton` audition board, faithful `data-brand="e"`) (2 frames)

- [ ] **Step 1: Build drift banner + `b1`, `b2` (incl. Output), and `b3` (5 frames)**
  Run `use_figma` on `06 Games · B 表达沟通`. Save IDs to `state-ledger.json`.
- [ ] **Step 2: Build `b4` (incl. Output) and `b5` (5 frames)**
  Run `use_figma` on `06 Games · B 表达沟通`. Save IDs to `state-ledger.json`.
- [ ] **Step 3: Visual & Structural QA of `06 Games · B`**
  Verify frame count = 10 + drift banner; inspect `get_screenshot` against `design/screenshots/b*.png`; fix any visual issues.

---

### Task 10: `07 Games · C 换位思考` (6 Games · 8 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record Group C frame IDs)

**Interfaces:**
- Consumes: `pages["07 Games · C 换位思考"]`, `extracted-games.json` (`c1`–`c6`), all components & assets (`brand/c/*` teal)
- Produces: 6 game rows (8 frames):
  - `c1-perspective`: Cover + Play (dual-perspective conflict card + two inner-monologue `TextInput`s) (2 frames)
  - `c2-face-detective`: Play (`Asset/Cat/*` close-up + clue `OptionItem`s + `SpeakButton`) (1 frame)
  - `c3-active-listening`: Cover + Play (3-ear step flow: repeat → feeling → response) (2 frames)
  - `c4-kindness-box`: Play (`Asset/Prop/gift` blind box + weekly kindness tracker) (1 frame)
  - `c5-tom-story`: Play (story bubble + `OptionItem`s + `CoachCat`) (1 frame)
  - `c6-comfort-lab`: Play (friend distress bubble + comforting response `OptionItem`s + `CoachCat`) (1 frame)

- [ ] **Step 1: Build `c1`, `c2`, `c3` (5 frames) and `c4`, `c5`, `c6` (3 frames)**
  Run 2 sequential `use_figma` batches on `07 Games · C 换位思考`. Save IDs to `state-ledger.json`.
- [ ] **Step 2: Visual & Structural QA of `07 Games · C`**
  Verify frame count = 8; inspect `get_screenshot` against `design/screenshots/c*.png`; fix any defects.

---

### Task 11: `08 Games · D 调节冷静` (5 Games · 10 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record Group D frame IDs)

**Interfaces:**
- Consumes: `pages["08 Games · D 调节冷静"]`, `extracted-games.json` (`d1`–`d5`), all components & assets (`brand/d/*` blue)
- Produces: 5 game rows (10 frames):
  - `d1-turtle-technique`: Cover + Play (4-step turtle technique cards + `Asset/Prop/shell`) (2 frames)
  - `d2-breathing-bottle`: Cover + Play (editable vector glitter breathing bottle + inhale/exhale phase ring + pace `Chip`s) (2 frames)
  - `d3-emotion-extinguisher`: Cover + Play (`Asset/Prop/extinguisher` + anger scenario + cooling strategy cards) (2 frames)
  - `d4-reframe`: Cover + Play (original thought card → reframed thought `OptionItem` / `TextInput`) (2 frames)
  - `d5-emotion-thermometer`: Cover + Play (editable 1–10 color-graded vector thermometer + `Asset/Prop/thermometer` + cooling tip + `CoachCat`) (2 frames)

- [ ] **Step 1: Build `d1`–`d3` (6 frames) and `d4`–`d5` (4 frames)**
  Run 2 sequential `use_figma` batches on `08 Games · D 调节冷静`. Save IDs to `state-ledger.json`.
- [ ] **Step 2: Visual & Structural QA of `08 Games · D`**
  Verify frame count = 10; inspect `get_screenshot` against `design/screenshots/d*.png`; fix any defects.

---

### Task 12: `09 Games · E 冲突合作` (9 Frames) & `10 Games · F 家里一起练` (12 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record Group E & Group F frame IDs)

**Interfaces:**
- Consumes: `pages["09 Games · E 冲突合作"]`, `pages["10 Games · F 家里一起练"]`, `extracted-games.json` (`e1`–`e4`, `f1`–`f4`)
- Produces:
  - Group E (`brand/e/*` purple, 9 frames): `e1-peace-table` (Cover + Play 5-step board + Output `和平协议卡`), `e2-win-win-lab` (Cover + Play), `e3-apology-steps` (Cover + Play 4-step apology card builder), `e4-tower-challenge` (Cover + Play editable balance-beam & stacked blocks tower widget)
  - Group F (`brand/f/*` orange, 12 frames): `f1-gratitude-jar` (Cover + Play note composer & `Asset/Prop/jar` + Output `感恩相册卡`), `f2-family-meeting` (Cover + Play 15-min agenda timer + Output `家庭会议纪要卡`), `f3-grandparent-memory` (Cover + Play 9-card interview deck + Output `长辈记忆相册卡`), `f4-chores-quest` (Cover + Play chore claim board + Output `家务感谢周报`)

- [ ] **Step 1: Build `09 Games · E 冲突合作` in 2 sequential batches (`e1`–`e2` = 5 frames; `e3`–`e4` = 4 frames)**
  Run `use_figma` switching once to `09 Games · E` per call. Save IDs to `state-ledger.json`.
- [ ] **Step 2: Visual & Structural QA of `09 Games · E`**
  Verify 9 frames; inspect `get_screenshot` against `design/screenshots/e*.png`; fix any defects.
- [ ] **Step 3: Build `10 Games · F 家里一起练` in 2 sequential batches (`f1`–`f2` = 6 frames; `f3`–`f4` = 6 frames)**
  Run `use_figma` switching once to `10 Games · F` per call. Save IDs to `state-ledger.json`.
- [ ] **Step 4: Visual & Structural QA of `10 Games · F`**
  Verify 12 frames (including all 4 custom report/album outputs); inspect `get_screenshot` against `design/screenshots/f*.png`; fix any defects.

---

### Task 13: `11 Games · G1 (1-10)` (20 Frames) & `12 Games · G2 (11-20)` (20 Frames)

**Files:**
- Modify: `SCRATCH/state-ledger.json` (record all 40 Group G frame IDs)

**Interfaces:**
- Consumes: `pages["11 Games · G1 社交成长 (1-10)"]`, `pages["12 Games · G2 社交成长 (11-20)"]`, `extracted-games.json` (`g1`–`g20`), Part B `CoverLead`/`StageBar`/`BottomActBar` + Part A components (`brand/g/*` emerald green)
- Produces:
  - `11 Games · G1`: `g1`–`g10` Cover + Play (20 frames, preserving `g7` calm-cat safety baseline & `g7` trigger-skip cover note)
  - `12 Games · G2`: `g11`–`g20` Cover + Play (20 frames, preserving `g14` bereavement/adult-guidance & `g15` body-safety non-autoplay/adult-intervention notes)

- [ ] **Step 1: Build `11 Games · G1` (`g1`–`g10`, 20 frames) in 4 sequential batches (2–3 games per call)**
  Batch 1: `g1`–`g3` (6f); Batch 2: `g4`–`g6` (6f); Batch 3: `g7`–`g8` (4f); Batch 4: `g9`–`g10` (4f). Each call switches once to `11 Games · G1`, composes each Cover with `CoverLead` + `Card`/`MapBubble(Flat)` + `ParentTip(G)` + `BottomActBar`, and each Play with `PlayHead`/`StageBar` + scenario `Card` + `OptionItem`s + `CoachCat` + `BottomActBar`, using exact copy & assets from `extracted-games.json`. Save IDs after each batch.
- [ ] **Step 2: Visual & Structural QA of `11 Games · G1`**
  Verify 20 frames; inspect `get_screenshot` across G1 rows; fix any defects.
- [ ] **Step 3: Build `12 Games · G2` (`g11`–`g20`, 20 frames) in 4 sequential batches (2–3 games per call)**
  Batch 1: `g11`–`g13` (6f); Batch 2: `g14`–`g16` (6f); Batch 3: `g17`–`g18` (4f); Batch 4: `g19`–`g20` (4f). Save IDs after each batch.
- [ ] **Step 4: Visual & Structural QA of `12 Games · G2`**
  Verify 20 frames; inspect `get_screenshot` across G2 rows; fix any defects.

---

### Task 14: Whole-File Audit, Theme-Switch Propagation Proof & Final Report

**Files:**
- Read: `SCRATCH/state-ledger.json`

**Interfaces:**
- Consumes: All 13 Figma pages & `state-ledger.json`
- Produces: Audited, defect-free Figma file `6XuDCGualkYDfL95ktHplC` + verified final completion report

- [ ] **Step 1: Run read-only whole-file inventory & editability audit (Review Focus #3, #4, #5)**
  Fan out read-only page audits across the 13 pages (one page per script) verifying:
  - Total pages = 13, 0 leftover temporary/shimmer/test nodes (`placeholder === false` everywhere)
  - Total Variables across 5 collections, 12 Text Styles, 8 Effect Styles, 22 Icon Components, 46 Asset Components, ~42 UI Component Sets/Components
  - Total Screen Frames = 116 (16 Lobby/Shared + 100 Game frames covering all 50 games)
  - Every `TEXT` node uses `Noto Sans SC` and has `width > 0`
  - Every `IMAGE`-filled node is an uploaded discrete asset (`max(w, h) < 350`) — **0 full-screen flattened rasters**
  - High `INSTANCE` density across all 116 screens (every Button, OptionItem, Card, ChapterCard, MapNode, CoachCat, Topbar, PlayHead, TabBar, Icon, Asset is a linked `INSTANCE`).
- [ ] **Step 2: Theme-Mode Propagation Smoke Test (Review Focus #1)**
  Run a targeted `use_figma` test on `Theme / Color` + `Theme / Shape & Spacing`: temporarily add a 2nd mode (`SmokeTest v3`) changing `bg/a` to `#FFFBF4`, `btn/primary` to `#5B9F6E`, `radius/md` to `16`, `edge/btn` to `3`, apply it to one test screen copy (or inspect resolved values), verify `getBoundVariables` / resolved visual values update automatically, then **remove the temporary mode and restore the file cleanly to pure `Candy v2`** (0 stray modes or nodes left behind).
- [ ] **Step 3: Verify git working tree cleanliness & deliver final summary**
  Run `git status --short` confirming zero unintended edits to `games/`, `tools/`, or `design/`. Report complete inventory, Figma URL, verification evidence, and the `b3/b4/b5` drift findings clearly to the user.
