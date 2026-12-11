/* ============================================================
   eq-games 舞台运行时 · UI
   tools/src/ui.js  —— 由 sync.mjs 注入到 data-ui="v2" 的页面

   分工：页面只写"内容与判定"，这个文件负责"长什么样、怎么动"。
   页面 JS 里不应再出现 <div class="tile"> 这类结构拼接，改用 UI.* API。
   ============================================================ */
window.UI = (function () {

  /* ---------------- 图标精灵 ---------------- */
  var SYM = {
    flame: '<path fill="currentColor" d="M12 2s1.5 3.2 1.5 5.2c0 1.4-1 2.3-1 3.6 0 .9.6 1.5 1.3 1.5 1 0 1.7-.9 1.7-2 1.4 1.6 2.3 3.4 2.3 5.4A7.8 7.8 0 0 1 12 22a7.8 7.8 0 0 1-7.8-6.3c0-3.4 2.4-5.2 3.6-7.4C9 6 12 2 12 2Z"/>',
    star: '<path fill="currentColor" d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z"/>',
    gear: '<path fill="currentColor" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm9 3.5c0-.6-.1-1.2-.2-1.8l2-1.5-2-3.4-2.3 1a8.9 8.9 0 0 0-3-1.7L15 2H9l-.5 2.6c-1.1.4-2.1 1-3 1.7l-2.3-1-2 3.4 2 1.5a9.6 9.6 0 0 0 0 3.6l-2 1.5 2 3.4 2.3-1c.9.7 1.9 1.3 3 1.7L9 22h6l.5-2.6a8.9 8.9 0 0 0 3-1.7l2.3 1 2-3.4-2-1.5c.1-.6.2-1.2.2-1.8Z"/>',
    check: '<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.5 5 5L20 7"/>',
    lock: '<path fill="currentColor" d="M7 10V7.5a5 5 0 0 1 10 0V10h.5A2.5 2.5 0 0 1 20 12.5v6A2.5 2.5 0 0 1 17.5 21h-11A2.5 2.5 0 0 1 4 18.5v-6A2.5 2.5 0 0 1 6.5 10H7Zm2.4 0h5.2V7.5a2.6 2.6 0 0 0-5.2 0V10Z"/>',
    close: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/>',
    heart: '<path fill="currentColor" d="M12 21s-8-4.9-8-10.2A4.8 4.8 0 0 1 12 7.5a4.8 4.8 0 0 1 8 3.3C20 16.1 12 21 12 21Z"/>',
    sound: '<path fill="currentColor" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4v-5Zm12.4-2a6.2 6.2 0 0 1 0 9.2l-1.3-1.6a4 4 0 0 0 0-6l1.3-1.6Z"/>',
    mute: '<path fill="currentColor" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4v-5Zm11.3.2 1.4 1.4L18.1 13l1.4-1.9 1.4 1.4-1.4 1.9 1.4 1.9-1.4 1.4-1.4-1.9-1.4 1.9-1.4-1.4 1.4-1.9-1.4-1.9Z"/>',
    map: '<path fill="currentColor" d="m3 6 6-2.5 6 2.5 6-2.5v14L15 20l-6-2.5L3 20V6Zm6 1v10.4l6 2.4V9.4L9 7Z"/>',
    trophy: '<path fill="currentColor" d="M7 4h10v3h3v3a4 4 0 0 1-3.6 4A6 6 0 0 1 13 17v2h3v2H8v-2h3v-2a6 6 0 0 1-3.4-3A4 4 0 0 1 4 10V7h3V4Zm0 5H6v1a2 2 0 0 0 1 1.7V9Zm10 0v2.7A2 2 0 0 0 18 10V9h-1Z"/>',
    user: '<path fill="currentColor" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.5-8 5.6V21h16v-1.4c0-3.1-3.6-5.6-8-5.6Z"/>',
    sparkle: '<path fill="currentColor" d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5L3.5 11 10 9l2-6.5Z"/>',
    play: '<path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5Z"/>',
    refresh: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5"/>',
    clock: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13.5V12l3.2 2"/>',
    book: '<path fill="currentColor" d="M4 4h6a3 3 0 0 1 2 .8A3 3 0 0 1 14 4h6v15h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4V4Zm2 2v11h4c.7 0 1.4.2 2 .5V6.5A1 1 0 0 0 11 6H6Zm12 0h-5a1 1 0 0 0-1 .5v10.5c.6-.3 1.3-.5 2-.5h4V6Z"/>',
    left: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 5 8 12l7 7"/>',
    right: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m9 5 7 7-7 7"/>',
    bulb: '<path fill="currentColor" d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2Zm-2.5 18h5v1a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 21v-1Z"/>',
    /* 思考气泡：大厅「专业审校中」节点用 */
    think: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M12 3.2a8.2 8.2 0 0 0-4.9 14.8L6.4 21l3.2-1.4A8.2 8.2 0 1 0 12 3.2Z"/><circle cx="8.7" cy="11.7" r="1.25" fill="currentColor"/><circle cx="12" cy="11.7" r="1.25" fill="currentColor"/><circle cx="15.3" cy="11.7" r="1.25" fill="currentColor"/>',
    /* 问号：g20 未点亮的勇气星位用 */
    question: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9 9.3a3.1 3.1 0 1 1 4.7 2.7c-1 .6-1.7 1.2-1.7 2.4v.4"/><circle cx="12" cy="18.3" r="1.5" fill="currentColor"/>'
  };
  var spriteReady = false;
  function sprite() {
    if (spriteReady || typeof document === 'undefined') return;
    spriteReady = true;
    var s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    for (var k in SYM) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + SYM[k] + '</symbol>';
    document.body.insertAdjacentHTML('afterbegin', s + '</defs></svg>');
  }

  /* ---------------- 素材字典 ---------------- */
  var EMO_LABEL = {
    happy: '开心', sad: '难过', angry: '生气', fear: '害怕',
    surprise: '惊讶', wronged: '委屈', proud: '自豪', shy: '害羞',
    calm: '平静', excited: '兴奋', disappointed: '失望', touched: '感动'
  };
  var store = null;
  function assets() {
    if (store) return store;
    store = {};
    var el = document.getElementById('eq-assets');
    if (el) { try { store = JSON.parse(el.textContent || '{}'); } catch (e) { store = {}; } }
    return store;
  }
  function asset(key) {
    var s = assets()[key];
    if (s) return s;
    /* 开发期（kit 页）没有内联素材，退回路径表 */
    if (typeof window !== 'undefined' && window.__EQ_ASSETS) return window.__EQ_ASSETS[key] || '';
    return '';
  }

  /* 情绪头像：优先精确命中，退到平静，再退到站姿整身 */
  function mascot(emo) {
    return asset('cat-' + (emo || 'calm')) || asset('cat-calm') || asset('cat-pose-stand');
  }
  /* 姿势整身：stand / cheer / wave / think / sad / point */
  function pose(p) {
    return asset('cat-pose-' + (p || 'stand')) || asset('cat-pose-stand');
  }
  function img(src, cls, alt) {
    if (!src) return '';
    return '<img class="' + (cls || '') + '" src="' + src + '" alt="' + (alt || '') + '" draggable="false">';
  }
  /* 小头像徽章（章节卡、家长卡用） */
  function avatar(emo) { return img(mascot(emo || 'happy'), '', ''); }

  function icon(name, cls) {
    sprite();
    /* 默认按字宽给尺寸，并带上 viewBox：这样没写 CSS 尺寸的容器里
       图标也不会按 SVG 默认的 300x150 撑开（g17 的 chip、g18 的存折
       都踩过这个坑）。页面/组件里显式写的 width/height 仍然优先。 */
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" width="1em" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
  }

  /* ---------------- 屏幕切换 ---------------- */
  function screen(id) {
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.remove('on');
    var el = document.getElementById('s-' + id) || document.getElementById(id);
    if (el) el.classList.add('on');
    if (window.scrollTo) window.scrollTo(0, 0);
    return el;
  }

  /* ---------------- HUD ---------------- */
  function hud(o) {
    o = o || {};
    var h = '<div class="hud">';
    if (o.streak != null) h += '<span class="pill pill--flame">' + icon('flame') + o.streak + '</span>';
    if (o.stars != null) h += '<span class="pill pill--coin"><span style="color:var(--c-yellow)">' + icon('star') + '</span>' + o.stars + '</span>';
    if (o.extra) h += o.extra;
    if (o.settings !== false) h += '<button class="icon-btn" aria-label="设置" onclick="' + (o.onSettings || 'UI.toast(\'设置还没打开\')') + '">' + icon('gear') + '</button>';
    return h + '</div>';
  }

  /* ---------------- 进度 / 心 ---------------- */
  function progress(n, total) {
    var p = total ? Math.max(0, Math.min(1, n / total)) : 0;
    return '<div class="pbar"><i style="width:' + (p * 100).toFixed(1) + '%"></i></div>';
  }
  function hearts(left, max) {
    max = max || 3;
    var h = '<div class="hearts">';
    for (var i = 0; i < max; i++) h += icon('heart', i < left ? '' : 'off');
    return h + '</div>';
  }

  /* ---------------- 关卡预告（半屏 sheet） ---------------- */
  /* ---------------- 弹层：Esc 关闭 + 焦点进入/归还 ----------------
     role="dialog" aria-modal="true" 声称了模态行为，就得真的给：打开时焦点进弹层，
     Esc 能关，关掉把焦点还给触发它的那个按钮。 */
  var _prevFocus = null;
  function _onSheetEsc(e) { if (e.key === 'Escape') { e.preventDefault(); closeSheet(); } }
  function _bindSheetA11y() {
    try { _prevFocus = document.activeElement; } catch (e) { _prevFocus = null; }
    document.addEventListener('keydown', _onSheetEsc);
    var x = document.getElementById('eqSheetX');
    if (x) {
      x.onclick = closeSheet;
      setTimeout(function () { try { x.focus(); } catch (e) { } }, 40);
    }
  }
  function _unbindSheetA11y() {
    document.removeEventListener('keydown', _onSheetEsc);
    if (_prevFocus && _prevFocus.focus) { try { _prevFocus.focus(); } catch (e) { } }
    _prevFocus = null;
  }
  function stage(o) {
    o = o || {};
    var mask = document.getElementById('eq-sheet');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'eq-sheet';
      mask.className = 'sheet-mask';
      document.body.appendChild(mask);
    }
    mask.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + (o.title || '关卡') + '">' +
      '<button class="close" id="eqSheetX" aria-label="关闭">' + icon('close') + '</button>' +
      (o.title ? '<h2>' + o.title + '</h2>' : '') +
      '<div class="goal"><span class="avatar">' + avatar(o.emo || 'happy') + '</span><p>' + (o.goal || '') + '</p></div>' +
      (o.parentTip ? '<div class="parent" style="margin-bottom:14px">家长引导语：' + o.parentTip + '</div>' : '') +
      '<button class="btn" id="eqStageGo">' + (o.cta || '开始') + '</button>' +
      '</div>';
    requestAnimationFrame(function () { mask.classList.add('show'); });
    _bindSheetA11y();
    var go = document.getElementById('eqStageGo');
    if (go) go.onclick = function () {
      mask.classList.remove('show');
      _unbindSheetA11y();
      if (o.onStart) setTimeout(o.onStart, 180); else setTimeout(function () { mask.innerHTML = ''; }, 320);
    };
    return mask;
  }
  var _sheetClearTimer = null;
  function closeSheet() {
    var m = document.getElementById('eq-sheet');
    if (m) {
      m.classList.remove('show');
      if (_sheetClearTimer) { clearTimeout(_sheetClearTimer); _sheetClearTimer = null; }
      _sheetClearTimer = setTimeout(function () { m.innerHTML = ''; }, 320);
    }
    _unbindSheetA11y();
  }
  /* 通用半屏弹层：内容自己拼，外壳与动画走这里 */
  function sheet(html) {
    var mask = document.getElementById('eq-sheet');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'eq-sheet';
      mask.className = 'sheet-mask';
      document.body.appendChild(mask);
    }
    if (_sheetClearTimer) { clearTimeout(_sheetClearTimer); _sheetClearTimer = null; }
    mask.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' +
      '<button class="close" id="eqSheetX" aria-label="关闭">' + icon('close') + '</button>' +
      html + '</div>';
    mask.onclick = function (e) { if (e.target === mask) closeSheet(); };
    requestAnimationFrame(function () { mask.classList.add('show'); });
    _bindSheetA11y();
    return mask;
  }

  /* ---------------- 反馈条 ---------------- */
  var fbEl = null, fbCb = null;
  function feedback(o) {
    o = o || {};
    var _tt = document.getElementById('eq-toast');
    if (_tt) _tt.classList.remove('show');
    if (!fbEl) {
      fbEl = document.createElement('div');
      fbEl.className = 'feedback';
      fbEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(fbEl);
    }
    var kind = o.kind === 'soft' ? 'soft' : 'good';
    fbEl.className = 'feedback ' + kind;
    fbEl.innerHTML =
      '<div class="row">' +
        '<span class="em">' + icon(kind === 'good' ? 'check' : 'sparkle') + '</span>' +
        '<div><h3>' + (o.title || '') + '</h3>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' +
      '</div>' +
      '<button class="btn" id="eqFbBtn">' + (o.cta || (kind === 'good' ? '继续' : '再试一次')) + '</button>';
    fbCb = o.onAction || null;
    document.getElementById('eqFbBtn').onclick = function () {
      fbEl.classList.remove('show');
      var cb = fbCb; fbCb = null;
      if (cb) setTimeout(cb, 160);
    };
    requestAnimationFrame(function () { fbEl.classList.add('show'); });
    return fbEl;
  }

  /* ---------------- 结算 ---------------- */
  function result(o) {
    o = o || {};
    var stars = o.stars == null ? 3 : o.stars;
    var s = '<div class="result view-enter">';
    var cheer = pose('cheer');
    if (cheer) s += '<img class="mascot" src="' + cheer + '" alt="" draggable="false">';
    s += '<div class="stars">';
    for (var i = 0; i < 3; i++) s += icon('star', i < stars ? '' : 'dim');
    s += '</div>';
    s += '<h1>' + (o.title || '过关啦！') + '</h1>';
    if (o.sub) s += '<p>' + o.sub + '</p>';
    /* 可选：结算页朗读。只有传了 speakText 的页面才出现这个按钮，
       其余页面渲染结果与之前完全一致。 */
    if (o.speakText) s += '<button type="button" class="speak" id="eqSpeak">' + icon('sound') + '读给我听</button>';
    if (o.gains && o.gains.length) {
      s += '<div class="score">';
      for (var j = 0; j < o.gains.length; j++) {
        s += '<span>' + icon(o.gains[j].icon || 'star') + o.gains[j].text + '</span>';
      }
      s += '</div>';
    }
    s += '<div class="actions">';
    s += '<button class="btn" id="eqNext">' + (o.nextText || '继续下一关') + '</button>';
    s += '<button class="btn btn--ghost" id="eqRetry">' + (o.retryText || '再玩一次') + '</button>';
    s += '</div></div>';
    return s;
  }
  /* 结算页挂载 + 撒花（页面拿 HTML 之后调一次） */
  function mountResult(host, o) {
    var _fb = document.querySelector('.feedback');
    if (_fb) _fb.classList.remove('show');
    host.innerHTML = result(o);
    var n = document.getElementById('eqNext'), r = document.getElementById('eqRetry');
    if (n && o.onNext) n.onclick = o.onNext;
    if (r && o.onRetry) r.onclick = o.onRetry;
    var sp = document.getElementById('eqSpeak');
    if (sp && o.speakText) sp.onclick = function () {
      speak(o.speakText);
      if (window.SFX) { try { window.SFX.play('click'); } catch (e) {} }
    };
    confetti();
    recordStars(o);
  }

  /* 连续天数：只在结算时写。
     今天第一次结算 → 昨天结算过就 +1，否则从 1 重新起算；今天我算过了就不再动。 */
  function recordStreak() {
    try {
      var today = new Date().toDateString();
      var d = null;
      try { d = JSON.parse(localStorage.getItem('eq_streak') || 'null'); } catch (e) { d = null; }
      if (d && d.date === today) return;
      var yest = new Date(Date.now() - 86400000).toDateString();
      var n = (d && d.date === yest) ? (parseInt(d.n, 10) || 1) + 1 : 1;
      localStorage.setItem('eq_streak', JSON.stringify({ date: today, n: n }));
    } catch (e) {}
  }

  /* 记星级：大厅/成就页靠它算真实星星数。
     页面不必自己存，只要走 mountResult 就会写一条 eq_stars_<当前页目录>。 */
  function recordStars(o) {
    recordStreak();
    try {
      var seg = (location.pathname.split('/').filter(Boolean).slice(-2)[0]) || '';
      if (!seg || seg === 'games' || seg === 'src') return;
      var st = Math.max(1, Math.min(3, parseInt(o.stars, 10) || 3));
      var key = 'eq_stars_' + seg;
      var prev = parseInt(localStorage.getItem(key), 10) || 0;
      if (st > prev) localStorage.setItem(key, String(st));
    } catch (e) {}
  }

  /* ---------------- 撒花 ---------------- */
  function confetti() {
    var box = document.createElement('div');
    box.className = 'confetti';
    var colors = ['#58CC02', '#1CB0F6', '#FFC800', '#CE82FF', '#FF6FA5', '#FF9600'];
    for (var i = 0; i < 22; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() < 0.5 ? Math.random() * 26 : 74 + Math.random() * 24) + 'vw';
      s.style.background = colors[i % colors.length];
      s.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
      s.style.animationDelay = (0.2 + Math.random() * 0.6) + 's';
      s.style.width = (5 + Math.random() * 6) + 'px';
      s.style.height = (7 + Math.random() * 8) + 'px';
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3600);
  }

  /* ---------------- 朗读 / toast ---------------- */
  function speak(text) {
    try { if (localStorage.getItem('eq_tts') === '0') return; } catch (e) {}
    /* 判值不判键：有些 WebView 里 speechSynthesis 存在但为 null，
       'in window' 会放过它，下一行 cancel() 就抛了 */
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      if (!speak._warned) { speak._warned = 1; toast('这台设备不支持朗读'); }
      return;
    }
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN'; u.rate = 0.92;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  var toastTimer = null;
  function toast(text, kind) {
    var t = document.getElementById('eq-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'eq-toast';
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.className = 'toast' + (kind ? ' toast--' + kind : '');
    t.textContent = text;
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------------- 工具 ---------------- */
  function shuffle(a) {
    var r = a.slice();
    for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = r[i]; r[i] = r[j]; r[j] = t; }
    return r;
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* ---------------- 封面朗读 ----------------
     g 族 11 页的 .lead 是「头像 + 标题 + 为什么玩」的纵向块，结构一致；
     其余页的 .lead 只是一个说明段落（<p>），不能动。
     只处理「不是 <p>、且含 <h2>」的封面块，挂一个「听一听」读整块文字。 */
  function coverNarrate() {
    var lead = document.querySelector('.lead');
    if (!lead || lead.tagName === 'P' || lead.querySelector('.speak')) return;
    var h = lead.querySelector('h2');
    if (!h) return;
    var text = (lead.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 4) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'speak';
    b.setAttribute('aria-label', '朗读这一页的说明');
    b.innerHTML = icon('sound') + '听一听';
    b.onclick = function () { speak(text); if (window.SFX) { try { window.SFX.play('click'); } catch (e) {} } };
    lead.appendChild(b);
  }

  /* 挂载时补齐精灵 */
  if (typeof document !== 'undefined') {
    var ready = function () { sprite(); coverNarrate(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
    else ready();
  }

  return {
    icon: icon, sprite: sprite,
    asset: asset, mascot: mascot, pose: pose, avatar: avatar, img: img,
    EMO_LABEL: EMO_LABEL,
    screen: screen, hud: hud, progress: progress, hearts: hearts,
    stage: stage, closeSheet: closeSheet, sheet: sheet,
    feedback: feedback, result: result, mountResult: mountResult, confetti: confetti,
    speak: speak, toast: toast, shuffle: shuffle, el: el
  };
})();