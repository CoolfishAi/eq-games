/* ============================================================
   eq-games 家庭规则养成 · 共享组件层脚本（RuleKit）
   由 tools/sync-rule-kit.mjs 内联到 F5 / F6 / F7 页面源码
   提供：守约星存折账户 / 家庭特权小铺 / 双签名契约卡 / 印章组件
   ============================================================ */
window.RuleKit = (function () {
  var BANK_KEY = 'eq_rule_bank';
  var COUPONS = [
    { id: 'c_tv', name: '动画加时券', cost: 5, icon: 'play', desc: '周末可以多兑换 10 分钟动画时间，一次用一张。' },
    { id: 'c_dish', name: '今晚点菜券', cost: 5, icon: 'heart', desc: '选一道今晚全家一起吃的菜（在健康范围内）。' },
    { id: 'c_date', name: '专属陪伴券', cost: 8, icon: 'user', desc: '请爸爸妈妈放下手机，专心陪你玩 15 分钟。' },
    { id: 'c_director', name: '周末小导演券', cost: 10, icon: 'star', desc: '周末的一个亲子小游戏由你来定玩法和规则。' }
  ];

  function getBank() {
    var b = null;
    try { b = JSON.parse(localStorage.getItem(BANK_KEY) || 'null'); } catch (e) { b = null; }
    if (!b || typeof b !== 'object') b = { coins: 0, total: 0, coupons: [] };
    b.coins = parseInt(b.coins, 10) || 0;
    b.total = parseInt(b.total, 10) || 0;
    if (!Array.isArray(b.coupons)) b.coupons = [];
    return b;
  }
  function saveBank(b) {
    try { localStorage.setItem(BANK_KEY, JSON.stringify(b)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('rk-bank-change')); } catch (e) {}
  }
  function addCoins(n, why) {
    var b = getBank();
    var gain = Math.max(0, parseInt(n, 10) || 0);
    b.coins += gain;
    b.total += gain;
    saveBank(b);
    return { coins: b.coins, gained: gain, why: why || '' };
  }
  function notifyChange() {
    try { window.dispatchEvent(new CustomEvent('rk-bank-change')); } catch (e) {}
  }
  function couponById(id) {
    for (var i = 0; i < COUPONS.length; i++) if (COUPONS[i].id === id) return COUPONS[i];
    return null;
  }

  function coinbarHTML(label) {
    var b = getBank();
    return '<div class="rk-coinbar">' +
      '<span class="rk-coinleft">' + UI.icon('star') + '<span>' + (label || '守约星') + '</span>' +
      '<b class="rk-coinnum" data-rk-coins>' + b.coins + '</b></span>' +
      '<button type="button" class="rk-coinbtn" data-rk-shop>' + UI.icon('sticker') + '特权小铺</button>' +
      '</div>';
  }

  function pactHTML(kidSigned, parentSigned, footText) {
    return '<div class="rk-pact">' +
      '<div class="rk-pacthead">' + UI.icon('heart') + '<span>我们的拉钩契约（两人一起签名才生效）</span></div>' +
      '<div class="rk-pactrow">' +
        '<button type="button" class="rk-signbtn' + (kidSigned ? ' signed' : '') + '" id="rkSignKid" aria-pressed="' + (kidSigned ? 'true' : 'false') + '">' +
          UI.icon(kidSigned ? 'check' : 'user') + '<span>' + (kidSigned ? '孩子已签名' : '孩子：我同意') + '</span></button>' +
        '<button type="button" class="rk-signbtn' + (parentSigned ? ' signed' : '') + '" id="rkSignParent" aria-pressed="' + (parentSigned ? 'true' : 'false') + '">' +
          UI.icon(parentSigned ? 'check' : 'parent') + '<span>' + (parentSigned ? '家长已签名' : '家长：我同意') + '</span></button>' +
      '</div>' +
      '<div class="rk-pactfoot">' + (footText || (kidSigned && parentSigned ? '两个人都盖了章！约定好了，大人也要说到做到。' : '约定不是命令：两个人都点一下，表示我们都愿意试试。')) + '</div>' +
      '</div>';
  }

  function shopInnerHTML() {
    var b = getBank();
    var h = '<div class="rk-shop-hd">' +
      '<img src="' + (UI.asset('prop-gift') || UI.mascot('happy')) + '" alt="">' +
      '<div><h2 class="rk-shop-title">家庭特权小铺</h2>' +
      '<p class="rk-shop-sub">用守约星换一张「家庭小特权券」，拿去请爸爸妈妈兑现吧！</p></div></div>' +
      '<div class="rk-shop-balance"><span>' + UI.icon('star') + '我的可用守约星</span><b>' + b.coins + ' 颗</b></div>' +
      '<div class="rk-shoplist">';
    for (var i = 0; i < COUPONS.length; i++) {
      var c = COUPONS[i];
      var can = b.coins >= c.cost;
      h += '<div class="rk-shopitem">' +
        '<span class="rk-shopico">' + UI.icon(c.icon) + '</span>' +
        '<div class="rk-shopinfo"><span class="rk-shopname">' + c.name + '</span>' +
        '<span class="rk-shopdesc">' + c.desc + '</span></div>' +
        '<button type="button" class="rk-buybtn" data-rk-buy="' + c.id + '"' + (can ? '' : ' disabled') + '>' +
          (can ? UI.icon('star') + c.cost + ' 星' : '还差 ' + (c.cost - b.coins) + ' 星') +
        '</button></div>';
    }
    h += '</div><div class="rk-mytickets"><p class="rk-mytitle">我的券夹</p>';
    if (!b.coupons.length) {
      h += '<p class="rk-empty">还没有券哦，兑换后会出现在这里，拿给爸爸妈妈看就能兑现。</p>';
    } else {
      for (var j = b.coupons.length - 1; j >= 0; j--) {
        var item = b.coupons[j];
        var cd = couponById(item.cid);
        if (!cd) continue;
        h += '<div class="rk-myticket' + (item.used ? ' used' : '') + '">' +
          '<span class="rk-mytname">' + (item.used ? UI.icon('check') : '') + cd.name + '</span>' +
          (item.used ? '<span class="rk-usedtag">已兑现收好</span>' : '<button type="button" class="rk-usebtn" data-rk-use="' + j + '">请爸妈确认已兑现</button>') +
          '</div>';
      }
    }
    h += '</div><div class="rk-shopnote">给爸爸妈妈：兑换券是「非物质小奖励」，兑现时多给孩子一句具体的肯定。等习惯稳定了，记得一起商量慢慢减少外部奖励，让规则变成孩子自己的习惯。</div>';
    return h;
  }

  function bindShopEvents() {
    var buys = document.querySelectorAll('[data-rk-buy]');
    for (var i = 0; i < buys.length; i++) {
      buys[i].onclick = (function (btn) {
        return function () {
          var id = btn.getAttribute('data-rk-buy');
          var cd = couponById(id);
          var b = getBank();
          if (!cd || b.coins < cd.cost) { UI.toast('守约星还不够，先去玩一轮攒星吧'); return; }
          b.coins -= cd.cost;
          b.coupons.push({ cid: id, ts: Date.now(), used: false });
          saveBank(b);
          if (window.SFX) { try { window.SFX.play('click'); } catch (e) {} }
          UI.toast('换到「' + cd.name + '」啦！记得请爸妈兑现');
          openShop();
        };
      })(buys[i]);
    }
    var uses = document.querySelectorAll('[data-rk-use]');
    for (var k = 0; k < uses.length; k++) {
      uses[k].onclick = (function (btn) {
        return function () {
          var idx = parseInt(btn.getAttribute('data-rk-use'), 10);
          var b = getBank();
          if (b.coupons[idx] && !b.coupons[idx].used) {
            b.coupons[idx].used = true;
            saveBank(b);
            UI.toast('太好了，特权已兑现！');
            openShop();
          }
        };
      })(uses[k]);
    }
  }

  function openShop() {
    UI.sheet(shopInnerHTML());
    bindShopEvents();
  }

  window.addEventListener('rk-bank-change', function () {
    var nodes = document.querySelectorAll('[data-rk-coins]');
    var b = getBank();
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = String(b.coins);
  });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('[data-rk-shop]');
    if (btn) openShop();
  });

  return {
    COUPONS: COUPONS,
    getBank: getBank,
    addCoins: addCoins,
    notifyChange: notifyChange,
    coinbarHTML: coinbarHTML,
    pactHTML: pactHTML,
    openShop: openShop
  };
})();
