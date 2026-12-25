/* ============================================================
   eq-games 舞台运行时 · UI（v3 奶油绘本）
   tools/src/ui.js  —— 由 sync.mjs 注入到 data-ui="v2" 的页面

   分工：页面只写"内容与判定"，这个文件负责"长什么样、怎么动"。
   页面 JS 里不应再出现 <div class="tile"> 这类结构拼接，改用 UI.* API。
   ============================================================ */
window.UI = (function () {

  /* ---------------- 图标精灵 ---------------- */
  var SYM = {
    flame: '<path fill="currentColor" d="M12 2s1.5 3.2 1.5 5.2c0 1.4-1 2.3-1 3.6 0 .9.6 1.5 1.3 1.5 1 0 1.7-.9 1.7-2 1.4 1.6 2.3 3.4 2.3 5.4A7.8 7.8 0 0 1 12 22a7.8 7.8 0 0 1-7.8-6.3c0-3.4 2.4-5.2 3.6-7.4C9 6 12 2 12 2Z"/>',
    star: '<path fill="currentColor" d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z"/>',
    gear: '<path fill="currentColor" fill-rule="evenodd" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm9 3.5c0-.6-.1-1.2-.2-1.8l2-1.5-2-3.4-2.3 1a8.9 8.9 0 0 0-3-1.7L15 2H9l-.5 2.6c-1.1.4-2.1 1-3 1.7l-2.3-1-2 3.4 2 1.5a9.6 9.6 0 0 0 0 3.6l-2 1.5 2 3.4 2.3-1c.9.7 1.9 1.3 3 1.7L9 22h6l.5-2.6a8.9 8.9 0 0 0 3-1.7l2.3 1 2-3.4-2-1.5c.1-.6.2-1.2.2-1.8Z"/>',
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
    question: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9 9.3a3.1 3.1 0 1 1 4.7 2.7c-1 .6-1.7 1.2-1.7 2.4v.4"/><circle cx="12" cy="18.3" r="1.5" fill="currentColor"/>',
    sticker: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M14.5 20H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7.5L14.5 20Z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M14 20v-4a2 2 0 0 1 2-2h4"/><path fill="currentColor" d="m11.5 8 .9 2 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3.9-2Z"/>',
    parent: '<circle cx="8.5" cy="7.5" r="2.8" fill="currentColor"/><path fill="currentColor" d="M3.5 18.5c0-2.8 2.2-5 5-5s5 2.2 5 5v1h-10v-1Z"/><circle cx="16.5" cy="10.2" r="2.1" fill="currentColor"/><path fill="currentColor" d="M13 18.8c0-2.1 1.6-3.8 3.6-3.8s3.6 1.7 3.6 3.8v.7H13v-.7Z"/>',
    tools: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M14.7 6.3a4 4 0 0 0 5 5l-2.3-2.3 1.4-1.4 2.3 2.3a4 4 0 0 0-5.4-5.4l-9.4 9.4a2.4 2.4 0 0 0 3.4 3.4l5-5Z"/>',
    home: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M3.5 10.8 12 3.8l8.5 7"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5.8 9.8v9.4a1.2 1.2 0 0 0 1.2 1.2h3.2v-5.2h3.6v5.2H17a1.2 1.2 0 0 0 1.2-1.2V9.8"/>',
    eye: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M2.5 12s3.6-6.2 9.5-6.2S21.5 12 21.5 12s-3.6 6.2-9.5 6.2S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
    chat: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3v-3H4.5A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5Z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M8 10h8M8 13.5h5"/>',
    leaf: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M19.5 4.5C11.5 4.5 6 8.5 5 16.5c0 1.2.8 2 2 2 8-.5 12.5-6 12.5-14Z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M5 19.5c2.2-3 5.5-5.8 9.8-8"/>',
    sun: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5"/>',
    walk: '<ellipse cx="8.2" cy="8" rx="2.1" ry="3.2" transform="rotate(-12 8.2 8)" fill="currentColor"/><circle cx="8.9" cy="13.2" r="1.3" fill="currentColor"/><ellipse cx="15.8" cy="13.6" rx="2.1" ry="3.2" transform="rotate(12 15.8 13.6)" fill="currentColor"/><circle cx="15.1" cy="18.8" r="1.3" fill="currentColor"/>',
    bookopen: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M12 6.5A4.8 4.8 0 0 0 8.5 5H3v12.8h5.5a3.5 3.5 0 0 1 3.5 2 3.5 3.5 0 0 1 3.5-2H21V5h-5.5A4.8 4.8 0 0 0 12 6.5Z"/><path fill="none" stroke="currentColor" stroke-width="2.2" d="M12 6.5v13.3"/>'
  };
  var spriteReady = false;
  function sprite() {
    if (spriteReady || typeof document === 'undefined') return;
    spriteReady = true;
    var s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    for (var k in SYM) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + SYM[k] + '</symbol>';
    document.body.insertAdjacentHTML('afterbegin', s + '</defs></svg>');
  }

  /* ---------------- 通用工具 ---------------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- 角色模式（孩子 / 家长） ---------------- */
  function role(nextRole) {
    var val = 'child';
    if (nextRole === 'parent' || nextRole === 'child') {
      val = nextRole;
      try { localStorage.setItem('eq_role', val); } catch (e) {}
    } else {
      try {
        if (localStorage.getItem('eq_role') === 'parent') val = 'parent';
      } catch (e) { val = 'child'; }
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.role = val;
    }
    return val;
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
  function avatar(emo) { return img(mascot(emo || 'happy'), '', ''); }

  function icon(name, cls) {
    sprite();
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

  /* ---------------- 弹层：Esc 关闭 + 焦点进入/归还 ---------------- */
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
    if (_sheetClearTimer) { clearTimeout(_sheetClearTimer); _sheetClearTimer = null; }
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
  /* 通用半屏弹层 */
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

  /* ---------------- 家长锦囊抽屉 & 页眉朗读 ---------------- */
  var _parentTipState = { title: '家长锦囊', items: [] };
  function openParentDrawer() {
    var items = _parentTipState.items && _parentTipState.items.length
      ? _parentTipState.items
      : ['玩的时候先听孩子自己怎么选，不急着纠正答案；结束时可以一起聊聊最像今天的一刻。'];
    var html = '<div class="parent-drawer">' +
      '<div class="pd-lead">' + icon('parent') + esc(_parentTipState.title || '家长锦囊') + '</div>';
    for (var i = 0; i < items.length; i++) {
      html += '<div class="pd-item">' + esc(items[i]) + '</div>';
    }
    html += '</div>';
    return sheet(html);
  }

  function parentTip(opts) {
    if (typeof opts === 'string') opts = { text: opts };
    opts = opts || {};
    var items = [];
    function addText(t) {
      var s = String(t || '').replace(/\s+/g, ' ').trim();
      if (s && items.indexOf(s) < 0) items.push(s);
    }
    if (opts.text) addText(opts.text);
    if (opts.items && opts.items.length) {
      for (var i = 0; i < opts.items.length; i++) addText(opts.items[i]);
    }
    if (opts.autoCollect !== false && typeof document !== 'undefined') {
      var nodes = document.querySelectorAll('.parent, .pnote, .parentnote, .tipcard');
      for (var j = 0; j < nodes.length; j++) {
        var elNode = nodes[j];
        if (elNode.closest && elNode.closest('#eq-sheet')) continue;
        if (elNode.closest && elNode.closest('[data-keep-visible="true"]')) continue;
        if (elNode.getAttribute && elNode.getAttribute('data-keep-visible') === 'true') continue;
        addText(elNode.textContent);
        elNode.classList.add('is-tucked');
      }
    }
    if (!items.length) {
      addText('玩的时候先听孩子自己怎么选，不急着纠正答案；结束时可以一起聊聊最像今天的一刻。');
    }
    _parentTipState = { title: opts.title || '家长锦囊', items: items };

    if (typeof document === 'undefined') return null;
    var whisper = document.querySelector('.pc-whisper');
    if (!whisper) {
      var leftPane = document.querySelector('.book-left');
      if (leftPane) {
        whisper = document.createElement('div');
        whisper.className = 'pc-whisper';
        leftPane.appendChild(whisper);
      }
    }
    if (whisper) whisper.textContent = items[0];

    var head = document.querySelector('.play-head');
    if (!head) return null;
    var btn = head.querySelector('.head-parent');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'head-parent';
      btn.setAttribute('aria-label', '家长锦囊');
      head.appendChild(btn);
    }
    btn.innerHTML = icon('parent') + '家长锦囊';
    btn.onclick = function () {
      try { if (document.activeElement !== btn) btn.focus(); } catch (e) {}
      openParentDrawer();
    };
    return btn;
  }

  function setNarrate(textOrFn) {
    if (typeof document === 'undefined') return null;
    var head = document.querySelector('.play-head');
    if (!head) return null;
    var btn = head.querySelector('.head-narrate');
    if (!textOrFn) {
      if (btn) btn.remove();
      return null;
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'head-narrate';
      btn.setAttribute('aria-label', '朗读提示');
      var parentBtn = head.querySelector('.head-parent');
      if (parentBtn) head.insertBefore(btn, parentBtn);
      else head.appendChild(btn);
    }
    btn.innerHTML = icon('sound') + '听一听';
    btn.onclick = function () {
      if (window.SFX) { try { window.SFX.play('click'); } catch (e) {} }
      if (typeof textOrFn === 'function') textOrFn();
      else speak(String(textOrFn));
    };
    return btn;
  }

  /* ---------------- 原地故事回响 ---------------- */
  function echo(host, opts) {
    var target = typeof host === 'string' ? document.querySelector(host) : host;
    if (!target) return null;
    opts = opts || {};
    var kind = opts.kind === 'soft' ? 'soft' : 'good';
    var box = target.querySelector('.echo-box');
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('aria-live', 'polite');
      target.appendChild(box);
    }
    box.className = 'echo-box show' + (kind === 'soft' ? ' warm' : '');
    var art = opts.emo && mascot(opts.emo)
      ? '<img class="echo-art" src="' + mascot(opts.emo) + '" alt="" draggable="false">'
      : '';
    box.innerHTML = art +
      '<div class="echo-body">' +
        (opts.title ? '<h4>' + esc(opts.title) + '</h4>' : '') +
        (opts.text ? '<p>' + esc(opts.text) + '</p>' : '') +
      '</div>';
    return box;
  }

  /* ---------------- 反馈条（旧兼容，已转暖绘本柔卡） ---------------- */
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

  /* ---------------- 贴纸收集结算卡 ---------------- */
  var PARENT_CHATS = {
    a: '睡前可以一起猜猜：今天哪个时刻，你和故事里的小橘猫有一样的感觉？',
    b: '下次听到不一样的声音或语气时，不妨问问孩子：它让你想到什么心情？',
    c: '如果明天遇到有点难的小事，你觉得哪个小办法能陪你先稳住一下？',
    d: '今晚可以一起试一次小呼吸或安静抱抱，感受身体慢慢松下来的感觉。',
    e: '可以请孩子说说：刚才如果换一个角度看，会不会有新的发现？',
    f: '餐桌上可以轮流讲一句“今天最想谢谢或分享的小瞬间”。',
    g: '可以一起回想：最近有没有一次勇敢尝试，让你觉得自己长大了？'
  };

  function result(o) {
    o = o || {};
    var isTool = o.mode === 'tool';
    var stickerSrc = (o.stickerKey && asset(o.stickerKey)) || pose('cheer') || asset('cat-proud') || mascot();
    var stampText = isTool ? (o.stamp || '收好小工具') : (o.stamp || '点亮新贴纸');
    var stampIcon = isTool ? 'tools' : 'sticker';
    var brand = (typeof document !== 'undefined' && document.body && document.body.getAttribute('data-brand')) || '';
    var chatText = o.parentChat === false
      ? ''
      : (o.parentChat || PARENT_CHATS[brand] || PARENT_CHATS.a);

    var s = '<div class="result view-enter"><div class="keepsake' + (isTool ? ' is-tool' : '') + '">';
    if (stickerSrc) s += '<div class="sticker-badge"><img class="mascot" src="' + stickerSrc + '" alt="" draggable="false"></div>';
    s += '<span class="sticker-stamp">' + icon(stampIcon) + stampText + '</span>';
    s += '<h1>' + (o.title || (isTool ? '小工具收好啦' : '故事读完啦！')) + '</h1>';
    if (o.sub) s += '<p>' + o.sub + '</p>';
    if (o.speakText) s += '<button type="button" class="speak" id="eqSpeak" style="margin:0 0 16px">' + icon('sound') + '读给我听</button>';
    if (o.gains && o.gains.length) {
      s += '<div class="score">';
      for (var j = 0; j < o.gains.length; j++) {
        s += '<span>' + icon(o.gains[j].icon || 'sticker') + o.gains[j].text + '</span>';
      }
      s += '</div>';
    }
    if (chatText) {
      s += '<div class="parent-chat-card"><div class="pc-label">' + icon('chat') + '亲子延伸聊聊</div><p>' + chatText + '</p></div>';
    }
    s += '<div class="actions">';
    s += '<button class="btn" id="eqNext">' + (o.nextText || (isTool ? '回到画册' : '放进贴纸本 · 回画册')) + '</button>';
    s += '<button class="btn btn--ghost" id="eqRetry">' + (o.retryText || '再玩一次') + '</button>';
    s += '</div></div></div>';
    return s;
  }

  /* 结算页挂载 + 撒花（工具模式不撒花保持安静） */
  function mountResult(host, o) {
    o = o || {};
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
    if (o.mode !== 'tool') confetti();
    recordStars(o);
  }

  /* 连续天数：只在结算时写，兼容既有键 eq_streak */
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

  /* 记星级：兼容既有键 eq_stars_<当前页目录> */
  function recordStars(o) {
    recordStreak();
    try {
      var seg = (location.pathname.split('/').filter(Boolean).slice(-2)[0]) || '';
      if (!seg || seg === 'games' || seg === 'src') return;
      var st = Math.max(1, Math.min(3, parseInt(o && o.stars, 10) || 3));
      var key = 'eq_stars_' + seg;
      var prev = parseInt(localStorage.getItem(key), 10) || 0;
      if (st > prev) localStorage.setItem(key, String(st));
    } catch (e) {}
  }

  /* ---------------- 撒花（柔和绘本配色） ---------------- */
  function confetti() {
    var box = document.createElement('div');
    box.className = 'confetti';
    var colors = ['#5B9F6E', '#5B97C9', '#DDA23B', '#9578C6', '#E88A6B', '#DE8B4B'];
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

  /* ---------------- 封面朗读 ---------------- */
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

  /* 挂载时补齐精灵、角色状态与封面朗读 */
  if (typeof document !== 'undefined') {
    var ready = function () { sprite(); role(); coverNarrate(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
    else ready();
  }

  return {
    icon: icon, sprite: sprite,
    asset: asset, mascot: mascot, pose: pose, avatar: avatar, img: img,
    EMO_LABEL: EMO_LABEL,
    role: role, parentTip: parentTip, openParentDrawer: openParentDrawer, setNarrate: setNarrate, echo: echo,
    screen: screen, hud: hud, progress: progress, hearts: hearts,
    stage: stage, closeSheet: closeSheet, sheet: sheet,
    feedback: feedback, result: result, mountResult: mountResult, confetti: confetti,
    speak: speak, toast: toast, shuffle: shuffle, el: el
  };
})();
