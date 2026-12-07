/* ============================================================
   eq-games ART · 手绘绘本风 SVG 插画库（全部内联，零外部资源）
   API：palette / svg / face / icon / person / scene / symbol / role
   viewBox 规范：情绪脸 120² | 图标 48² | 人物 120×160 | 场景 320×200 | 符号 24²
   描边纪律：描边色 = 填充色暗化版（禁纯黑），宽度 2.6/2.0/1.6 三级
   ============================================================ */
const ART = (function(){
  /* —— 调色板（每组 9 色位，不引入第 10 个色相）—— */
  const PALETTES = {
    a:{ink:'#3E3628',lip:'#C2584E',skin:'#F3C9A0',skin2:'#E0A97C',hair:'#4A3728',cloth:'#E4736F',cloth2:'#C8504C',accent:'#E2A93B',paper:'#FBF5EA'},
    b:{ink:'#3E3628',lip:'#C2584E',skin:'#F3C9A0',skin2:'#E0A97C',hair:'#2F2A26',cloth:'#E2A93B',cloth2:'#B87E15',accent:'#3E9C8C',paper:'#FBF5EA'},
    c:{ink:'#3E3628',lip:'#C2584E',skin:'#F3C9A0',skin2:'#E0A97C',hair:'#5A3A28',cloth:'#3E9C8C',cloth2:'#256F62',accent:'#6E8CD6',paper:'#FBF5EA'},
    d:{ink:'#3E3628',lip:'#C2584E',skin:'#F3C9A0',skin2:'#E0A97C',hair:'#3A2E24',cloth:'#6E8CD6',cloth2:'#4A63A8',accent:'#C77B9C',paper:'#FBF5EA'},
    e:{ink:'#3E3628',lip:'#C2584E',skin:'#F3C9A0',skin2:'#E0A97C',hair:'#4A3728',cloth:'#C77B9C',cloth2:'#9C5476',accent:'#E4736F',paper:'#FBF5EA'}
  };

  /* —— 颜色工具：HSL 相对派生，描边色=填充色暗化版 —— */
  function hsl(hex){
    const n = parseInt(hex.slice(1), 16);
    let r = ((n>>16)&255)/255, g = ((n>>8)&255)/255, b = (n&255)/255;
    const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2;
    let s = 0, h = 0;
    if(mx !== mn){
      s = l === 0 || l === 1 ? 0 : (mx-mn)/(1-Math.abs(2*l-1));
      if(mx === r) h = ((g-b)/(mx-mn) + (g < b ? 6 : 0));
      else if(mx === g) h = ((b-r)/(mx-mn) + 2);
      else h = ((r-g)/(mx-mn) + 4);
      h *= 60;
    }
    return {h:h, s:s*100, l:l*100};
  }
  function dark(hex, dl, ds){
    const c = hsl(hex);
    const L = Math.max(0, Math.min(100, c.l + (dl === undefined ? -22 : dl)));
    const S = Math.max(0, Math.min(100, c.s + (ds === undefined ? -6 : ds)));
    return 'hsl(' + c.h.toFixed(1) + ',' + S.toFixed(1) + '%,' + L.toFixed(1) + '%)';
  }
  function light(hex, dl){
    const c = hsl(hex);
    const L = Math.max(0, Math.min(100, c.l + (dl === undefined ? 16 : dl)));
    return 'hsl(' + c.h.toFixed(1) + ',' + c.s.toFixed(1) + '%,' + L.toFixed(1) + '%)';
  }

  let PAL = PALETTES.a;
  function palette(id){
    if(id && PALETTES[id]) PAL = PALETTES[id];
    return PAL;
  }

  /* —— 统一 SVG 包装 —— */
  function svg(w, h, inner, extra){
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" ' +
      (extra || 'class="art" aria-hidden="true" focusable="false"') +
      ' fill="none" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }

  /* —— 渐变 id 生成（避免多 SVG 冲突）—— */
  let gid = 0;
  function gradId(){ return 'ag' + (++gid); }

  /* ============================================================
     情绪脸：扩展自 a1 的 faceInner，保留原有 CONFIG.defs 数据结构
     可选参数：skin / hair / shoulders / wide(描边加粗) / lip
     ============================================================ */
  function faceInner(key, variant, opt){
    opt = opt || {};
    const P = opt.p || PAL;
    const ink = P.ink, lip = opt.lip || P.lip;
    const sw = opt.wide ? 3.4 : 3;
    const swi = opt.wide ? 2.6 : 2.2;
    const skin = opt.skin || P.skin;
    /* 表情参数：从外部 defs 取，兼容数组双变体 */
    const defs = (opt.defs || (typeof CONFIG !== 'undefined' && CONFIG.defs) || {});
    let d = defs[key] || defs.calm || {eyes:'normal',mouth:'straight'};
    if(Array.isArray(d)) d = d[variant||0] || d[0];

    let s = '<circle cx="60" cy="60" r="44" fill="'+skin+'" stroke="'+dark(skin)+'" stroke-width="'+sw+'"/>';
    /* 眉毛 */
    if(d.brow === 'angry')
      s += '<path d="M34 40 L54 47 M86 40 L66 47" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>';
    if(d.brow === 'sad')
      s += '<path d="M34 46 L54 40 M86 46 L66 40" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>';
    /* 眼睛 */
    switch(d.eyes){
      case 'curve':   s += '<path d="M38 52 q6 -10 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/><path d="M68 52 q6 -10 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'droop':   s += '<path d="M38 49 q7 7 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/><path d="M68 49 q7 7 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'half':    s += '<path d="M38 51 h14 M68 51 h14" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'narrow':  s += '<path d="M38 51 h14 M68 51 h14" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/>'; break;
      case 'wide':    s += '<circle cx="45" cy="51" r="8" fill="#fff" stroke="'+ink+'" stroke-width="'+swi+'"/><circle cx="75" cy="51" r="8" fill="#fff" stroke="'+ink+'" stroke-width="'+swi+'"/><circle cx="45" cy="51" r="3" fill="'+ink+'"/><circle cx="75" cy="51" r="3" fill="'+ink+'"/>'; break;
      case 'round':   s += '<circle cx="45" cy="51" r="10" fill="#fff" stroke="'+ink+'" stroke-width="'+swi+'"/><circle cx="75" cy="51" r="10" fill="#fff" stroke="'+ink+'" stroke-width="'+swi+'"/><circle cx="45" cy="51" r="3.5" fill="'+ink+'"/><circle cx="75" cy="51" r="3.5" fill="'+ink+'"/>'; break;
      case 'teary':   s += '<circle cx="45" cy="51" r="4" fill="'+ink+'"/><circle cx="75" cy="51" r="4" fill="'+ink+'"/><ellipse cx="40" cy="60" rx="4" ry="6" fill="#7EC8F0"/>'; break;
      case 'closed':  s += '<path d="M38 52 q7 9 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/><path d="M68 52 q7 9 14 0" stroke="'+ink+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'down':    s += '<circle cx="45" cy="53" r="3.5" fill="'+ink+'"/><circle cx="75" cy="53" r="3.5" fill="'+ink+'"/>'; break;
      case 'sparkle': s += '<circle cx="45" cy="51" r="4" fill="'+ink+'"/><circle cx="75" cy="51" r="4" fill="'+ink+'"/><path d="M50 40 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#FFF3A6"/>'; break;
      default:        s += '<circle cx="45" cy="51" r="4" fill="'+ink+'"/><circle cx="75" cy="51" r="4" fill="'+ink+'"/>';
    }
    /* 嘴 */
    switch(d.mouth){
      case 'smile':     s += '<path d="M46 72 q14 14 28 0" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'big':       s += '<path d="M42 70 q18 24 36 0 z" fill="'+lip+'"/>'; break;
      case 'frown':     s += '<path d="M46 80 q14 -14 28 0" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'smallfrown':s += '<path d="M50 76 q10 -8 20 0" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'flat':      s += '<path d="M48 76 h24" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'smallo':    s += '<ellipse cx="60" cy="77" rx="6" ry="8" fill="'+lip+'"/>'; break;
      case 'o':         s += '<ellipse cx="60" cy="77" rx="9" ry="11" fill="'+lip+'"/>'; break;
      case 'pout':      s += '<path d="M52 76 q8 -6 16 0" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      case 'smallsmile':s += '<path d="M52 74 q8 8 16 0" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>'; break;
      default:          s += '<path d="M50 75 h20" stroke="'+lip+'" stroke-width="'+swi+'" stroke-linecap="round"/>';
    }
    if(d.tear) s += '<ellipse cx="82" cy="62" rx="4" ry="6" fill="#7EC8F0"/>';
    if(d.cheek) s += '<circle cx="34" cy="66" r="6" fill="#FF9AA2" opacity=".5"/><circle cx="86" cy="66" r="6" fill="#FF9AA2" opacity=".5"/>';
    /* 可选肩线（用于 120×160 人物场景） */
    if(opt.shoulders) s += '<path d="M20 120 Q60 94 100 120 Z" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="'+sw+'"/>';
    return s;
  }
  function face(key, variant, opt){
    opt = opt || {};
    const label = (opt.label || '');
    const extra = 'class="art art-face" role="img" aria-label="' + (label || key) + '"';
    return svg(120, 120, faceInner(key, variant, opt), extra);
  }

  /* ============================================================
     物件图标 48² —— 「主体形状 + 结构线 + 强调件」三段拼装
     ============================================================ */
  const ICONS = {
    /* —— 家务 30 类 —— */
    wipe_table:[['rect',{x:8,y:19,width:32,height:12,rx:4}],['path',{d:'M13 31 v9 M35 31 v9'}],['rect',{x:17,y:12,width:14,height:6,rx:2}]],
    fold_cloth:[['path',{d:'M10 21 L38 16 L35 36 L13 33 Z'}],['path',{d:'M19 19 L17 34 M28 18 L26 35'}]],
    trash:[['path',{d:'M15 17 h18 l-2 22 h-14 z'}],['path',{d:'M12 17 h24 M20 13 h8'}],['path',{d:'M21 22 v12 M27 22 v12'}]],
    laundry:[['path',{d:'M12 22 a12 12 0 0 1 24 0 v14 h-24 z'}],['path',{d:'M19 22 a5 5 0 0 1 10 0'}]],
    dishes:[['path',{d:'M9 16 a15 15 0 0 0 30 0 z'}],['path',{d:'M9 16 h30 M14 30 q10 6 20 0'}]],
    sweep:[['path',{d:'M30 10 L38 18'}],['path',{d:'M26 14 L34 22'}],['path',{d:'M12 24 l12 -6 6 12 -12 6 z'}]],
    mop:[['path',{d:'M24 8 v18'}],['path',{d:'M16 26 h16 l-3 14 h-10 z'}],['path',{d:'M18 30 h12 M18 34 h12'}]],
    bed:[['path',{d:'M8 30 v-12 h32 v12'}],['rect',{x:11,y:20,width:10,height:6,rx:2}],['path',{d:'M23 26 h14'}]],
    desk:[['path',{d:'M8 20 h32 v4 h-32 z'}],['path',{d:'M12 24 v14 M36 24 v14'}]],
    shelf:[['path',{d:'M10 12 h28 v24 h-28 z'}],['path',{d:'M10 21 h28 M20 12 v24'}]],
    window:[['path',{d:'M9 11 h30 v26 h-30 z'}],['path',{d:'M24 11 v26 M9 24 h30'}]],
    plant:[['path',{d:'M24 40 v-14'}],['path',{d:'M24 26 q-12 -2 -13 -12 q11 0 13 8'}],['path',{d:'M24 24 q11 -3 12 -13 q-11 1 -12 9'}],['path',{d:'M15 36 h18 l-2 6 h-14 z'}]],
    water:[['path',{d:'M24 8 q10 12 10 19 a10 10 0 0 1 -20 0 q0 -7 10 -19 z'}],['path',{d:'M19 27 a5 5 0 0 0 5 5'}]],
    cook:[['path',{d:'M11 20 h26 v10 a13 13 0 0 1 -26 0 z'}],['path',{d:'M9 16 h30 M18 12 v4 M30 12 v4'}]],
    clothes:[['path',{d:'M17 12 l7 3 7 -3 8 6 -5 6 -3 -2 v18 h-14 v-18 l-3 2 -5 -6 z'}]],
    shoes:[['path',{d:'M10 30 q0 -8 6 -8 l6 4 12 3 q6 1 6 6 v3 h-30 z'}],['path',{d:'M12 38 h28'}]],
    books:[['path',{d:'M10 14 h8 v26 h-8 z'}],['path',{d:'M20 12 h7 v28 h-7 z'}],['path',{d:'M29 16 h9 v24 h-9 z'}]],
    bag:[['path',{d:'M12 18 h24 l-2 22 h-20 z'}],['path',{d:'M19 18 v-4 a5 5 0 0 1 10 0 v4'}]],
    basket:[['path',{d:'M11 20 h26 l-3 18 h-20 z'}],['path',{d:'M17 20 v-6 M24 20 v-7 M31 20 v-6'}]],
    food:[['path',{d:'M12 24 a12 12 0 0 1 24 0 z'}],['path',{d:'M8 26 h32 v6 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 z'}]],
    fruit:[['circle',{cx:24,cy:26,r:11}],['path',{d:'M24 15 v-5 M24 13 q5 -4 8 -1'}]],
    table_set:[['path',{d:'M9 18 h30 v3 h-30 z'}],['path',{d:'M14 21 v17 M34 21 v17'}],['ellipse',{cx:24,cy:14,rx:7,ry:3}]],
    toy:[['circle',{cx:24,cy:24,r:12}],['circle',{cx:24,cy:24,r:5}],['path',{d:'M24 12 v-4 M24 40 v-4 M12 24 h-4 M40 24 h-4'}]],
    school:[['path',{d:'M8 20 l16 -8 16 8 -16 8 z'}],['path',{d:'M14 24 v10 M34 24 v10 M40 20 v12'}]],
    pet:[['circle',{cx:19,cy:22,r:6}],['circle',{cx:30,cy:22,r:6}],['ellipse',{cx:24,cy:32,rx:8,ry:7}],['circle',{cx:21,cy:31,r:1.6}]],
    walk:[['circle',{cx:26,cy:11,r:5}],['path',{d:'M26 17 l-4 12 8 5 M22 29 l-6 9 M26 34 l7 7 M22 21 l9 2'}]],
    rest:[['circle',{cx:24,cy:11,r:5}],['path',{d:'M15 30 v-6 a9 9 0 0 1 18 0 v6'}],['path',{d:'M12 34 h24'}]],
    cook2:[['path',{d:'M11 24 h26 v8 a5 5 0 0 1 -5 5 h-16 a5 5 0 0 1 -5 -5 z'}],['path',{d:'M14 24 v-3 M34 24 v-3 M22 24 v-5 M28 24 v-5'}]],
    /* —— 天气 8 类 —— */
    sun:[['circle',{cx:24,cy:24,r:9}],['path',{d:'M24 6 v5 M24 37 v5 M6 24 h5 M37 24 h5 M11 11 l4 4 M33 33 l4 4 M37 11 l-4 4 M15 33 l-4 4'}]],
    cloud:[['path',{d:'M13 30 a8 8 0 0 1 8 -8 a7 7 0 0 1 13 3 a6 6 0 0 1 -1 11 h-20 a6 6 0 0 1 0 -6 z'}]],
    rain:[['path',{d:'M13 24 a7 7 0 0 1 12 -5 a6 6 0 0 1 11 5 z'}],['path',{d:'M17 30 l-2 6 M25 30 l-2 6 M33 30 l-2 6'}]],
    storm:[['path',{d:'M13 22 a7 7 0 0 1 12 -5 a6 6 0 0 1 11 5 z'}],['path',{d:'M25 26 l-6 8 h5 l-3 7'}]],
    snow:[['path',{d:'M13 22 a7 7 0 0 1 12 -5 a6 6 0 0 1 11 5 z'}],['path',{d:'M18 30 v7 M15 32 l6 3 M21 32 l-6 3 M30 30 v7 M27 32 l6 3 M33 32 l-6 3'}]],
    fog:[['path',{d:'M13 22 a7 7 0 0 1 12 -5 a6 6 0 0 1 11 5 z'}],['path',{d:'M12 30 h24 M15 36 h18'}]],
    rainbow:[['path',{d:'M8 32 a16 16 0 0 1 32 0'}],['path',{d:'M13 32 a11 11 0 0 1 22 0'}],['path',{d:'M18 32 a6 6 0 0 1 12 0'}]],
    wind:[['path',{d:'M8 18 h18 a5 5 0 1 0 -5 -5'}],['path',{d:'M8 26 h24 a5 5 0 1 1 -5 5'}],['path',{d:'M8 34 h12'}]],
    /* —— 策略/灵感 12 类 —— */
    leave:[['path',{d:'M12 36 h16'}],['circle',{cx:16,cy:16,r:5}],['path',{d:'M20 24 l4 6 9 -11'}]],
    count:[['circle',{cx:24,cy:24,r:13}],['path',{d:'M24 17 v8 l5 3'}]],
    ask_help:[['circle',{cx:20,cy:20,r:8}],['path',{d:'M16 20 h8 M20 16 v8'}],['path',{d:'M30 30 l8 8'}]],
    move:[['path',{d:'M12 30 h20 M28 26 l5 4 -5 4'}],['circle',{cx:13,cy:30,r:4}]],
    breathe:[['circle',{cx:24,cy:24,r:10}],['path',{d:'M24 14 v-4 M24 38 v-4 M14 24 h-4 M38 24 h-4'}]],
    talk:[['path',{d:'M10 16 h28 v16 h-14 l-6 6 v-6 h-8 z'}],['path',{d:'M17 22 h14 M17 27 h9'}]],
    think:[['circle',{cx:20,cy:26,r:9}],['path',{d:'M20 17 v-4 M12 12 h16 a5 5 0 0 1 5 5 v5'}],['circle',{cx:33,cy:12,r:3}]],
    water_drink:[['path',{d:'M17 12 h14 l-2 26 a5 5 0 0 1 -10 0 z'}],['path',{d:'M18 20 h12'}]],
    hug:[['circle',{cx:24,cy:15,r:6}],['path',{d:'M15 36 v-6 a9 9 0 0 1 18 0 v6'}],['path',{d:'M12 24 a5 5 0 0 1 10 0 M26 24 a5 5 0 0 1 10 0'}]],
    wait:[['circle',{cx:24,cy:24,r:12}],['path',{d:'M24 16 v9 l6 3'}]],
    change:[['path',{d:'M10 20 a10 10 0 0 1 18 -4 M36 28 a10 10 0 0 1 -18 4'}],['path',{d:'M28 8 v8 h-8 M20 40 v-8 h8'}]],
    /* —— 和好动作 6 类 —— */
    handshake:[['path',{d:'M10 22 l8 -6 6 4 6 -4 8 6'}],['path',{d:'M18 20 l6 8 6 -8'}]],
    play_together:[['circle',{cx:24,cy:24,r:13}],['path',{d:'M20 17 v14 l12 -7 z'}]],
    sorry_card:[['rect',{x:11,y:14,width:26,height:20,rx:3}],['path',{d:'M17 22 h14 M17 28 h9'}]],
    hug2:[['circle',{cx:18,cy:16,r:6}],['circle',{cx:30,cy:16,r:6}],['path',{d:'M14 34 v-4 a8 8 0 0 1 16 0 v4 M26 34 v-4 a8 8 0 0 1 8 4'}]],
    gift:[['rect',{x:10,y:18,width:28,height:20,rx:3}],['path',{d:'M10 26 h28 M24 18 v20'}],['path',{d:'M24 18 q-8 -10 -10 -2 q-1 4 10 2 q11 -2 10 2 q-2 -8 -10 2'}]],
    treat:[['path',{d:'M24 38 v-20'}],['path',{d:'M24 18 q-12 -2 -13 -10 q11 -1 13 7 q2 -8 13 -7 q-1 8 -13 10'}]],
    /* —— 家庭环节 6 类 —— */
    thanks:[['path',{d:'M24 38 q-14 -10 -14 -20 a8 8 0 0 1 14 -4 a8 8 0 0 1 14 4 q0 10 -14 20 z'}]],
    agenda:[['rect',{x:11,y:11,width:26,height:28,rx:3}],['path',{d:'M17 19 h14 M17 25 h14 M17 31 h9'}]],
    idea:[['circle',{cx:24,cy:20,r:9}],['path',{d:'M19 31 h10 M20 35 h8 M18 39 h12'}]],
    vote:[['rect',{x:12,y:12,width:24,height:24,rx:3}],['path',{d:'M19 24 l4 4 7 -9'}]],
    fun:[['circle',{cx:24,cy:24,r:13}],['path',{d:'M18 18 v16 M30 18 v16 M18 26 h12'}]],
    /* —— 界面符号 24² —— */
    back:[['path',{d:'M15 5 L8 12 l7 7'}],['path',{d:'M8 12 h9'}]],
    check:[['path',{d:'M5 12.5 l4.5 4.5 L19 7'}]],
    clock:[['circle',{cx:12,cy:12,r:9}],['path',{d:'M12 7 v5.5 l3.5 2'}]],
    star:[['path',{d:'M12 3 l2.8 5.8 6.2 .9 -4.5 4.4 1.1 6.3 -5.6 -3 -5.6 3 1.1 -6.3 -4.5 -4.4 6.2 -.9 z'}]],
    lock:[['rect',{x:5,y:10,width:14,height:11,rx:2.5}],['path',{d:'M8 10 V7.5 a4 4 0 0 1 8 0 V10'}]],
    heart:[['path',{d:'M12 20 q-8 -5.5 -8 -10 a4.5 4.5 0 0 1 8 -2 a4.5 4.5 0 0 1 8 2 q0 4.5 -8 10 z'}]],
    undo:[['path',{d:'M4 10 h9 a5.5 5.5 0 1 1 0 11 H8'}],['path',{d:'M8 5 L3 10 l5 5'}]],
    plus:[['path',{d:'M12 5 v14 M5 12 h14'}]],
    close:[['path',{d:'M6 6 l12 12 M18 6 L6 18'}]],
    bulb:[['path',{d:'M12 3 a6 6 0 0 1 3.5 10.9 V17 h-7 v-3.1 A6 6 0 0 1 12 3 z'}],['path',{d:'M10 20 h4'}]],
    hand:[['path',{d:'M8 12 V6.5 a1.5 1.5 0 0 1 3 0 V12 M11 11 V5 a1.5 1.5 0 0 1 3 0 v7 M14 12 V7 a1.5 1.5 0 0 1 3 0 v7 M17 13 v-3 a1.5 1.5 0 0 1 3 0 v7 a6 6 0 0 1 -6 6 h-1 a6 6 0 0 1 -6 -6 z'}]],
    play:[['path',{d:'M8 5 l11 7 -11 7 z'}]],
    refresh:[['path',{d:'M20 12 a8 8 0 1 1 -2.5 -5.8'}],['path',{d:'M20 4 v5 h-5'}]],
    eye:[['path',{d:'M2.5 12 s3.5 -6 9.5 -6 9.5 6 9.5 6 -3.5 6 -9.5 6 -9.5 -6 -9.5 -6 z'}],['circle',{cx:12,cy:12,r:3}]],
    question:[['circle',{cx:12,cy:12,r:9}],['path',{d:'M9.5 9.5 a2.5 2.5 0 1 1 3.3 2.4 c-.6.3-.8.8-.8 1.4'}],['circle',{cx:12,cy:16.8,r:1.1}]],
    /* —— 家务补充（f4 用）—— */
    broom:[['path',{d:'M28 8 L36 16'}],['path',{d:'M24 12 L32 20'}],['path',{d:'M10 22 l12 -6 8 14 -12 6 z'}],['path',{d:'M16 32 l10 5'}]],
    sock:[['path',{d:'M14 10 h9 v14 q0 8 8 8 q6 0 6 -6 q0 -5 -5 -5 h-5 v-11 z'}]],
    chair:[['path',{d:'M15 8 h18 v18 h-18 z'}],['path',{d:'M12 26 h24 v5 h-24 z'}],['path',{d:'M15 31 v9 M33 31 v9'}]],
    plant_pot:[['path',{d:'M24 26 v-12'}],['path',{d:'M24 14 q-10 -1 -11 -9 q9 0 11 6'}],['path',{d:'M24 12 q9 -2 10 -10 q-9 1 -10 7'}],['path',{d:'M14 26 h20 l-3 14 h-14 z'}]],
    toy_bear:[['circle',{cx:24,cy:28,r:11}],['circle',{cx:14,cy:16,r:6}],['circle',{cx:34,cy:16,r:6}],['circle',{cx:20,cy:26,r:2}],['circle',{cx:28,cy:26,r:2}],['ellipse',{cx:24,cy:32,rx:4,ry:3}]],
    lunch:[['path',{d:'M10 22 h28 l-2 16 h-24 z'}],['path',{d:'M10 22 q14 -10 28 0'}],['path',{d:'M20 12 v-4 M28 12 v-4'}]],
    laundry_basket:[['path',{d:'M11 20 h26 l-3 18 h-20 z'}],['path',{d:'M18 20 v-7 M24 20 v-8 M30 20 v-7'}],['path',{d:'M15 27 h18'}]],
    backpack:[['path',{d:'M13 18 h22 l2 20 h-26 z'}],['path',{d:'M18 18 v-4 a6 6 0 0 1 12 0 v4'}],['path',{d:'M18 26 h12'}]],
    pillow:[['path',{d:'M10 16 q14 -7 28 0 q-14 7 -28 0 z'}],['path',{d:'M12 20 q12 5 24 0'}]],
    package:[['path',{d:'M24 8 l16 8 v16 l-16 8 l-16 -8 v-16 z'}],['path',{d:'M8 16 l16 8 l16 -8 M24 24 v16'}]],
    note:[['path',{d:'M13 8 h22 v32 h-22 z'}],['path',{d:'M18 17 h12 M18 24 h12 M18 31 h7'}]],
    meal:[['circle',{cx:24,cy:24,r:14}],['circle',{cx:24,cy:24,r:8}],['path',{d:'M24 16 v16'}]],
    clothes_hanger:[['path',{d:'M24 10 a4 4 0 1 1 4 4 q-4 0 -4 4'}],['path',{d:'M24 18 l-14 10 q-2 2 1 2 h26 q3 0 1 -2 z'}]],
    ice:[['path',{d:'M24 6 v36 M8 15 l32 18 M40 15 l-32 18'}],['path',{d:'M24 12 l-5 4 M24 12 l5 4 M24 36 l-5 -4 M24 36 l5 -4'}]],
    detergent:[['path',{d:'M18 14 h12 v6 h-12 z'}],['path',{d:'M16 20 h16 v20 h-16 z'}],['path',{d:'M21 26 h6 M21 32 h4'}]],
    sandwich:[['path',{d:'M9 22 l30 -8 l3 10 l-30 8 z'}],['path',{d:'M11 26 l28 -8'}]],
    noodles:[['path',{d:'M10 26 h28 q0 10 -14 10 q-14 0 -14 -10 z'}],['path',{d:'M18 26 q0 -10 4 -14 M24 26 q0 -11 4 -15 M30 26 q0 -10 4 -14'}]],
    toilet:[['path',{d:'M16 10 h16 v6 h-16 z'}],['path',{d:'M12 16 h24 q0 12 -6 14 v10 h-12 v-10 q-6 -2 -6 -14 z'}]],
    family:[['circle',{cx:15,cy:14,r:6}],['circle',{cx:33,cy:14,r:6}],['circle',{cx:24,cy:22,r:5}],['path',{d:'M8 38 v-4 a8 8 0 0 1 16 0 v4'}],['path',{d:'M24 38 v-4 a8 8 0 0 1 16 0 v4'}]],
    /* —— f2 家庭会议用 —— */
    movie:[['rect',{x:7,y:12,width:34,height:24,rx:3}],['path',{d:'M7 20 h34 M7 28 h34'}],['path',{d:'M12 12 v24 M20 12 v24 M28 12 v24 M36 12 v24'}]],
    park:[['circle',{cx:24,cy:17,r:10}],['path',{d:'M24 27 v13'}],['path',{d:'M16 40 h16'}]],
    boardgame:[['rect',{x:10,y:12,width:28,height:26,rx:4}],['circle',{cx:19,cy:22,r:3}],['circle',{cx:29,cy:30,r:3}],['path',{d:'M13 32 h6 M29 17 h6'}]],
    reading:[['path',{d:'M9 12 q7 -3 15 2 q8 -5 15 -2 v26 q-7 -3 -15 2 q-8 -5 -15 -2 z'}],['path',{d:'M24 14 v26'}]],
    flowers:[['circle',{cx:24,cy:20,r:6}],['circle',{cx:16,cy:16,r:5}],['circle',{cx:32,cy:16,r:5}],['circle',{cx:18,cy:27,r:5}],['circle',{cx:30,cy:27,r:5}],['path',{d:'M24 26 v12'}]],
    pin:[['path',{d:'M24 8 v14'}],['circle',{cx:24,cy:12,r:5}],['path',{d:'M24 22 q-8 8 -8 14 a8 8 0 0 0 16 0 q0 -6 -8 -14 z'}]],
    /* —— c1 角色语义用 —— */
    pencil:[['path',{d:'M10 38 l3 -9 l22 -22 l6 6 l-22 22 z'}],['path',{d:'M31 9 l6 6'}],['path',{d:'M13 29 l6 6'}]],
    microphone:[['rect',{x:19,y:8,width:10,height:18,rx:5}],['path',{d:'M14 22 a10 10 0 0 0 20 0'}],['path',{d:'M24 32 v8 M18 40 h12'}]],
    palette:[['path',{d:'M24 8 a16 16 0 0 0 0 32 q4 0 4 -4 q0 -3 -3 -3 q-3 0 -3 -3 q0 -3 3 -3 h5 q10 0 10 -10 a16 16 0 0 0 -16 -9 z'}],['circle',{cx:17,cy:18,r:2.4}],['circle',{cx:25,cy:14,r:2.4}],['circle',{cx:32,cy:19,r:2.4}]],
    brush:[['path',{d:'M32 8 l6 6 l-16 16 l-6 -6 z'}],['path',{d:'M16 24 q-6 6 -4 14 q8 2 14 -4 z'}]],
    shy:[['circle',{cx:24,cy:24,r:14}],['path',{d:'M17 21 q3 -4 7 0 M31 21 q-3 -4 -7 0'}],['path',{d:'M19 30 q5 4 10 0'}]],
    peek:[['circle',{cx:24,cy:24,r:13}],['path',{d:'M18 24 q3 -4 6 0 M30 24 q-3 -4 -6 0'}],['path',{d:'M20 30 q4 3 8 0'}]],
    meal_box:[['path',{d:'M9 20 h30 l-3 18 h-24 z'}],['path',{d:'M9 20 q15 -8 30 0'}],['path',{d:'M24 12 v-5'}]],
    running:[['circle',{cx:28,cy:11,r:5}],['path',{d:'M28 17 l-6 10 l7 6 M22 27 l-6 10 M25 33 l8 7 M26 21 l8 1'}]],
    teacher:[['circle',{cx:24,cy:13,r:7}],['path',{d:'M11 40 v-8 a13 13 0 0 1 26 0 v8 z'}],['path',{d:'M14 26 h20 v8 h-20 z'}]],
    glasses:[['circle',{cx:15,cy:24,r:8}],['circle',{cx:33,cy:24,r:8}],['path',{d:'M23 22 h2 M7 21 l-4 -3 M41 21 l4 -3'}]],
    /* —— d3 策略卡补充 —— */
    cool_down:[['path',{d:'M24 8 v14'}],['path',{d:'M14 16 q-6 8 -2 14 q4 6 12 6 q8 0 12 -6 q4 -6 -2 -14'}],['path',{d:'M20 36 q4 3 8 0'}]],
    jump:[['circle',{cx:24,cy:14,r:6}],['path',{d:'M24 21 l-8 10 M24 21 l8 10 M18 38 h12'}]],
    stretch:[['circle',{cx:24,cy:12,r:5}],['path',{d:'M24 18 v10 M24 22 l-12 -6 M24 22 l12 -6 M24 28 l-8 10 M24 28 l8 10'}]],
    /* —— e1 和好用 —— */
    peace_note:[['path',{d:'M13 8 h22 v32 h-22 z'}],['path',{d:'M17 16 h14 M17 23 h14 M17 30 h9'}],['path',{d:'M31 34 l5 5'}]],
    ear:[['path',{d:'M24 40 q-14 -8 -14 -20 a14 14 0 0 1 28 0 q0 12 -14 20 z'}],['path',{d:'M24 26 a6 6 0 0 0 -6 6 a6 6 0 0 0 6 6'}]],
    /* —— 大厅缩略图专用 —— */
    emotion_cards:[['rect',{x:7,y:12,width:16,height:24,rx:3}],['rect',{x:25,y:12,width:16,height:24,rx:3}],['path',{d:'M12 22 q3 -4 6 0 M15 22 q-3 -4 -6 0'}]],
    speech_bubbles:[['path',{d:'M8 10 h20 q3 0 3 3 v11 q0 3 -3 3 h-12 l-6 5 v-5 h-2 q-3 0 -3 -3 v-11 q0 -3 3 -3 z'}],['path',{d:'M26 22 h12 q3 0 3 3 v9 q0 3 -3 3 h-2 v4 l-5 -4 h-5 q-3 0 -3 -3 v-6'}]],
    weather_sun:[['circle',{cx:24,cy:24,r:9}],['path',{d:'M24 6 v5 M24 37 v5 M6 24 h5 M37 24 h5 M11 11 l4 4 M33 33 l4 4 M37 11 l-4 4 M15 33 l-4 4'}]],
    megaphone:[['path',{d:'M10 20 l24 -8 v20 l-24 -8 z'}],['path',{d:'M10 20 v8 q0 4 5 4 h3 v-12'}],['path',{d:'M38 20 q5 3 0 6'}]],
    shell_turtle:[['ellipse',{cx:24,cy:26,rx:14,ry:11}],['path',{d:'M17 20 h14 M17 32 h14 M24 15 v22'}],['circle',{cx:38,cy:22,r:5}],['circle',{cx:40,cy:21,r:1.6}]],
    magnifier:[['circle',{cx:21,cy:21,r:12}],['path',{d:'M30 30 l10 10'}]],
    jar_heart:[['path',{d:'M14 14 h20 v6 h-20 z'}],['path',{d:'M12 20 h24 v18 q0 4 -4 4 h-16 q-4 0 -4 -4 z'}],['path',{d:'M24 32 q-6 -4 -6 -8 a3.5 3.5 0 0 1 6 -1.5 a3.5 3.5 0 0 1 6 1.5 q0 4 -6 8 z'}]],
    peace_chair:[['path',{d:'M10 26 h28 v8 h-28 z'}],['path',{d:'M14 34 v6 M34 34 v6'}],['path',{d:'M16 26 v-8 a8 8 0 0 1 16 0 v8'}]],
    chores_broom:[['path',{d:'M30 8 l8 8'}],['path',{d:'M12 22 l14 -7 10 16 -14 7 z'}],['path',{d:'M20 30 l8 4'}]],
    fire_extinguisher:[['rect',{x:17,y:18,width:14,height:24,rx:4}],['path',{d:'M20 18 v-4 h8 v4'}],['path',{d:'M28 20 q6 -2 6 -6'}],['path',{d:'M21 26 h6 M21 31 h6'}]],
    /* —— 界面符号补充 —— */
    volume_on:[['path',{d:'M4 9 h4 l5 -4 v14 l-5 -4 h-4 z'}],['path',{d:'M16 8.5 a5 5 0 0 1 0 7 M19 6 a9 9 0 0 1 0 12'}]],
    volume_off:[['path',{d:'M4 9 h4 l5 -4 v14 l-5 -4 h-4 z'}],['path',{d:'M16 9.5 l5 5 M21 9.5 l-5 5'}]],
    arrow_left:[['path',{d:'M15 5 L8 12 l7 7'}],['path',{d:'M8 12 h9'}]],
    arrow_right:[['path',{d:'M9 5 l7 7 -7 7'}],['path',{d:'M16 12 h-9'}]],
    download:[['path',{d:'M12 4 v10'}],['path',{d:'M8 11 l4 4 4 -4'}],['path',{d:'M5 18 v2 h14 v-2'}]],
    trophy:[['path',{d:'M8 5 h8 v5 a4 4 0 0 1 -8 0 z'}],['path',{d:'M8 6 h-3 q0 4 3 5 M16 6 h3 q0 4 -3 5'}],['path',{d:'M11 14 h2 v4 h-2 z M8 18 h8 v2 h-8 z'}]],
    medal:[['circle',{cx:12,cy:14,r:6}],['path',{d:'M9 19 l-2 5 M15 19 l2 5'}],['path',{d:'M12 11 l1 2 2 .3 -1.5 1.4 .4 2.3 -1.9 -1.1 -1.9 1.1 .4 -2.3 L9 13.3 l2 -.3 z'}]],
    firework:[['path',{d:'M12 3 v5 M12 16 v5 M3 12 h5 M16 12 h5 M5.6 5.6 l3.5 3.5 M14.9 14.9 l3.5 3.5 M18.4 5.6 l-3.5 3.5 M9.1 14.9 l-3.5 3.5'}],['circle',{cx:12,cy:12,r:3}]],
    flag:[['path',{d:'M6 4 v17'}],['path',{d:'M6 5 h12 l-3 4 3 4 h-12 z'}]],
    rocket:[['path',{d:'M12 3 q4 4 4 9 v5 h-8 v-5 q0 -5 4 -9 z'}],['circle',{cx:12,cy:10,r:2}],['path',{d:'M8 17 l-2 4 M16 17 l2 4'}]],
    /* —— 新增 15 款大厅缩略图专用 —— */
    thermometer:[['rect',{x:20,y:8,width:8,height:24,rx:4}],['circle',{cx:24,cy:34,r:7}],['path',{d:'M24 18 v16'}],['path',{d:'M10 12 h5 M10 18 h5 M10 24 h5'}]],
    tower:[['path',{d:'M11 35 h26'}],['rect',{x:14,y:28,width:20,height:7,rx:1.5}],['rect',{x:17,y:22,width:14,height:6,rx:1.5}],['rect',{x:20,y:16,width:8,height:6,rx:1.5}],['path',{d:'M20 16 l4 -5 l4 5'}]],
    mirror_face:[['ellipse',{cx:24,cy:20,rx:11,ry:13}],['path',{d:'M18 17 q3 -3 6 0 M30 17 q-3 -3 -6 0'}],['path',{d:'M19 25 q5 4 10 0'}],['path',{d:'M18 34 l-4 9 M30 34 l4 9'}]],
    emotion_words:[['path',{d:'M8 12 h26 q4 0 4 4 v14 q0 4 -4 4 h-12 l-7 6 v-6 h-7 q-4 0 -4 -4 v-14 q0 -4 4 -4 z'}],['path',{d:'M20 20 l2 4 4.2 .6 -3 2.9 .7 4.2 -3.9 -2.1 -3.9 2.1 .7 -4.2 -3 -2.9 4.2 -.6 z'}]]
  };

  function icon(name, opt){
    opt = opt || {};
    const P = opt.p || PAL;
    const def = ICONS[name];
    if(!def) return svg(48, 48, '<circle cx="24" cy="24" r="12" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="2.6"/>',
      'class="art art-icon" aria-hidden="true" focusable="false"');

    /* 24² 设计的符号类 key：自动用 24² viewBox 渲染并居中放大，
       否则会在 48² 画布里缩在左上角 */
    if(SYMBOL_KEYS.has(name)){
      const body = renderBody(def, opt, P, true);
      /* 24² 坐标 → 48² 画布：放大 2 倍并居中（translate(0,0) scale(2)） */
      return svg(48, 48, '<g transform="scale(2)">' + body + '</g>',
        'class="art art-icon" aria-hidden="true" focusable="false"');
    }

    const body = renderBody(def, opt, P, false);
    return svg(48, 48, body, 'class="art art-icon" aria-hidden="true" focusable="false"');
  }

  /* 24² 符号类 key 清单（这些图形是按 24×24 坐标设计的） */
  const SYMBOL_KEYS = new Set([
    'back','check','clock','star','lock','heart','undo','plus','close','bulb','hand',
    'play','refresh','eye','question','arrow_left','arrow_right','volume_on','volume_off',
    'rocket','firework','medal','trophy','download','flag'
  ]);

  /* 渲染 ICONS 定义的图形体 */
  function renderBody(def, opt, P, mono){
    const fill = opt.fill || P.cloth;
    const stroke = opt.stroke || dark(P.cloth);
    const accent = opt.accent || P.accent;
    let body = '';
    def.forEach(([tag, attrs], i)=>{
      const isMain = i === 0;
      const isAcc = i === def.length - 1 && def.length > 2;
      const a = Object.assign({}, attrs);
      let st = 'none';
      let sw = 2;
      let sc = stroke;
      if(mono){
        st = 'none'; sw = 2.2; sc = opt.color || 'currentColor';
      } else if(isMain){ st = fill; sw = 2.6; }
      else if(isAcc){ st = accent; sw = 2; sc = dark(accent); }
      else { sc = P.ink; }
      const attrStr = Object.keys(a).map(k=>k+'="'+a[k]+'"').join(' ');
      const style = (tag === 'path')
        ? ' fill="'+st+'" stroke="'+sc+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round"'
        : ' fill="'+st+'" stroke="'+sc+'" stroke-width="'+sw+'"';
      body += '<' + tag + ' ' + attrStr + style + '/>';
    });
    return body;
  }

  function symbol(name, opt){
    opt = opt || {};
    const color = opt.color || 'currentColor';
    const def = ICONS[name];
    if(!def) return '';
    let body = '';
    def.forEach(([tag, attrs], i)=>{
      const a = Object.assign({}, attrs);
      const attrStr = Object.keys(a).map(k=>k+'="'+a[k]+'"').join(' ');
      body += '<' + tag + ' ' + attrStr + ' fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    return svg(24, 24, body, 'class="art art-icon" aria-hidden="true" focusable="false"');
  }

  /* ============================================================
     人物 120×160 —— 发型/服装/姿态/表情可组合
     ============================================================ */
  const HAIR = {
    short:  '<path d="M36 52 q0 -26 24 -26 q24 0 24 26 q-6 -12 -24 -12 q-18 0 -24 12 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/>',
    bob:    '<path d="M34 52 q0 -28 26 -28 q26 0 26 28 v16 q-4 -8 -6 -16 q-8 6 -20 6 q-12 0 -20 -6 q-2 8 -6 16 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/>',
    pony:   '<path d="M36 52 q0 -26 24 -26 q24 0 24 26 q-6 -12 -24 -12 q-18 0 -24 12 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/><path d="M84 44 q12 6 10 20 q-3 -12 -12 -14 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/>',
    curly:  '<circle cx="40" cy="42" r="10" fill="HAIR" stroke="HAIRD" stroke-width="2.4"/><circle cx="54" cy="32" r="11" fill="HAIR" stroke="HAIRD" stroke-width="2.4"/><circle cx="70" cy="30" r="11" fill="HAIR" stroke="HAIRD" stroke-width="2.4"/><circle cx="82" cy="42" r="10" fill="HAIR" stroke="HAIRD" stroke-width="2.4"/>',
    bun:    '<path d="M36 52 q0 -26 24 -26 q24 0 24 26 q-6 -12 -24 -12 q-18 0 -24 12 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/><circle cx="60" cy="18" r="9" fill="HAIR" stroke="HAIRD" stroke-width="2.4"/>',
    buzz:   '<path d="M36 50 q2 -24 24 -24 q22 0 24 24 q-6 -10 -24 -10 q-18 0 -24 10 z" fill="HAIR" stroke="HAIRD" stroke-width="2.6"/>'
  };
  const CLOTH = {
    tee:     '<path d="M42 92 h36 l4 12 q-10 6 -22 6 t-22 -6 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/>',
    hoodie:  '<path d="M40 92 h40 l5 12 q-12 7 -25 7 t-25 -7 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/><path d="M48 94 q12 12 24 0" stroke="CLOTHD" stroke-width="2.4" fill="none"/>',
    jacket:  '<path d="M40 92 h40 l5 12 q-12 7 -25 7 t-25 -7 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/><path d="M60 96 v18" stroke="CLOTHD" stroke-width="2.2"/>',
    dress:   '<path d="M45 92 h30 l8 26 q-23 8 -46 0 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/>',
    overall: '<path d="M42 92 h36 l4 12 q-10 6 -22 6 t-22 -6 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/><path d="M46 100 v-6 h10 v6 M64 100 v-6 h10 v6" stroke="CLOTHD" stroke-width="2.2" fill="none"/>',
    scarf:   '<path d="M42 92 h36 l4 12 q-10 6 -22 6 t-22 -6 z" fill="CLOTH" stroke="CLOTHD" stroke-width="2.6"/><path d="M52 94 q8 8 16 0" stroke="CLOTHD" stroke-width="2.4" fill="none"/>'
  };
  const POSE = {
    stand:  '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/>',
    shell:  '<path d="M48 110 q-6 20 -8 38 M72 110 q6 20 8 38" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M42 100 q18 -12 36 0" stroke="SKIN" stroke-width="10" stroke-linecap="round" fill="none"/>',
    think:  '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M76 106 q10 -8 6 -18" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="80" cy="82" r="6" fill="ACCENT" stroke="none"/>',
    breath: '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M40 106 q-8 4 -4 12" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/>',
    look:   '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M84 106 q8 -4 10 -12" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/>',
    plan:   '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M44 108 q-10 -2 -14 -12" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="20" y="82" width="16" height="13" rx="2.5" fill="ACCENT" stroke="none"/>',
    point:  '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M84 104 q12 2 14 -8" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/>',
    cheer:  '<path d="M48 110 L44 148 M72 110 L76 148" stroke="SKIN2" stroke-width="9" stroke-linecap="round"/><path d="M42 104 q-10 -10 -4 -20 M78 104 q10 -10 4 -20" stroke="SKIN" stroke-width="8" stroke-linecap="round" fill="none"/>'
  };

  function person(opt){
    opt = opt || {};
    const P = opt.p || PAL;
    const hair = HAIR[opt.hair || 'short'] || HAIR.short;
    const cloth = CLOTH[opt.cloth || 'tee'] || CLOTH.tee;
    const pose = POSE[opt.pose || 'stand'] || POSE.stand;
    const rep = (s) => s.replace(/HAIRD/g, dark(P.hair)).replace(/HAIR/g, P.hair)
      .replace(/CLOTHD/g, dark(P.cloth)).replace(/CLOTH/g, P.cloth)
      .replace(/SKIN2/g, P.skin2).replace(/SKIN/g, P.skin)
      .replace(/ACCENT/g, P.accent);
    let s = '';
    /* L0 脚下软影 */
    s += '<ellipse cx="60" cy="153" rx="26" ry="5" fill="'+P.ink+'" opacity=".12"/>';
    /* L1 腿 */
    s += rep(pose);
    /* L2 躯干 */
    s += rep(cloth);
    /* L5 头 */
    s += '<ellipse cx="60" cy="58" rx="25" ry="27" fill="'+P.skin+'" stroke="'+dark(P.skin)+'" stroke-width="2.8"/>';
    s += '<circle cx="35" cy="60" r="4.5" fill="'+P.skin2+'" stroke="'+dark(P.skin2)+'" stroke-width="2"/>';
    s += '<circle cx="85" cy="60" r="4.5" fill="'+P.skin2+'" stroke="'+dark(P.skin2)+'" stroke-width="2"/>';
    /* L6 发型 */
    s += rep(hair);
    /* L7 表情 */
    const faceDefs = opt.faceDefs || (typeof CONFIG !== 'undefined' && CONFIG.defs) || {};
    s += faceInner(opt.face || 'calm', opt.faceVariant || 0, {
      p: P, defs: faceDefs, skin: P.skin
    }).replace(/cx="60" cy="60" r="44"/, 'cx="60" cy="58" r="25"')
     .replace(/cx="45" cy="51"/g, 'cx="50" cy="52"').replace(/cx="75" cy="51"/g, 'cx="70" cy="52"')
     .replace(/cx="45" cy="53"/g, 'cx="50" cy="54"').replace(/cx="75" cy="53"/g, 'cx="70" cy="54"')
     .replace(/cx="34" cy="66"/g, 'cx="44" cy="64"').replace(/cx="86" cy="66"/g, 'cx="76" cy="64"');
    return svg(120, 160, s, 'class="art art-person" role="img" aria-label="' + (opt.label || '小朋友') + '"');
  }

  /* ============================================================
     角色档案（12 个预制，避免组合爆炸）
     ============================================================ */
  const ROLES = {
    kid_a:      {hair:'short',  cloth:'tee',     pose:'stand', face:'calm'},
    kid_b:      {hair:'curly',  cloth:'hoodie',  pose:'stand', face:'calm'},
    kid_c:      {hair:'ponytail',cloth:'dress',  pose:'stand', face:'calm'},
    teen_a:     {hair:'bob',    cloth:'jacket',  pose:'stand', face:'calm'},
    teen_b:     {hair:'buzz',   cloth:'overall', pose:'stand', face:'calm'},
    adult_a:    {hair:'bun',    cloth:'jacket',  pose:'stand', face:'calm'},
    adult_b:    {hair:'short',  cloth:'tee',     pose:'stand', face:'calm'},
    adult_c:    {hair:'ponytail',cloth:'scarf',  pose:'stand', face:'calm'},
    teacher_a:  {hair:'bun',    cloth:'jacket',  pose:'point', face:'calm'},
    parent_a:   {hair:'short',  cloth:'tee',     pose:'stand', face:'calm'},
    grandparent_a:{hair:'short',cloth:'scarf',   pose:'stand', face:'calm'},
    sibling_a:  {hair:'buzz',   cloth:'tee',     pose:'cheer',face:'calm'}
  };
  function role(name, opt){
    opt = opt || {};
    const r = ROLES[name] || ROLES.kid_a;
    return person(Object.assign({}, r, opt, {
      p: opt.p || PAL,
      defs: opt.faceDefs || (typeof CONFIG !== 'undefined' && CONFIG.defs) || {},
      label: opt.label || name
    }));
  }

  /* ============================================================
     场景主视觉 320×200 —— 替代 46-64px 巨 emoji
     ============================================================ */
  const SCENES = {
    lens: function(P){
      let s = '<circle cx="160" cy="96" r="66" fill="#EAF3F7" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<circle cx="160" cy="96" r="66" fill="none" stroke="'+P.cloth+'" stroke-width="7" opacity=".22"/>';
      s += '<path d="M108 148 l-22 26 M212 148 l22 26" stroke="'+dark(P.cloth)+'" stroke-width="8" stroke-linecap="round"/>';
      s += '<path d="M132 78 q10 -10 22 0" stroke="'+P.ink+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<path d="M166 78 q10 -10 22 0" stroke="'+P.ink+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<circle cx="143" cy="88" r="3.4" fill="'+P.ink+'"/><circle cx="177" cy="88" r="3.4" fill="'+P.ink+'"/>';
      s += '<path d="M144 112 q16 12 32 0" stroke="'+P.lip+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<circle cx="124" cy="104" r="6" fill="#FF9AA2" opacity=".45"/><circle cx="196" cy="104" r="6" fill="#FF9AA2" opacity=".45"/>';
      return s;
    },
    ears: function(P){
      let s = '';
      const ex = [80, 160, 240];
      ex.forEach((x, i)=>{
        s += '<path d="M'+x+' 74 q-22 6 -20 30 q2 22 22 24 q-8 -18 -4 -34 q4 -14 2 -20 z" fill="'+P.skin+'" stroke="'+dark(P.skin)+'" stroke-width="3"/>';
        s += '<path d="M'+x+' 92 q-10 6 -8 18 q2 10 10 10" stroke="'+dark(P.skin)+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
        if(i === 1) s += '<circle cx="'+(x+34)+'" cy="120" r="16" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="2.6" opacity=".8"/>';
      });
      s += '<path d="M40 178 h240" stroke="'+P.paper+'" stroke-width="2"/>';
      return s;
    },
    blindbox: function(P){
      let s = '<rect x="86" y="86" width="148" height="96" rx="10" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<rect x="78" y="70" width="164" height="26" rx="8" fill="'+P.cloth2+'" stroke="'+dark(P.cloth2)+'" stroke-width="3.4"/>';
      s += '<path d="M160 70 v-18" stroke="'+dark(P.accent)+'" stroke-width="3" stroke-linecap="round"/>';
      s += '<circle cx="160" cy="46" r="11" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="2.8"/>';
      s += '<path d="M160 96 v76 M120 96 v76 M200 96 v76" stroke="'+dark(P.cloth)+'" stroke-width="2.4" opacity=".45"/>';
      s += '<path d="M132 140 q28 -16 56 0 q-28 16 -56 0 z" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="2.6"/>';
      return s;
    },
    gift: function(P){
      let s = '<rect x="88" y="92" width="144" height="88" rx="10" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<rect x="80" y="72" width="160" height="28" rx="9" fill="'+P.cloth2+'" stroke="'+dark(P.cloth2)+'" stroke-width="3.4"/>';
      s += '<path d="M160 72 v108" stroke="'+P.paper+'" stroke-width="8" opacity=".85"/>';
      s += '<path d="M160 72 q-24 -34 -34 -12 q-6 14 34 12 q40 -2 34 12 q-10 -22 -34 12" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="2.8"/>';
      return s;
    },
    jar: function(P){
      let s = '<path d="M112 84 q-8 10 -8 22 v52 q0 18 14 18 h84 q14 0 14 -18 v-52 q0 -12 -8 -22 z" fill="#EAF6F8" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<rect x="106" y="66" width="108" height="22" rx="8" fill="'+P.cloth2+'" stroke="'+dark(P.cloth2)+'" stroke-width="3.4"/>';
      s += '<path d="M120 132 q10 -6 20 0 t20 0 t20 0 t20 0 v44 h-80 z" fill="'+P.accent+'" opacity=".35"/>';
      s += '<path d="M124 96 q-4 22 2 44" stroke="#fff" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>';
      return s;
    },
    turtle: function(P){
      let s = '<ellipse cx="160" cy="128" rx="70" ry="46" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<path d="M120 108 h80 M120 148 h80 M142 92 v72 M178 92 v72" stroke="'+dark(P.cloth)+'" stroke-width="2.6" opacity=".7"/>';
      s += '<circle cx="228" cy="110" r="22" fill="'+P.skin+'" stroke="'+dark(P.skin)+'" stroke-width="3"/>';
      s += '<circle cx="234" cy="106" r="3.4" fill="'+P.ink+'"/>';
      s += '<path d="M240 116 q6 2 8 -2" stroke="'+P.ink+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      s += '<ellipse cx="100" cy="160" rx="16" ry="9" fill="'+P.skin2+'" stroke="'+dark(P.skin2)+'" stroke-width="2.6"/>';
      s += '<ellipse cx="196" cy="164" rx="16" ry="9" fill="'+P.skin2+'" stroke="'+dark(P.skin2)+'" stroke-width="2.6"/>';
      return s;
    },
    bottle: function(P){
      let s = '<path d="M144 46 h32 v22 q16 12 16 30 v66 q0 16 -16 16 h-32 q-16 0 -16 -16 v-66 q0 -18 16 -30 z" fill="#DFF1F6" stroke="'+dark(P.cloth)+'" stroke-width="3.4"/>';
      s += '<rect x="140" y="36" width="40" height="14" rx="6" fill="'+P.cloth2+'" stroke="'+dark(P.cloth2)+'" stroke-width="2.8"/>';
      s += '<path d="M128 122 q16 -8 32 0 t32 0 v58 q0 16 -16 16 h-32 q-16 0 -16 -16 z" fill="'+P.accent+'" opacity=".3"/>';
      s += '<circle cx="150" cy="80" r="5" fill="#fff" opacity=".7"/><circle cx="162" cy="66" r="3.4" fill="#fff" opacity=".6"/>';
      return s;
    },
    peace: function(P){
      let s = '<rect x="58" y="104" width="204" height="18" rx="6" fill="'+P.cloth2+'" stroke="'+dark(P.cloth2)+'" stroke-width="3"/>';
      const xs = [78, 126, 174, 222];
      xs.forEach((x, i)=>{
        s += '<circle cx="'+x+'" cy="113" r="17" fill="'+P.surface+'" stroke="'+dark(P.cloth)+'" stroke-width="3"/>';
        s += '<text x="'+x+'" y="119" text-anchor="middle" font-size="15" font-weight="700" fill="'+P.ink+'">'+(i+1)+'</text>';
      });
      s += '<path d="M96 152 q64 -22 128 0" stroke="'+P.accent+'" stroke-width="3" fill="none" stroke-dasharray="7 6" stroke-linecap="round"/>';
      return s;
    },
    star: function(P){
      let s = '<path d="M160 44 l30 62 68 10 -49 48 12 68 -61 -32 -61 32 12 -68 -49 -48 68 -10 z" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="3.4" stroke-linejoin="round"/>';
      s += '<path d="M134 118 q10 14 26 14 t26 -14" stroke="'+P.ink+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<circle cx="146" cy="102" r="3.6" fill="'+P.ink+'"/><circle cx="174" cy="102" r="3.6" fill="'+P.ink+'"/>';
      return s;
    },
    meeting: function(P){
      let s = '<ellipse cx="160" cy="146" rx="86" ry="26" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="3.2"/>';
      s += '<ellipse cx="160" cy="142" rx="86" ry="26" fill="'+P.surface+'" stroke="'+dark(P.cloth)+'" stroke-width="3.2"/>';
      s += '<circle cx="118" cy="120" r="17" fill="'+P.skin+'" stroke="'+dark(P.skin)+'" stroke-width="2.8"/>';
      s += '<circle cx="202" cy="120" r="17" fill="'+P.skin+'" stroke="'+dark(P.skin)+'" stroke-width="2.8"/>';
      s += '<path d="M101 112 q17 -12 34 0" fill="'+P.hair+'" stroke="'+dark(P.hair)+'" stroke-width="2.4"/>';
      s += '<path d="M185 112 q17 -12 34 0" fill="'+P.hair+'" stroke="'+dark(P.hair)+'" stroke-width="2.4"/>';
      s += '<circle cx="112" cy="122" r="2.8" fill="'+P.ink+'"/><circle cx="124" cy="122" r="2.8" fill="'+P.ink+'"/>';
      s += '<circle cx="196" cy="122" r="2.8" fill="'+P.ink+'"/><circle cx="208" cy="122" r="2.8" fill="'+P.ink+'"/>';
      s += '<path d="M112 130 q6 5 12 0 M196 130 q6 5 12 0" stroke="'+P.lip+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      s += '<rect x="146" y="116" width="28" height="20" rx="3" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="2.4"/>';
      return s;
    },
    empty: function(P){
      let s = '<rect x="118" y="70" width="84" height="96" rx="10" fill="none" stroke="'+P.ink+'" stroke-width="3.2" stroke-dasharray="9 7" opacity=".4"/>';
      s += '<path d="M142 108 h36 M160 90 v36" stroke="'+P.ink+'" stroke-width="3.4" stroke-linecap="round" opacity=".35"/>';
      return s;
    },
    sparkle: function(P){
      let s = '<path d="M160 52 l14 44 44 14 -44 14 -14 44 -14 -44 -44 -14 44 -14 z" fill="'+P.accent+'" stroke="'+dark(P.accent)+'" stroke-width="3" stroke-linejoin="round"/>';
      s += '<path d="M246 74 l7 22 22 7 -22 7 -7 22 -7 -22 -22 -7 22 -7 z" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="2.6" stroke-linejoin="round" opacity=".8"/>';
      s += '<path d="M76 88 l5 16 16 5 -16 5 -5 16 -5 -16 -16 -5 16 -5 z" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="2.4" stroke-linejoin="round" opacity=".6"/>';
      return s;
    }
  };
  function scene(name, opt){
    opt = opt || {};
    const P = opt.p || PAL;
    const fn = SCENES[name];
    if(!fn) return svg(320, 200, '<circle cx="160" cy="100" r="40" fill="'+P.cloth+'" stroke="'+dark(P.cloth)+'" stroke-width="3"/>',
      'class="art art-scene" aria-hidden="true" focusable="false"');
    let inner = '';
    /* 背景：柔和径向渐变 */
    const gid = gradId();
    inner += '<defs><radialGradient id="'+gid+'" cx="50%" cy="40%" r="70%">'+
      '<stop offset="0%" stop-color="#fff" stop-opacity=".9"/><stop offset="100%" stop-color="'+P.paper+'" stop-opacity=".35"/>'+
      '</radialGradient></defs>';
    inner += '<rect width="320" height="200" fill="url(#'+gid+')"/>';
    inner += fn(P);
    return svg(320, 200, inner, 'class="art art-scene" role="img" aria-label="' + (opt.label || name) + '"');
  }

  /* ============================================================
     Canvas 导出：SVG → data-URI → Image → drawImage（不污染画布）
     ============================================================ */
  function svgToImage(svgStr){
    return new Promise((resolve, reject)=>{
      try{
        const img = new Image();
        img.onload = ()=>resolve(img);
        img.onerror = (e)=>reject(e);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
      }catch(e){ reject(e); }
    });
  }
  async function drawArt(ctx, svgStr, x, y, w, h){
    try{
      const img = await svgToImage(svgStr);
      ctx.drawImage(img, x, y, w, h);
      return true;
    }catch(e){ return false; }
  }

  /* ============================================================
     大厅缩略图：每个游戏一枚专属 SVG（120×120，圆角底板 + 主体图形）
     ============================================================ */
  const THUMBS = {
    a1:{icon:'emotion_cards', tint:'#FBE9E7', main:'#E4736F'},
    a3:{icon:'weather_sun',  tint:'#FBF3DC', main:'#E2A93B'},
    b1:{icon:'megaphone',     tint:'#E9F6F3', main:'#3E9C8C'},
    b2:{icon:'cloud',         tint:'#E8F2FA', main:'#6E8CD6'},
    c1:{icon:'glasses',       tint:'#FBEDF2', main:'#C77B9C'},
    c3:{icon:'speech_bubbles',tint:'#E7F4F7', main:'#3E9C8C'},
    c4:{icon:'gift',          tint:'#FDF0EE', main:'#E4736F'},
    d1:{icon:'shell_turtle',  tint:'#EAF3EC', main:'#6E8CD6'},
    d2:{icon:'jar_heart',     tint:'#E9F1FA', main:'#6E8CD6'},
    d3:{icon:'fire_extinguisher', tint:'#FDF0E8', main:'#E4736F'},
    d4:{icon:'change',        tint:'#F0EDFB', main:'#9C5476'},
    e1:{icon:'peace_note',    tint:'#FBEDF2', main:'#C77B9C'},
    f1:{icon:'heart',         tint:'#FDF0EE', main:'#E4736F'},
    f2:{icon:'agenda',        tint:'#EEF0FC', main:'#9C5476'},
    f4:{icon:'chores_broom',  tint:'#E9F6F0', main:'#9C5476'},
    a2:{icon:'emotion_words', tint:'#FBE9E7', main:'#E4736F'},
    a4:{icon:'hand',          tint:'#FBEDE4', main:'#E2A93B'},
    a5:{icon:'think',         tint:'#FBEDF2', main:'#C77B9C'},
    a6:{icon:'mirror_face',   tint:'#FDF0EE', main:'#E4736F'},
    b3:{icon:'movie',         tint:'#FBF3DC', main:'#E2A93B'},
    b4:{icon:'palette',       tint:'#F0EDFB', main:'#9C5476'},
    b5:{icon:'microphone',    tint:'#E9F6F3', main:'#3E9C8C'},
    c2:{icon:'magnifier',     tint:'#E7F4F7', main:'#3E9C8C'},
    c5:{icon:'books',         tint:'#EEF0FC', main:'#6E8CD6'},
    c6:{icon:'hug',           tint:'#FDF0EE', main:'#E4736F'},
    d5:{icon:'thermometer',   tint:'#EAF3EC', main:'#6E8CD6'},
    e2:{icon:'handshake',     tint:'#F0EDFB', main:'#9C5476'},
    e3:{icon:'sorry_card',    tint:'#FBEDF2', main:'#C77B9C'},
    e4:{icon:'tower',         tint:'#E8F2FA', main:'#6E8CD6'},
    f3:{icon:'family',        tint:'#FDF0E8', main:'#E2A93B'},
    g1:{icon:'handshake',     tint:'#E8F7EF', main:'#2FA36B'},
    g2:{icon:'refresh',       tint:'#E8F7EF', main:'#2FA36B'},
    g3:{icon:'medal',         tint:'#E8F7EF', main:'#2FA36B'},
    g4:{icon:'heart',         tint:'#E8F7EF', main:'#2FA36B'},
    g5:{icon:'backpack',      tint:'#E8F7EF', main:'#2FA36B'},
    g6:{icon:'hug2',          tint:'#E8F7EF', main:'#2FA36B'},
    g7:{icon:'magnifier',     tint:'#E8F7EF', main:'#2FA36B'},
    g8:{icon:'wait',          tint:'#E8F7EF', main:'#2FA36B'},
    g9:{icon:'bulb',          tint:'#E8F7EF', main:'#2FA36B'},
    g10:{icon:'sorry_card',   tint:'#E8F7EF', main:'#2FA36B'},
    g11:{icon:'family',       tint:'#E8F7EF', main:'#2FA36B'},
    g12:{icon:'flag',         tint:'#E8F7EF', main:'#2FA36B'},
    g13:{icon:'gift',         tint:'#E8F7EF', main:'#2FA36B'},
    g14:{icon:'change',       tint:'#E8F7EF', main:'#2FA36B'},
    g15:{icon:'lock',         tint:'#E8F7EF', main:'#2FA36B'},
    g16:{icon:'running',      tint:'#E8F7EF', main:'#2FA36B'},
    g17:{icon:'trophy',       tint:'#E8F7EF', main:'#2FA36B'},
    g18:{icon:'note',         tint:'#E8F7EF', main:'#2FA36B'},
    g19:{icon:'rocket',       tint:'#E8F7EF', main:'#2FA36B'},
    g20:{icon:'talk',         tint:'#E8F7EF', main:'#2FA36B'}
  };
  function thumb(gameId, opt){
    opt = opt || {};
    const t = THUMBS[gameId] || {icon:'star', tint:'#F4EADB', main:'#E4736F'};
    const P = opt.p || PAL;
    const gid = gradId();
    let s = '<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="1" y2="1">'+
      '<stop offset="0%" stop-color="'+t.tint+'"/>'+
      '<stop offset="100%" stop-color="'+light(t.tint, 6)+'"/></linearGradient></defs>';
    s += '<rect x="4" y="4" width="112" height="112" rx="26" fill="url(#'+gid+')" stroke="'+t.main+'" stroke-width="2.4"/>';
    /* 主体图形：放大并居中 */
    const inner = icon(t.icon, {p: Object.assign({}, P, {cloth: t.main, accent: t.main})});
    const m = inner.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
    if(m){
      const body = m[1].replace(/<svg[^>]*>/,'');
      s += '<g transform="translate(30,30) scale(1.25)">' + body + '</g>';
    }
    /* 装饰小点：手绘绘本风的活泼感 */
    s += '<circle cx="22" cy="24" r="3" fill="'+t.main+'" opacity=".35"/>';
    s += '<circle cx="98" cy="92" r="4" fill="'+t.main+'" opacity=".25"/>';
    s += '<path d="M92 20 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 z" fill="'+t.main+'" opacity=".4"/>';
    return svg(120, 120, s, 'class="art art-thumb" role="img" aria-label="' + (opt.label || gameId) + ' 示意图"');
  }

  return {
    PALETTES, palette, svg, face, faceInner, icon, symbol, person, role, scene, thumb,
    ICONS, ROLES, THUMBS, dark, light, hsl, drawArt, svgToImage
  };
})();
/* 挂载到 window，便于调试与自动化验证 */
window.ART = ART;
