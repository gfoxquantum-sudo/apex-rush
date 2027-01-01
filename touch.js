/* 觸控操作：左手滑動方向板（或左右按鈕）、右手油門煞車踏板。
   s 方向 -1（左）～1（右），沒有手指時是 null；th/br 是踏板深度；big 表示平板大小的螢幕 */
window.Touch = (function () {
  var T = { s: null, th: 1, br: 1, key: null, opt: null, big: false, wheeling: false }, MR = null, root, pad, knob, owner = null, held = {};
  var coarse = function () { return matchMedia('(pointer:coarse)').matches; };
  T.mode = function () { var o = T.opt || {}; return o.tst === 'slide' || o.tst === 'btn' ? o.tst : T.big ? 'slide' : 'btn'; };
  T.layout = function () {
    /* 看螢幕本身的大小：Safari 的網址列和分頁列會讓可用高度變矮，不能因此當成手機；分割畫面太窄時才用手機版面 */ var m = Math.min(innerWidth, innerHeight); T.big = coarse() && (m >= 600 || m >= 480 && Math.min(screen.width, screen.height) >= 600); if (!root) return;
    var b = document.body.classList; b.toggle('tab', T.big && !T.wheeling); b.toggle('emb', T.big && !T.wheeling && window.top !== window); b.toggle('tsl', T.mode() === 'slide');
    document.body.style.setProperty('--k', { s: .84, m: 1, l: 1.16 }[T.opt.tsz] || 1); media();
  };
  /* 手機當方向盤時，方向板和踏板用不到：收起來。平板的排版換成和電腦一樣（把樣式表裡「觸控」的條件關掉、「滑鼠」的條件打開），手機螢幕太小，維持手機的排版；斷線就換回來 */
  var MW = false; function media() {
    var w = T.wheeling && T.big; if (w === MW) return; MW = w;
    if (!MR) { MR = []; [].forEach.call(document.styleSheets, function (s) { var R; try { R = s.cssRules; } catch (e) { return; } [].forEach.call(R, function (r) { var t = r.media && r.cssRules && r.media.mediaText; if (t && /pointer: ?(coarse|fine)/.test(t)) MR.push([r.media, t, t.replace(/\(pointer: ?coarse\)/g, '(max-width: 1px)').replace(/\(pointer: ?fine\)/g, '(min-width: 1px)')]); }); }); }
    MR.forEach(function (m) { m[0].mediaText = m[w ? 2 : 1]; });
  }
  T.wheel = function (on) {
    on = !!on && coarse(); if (on === T.wheeling) return; T.wheeling = on; T.free(); document.body.classList.toggle('phw', on); T.layout();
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
  /* 方向板周圍也算方向板，拇指不用看著按；超出上緣一點點也還抓得到 */
  T.zone = function (x, y) { if (T.wheeling || !pad || !pad.offsetWidth || document.body.classList.contains('kbd') || getComputedStyle(pad).visibility === 'hidden') return false; var r = pad.getBoundingClientRect(); return x > r.left - 40 && x < r.right + 56 && y > r.top - 64; };
  function role(t) { var e = t.target, b = e && e.closest && e.closest('#touch button[data-k]'); if (b) return { b: b, g: b.dataset.g }; if (e && (pad.contains(e) || e.id === 'view' && T.zone(t.clientX, t.clientY))) return { s: 1 }; return null; }
  /* 最新按下的那根手指說了算：手掌先靠在板子上也不會擋住拇指 */
  function grab(id, r, x, y) { drop(id); held[id] = r; if (r.s) { owner = id; steer(x); } else { set(r.b, true); depth(r.b, y); } }
  function move(id, x, y) { var q = held[id], n; if (!q) return; if (q.s) { if (owner === null) owner = id; if (owner === id) steer(x); return; }
    /* 油門按著不放，拇指往上滑過道具鈕就會用道具 */ if (q.g === 'p' && T.item) { var k = document.getElementById('kitB'), r = k && k.offsetWidth && k.getBoundingClientRect(), on = !!r && Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) < r.width / 2 + 6; if (on && !q.it) T.item(); q.it = on; if (on) return; }
    n = near(x, y, q.g); if (n && n !== q.b) { var o = q.b; q.b = n; if (!used(o)) set(o, false); set(n, true); } depth(q.b, y); }
  function used(b) { for (var i in held) if (held[i].b === b) return true; return false; }
  function drop(id) { var q = held[id]; if (!q) return; delete held[id]; if (q.s) { if (String(owner) === String(id)) { owner = null; T.s = null; draw(); } } else if (!used(q.b)) set(q.b, false); }
  /* 對帳：不在螢幕上的手指一律放掉 */
  function sync(e) { var L = {}, i; for (i = 0; i < e.touches.length; i++) L[e.touches[i].identifier] = 1; for (i in held) if (i[0] !== 'm' && !L[i]) drop(i); }
  T.init = function (key, opt) {
    T.key = key; T.opt = opt; root = document.getElementById('touch'); pad = document.getElementById('tS'); knob = pad.querySelector('b');
    /* 手指：每次觸控事件都用 e.touches（螢幕上真正還在的手指）對帳，所以就算系統漏報「手指離開」，方向和踏板也不會卡住。
       滑鼠和觸控筆走 pointer 事件，編號用 'm' 開頭，不會和手指混在一起。 */
    addEventListener('touchstart', function (e) { sync(e); for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i], r = role(t); if (r) grab(t.identifier, r, t.clientX, t.clientY); } if (root.contains(e.target) || e.target.id === 'view' && T.zone(e.changedTouches[0].clientX, e.changedTouches[0].clientY)) { if (e.cancelable) e.preventDefault(); /* 擋掉長按放大鏡和連點放大，它們會把手指搶走 */ } }, { passive: false, capture: true });
    addEventListener('touchmove', function (e) { sync(e); for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i], r; if (!held[t.identifier] && (r = role(t))) { /* 暫停或切換畫面時放掉過，手指還在就接回來 */ grab(t.identifier, r, t.clientX, t.clientY); } else move(t.identifier, t.clientX, t.clientY); } }, { passive: true, capture: true });
    ['touchend', 'touchcancel'].forEach(function (n) { addEventListener(n, function (e) { for (var i = 0; i < e.changedTouches.length; i++) drop(e.changedTouches[i].identifier); sync(e); }, { passive: true, capture: true }); });
    root.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') return; var r = role(e); if (!r) return; try { e.target.setPointerCapture(e.pointerId); } catch (x) { } grab('m' + e.pointerId, r, e.clientX, e.clientY); e.preventDefault(); });
    addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { if (!e.buttons) drop('m' + e.pointerId); else move('m' + e.pointerId, e.clientX, e.clientY); } });
    ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { if (e.pointerType !== 'touch') drop('m' + e.pointerId); }); });
    /* 接了鍵盤或手把就把螢幕按鈕收起來，一碰螢幕又會回來 */
    addEventListener('keydown', function (e) { if (e.isTrusted) document.body.classList.add('kbd'); }); addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') document.body.classList.remove('kbd'); }, true);
    ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); }); document.addEventListener('contextmenu', function (e) { if (coarse() && !/^(INPUT|TEXTAREA|IMG)$/.test(e.target.tagName)) e.preventDefault(); });
    addEventListener('blur', T.free); addEventListener('pagehide', T.free); addEventListener('resize', T.layout); document.addEventListener('visibilitychange', function () { if (document.hidden) T.free(); }); T.layout();
  };
  return T;
})();
