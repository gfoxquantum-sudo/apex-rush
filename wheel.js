/* 手機方向盤：電腦這一端，和兩邊共用的連線。
   連線：在 claude.ai 的頁面裡用平台的即時房間（room）；其他網站先用 PeerJS（WebRTC，兩台裝置直接對傳），不通就走轉接（relay.js）。
   手機一直送「現在的狀態」（方向、油門、煞車、手煞車），按鈕用累計次數，所以掉幾個封包也不會漏按或卡鍵。
   只有打開「手機方向盤」畫面才會連線；手機送來的每個值都會檢查範圍。 */
var PadLink = (function () {
  var PEER = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', lib = {};
  /* 別人主機上的程式庫（固定版本）：核對指紋，內容被換過就不執行 */
  var SRI = { 'peerjs@1.5.4/dist/peerjs.min.js': 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR', 'qrcode-generator@1.4.4/qrcode.js': 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k' };
  function load(u, g) { return window[g] ? Promise.resolve() : lib[u] || (lib[u] = new Promise(function (ok, no) { var s = document.createElement('script'), h = SRI[u.split('/npm/')[1]]; if (h) { s.integrity = h; s.crossOrigin = 'anonymous'; } s.src = u; s.onload = ok; s.onerror = function () { delete lib[u]; no(new Error('load')); }; document.head.appendChild(s); })); }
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
  /* 一般網頁的連線，兩條路一起準備：
       直接：WebRTC，同一個 Wi-Fi 幾毫秒就到。電腦這邊用代碼登記，手機照代碼撥過來。
       轉接：Relay，直接連不通時用（不同網路、Wi-Fi 隔離、電腦沒開區域網路權限）。慢大約四分之一到半秒。
     手機先試直接連，一秒多還沒通就同時找轉接；走轉接的時候照樣繼續試直接連，通了自動換過去，不用重掃。
     一支手機可能同時有兩條路，所以「現在是誰在開」看的是手機自己的編號，不是看哪條連線。 */
  function viaNet(role, id, cb) {
    var host = role === 'host', L = { kind: 'net', via: '', dead: false, R: [], who: null, close: close, send: send }, P = null, rl = null, dl = null, sig = false, hubs = 0, up = '', busy = 0, t0 = Date.now(), lost = 0, nextP = 0, tries = 0, sentT = 0, sentS = '', none = false, taken = 0, tok = 0, tokT = 0;
    function close() { if (L.dead) return; L.dead = true; clearInterval(iv); L.R.slice().forEach(function (c) { try { c.close(); } catch (e) { } }); if (rl) rl.close(); if (P) P.destroy(); document.removeEventListener('visibilitychange', wake); }
    function push(c, o) { if (c && c.open) try { if (c.relay || !c.dataChannel || c.dataChannel.bufferedAmount < 4096) c.send(o); } catch (e) { } }
    function best() { var t = Date.now(), b = null, k = 0; L.R.forEach(function (c) { if (!c.open || host && (!L.who || c.pid !== L.who.i)) return; var q = (c.relay ? 0 : 10) - (t - c.at > 2500 ? 20 : 0) - (t - c.at) / 1e6; if (!b || q > k) { b = c; k = q; } }); return b; }
    /* 轉接站是大家共用的，只送有變的：平均手機每秒 9 次、電腦 5 次，沒變的時候 3 次。平常沒用到的次數會存起來，突然打方向或踩煞車時可以馬上連送三次 */
    function send(o) { var c = best(); if (!c) return; if (c.relay) { var t = Date.now(), q = JSON.stringify(Object.assign({}, o, { n: 0, e: 0 })); tok = Math.min(host ? 2 : 3, tok + (t - tokT) * (host ? .005 : .009)); tokT = t; if (q === sentS ? t - sentT < 320 : tok < 1) return; tok = Math.max(0, tok - 1); sentT = t; sentS = q; } push(c, o); }
    function tell() { if (L.dead || busy) return; var b = best(), v = b ? b.relay ? 'relay' : 'direct' : ''; if (v === up) return; var was = up; up = L.via = v; if (v) { lost = 0; cb.state('on', v); } else if (was) { lost = Date.now(); nextP = tries = 0; L.who = null; cb.state('lost'); } }
    function add(c) {
      if (L.dead) return c.close(); c.at = Date.now(); c.pid = 0; L.R.push(c); var off = function () { var i = L.R.indexOf(c); if (i >= 0) { L.R.splice(i, 1); tell(); } }; c.on('close', off); c.on('error', off);
      c.on('data', function (d) { if (L.dead || !d || typeof d !== 'object' || L.R.indexOf(c) < 0) return; c.at = Date.now(); if (d.hb) return; if (d.busy) { busy = Date.now(); up = ''; cb.state('busy'); return; } if (host && !mine(c, d)) return; busy = 0; tell(); cb.msg(d); }); if (!host) tell();
    }
    /* 電腦端：同一支手機走哪條路都算同一個；別支手機要等現在這支安靜兩秒半以上 */
    function mine(c, d) { var t = Date.now(), i = d.i; if (!Number.isFinite(i) || !i) return false; c.pid = i; if (!L.who || L.who.i === i || t - L.who.at > 2500) { L.who = { i: i, at: t }; return true; } if (t - (c.bz || 0) > 900) { c.bz = t; push(c, { busy: 1 }); } return false; }
    function direct() { return L.R.some(function (c) { return !c.relay && c.open; }); }
    function dial() {
      if (L.dead || dl || direct() || !P || !P.open) return; var c, t; try { c = dl = P.connect('apexrush-' + id, { reliable: false, serialization: 'json' }); } catch (e) { dl = null; return; } tries++; nextP = Date.now() + (L.R.length ? Math.min(60000, 8000 * tries) : 9000); if (!c) { dl = null; return; }
      var end = function () { clearTimeout(t); if (dl === c) { dl = null; if (!c.open && !L.R.length) nextP = Math.min(nextP, Date.now() + 2000); } }; t = setTimeout(function () { if (!c.open) { end(); try { c.close(); } catch (e) { } } }, 8000); c.on('open', function () { end(); add(c); }); c.on('error', end); c.on('close', end);
    }
    function relay() { if (L.dead || rl || !Relay.ok) return; if (host) { rl = Relay.listen(id, add, function (n) { hubs = n; ready(); }); return; } var c = rl = Relay.dial(id); c.on('open', function () { add(c); }); c.on('close', function () { if (rl === c) rl = null; }); }
    function ready() { if (!L.dead && !up && !busy && (sig || hubs > 0)) cb.state('wait'); }
    var make = function () {
      P = new Peer(host ? 'apexrush-' + id : undefined, { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } }); var me = P;
      me.on('open', function () { sig = true; ready(); if (!host) dial(); });
      me.on('disconnected', function () { sig = false; if (!L.dead && !me.destroyed) setTimeout(function () { try { if (!L.dead && P === me && me.disconnected && !me.destroyed) me.reconnect(); } catch (e) { } }, 1500); });
      me.on('error', function (e) {
        if (L.dead) return; if (e.type === 'peer-unavailable') { dl = null; none = true; nextP = Date.now() + 2500; if (!L.R.length && !busy) cb.state('none'); return; }
        if (e.type === 'unavailable-id' && ++taken > 3 && cb.taken) return cb.taken(); /* 同一組代碼在別的分頁開著：換一組。剛重新整理時舊的還沒放掉，先多試幾次 */ if (!L.R.length && !hubs && !Relay.ok) cb.state('err'); if (me.destroyed) setTimeout(function () { if (!L.dead && P === me) make(); }, 3000);
      });
      if (host) me.on('connection', function (c) { c.on('open', function () { add(c); }); });
    };
    load(PEER, 'Peer').then(function () { if (!L.dead) make(); }).catch(function () { if (L.dead) return; if (Relay.ok) relay(); else cb.state('err'); });
    if (host) relay();
    /* 手機從背景回來：馬上重連，不等下一輪 */
    function wake() { if (!document.hidden && !host && !L.dead) { nextP = 0; L.R.slice().forEach(function (c) { if (Date.now() - c.at > 2500) try { c.close(); } catch (e) { } }); } }
    document.addEventListener('visibilitychange', wake);
    var hb = 0, iv = setInterval(function () {
      var t = Date.now(); hb++; L.R.slice().forEach(function (c) { if (t - c.at > (c.relay ? 9000 : 6000)) { try { c.close(); } catch (e) { } var i = L.R.indexOf(c); if (i >= 0) L.R.splice(i, 1); } else if (host && (!c.relay || hb % 4 === 0)) push(c, { hb: 1 }); }); if (busy && t - busy > 3000) { busy = 0; if (!best()) cb.state('lost'); } tell();
      if (host) return; if (!direct()) { if (t >= nextP) dial(); if (!rl && (lost || none || t - t0 > 1200)) relay(); } else if (rl && rl.relay) { if (!rl.cut) rl.cut = t; else if (t - rl.cut > 4000) { rl.close(); rl = null; } }
    }, 500);
    return L;
  }
  return { code: code, load: load, inClaude: inClaude, open: function (role, id, cb) { return (inClaude() ? viaRoom : viaNet)(role, id, cb); } };
})();

/* 電腦端：遊戲每格來讀 Phone.s/t/b/h，按鈕用 Phone.take() 取出 */
var Phone = {
  ART: 'https://claude.ai/artifact/W7UWnFWSkmKq7Qem4yAaUE', WEB: 'https://gfoxquantum-sudo.github.io/apex-rush/', KEYS: ['up', 'dn', 'fly', 'cam', 'rad', 'pit', 'rst', 'rew', 'fix', 'pau', 'u', 'd', 'l', 'r', 'ok', 'bk', 'd1', 'd2', 'd3'],
  link: null, code: '', state: 'off', via: '', on: false, tilt: true, s: 0, sT: 0, t: 0, b: 0, h: 0, at: 0, sid: null, seq: -1, cnt: {}, Q: [], idle: 0,
  /* 代碼記在這台裝置上：剛用過手機方向盤的話，電腦重新整理後會自己等它，手機那一頁不用重掃。按「中斷連線」就換一組 */
  keep: function (k, v) { try { if (v === undefined) return localStorage.getItem('apex.' + k) || ''; if (v) localStorage.setItem('apex.' + k, v); else localStorage.removeItem('apex.' + k); } catch (e) { } return ''; },
  start: function () {
    if (this.link) return; var s = this, c = this.code || (this.recent() ? this.keep('padc') : ''); this.code = /^[a-z0-9]{8}$/.test(c) ? c : PadLink.code(); this.keep('padc', this.code); this.idle = 0; this.via = ''; this.set('open');
    this.link = PadLink.open('host', this.code, { state: function (x, via) { s.via = x === 'on' ? via || 'direct' : ''; s.set(x); }, msg: function (m) { s.read(m); }, taken: function () { s.stop(true); s.start(); } });
  },
  stop: function (forget) { if (this.link) this.link.close(); this.link = null; if (forget) { this.code = ''; this.keep('padc', ''); this.keep('padt', ''); } this.zero(); this.set('off'); },
  recent: function () { return !!this.keep('padc') && Date.now() - (+this.keep('padt') || 0) < 18e5; },
  zero: function () { this.on = false; this.s = this.sT = this.t = this.b = this.h = 0; this.sid = null; this.seq = -1; this.Q.length = 0; },
  set: function (x) { var was = this.on; if (x === 'lost') this.zero(); this.state = x; if (this.onstate) this.onstate(x, was && x === 'lost'); },
  read: function (m) {
    if (!m || typeof m !== 'object' || !Number.isFinite(m.i) || !m.i) return; var n = function (v, a, b) { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; }, s = this, k = m.k && typeof m.k === 'object' ? m.k : {}, q = Math.floor(n(m.n, 0, 1e9));
    var first = this.sid !== m.i; if (!first && q <= this.seq) return; this.sid = m.i; this.seq = q; this.at = 0; if (!this.on) { this.on = true; this.state = 'on'; this.keep('padt', Date.now()); if (this.onlink) this.onlink(); }
    this.sT = n(m.s, -1, 1); if (this.via !== 'relay') this.s = this.sT; this.t = n(m.t, 0, 1); this.b = n(m.b, 0, 1); this.h = m.h ? 1 : 0; this.tilt = m.w !== 0; /* 手機是用傾斜還是用手指轉向，教學的說明會跟著換 */
    this.KEYS.forEach(function (a) { var c = Math.floor(n(k[a], 0, 1e6)), p = s.cnt[a] || 0; if (!first) for (var i = 0; i < Math.min(c - p, 3); i++) if (s.Q.length < 12) s.Q.push(a); s.cnt[a] = c; });
  },
  /* 太久沒收到：先放開踏板，再久一點就算斷線。走轉接時訊息本來就會一陣一陣的，寬限長一點 */
  tick: function (dt) {
    /* 離開配對畫面之後再等三分鐘，手機慢一點也接得上；斷線的話等十五分鐘 */
    if (!this.on) { if (this.link && (this.idle += dt) > (this.state === 'lost' ? 900 : 180)) this.stop(); return; } this.idle = 0; var far = this.via === 'relay', d = this.at += dt * 1000; /* 只算畫面有在跑的時間，載入賽道卡住時不會誤判斷線 */
    if (far) this.s += (this.sT - this.s) * (1 - Math.exp(-dt * 15)); /* 轉接一秒只有九次，中間自己補平，方向盤才不會一格一格跳 */
    if (d > (far ? 1400 : 700)) { this.t = this.b = this.h = 0; this.s *= .9; this.sT *= .9; } if (d > (far ? 6000 : 2500)) this.set('lost'); if ((this.kt = (this.kt || 0) + dt) > 60) { this.kt = 0; this.keep('padt', Date.now()); }
  },
  url: function () { var h = location.hostname, b = PadLink.inClaude() ? this.ART : /^(localhost|127\.|\[|$)/.test(h) ? this.WEB : location.origin + location.pathname; return b + '#pad-' + this.code; },
  qr: function (cv, text) { return PadLink.load('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'qrcode').then(function () {
    var q = qrcode(0, 'M'); q.addData(text); q.make(); var n = q.getModuleCount(), u = 10, m = 3 * u, g = cv.getContext('2d'), i, j; cv.width = cv.height = n * u + m * 2; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#0d1118'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(m + j * u, m + i * u, u, u);
    cv.style.background = 'center/100% 100% url(' + cv.toDataURL() + ')'; /* 背景再放一份：手機鎖屏或切到別的分頁時，瀏覽器可能收走畫布內容，QR 不能變空白 */ }); }
};
