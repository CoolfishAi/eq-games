/* ============================================================
   eq-games 沟通与体谅系列 · 共享组件层脚本（EmpathyKit）
   由 tools/sync-empathy-kit.mjs 内联到 B6 / B7 / B8 页面源码
   提供：心语小树苗叶子账户（只加不减、满12叶开花） / 我的暖心话夹 /
         双心状态卡 / 三行暖心话术卡
   ============================================================ */
window.EmpathyKit = (function () {
  var TREE_KEY = 'eq_heart_tree';
  var PHRASE_KEY = 'eq_heart_phrases';
  var LEAVES_PER_BLOOM = 12;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTree() {
    var t = null;
    try { t = JSON.parse(localStorage.getItem(TREE_KEY) || 'null'); } catch (e) { t = null; }
    if (!t || typeof t !== 'object') t = { total: 0, realSaid: 0 };
    t.total = Math.max(0, parseInt(t.total, 10) || 0);
    t.realSaid = Math.max(0, parseInt(t.realSaid, 10) || 0);
    return t;
  }
  function saveTree(t) {
    try { localStorage.setItem(TREE_KEY, JSON.stringify(t)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('ek-tree-change')); } catch (e) {}
  }
  function addLeaves(n, why) {
    var t = getTree();
    var gain = Math.max(0, parseInt(n, 10) || 0);
    var beforeBloom = Math.floor(t.total / LEAVES_PER_BLOOM);
    t.total += gain;
    var afterBloom = Math.floor(t.total / LEAVES_PER_BLOOM);
    saveTree(t);
    if (afterBloom > beforeBloom && window.UI) {
      try { UI.confetti(); } catch (e) {}
      if (window.UI) UI.toast('心语小树苗开了一朵体谅花！');
    }
    return { total: t.total, gained: gain, blooms: afterBloom, why: why || '' };
  }

  function getPhrases() {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(PHRASE_KEY) || 'null'); } catch (e) { p = null; }
    return Array.isArray(p) ? p : [];
  }
  function savePhrases(arr) {
    try { localStorage.setItem(PHRASE_KEY, JSON.stringify(arr.slice(-50))); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('ek-tree-change')); } catch (e) {}
  }
  function addPhrase(id, text, fromName) {
    var arr = getPhrases();
    var found = false;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) {
        arr[i].text = text;
        arr[i].fromName = fromName || arr[i].fromName;
        arr[i].ts = Date.now();
        found = true;
        break;
      }
    }
    if (!found) arr.push({ id: id, text: text, fromName: fromName || '沟通练习', spoken: false, ts: Date.now() });
    savePhrases(arr);
    return arr.length;
  }

  function treeStats() {
    var t = getTree();
    var blooms = Math.floor(t.total / LEAVES_PER_BLOOM);
    var rem = LEAVES_PER_BLOOM - (t.total % LEAVES_PER_BLOOM);
    return { total: t.total, blooms: blooms, rem: rem, phrases: getPhrases().length, realSaid: t.realSaid };
  }

  function treeBarHTML(label) {
    var st = treeStats();
    var meta = st.blooms > 0 ? ('已开 ' + st.blooms + ' 朵花') : ('再攒 ' + st.rem + ' 叶开花');
    return '<div class="ek-treebar">' +
      '<span class="ek-treeleft">' + UI.icon('leaf') + '<span>' + esc(label || '心语小树苗') + '</span>' +
      '<b class="ek-treenum" data-ek-leaves>' + st.total + '</b>' +
      '<span class="ek-treemeta" data-ek-meta>' + meta + '</span></span>' +
      '<button type="button" class="ek-phrasebtn" data-ek-phrases>' + UI.icon('book') + '暖心话夹 <span data-ek-pcount>' + st.phrases + '</span></button>' +
      '</div>';
  }

  function dualHeartsHTML(o) {
    o = o || {};
    var tone = o.tone || 'cold';
    return '<div class="ek-dualhearts">' +
      '<div class="ek-heartcard tone-' + tone + '" data-ek-heart="me">' +
        '<span class="ek-heartico">' + UI.icon('heart') + '</span>' +
        '<span class="ek-heartwho">' + esc(o.meLabel || '我的心') + '</span>' +
        '<span class="ek-hearttxt">' + esc(o.meText || '') + '</span></div>' +
      '<div class="ek-heartcard tone-' + tone + '" data-ek-heart="you">' +
        '<span class="ek-heartico">' + UI.icon('heart') + '</span>' +
        '<span class="ek-heartwho">' + esc(o.youLabel || '她的心') + '</span>' +
        '<span class="ek-hearttxt">' + esc(o.youText || '') + '</span></div>' +
      '</div>';
  }

  function phraseCardHTML(lines, title) {
    lines = lines || [];
    var h = '<div class="ek-phrasecard"><div class="ek-phrasehead">' +
      '<span class="ek-ptitle">' + UI.icon('chat') + esc(title || '我的暖心话术卡') + '</span>' +
      '<button type="button" class="ek-readbtn" data-ek-read="' + esc(lines.join('，')) + '">' + UI.icon('sound') + '读给我听</button>' +
      '</div><div class="ek-plines">';
    for (var i = 0; i < lines.length; i++) {
      h += '<div class="ek-pline"><b>' + (i + 1) + '</b><span>' + esc(lines[i]) + '</span></div>';
    }
    h += '</div></div>';
    return h;
  }

  function phrasesInnerHTML() {
    var st = treeStats();
    var arr = getPhrases();
    var h = '<div class="ek-pk-hd">' +
      '<img src="' + (UI.asset('prop-heart-mic') || UI.asset('prop-heart') || UI.mascot('happy')) + '" alt="">' +
      '<div><h2 class="ek-pk-title">我的暖心话夹</h2>' +
      '<p class="ek-pk-sub">游戏里练过的好话都收在这里，点「读给我听」学会它，再去对真人说一遍！</p></div></div>' +
      '<div class="ek-pk-tree"><span>' + UI.icon('leaf') + '小树苗已长 ' + st.total + ' 片叶子' + (st.blooms ? ' · 开了 ' + st.blooms + ' 朵花' : '') + '</span><span>已对真人说过 ' + st.realSaid + ' 次</span></div>' +
      '<div class="ek-pk-list">';
    if (!arr.length) {
      h += '<p class="ek-pk-empty">话夹还空空的哦。去练一练「想法过桥」「三双鞋」或「一句话两颗心」，你拼出的暖心话会自动收进这里。</p>';
    } else {
      for (var i = arr.length - 1; i >= 0; i--) {
        var p = arr[i];
        h += '<div class="ek-pk-item">' +
          '<span class="ek-pk-tag">来自：' + esc(p.fromName) + '</span>' +
          '<p class="ek-pk-text">“' + esc(p.text) + '”</p>' +
          '<div class="ek-pk-ops">' +
            '<button type="button" class="ek-pk-say" data-ek-say="' + i + '">' + UI.icon('sound') + '读给我听</button>' +
            (p.spoken
              ? '<button type="button" class="ek-pk-said done" disabled>' + UI.icon('check') + '已对家人说过啦</button>'
              : '<button type="button" class="ek-pk-said" data-ek-said="' + i + '">' + UI.icon('heart') + '我对家人说过啦（+1 叶）</button>') +
          '</div></div>';
      }
    }
    h += '</div><div class="ek-pk-note">给爸爸妈妈：孩子在游戏里会说，不代表在生活里就会自动用。今晚可以挑一张卡，大人先故意说一句「带刺的话」让孩子试试，或者大人示范把一句话说暖，不纠正语气，先说「谢谢你愿意好好跟我说」。</div>';
    return h;
  }

  function bindPhraseItems() {
    var says = document.querySelectorAll('[data-ek-say]');
    for (var i = 0; i < says.length; i++) {
      says[i].onclick = (function (btn) {
        return function () {
          var idx = parseInt(btn.getAttribute('data-ek-say'), 10);
          var arr = getPhrases();
          if (arr[idx]) UI.speak(arr[idx].text);
        };
      })(says[i]);
    }
    var sds = document.querySelectorAll('[data-ek-said]');
    for (var j = 0; j < sds.length; j++) {
      sds[j].onclick = (function (btn) {
        return function () {
          var idx = parseInt(btn.getAttribute('data-ek-said'), 10);
          var arr = getPhrases();
          if (arr[idx] && !arr[idx].spoken) {
            arr[idx].spoken = true;
            savePhrases(arr);
            var t = getTree();
            t.realSaid += 1;
            saveTree(t);
            addLeaves(1, '对真人说出暖心话');
            UI.toast('太棒了！这句话说到真人的心里去了');
            openPhrases();
          }
        };
      })(sds[j]);
    }
  }

  function openPhrases() {
    UI.sheet(phrasesInnerHTML());
    bindPhraseItems();
  }

  window.addEventListener('ek-tree-change', function () {
    var st = treeStats();
    var nodes = document.querySelectorAll('[data-ek-leaves]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = String(st.total);
    var metas = document.querySelectorAll('[data-ek-meta]');
    for (var j = 0; j < metas.length; j++) metas[j].textContent = st.blooms > 0 ? ('已开 ' + st.blooms + ' 朵花') : ('再攒 ' + st.rem + ' 叶开花');
    var pc = document.querySelectorAll('[data-ek-pcount]');
    for (var k = 0; k < pc.length; k++) pc[k].textContent = String(st.phrases);
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('[data-ek-phrases]');
    if (b) { openPhrases(); return; }
    var r = t.closest('[data-ek-read]');
    if (r) {
      var txt = r.getAttribute('data-ek-read');
      if (txt) UI.speak(txt);
      if (window.SFX) { try { window.SFX.play('click'); } catch (e2) {} }
    }
  });

  return {
    getTree: getTree,
    addLeaves: addLeaves,
    getPhrases: getPhrases,
    addPhrase: addPhrase,
    treeStats: treeStats,
    treeBarHTML: treeBarHTML,
    dualHeartsHTML: dualHeartsHTML,
    phraseCardHTML: phraseCardHTML,
    openPhrases: openPhrases
  };
})();
