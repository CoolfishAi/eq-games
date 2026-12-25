/* ============================================================
   eq-games SFX · WebAudio 实时合成（零音频文件）
   接口：SFX.play(name, opt) / SFX.unlock() / SFX.setEnabled(v) / SFX.isOn()
   伦理：不提供 "wrong" 错误音，统一用 gentle 温和提示音
   ============================================================ */
const SFX = (function(){
  let ctx=null, master=null, enabled=true, unlocked=false;

  function ensure(){
    if(ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    try{
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }catch(e){ ctx=null; }
    return ctx;
  }

  /* 浏览器自动播放策略：必须在用户手势内解锁 */
  function unlock(){
    const c = ensure();
    if(!c) return;
    if(c.state === 'suspended'){ try{ c.resume(); }catch(e){} }
    if(!unlocked){
      try{
        const b = c.createBuffer(1, 1, c.sampleRate);
        const s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0);
        unlocked = true;
      }catch(e){}
    }
  }
  ['pointerdown','touchstart','keydown'].forEach(ev=>{
    document.addEventListener(ev, unlock, {once:true, passive:true});
  });
  document.addEventListener('visibilitychange', function(){
    if(!ctx) return;
    try{
      if(document.hidden) ctx.suspend();
      else if(enabled) ctx.resume();
    }catch(e){}
  });
  window.addEventListener('pagehide', function(){
    if(ctx){ try{ ctx.close(); }catch(e){} }
  });

  /* 单音：波形 + 频率包络 + ADSR */
  function tone(o){
    const c = ensure();
    if(!c || !enabled || c.state !== 'running') return;
    try{
      const t0 = c.currentTime + (o.delay||0);
      const dur = o.dur || 0.2;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f0, t0);
      if(o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1,o.f1), t0 + (o.sweep || dur));
      const A = o.attack || 0.008, D = dur, R = o.release || 0.06;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t0 + A);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + A + D + R);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + A + D + R + 0.02);
    }catch(e){}
  }

  /* 噪声：滤波白噪（翻牌/抽卡/呼吸气流） */
  function noise(o){
    const c = ensure();
    if(!c || !enabled || c.state !== 'running') return;
    try{
      const t0 = c.currentTime + (o.delay||0), dur = o.dur || 0.2;
      const len = Math.max(1, Math.ceil(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for(let i=0;i<len;i++) d[i] = (Math.random()*2-1);
      const src = c.createBufferSource(); src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = o.filter || 'bandpass';
      bp.frequency.setValueAtTime(o.f0 || 1200, t0);
      if(o.f1) bp.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
      bp.Q.value = o.q || 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(o.vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    }catch(e){}
  }

  const RECIPES = {
    click:    [{n:0, type:'sine', f0:880, f1:1180, sweep:.06, dur:.06, vol:.10}],
    tap:      [{n:0, type:'triangle', f0:520, f1:660, sweep:.05, dur:.05, vol:.09}],
    flip:     [{n:1, filter:'bandpass', q:1.4, f0:2600, f1:700, dur:.18, vol:.10}],
    correct:  [
      {n:0, type:'sine',     f0:660,  dur:.30, vol:.13, delay:0},
      {n:0, type:'triangle', f0:880,  dur:.30, vol:.11, delay:.07},
      {n:0, type:'sine',     f0:1320, dur:.30, vol:.10, delay:.14}
    ],
    /* 温和下行音，替代"错误音"——避免惩罚性听觉信号 */
    gentle:   [{n:0, type:'sine', f0:392, f1:330, sweep:.26, dur:.26, vol:.07}],
    star:     [
      {n:0, type:'triangle', f0:1200, dur:.25, vol:.11, delay:0},
      {n:0, type:'triangle', f0:1800, dur:.25, vol:.09, delay:.08}
    ],
    lamp:     [{n:0, type:'triangle', f0:660, f1:990, sweep:.35, dur:.40, vol:.10}],
    tick:     [{n:0, type:'sine', f0:800, dur:.03, vol:.07}],
    draw:     [
      {n:1, filter:'bandpass', q:1.2, f0:1200, f1:2400, dur:.28, vol:.09},
      {n:0, type:'sine', f0:880, dur:.12, vol:.08, delay:.02}
    ],
    celebrate:[
      {n:0, type:'sine', f0:523, dur:.30, vol:.12, delay:0},
      {n:0, type:'sine', f0:587, dur:.30, vol:.12, delay:.06},
      {n:0, type:'sine', f0:659, dur:.30, vol:.11, delay:.12},
      {n:0, type:'sine', f0:784, dur:.35, vol:.11, delay:.18},
      {n:0, type:'sine', f0:880, dur:.40, vol:.10, delay:.24}
    ],
    breatheIn: [
      {n:1, filter:'lowpass', q:.8, f0:400, f1:1400, dur:4.0, vol:.05},
      {n:0, type:'sine', f0:196, f1:262, sweep:4.0, dur:4.0, vol:.05}
    ],
    breatheHold: [{n:0, type:'sine', f0:440, dur:.15, vol:.06}],
    breatheOut: [
      {n:1, filter:'lowpass', q:.8, f0:1400, f1:350, dur:6.0, vol:.05},
      {n:0, type:'sine', f0:262, f1:196, sweep:6.0, dur:6.0, vol:.05}
    ]
  };

  /* opt.dur（毫秒）覆盖整个音效的时长：
     按配方内各层相对比例缩放 dur / sweep，
     使"呼吸"类音效能与页面节奏秒数严格对齐（吸气 3s → 气流与音高都走 3s）。
     未传 opt.dur 时行为完全不变。 */
  function scaleByDur(recipe, ms){
    if(!recipe || !recipe.length) return recipe;
    let span=0;
    recipe.forEach(p => { span = Math.max(span, p.dur||0); });
    if(!span) return recipe;
    const k = (ms/1000) / span;
    return recipe.map(p => {
      const q = Object.assign({}, p);
      if(p.dur) q.dur = p.dur * k;
      if(p.sweep) q.sweep = p.sweep * k;
      return q;
    });
  }

  function play(name, opt){
    const r = RECIPES[name];
    if(!r) return;
    try{
      const parts = opt && opt.dur ? scaleByDur(r, opt.dur) : r;
      parts.forEach(p => (p.n ? noise(p) : tone(p)));
    }catch(e){}
  }

  return {
    play, unlock, ensure,
    isOn: ()=>enabled,
    setEnabled(v){ enabled = !!v; if(ctx){ try{ enabled ? ctx.resume() : ctx.suspend(); }catch(e){} } },
    toggle(){ this.setEnabled(!enabled); return enabled; }
  };
})();
/* 挂载到 window，便于调试与自动化验证 */
window.SFX = SFX;

/* ============================================================
   偏好持久化（全局开关，跨 16 页共享）
   键名 eq_sound / eq_haptics —— 与现有 27 个 eq_* 键无冲突
   ============================================================ */
const PREF = {
  get(k, d){
    try{ const v = localStorage.getItem(k); return v === null ? d : (v === '1' || v === 'true'); }
    catch(e){ return d; }
  },
  set(k, v){ try{ localStorage.setItem(k, v ? '1' : '0'); }catch(e){} }
};
window.PREF = PREF;

/* 音效总开关初始化 */
SFX.setEnabled(PREF.get('eq_sound', true));

/* ============================================================
   统一震动反馈 —— 只用于正向/中性操作，"再试一次"路径不震动
   ============================================================ */
const HAP = {
  tap:12, ok:[28,50,28], flip:18, draw:[16,40,16],
  star:[20,60,20,60,40], calm:20
};
function buzz(pattern){
  if(!PREF.get('eq_haptics', true)) return;
  if(!navigator.vibrate) return;
  try{ navigator.vibrate(pattern); }catch(e){}
}

/* ============================================================
   统一朗读（rate 0.92，a1/a3 也可用）
   ============================================================ */
function speak(text, opt){
  if(!SFX.isOn() || !text) return;
  try{
    if(!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'zh-CN';
    u.rate = (opt && opt.rate) || 0.92;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  }catch(e){}
}

/* ============================================================
   统一 toast（带 aria-live）
   ============================================================ */
let __toastTimer = null;
function toast(msg, tone){
  try{
    let el = document.getElementById('toast');
    if(!el){
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role','status');
      el.setAttribute('aria-live','polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'toast' + (tone ? ' toast--' + tone : '');
    el.classList.add('show');
    clearTimeout(__toastTimer);
    __toastTimer = setTimeout(()=>{ el.classList.remove('show'); }, 1900);
  }catch(e){}
}

/* ============================================================
   音效开关按钮（每页一个，状态全局共享）
   用法：container.insertAdjacentHTML('beforeend', soundToggleHTML())
   ============================================================ */
function soundToggleHTML(){
  const on = SFX.isOn();
  const ico = on ? 'volume_on' : 'volume_off';
  const art = (window.ART && typeof ART.symbol === 'function')
    ? ART.symbol(ico, {color:'currentColor'})
    : (on ? '🔊' : '🔇');
  return '<button class="sound-btn" id="soundBtn" type="button" aria-label="'+(on?'关闭声音（朗读与音效）':'打开声音（朗读与音效）')+'" aria-pressed="'+(on?'true':'false')+'" '+
    'style="margin-left:auto;min-width:48px;min-height:48px;display:inline-flex;align-items:center;justify-content:center;'+
    'border-radius:999px;border:2px solid var(--paper-edge);background:var(--surface);cursor:pointer;font-size:20px;color:var(--ink-2)">'+
    art + '</button>';
}
function bindSoundToggle(root){
  const btn = (root || document).querySelector('#soundBtn');
  if(!btn) return;
  btn.addEventListener('click', function(){
    const on = SFX.toggle();
    PREF.set('eq_sound', on);
    if(window.ART && typeof ART.symbol === 'function'){
      btn.innerHTML = ART.symbol(on ? 'volume_on' : 'volume_off', {color:'currentColor'});
      btn.setAttribute('aria-label', on ? '关闭声音（朗读与音效）' : '打开声音（朗读与音效）');
    } else {
      btn.textContent = on ? '🔊' : '🔇';
    }
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if(on) SFX.play('tap');
  });
}
