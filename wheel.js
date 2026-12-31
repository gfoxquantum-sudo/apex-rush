/* 手機方向盤：電腦這一端，和兩邊共用的連線。
   連線：在 claude.ai 的頁面裡用平台的即時房間（room）；其他網站用 PeerJS（WebRTC，兩台裝置直接對傳）。
   手機一直送「現在的狀態」（方向、油門、煞車、手煞車），按鈕用累計次數，所以掉幾個封包也不會漏按或卡鍵。
   只有打開「手機方向盤」畫面才會連線；手機送來的每個值都會檢查範圍。 */
var PadLink = (function () {
  var PEER = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', lib = {};
  function load(u, g) { return window[g] ? Promise.resolve() : lib[u] || (lib[u] = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { delete lib[u]; no(new Error('load')); }; document.head.appendChild(s); })); }
  var inClaude = function () { return !!(window.claude && window.claude.use); }, ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
  function code() { var a = new Uint8Array(8), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += ABC[x % ABC.length]; }); return s; }
  /* 平台房間：雙方各自維護一份狀態，房間會送給對方 */
  function viaRoom(role, id, cb) {
    var L = { kind: 'room', dead: false, send: function () { }, close: function () { this.dead = true; if (this.room) this.room.leave().catch(function () { }); } }, mine = role === 'host' ? 'host' : 'pad', other = role === 'host' ? 'pad' : 'host', who = null;
    var fail = function () { if (!L.dead) cb.state('denied'); }, tm = setTimeout(function () { if (!L.room) fail(); }, 20000);
    window.claude.use('room').then(function (r) { if (!r) return fail(); return r.join('apex-' + id).then(function (m) {
      clearTimeout(tm); if (L.dead) return m.leave(); L.room = m; L.send = function (o) { var p = {}; p[mine] = o; m.presence(p).catch(function () { }); }; cb.state('wait'); if (role === 'pad') L.send({ i: 0 });
      m.onPeers(function (c) {
        if (L.dead) return; var has = c.peers.filter(function (p) { return !p.sameTab && p.kind === 'viewer' && p.presence && p.presence[other]; });
        if (who && !has.some(function (p) { return p.peer === who; })) { who = null; cb.state('lost'); } if (!who && has.length) { who = has[0].peer; cb.state('on'); }
        has.forEach(function (p) { if (p.peer === who) cb.msg(p.presence[other]); });
      }, function () { if (!L.dead) cb.state('lost'); });
    }); }).catch(fail); return L;
  }
  function viaPeer(role, id, cb) {
    var L = { kind: 'peer', dead: false, conn: null, send: function (o) { var c = L.conn; if (c && c.open) try { if (!c.dataChannel || c.dataChannel.bufferedAmount < 4096) c.send(o); } catch (e) { } }, close: function () { L.dead = true; clearInterval(L.iv); if (L.peer) L.peer.destroy(); } }, last = 0;
    var use = function (c) { L.conn = c; last = Date.now(); cb.state('on'); };
    var bind = function (c) {
      c.on('data', function (d) { if (c !== L.conn) return; last = Date.now(); if (d && d.busy) { cb.state('busy'); return; } cb.msg(d); });
      var off = function () { if (c === L.conn) { L.conn = null; if (!L.dead) cb.state('lost'); } }; c.on('close', off); c.on('error', off);
    };
    load(PEER, 'Peer').then(function () {
      if (L.dead) return; var make = function () {
        var P = L.peer = role === 'host' ? new Peer('apexrush-' + id) : new Peer(); P.on('open', function () { cb.state('wait'); if (role === 'pad') dial(); });
        P.on('disconnected', function () { if (!L.dead && !P.destroyed) setTimeout(function () { try { if (!L.dead && P.disconnected && !P.destroyed) P.reconnect(); } catch (e) { } }, 1500); });
        P.on('error', function (e) { if (L.dead) return; if (e.type === 'peer-unavailable') { cb.state('none'); return; } if (e.type === 'browser-incompatible') return cb.state('err'); if (!L.conn) cb.state('err'); if (P.destroyed) setTimeout(function () { if (!L.dead) make(); }, 3000); });
        if (role === 'host') P.on('connection', function (c) { c.on('open', function () { if (L.conn && L.conn.open && Date.now() - last < 2500) { c.send({ busy: 1 }); setTimeout(function () { c.close(); }, 400); return; } if (L.conn) try { L.conn.close(); } catch (e) { } bind(c); use(c); }); });
      }, dial = function () { if (L.dead || !L.peer || !L.peer.open || L.conn && L.conn.open) return; var c = L.peer.connect('apexrush-' + id, { reliable: false, serialization: 'json' }); c.on('open', function () { if (L.dead) return c.close(); bind(c); use(c); }); };
      if (role === 'pad') L.iv = setInterval(function () { if (L.conn && Date.now() - last > 9000) { var c = L.conn; L.conn = null; try { c.close(); } catch (e) { } cb.state('lost'); } if (!L.conn) dial(); }, 3000);
      make();
    }).catch(function () { if (!L.dead) cb.state('err'); }); return L;
  }
  return { code: code, load: load, inClaude: inClaude, open: function (role, id, cb) { return (inClaude() ? viaRoom : viaPeer)(role, id, cb); } };
})();

/* 電腦端：遊戲每格來讀 Phone.s/t/b/h，按鈕用 Phone.take() 取出 */
var Phone = {
  ART: 'https://claude.ai/artifact/W7UWnFWSkmKq7Qem4yAaUE', WEB: 'https://gfoxquantum-sudo.github.io/apex-rush/', KEYS: ['up', 'dn', 'fly', 'cam', 'rad', 'pit', 'rst', 'rew', 'fix', 'pau', 'u', 'd', 'l', 'r', 'ok', 'bk', 'd1', 'd2', 'd3'],
  link: null, code: '', state: 'off', on: false, s: 0, t: 0, b: 0, h: 0, at: 0, sid: null, seq: -1, cnt: {}, Q: [],
  start: function () { if (this.link) return; var s = this; this.code = this.code || PadLink.code(); this.set('open'); this.link = PadLink.open('host', this.code, { state: function (x) { s.set(x); }, msg: function (m) { s.read(m); } }); },
  stop: function () { if (this.link) this.link.close(); this.link = null; this.code = ''; this.zero(); this.set('off'); },
  zero: function () { this.on = false; this.s = this.t = this.b = this.h = 0; this.sid = null; this.seq = -1; this.Q.length = 0; },
  set: function (x) { var was = this.on; if (x === 'lost') this.zero(); this.state = x; if (this.onstate) this.onstate(x, was && x === 'lost'); },
  read: function (m) {
    if (!m || typeof m !== 'object' || !Number.isFinite(m.i) || !m.i) return; var n = function (v, a, b) { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; }, s = this, k = m.k && typeof m.k === 'object' ? m.k : {}, q = Math.floor(n(m.n, 0, 1e9));
    var first = this.sid !== m.i; if (!first && q <= this.seq) return; this.sid = m.i; this.seq = q; this.at = 0; if (!this.on) { this.on = true; if (this.onlink) this.onlink(); }
    this.s = n(m.s, -1, 1); this.t = n(m.t, 0, 1); this.b = n(m.b, 0, 1); this.h = m.h ? 1 : 0;
    this.KEYS.forEach(function (a) { var c = Math.floor(n(k[a], 0, 1e6)), p = s.cnt[a] || 0; if (!first) for (var i = 0; i < Math.min(c - p, 3); i++) if (s.Q.length < 12) s.Q.push(a); s.cnt[a] = c; });
  },
  /* 太久沒收到：先放開踏板，再久一點就算斷線 */
  tick: function (dt) { if (!this.on) return; var d = this.at += dt * 1000; /* 只算畫面有在跑的時間，載入賽道卡住時不會誤判斷線 */ if (d > 600) { this.t = this.b = this.h = 0; this.s *= .9; } if (d > 1500) this.set('lost'); },
  url: function () { var h = location.hostname, b = PadLink.inClaude() ? this.ART : /^(localhost|127\.|\[|$)/.test(h) ? this.WEB : location.origin + location.pathname; return b + '#pad-' + this.code; },
  qr: function (cv, text) { return PadLink.load('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'qrcode').then(function () {
    var q = qrcode(0, 'M'); q.addData(text); q.make(); var n = q.getModuleCount(), u = 10, m = 3 * u, g = cv.getContext('2d'), i, j; cv.width = cv.height = n * u + m * 2; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#0d1118'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(m + j * u, m + i * u, u, u);
    cv.style.background = 'center/100% 100% url(' + cv.toDataURL() + ')'; /* 背景再放一份：手機鎖屏或切到別的分頁時，瀏覽器可能收走畫布內容，QR 不能變空白 */ }); }
};
