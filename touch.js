/* 觸控操作：左手滑動方向板（或左右按鈕）、右手油門煞車踏板。
   s 方向 -1（左）～1（右），沒有手指時是 null；th/br 是踏板深度；big 表示平板大小的螢幕 */
window.Touch = (function () {
  var T = { s: null, th: 1, br: 1, key: null, opt: null, big: false }, root, pad, knob, owner = null, held = {};
  var coarse = function () { return matchMedia('(pointer:coarse)').matches; };
  T.mode = function () { var o = T.opt || {}; return o.tst === 'slide' || o.tst === 'btn' ? o.tst : T.big ? 'slide' : 'btn'; };
  T.layout = function () {
    /* 看螢幕本身的大小：Safari 的網址列和分頁列會讓可用高度變矮，不能因此當成手機；分割畫面太窄時才用手機版面 */ var m = Math.min(innerWidth, innerHeight); T.big = coarse() && (m >= 600 || m >= 480 && Math.min(screen.width, screen.height) >= 600); if (!root) return;
    var b = document.body.classList; b.toggle('tab', T.big); b.toggle('emb', T.big && window.top !== window); b.toggle('tsl', T.mode() === 'slide');
    document.body.style.setProperty('--k', { s: .84, m: 1, l: 1.16 }[T.opt.tsz] || 1);
  };
  T.free = function () { for (var i in held) { var q = held[i]; if (q.b) set(q.b, false); } held = {}; owner = null; T.s = null; T.th = T.br = 1; draw(); };
  function draw() { if (knob) { var s = T.s || 0; knob.style.transform = 'translate(-50%,-50%) translateX(' + (s * pad.offsetWidth * .34).toFixed(1) + 'px)'; pad.classList.toggle('on', T.s !== null); } }
  function set(b, on) { T.key[b.dataset.k] = on; b.classList.toggle('on', on); if (!on) { if (b.dataset.k === 'ArrowUp') T.th = 1; if (b.dataset.k === 'ArrowDown') T.br = 1; b.style.removeProperty('--p'); } }
  /* 踏板按在上半部是踩到底，越靠下面踩得越淺；小螢幕的圓按鈕一律踩到底 */
  function depth(b, y) {
    if (b.dataset.k !== 'ArrowUp' && b.dataset.k !== 'ArrowDown') return; var r = b.getBoundingClientRect(), p = !T.big ? 1 : Math.max(.35, Math.min(1, .35 + 1.3 * (r.bottom - y) / r.height));
    if (b.dataset.k === 'ArrowUp') T.th = p; else T.br = p; b.style.setProperty('--p', p.toFixed(2));
  }
  function steer(x) { var r = pad.getBoundingClientRect(), d = (x - r.left - r.width / 2) / (r.width * .38), a = Math.min(1, Math.max(0, (Math.abs(d) - .06) / .94)); T.s = Math.sign(d) * Math.pow(a, 1.35); draw(); }
  function near(x, y, grp) { var best = null, bd = 26; root.querySelectorAll('button[data-g="' + grp + '"]').forEach(function (b) { if (b.hidden || !b.offsetWidth) return; var r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < bd) { bd = d; best = b; } }); return best; }
  T.init = function (key, opt) {
    T.key = key; T.opt = opt; root = document.getElementById('touch'); pad = document.getElementById('tS'); knob = pad.querySelector('b');
    pad.addEventListener('pointerdown', function (e) { if (owner !== null) return; owner = e.pointerId; try { pad.setPointerCapture(owner); } catch (x) { } steer(e.clientX); e.preventDefault(); });
    pad.addEventListener('pointermove', function (e) { if (e.pointerId === owner) steer(e.clientX); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { pad.addEventListener(n, function (e) { if (e.pointerId === owner) { owner = null; T.s = null; draw(); } }); });
    root.querySelectorAll('button[data-k]').forEach(function (b) {
      var g = b.dataset.g; b.addEventListener('pointerdown', function (e) { try { b.setPointerCapture(e.pointerId); } catch (x) { } held[e.pointerId] = { b: b, g: g }; set(b, true); depth(b, e.clientY); });
      /* 手指不用離開螢幕，直接從油門滑到煞車 */
      b.addEventListener('pointermove', function (e) { var q = held[e.pointerId]; if (!q) return; var n = near(e.clientX, e.clientY, g); if (n && n !== q.b) { if (q.b) set(q.b, false); q.b = n; set(n, true); } if (q.b) depth(q.b, e.clientY); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function (e) { var q = held[e.pointerId]; if (!q) return; delete held[e.pointerId]; for (var i in held) if (held[i].b === q.b) return; if (q.b) set(q.b, false); }); });
    });
    /* 接了鍵盤或手把就把螢幕按鈕收起來，一碰螢幕又會回來 */
    addEventListener('keydown', function (e) { if (e.isTrusted) document.body.classList.add('kbd'); }); addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') document.body.classList.remove('kbd'); }, true);
    ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); }); document.addEventListener('contextmenu', function (e) { if (coarse() && !/^(INPUT|TEXTAREA|IMG)$/.test(e.target.tagName)) e.preventDefault(); });
    addEventListener('blur', T.free); addEventListener('resize', T.layout); document.addEventListener('visibilitychange', function () { if (document.hidden) T.free(); }); T.layout();
  };
  return T;
})();
