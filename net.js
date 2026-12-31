/* 朋友連線對戰。
   每個人只算自己那台車的物理，把狀態（位置、姿態、輪子、變形）一秒傳約 12 次；別人的車用收到的記錄平滑地重建，
   再往前推算延遲的那一小段，所以並排、碰撞和尾流都發生在正確的位置。
   連線：claude.ai 頁面用平台的即時房間；其他網站用 PeerJS，開房的人轉送大家的資料。
   收到的每個值都檢查型別和範圍，名字只留安全的字元。 */
var NET = { MAX: 4, HZ: 12.5, FL: 1 + REC.F, KEEP: ['track', 'wx', 'tod', 'laps', 'use', 'dmg', 'tyre', 'atrk', 'ilap', 'iriv'], EV: 10, QUIET: 20000 };
var NetSafe = {
  num: function (v, a, b, d) { return typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d === undefined ? 0 : d; },
  name: function (s) { s = (typeof s === 'string' ? s : '').slice(0, 60).replace(/[<>&"'`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim(); s = Array.from(s).slice(0, 14).join(''); return s || 'Driver'; },
  id: function (s) { return typeof s === 'string' && /^[a-z0-9]{8}$/.test(s) ? s : ''; },
  hex: function (s) { return typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s : ''; },
  key: function (k, o, d) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? k : d; },
  ids: function (L) { return Array.isArray(L) ? L.slice(0, NET.MAX).map(NetSafe.id).filter(function (x, i, a) { return x && a.indexOf(x) === i; }) : []; },
  cfg: function (c) { if (!c || typeof c !== 'object') return null; var n = NetSafe.num, k = NetSafe.key; var t = k(c.track, TRACKS, ''), it = c.md === 'item'; if (!t || TRACKS[t].hwy || TRACKS[t].school || !!TRACKS[t].arena !== it) return null; return { md: it ? 'item' : 'race', track: t, wx: k(c.wx, { dry: 1, wet: 1, snow: 1 }, 'dry'), tod: k(c.tod, { day: 1, dusk: 1, night: 1 }, 'day'), laps: Math.round(n(c.laps, 1, it ? 3 : 10, it ? 2 : 3)), use: k(c.use, { long: 1, one: 1, two: 1, real: 1, off: 1 }, 'long'), dmg: k(c.dmg, { full: 1, visual: 1, off: 1 }, 'full'), bal: c.bal !== false }; },
  /* 道具賽發生的事：[編號, 'u', 道具, 位置, 橫向, 目標] 用了道具；[編號, 'h', 誰打的, 種類] 我被打中；[編號, 'g', 代號] 地上的油或無人機沒了 */
  evts: function (E) {
    var n = NetSafe.num, out = []; if (!Array.isArray(E)) return out; E.slice(-NET.EV).forEach(function (e) {
      if (!Array.isArray(e) || !(e[0] > 0)) return; var i = Math.floor(n(e[0], 1, 1e9)); if (e[1] === 'u' && NetSafe.key(e[2], NetSafe.IT, '')) out.push([i, 'u', e[2], n(e[3], 0, 2e4), n(e[4], -40, 40), NetSafe.id(e[5])]);
      else if (e[1] === 'h' && NetSafe.key(e[3], NetSafe.HK, '')) out.push([i, 'h', NetSafe.id(e[2]), e[3]]); else if (e[1] === 'g' && typeof e[2] === 'string' && /^[a-z0-9]{8}:\d{1,9}$/.test(e[2])) out.push([i, 'g', e[2]]); }); return out;
  },
  IT: { nitro: 1, tri: 1, oil: 1, drone: 1, shield: 1, pulse: 1, storm: 1, over: 1 }, HK: { oil: 1, drone: 1, zap: 1, ram: 1, dark: 1, block: 1, lava: 1, rock: 1, ice: 1, bolt: 1, flat: 1, swing: 1, roll: 1 },
  /* 慢的部分：名字、車、進度 */
  slow: function (a) {
    if (!a || typeof a !== 'object') return null; var n = NetSafe.num, k = NetSafe.key, i = NetSafe.id(a.i), t = {}, z = Tune.blank(); if (!i) return null; for (var q in z) t[q] = n(a.tm && a.tm[q], -20, 20);
    return { i: i, n: NetSafe.name(a.n), c: k(a.c, CARS, 'fr'), p: NetSafe.hex(a.p), r: NetSafe.hex(a.r), l: typeof a.l === 'string' && /^[a-z0-9]{0,12}$/i.test(a.l) ? a.l : '', tm: t, tg: k(a.tg, TEAMS, 'clock'), h: a.h === 1 ? 1 : 0, L: NetSafe.ids(a.L), cfg: NetSafe.cfg(a.cfg), go: Math.floor(n(a.go, 0, 1e12)), ord: NetSafe.ids(a.ord), st: Math.floor(n(a.st, 0, 1e12)), ld: Math.floor(n(a.ld, 0, 1e12)), fin: Array.isArray(a.fin) && a.fin.length === 2 && a.fin[0] > 0 && isFinite(a.fin[0]) ? [n(a.fin[0], 1, 36000), n(a.fin[1], 0, 36000)] : null, D: a.D && typeof a.D === 'object' ? a.D : null, bye: a.bye === 1 ? 1 : 0, K: NetSafe.knock(a.K), E: NetSafe.evts(a.E), rk: typeof a.rk === 'string' && a.rk.length <= 260 && /^[A-Za-z0-9_-]+$/.test(a.rk) ? a.rk : '', sc: Array.isArray(a.sc) ? [Math.floor(n(a.sc[0], 0, 9999)), Math.floor(n(a.sc[1], 0, 999))] : null, q: n(a.q, 0, 1e13), e: a.e && typeof a.e === 'object' ? a.e : {} };
  },
  /* 碰撞：我這邊看到撞上了，告訴對方他的車速度變了多少、凹了哪裡。{對方代號: [編號, vx, vy, vz, 轉速, 變形]} */
  knock: function (K) { var o = {}, n = NetSafe.num; if (K && typeof K === 'object') Object.keys(K).slice(0, 4).forEach(function (i) { var q = K[i]; if (NetSafe.id(i) && Array.isArray(q) && q[0] > 0) o[i] = [Math.floor(n(q[0], 0, 1e9)), n(q[1], -30, 30), n(q[2], -6, 6), n(q[3], -30, 30), n(q[4], -6, 6), q[5] && typeof q[5] === 'object' ? q[5] : null]; }); return o; },
  /* 快的部分：[場次, 記錄…, 圈速進度, 輪胎, 油量, 旗標, 爆炸次數]，全部是數字 */
  fast: function (f) { if (!Array.isArray(f) || f.length !== NET.FL + 6) return null; for (var i = 0; i < f.length; i++) if (typeof f[i] !== 'number' || !isFinite(f[i]) || Math.abs(f[i]) > 1e12) return null; for (i = 2; i < 5; i++) if (Math.abs(f[i]) > 2e4) return null; for (i = 9; i < 12; i++) if (Math.abs(f[i]) > 200) return null; var q = f[5] * f[5] + f[6] * f[6] + f[7] * f[7] + f[8] * f[8]; return q > .5 && q < 1.5 ? f : null; },
  dmg: function (D, car) {
    var n = NetSafe.num, B = car.box.length; if (!D || !Array.isArray(D.d) || D.d.length !== B || !Array.isArray(D.c) || D.c.length !== B || !Array.isArray(D.w) || D.w.length !== 4 || !D.m) return null; var m = {}; for (var k in car.dmg) m[k] = n(D.m[k], 0, 5);
    return { d: D.d.map(function (x) { return n(x, 0, 3); }), c: D.c.map(function (c) { return [0, 1, 2].map(function (j) { return n(c && c[j], -3, 3); }); }), m: m, w: D.w.map(function (w) { return [0, 1, 2, 3, 4].map(function (j) { return n(+(w && w[j]), -3, 3); }); }), Tw: n(D.Tw, 0, 300, 90) };
  }
};

/* 傳輸層：cb.state(狀態)、cb.msg(對方, {a, f})、cb.gone(對方)；L.send(a 或 null, f 或 null) */
var NetLink = {
  open: function (host, code, cb) { return (PadLink.inClaude() ? NetLink.room : NetLink.peer)(host, code, cb); },
  room: function (host, code, cb) {
    var L = { kind: 'room', dead: false, send: function () { }, close: function () { this.dead = true; if (this.room) this.room.leave().catch(function () { }); } }, seen = {}, fail = function () { if (!L.dead) cb.state('denied'); }, tm = setTimeout(function () { if (!L.room) fail(); }, 60000);
    window.claude.use('room').then(function (r) { if (!r) { clearTimeout(tm); return fail(); } return r.join('apexrace-' + code).then(function (m) {
      clearTimeout(tm); if (L.dead) return m.leave(); L.room = m; var A = null; L.send = function (a, f) { var p = {}; if (a) A = p.a = a; if (f) p.f = f; m.presence(p).catch(function () { }); }; cb.state('on');
      m.onPeers(function (c) { if (L.dead) return; var now = {}; c.peers.forEach(function (p) { if (p.sameTab || p.kind !== 'viewer' || !p.presence) return; now[p.peer] = 1; cb.msg(p.peer, p.presence); }); for (var k in seen) if (!now[k]) cb.gone(k); seen = now; }, function () { if (!L.dead) cb.state('lost'); });
    }); }).catch(function () { clearTimeout(tm); fail(); }); return L;
  },
  peer: function (host, code, cb) {
    var L = { kind: 'peer', dead: false, up: false, C: {}, box: {}, n: 0, tries: 0 }, me = 'host';
    var put = function (c, o) { if (c && c.open) try { if (!c.dataChannel || c.dataChannel.bufferedAmount < 24000) c.send(o); } catch (e) { } };
    var keep = function (id, a, f) { var b = L.box[id] || (L.box[id] = { a: null, f: null, n: 0 }); if (a) { b.a = a; b.n = 3; } if (f) b.f = f; };
    L.send = function (a, f) { if (!host) { var o = {}; if (a) o.a = a; if (f) o.f = f; put(L.conn, { m: { x: o } }); return; } keep(me, a, f); L.t = (L.t || 0) + 1; for (var c in L.C) { var m = {}, any = 0; for (var i in L.box) if (i !== c) { var b = L.box[i], q = {}; if (b.a && (b.n > 0 || L.t % 6 === 0)) q.a = b.a; if (b.f) q.f = b.f; if (q.a || q.f) { m[i] = q; any = 1; } } if (any) put(L.C[c], { m: m }); } for (i in L.box) { L.box[i].f = null; if (L.box[i].n > 0) L.box[i].n--; } };
    L.cut = function (id) { var c = host ? L.C[id] : id === me ? L.conn : null; if (c) try { c.close(); } catch (e) { } };
    L.close = function () { L.dead = true; clearInterval(L.iv); setTimeout(function () { if (L.peer) L.peer.destroy(); }, 250); }; // 留一點時間把「離開」送出去
    var take = function (d, from) { if (!d || typeof d !== 'object' || !d.m || typeof d.m !== 'object') return; if (from) { var o = d.m.x; if (o && typeof o === 'object') { keep(from, o.a, o.f); cb.msg(from, o); } return; } var K = Object.keys(d.m).slice(0, 8); K.forEach(function (k) { if (d.m[k] && typeof d.m[k] === 'object') cb.msg(k, d.m[k]); }); };
    PadLink.load('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'Peer').then(function () {
      if (L.dead) return; var make = function () {
        var P = L.peer = host ? new Peer('apexrush-r-' + code) : new Peer(); P.on('open', function () { if (host) { L.up = true; cb.state('on'); } else dial(); });
        P.on('disconnected', function () { if (!L.dead && !P.destroyed) setTimeout(function () { try { if (!L.dead && P.disconnected && !P.destroyed) P.reconnect(); } catch (e) { } }, 1500); });
        P.on('error', function (e) { if (L.dead) return; if (e.type === 'peer-unavailable') { cb.state('none'); return; } if (e.type === 'browser-incompatible' || !L.up) cb.state('err'); if (P.destroyed) setTimeout(function () { if (!L.dead) make(); }, 3000); });
        if (host) P.on('connection', function (c) { if (Object.keys(L.C).length >= 8) return c.close(); var id = 'c' + (++L.n); c.on('open', function () { L.C[id] = c; for (var i in L.box) L.box[i].n = 3; }); c.on('data', function (d) { take(d, id); }); var off = function () { if (!L.C[id]) return; delete L.C[id]; delete L.box[id]; if (!L.dead) cb.gone(id); }; c.on('close', off); c.on('error', off); });
      }, dial = function () { if (L.dead || !L.peer || !L.peer.open || L.conn && L.conn.open) return; var c = L.peer.connect('apexrush-r-' + code, { reliable: false, serialization: 'json' }); c.on('open', function () { if (L.dead) return c.close(); L.conn = c; L.up = true; cb.state('on'); }); c.on('data', function (d) { take(d); }); c.on('close', function () { if (c === L.conn) { L.conn = null; if (!L.dead) cb.state('lost'); } }); };
      if (!host) L.iv = setInterval(function () { if (!L.conn) dial(); }, 3000); make();
    }).catch(function () { if (!L.dead) cb.state('err'); }); return L;
  }
};

/* 一位對手：收到的記錄排成一列，依對方的時鐘平滑播放 */
function NetPeer(pid, a) { this.pid = pid; this.a = a; this.f = []; this.off = null; this.O = []; this.at = 0; this.ax = [0, 0, 0]; this.boom = 0; this.go = 0; this.lat = 0; this.Rt = []; }
NetPeer.prototype = {
  /* 來回時間的一半＝單程延遲；取最近幾次的最小值 */
  echo: function (e, now) { if (!Array.isArray(e) || !(e[0] > 0) || !(e[1] >= 0)) return; var r = (now - e[0] - e[1]) / 1000; if (!(r >= 0 && r < 3)) return; this.Rt.push(r); if (this.Rt.length > 8) this.Rt.shift(); this.lat = clamp(Math.min.apply(0, this.Rt) / 2, 0, .25); },
  push: function (f, now) {
    var go = f[0], t = f[1], n = this.f.length; if (go !== this.go) { this.go = go; this.f = []; this.O = []; this.off = null; this.boom = f[NET.FL + 5]; n = 0; } if (n && t <= this.f[n - 1][1]) return false; this.f.push(f); if (n > 20) this.f.shift(); this.at = now;
    this.O.push(now - t); if (this.O.length > 25) this.O.shift(); var m = Math.min.apply(0, this.O); this.off = this.off === null || Math.abs(m - this.off) > .4 ? m : this.off + (m - this.off) * .15; return true;
  },
  /* 把車擺到「現在」該在的位置。now = 我這邊的比賽時鐘 */
  pose: function (c, now, dt, slow) {
    var F = this.f, n = F.length; if (!n) return false; var D = slow ? .15 : .11, t = now - this.off - D, i = n - 1; while (i > 0 && F[i][1] > t) i--; var a = F[i], b = F[i + 1] || a, late = Math.max(0, F[n - 1][1] < t ? t - F[n - 1][1] : 0), V = this.V || (this.V = { r: { f: [null, null], cars: [c] }, pose: Replay.prototype.pose }); V.r.cars[0] = c; V.r.f[0] = a.slice(1, 1 + NET.FL); V.r.f[1] = b.slice(1, 1 + NET.FL); V.pose(0, t);
    // 往前推：播放延遲＋網路單程；斷訊超過 0.6 秒就停在原地等
    var L = D + (this.Rt.length ? this.lat + .028 : slow ? .06 : .04) + Math.min(late, .6), j, x = this.ax, h = Math.max(b[1] - a[1], .02), k = Math.min(1, dt * 7), fade = late > .6 ? Math.max(0, 1 - (late - .6) * 2) : 1; for (j = 0; j < 3; j++) { var g = b === a ? 0 : clamp((b[9 + j] - a[9 + j]) / h, -30, 30); x[j] += (g - x[j]) * k; c.p[j] += c.v[j] * L + (j === 1 || late > .1 ? 0 : .5 * x[j] * L * L); c.v[j] = (c.v[j] + (late > .1 ? 0 : x[j] * L)) * fade; }
    var w = clamp(c.o[1], -3, 3) * Math.min(L, .3) / 2, s = Math.sin(w), z = Math.cos(w), q = c.q, q0 = q[0], q1 = q[1], q2 = q[2], q3 = q[3]; // 繞車身 Y 軸多轉一點
    q[0] = z * q0 - s * q2; q[1] = z * q1 + s * q3; q[2] = z * q2 + s * q0; q[3] = z * q3 - s * q1; c.updateR();
    c.wheels.forEach(function (o) { var r = c.toWorld([o.x, o.y + o.q - c.s.R0, o.z]); o.cp = [c.p[0] + r[0], c.p[1] + r[1], c.p[2] + r[2]]; o.ld = c.toWorld([Math.cos(o.steer), 0, -Math.sin(o.steer)]); o.fd = c.toWorld([Math.sin(o.steer), 0, Math.cos(o.steer)]); }); return true;
  },
  last: function () { return this.f[this.f.length - 1]; }
};

/* 房間：誰在、誰是房主、什麼時候開始 */
var Net = {
  link: null, host: false, code: '', state: 'off', me: null, P: [], go: 0, seenGo: 0, on: null, grab: null, clock: 0, iv: 0,
  open: function (host, code, me) { this.leave(); var s = this; this.host = host; this.code = code; this.me = Object.assign({ i: PadLink.code(), h: host ? 1 : 0, L: [], cfg: null, go: 0, ord: [], st: 0, ld: 0, fin: null, D: null, K: {} }, me); this.P = []; this.seenGo = 0; this.t0 = Date.now(); this.set('open'); this.dirty = 3; this.link = (this.linker || NetLink.open)(host, code, { state: function (x) { s.set(x); }, msg: function (p, o) { s.read(p, o); }, gone: function (p) { s.drop(p); } }); this.n = 0; this.iv = setInterval(function () { s.beat(); }, 1000 / NET.HZ); this.roster(); },
  leave: function () { if (this.link) { this.me.bye = 1; try { this.link.send(this.me, null); } catch (e) { } this.link.close(); } clearInterval(this.iv); this.link = null; this.P = []; this.host = false; this.me = null; this.code = ''; this.state = 'off'; },
  set: function (x) { if (!this.link && x !== 'open') return; this.state = x; if (x === 'lost') { while (this.P.length) this.drop(this.P[0].pid); } this.tell('state', x); },
  tell: function (e, x) { if (this.on) this.on(e, x); },
  put: function (o) { if (!this.me) return; Object.assign(this.me, o); this.dirty = 3; },
  /* 道具賽的事件：留最近幾件一直重送，掉封包也不會漏；編號只會往上加，所以不會重複算 */
  ev: function (a) { if (!this.me) return 0; this.en = (this.en || 0) + 1; this.put({ E: (this.me.E || []).concat([[this.en].concat(a)]).slice(-NET.EV) }); return this.en; },
  now: function () { return Date.now(); },
  beat: function () { if (!this.link) return; var s = this; this.quiet(); if (!this.link) return; this.n++; var a = null; if (this.dirty > 0 || this.n % 7 === 0) { a = Object.assign({}, this.me, { q: this.now(), e: {} }); this.P.forEach(function (p) { if (p.q) a.e[p.a.i] = [p.q[0], Math.round(s.now() - p.q[1])]; }); if (this.dirty > 0) this.dirty--; } this.link.send(a, this.grab ? this.grab() : null); },
  /* 對方的網頁被關掉、沒電或斷網時，瀏覽器不一定會通知。太久沒消息就當他離開（他回來時會自動再加入）；正在載入賽道的人多等一下 */
  quiet: function () {
    var s = this, t = this.now(); if (t - (this.qt || t) > 4000) this.P.forEach(function (p) { p.hb = t; }); /* 是我自己剛從背景回來：重新計時 */ this.qt = t;
    this.P.slice().forEach(function (p) { if (t - Math.max(p.q ? p.q[1] : t, p.hb || 0) < (s.seenGo && p.a.ld !== s.seenGo ? 3 : 1) * NET.QUIET) return; if (s.link && s.link.cut) s.link.cut(p.pid); if (s.P.indexOf(p) >= 0) s.drop(p.pid); });
  },
  read: function (pid, o) {
    if (!o || typeof o !== 'object' || !this.link) return; var p = this.P.find(function (q) { return q.pid === pid; }), a = o.a && NetSafe.slow(o.a), s = this;
    if (a) { if (a.bye) return this.drop(pid); if (a.i === this.me.i) return; if (!p) { if (this.P.length >= 8) return; p = new NetPeer(pid, a); p.es = a.E.reduce(function (m, e) { return Math.max(m, e[0]); }, 0); this.P.push(p); this.roster(); this.tell('join', p); } else { if (a.i !== p.a.i) return; var w = p.a; p.a = a; if (JSON.stringify([w.n, w.c, w.L, w.cfg, w.ld, w.go, w.st, w.h]) !== JSON.stringify([a.n, a.c, a.L, a.cfg, a.ld, a.go, a.st, a.h])) this.tell('info', p); if (JSON.stringify(w.fin) !== JSON.stringify(a.fin)) this.tell('fin', p); } if (!p.q || p.q[0] !== a.q) p.q = [a.q, this.now()]; /* 房主會重送舊的，要看是不是新的一筆 */ if (Object.prototype.hasOwnProperty.call(a.e, this.me.i)) p.echo(a.e[this.me.i], this.now()); this.follow(p); a.E.forEach(function (e) { if (e[0] <= p.es) return; p.es = e[0]; if (a.ld === s.seenGo) s.tell('ev', { p: p, e: e }); }); }
    if (p && o.f) { var f = NetSafe.fast(o.f); if (f) p.push(f, this.clock); }
  },
  drop: function (pid) { var i = this.P.findIndex(function (q) { return q.pid === pid; }); if (i < 0) return; var p = this.P.splice(i, 1)[0]; this.roster(); this.tell('left', p); },
  boss: function () { return this.host ? { a: this.me } : this.P.find(function (p) { return p.a.h; }) || null; },
  /* 房主決定名單：先到先進，最多四個 */
  roster: function () { if (!this.host) return; var s = this, L = this.me.L.filter(function (i) { return i === s.me.i || s.P.some(function (p) { return p.a.i === i; }); }); [this.me.i].concat(this.P.map(function (p) { return p.a.i; })).forEach(function (i) { if (L.indexOf(i) < 0 && L.length < NET.MAX) L.push(i); }); this.put({ L: L }); },
  list: function () { var b = this.boss(), s = this; if (!b) return []; return b.a.L.map(function (i) { return i === s.me.i ? s.me : (s.P.find(function (p) { return p.a.i === i; }) || {}).a; }).filter(Boolean); },
  inside: function () { var b = this.boss(); return !!b && b.a.L.indexOf(this.me.i) >= 0; },
  /* 房主按開始：排好起跑順序，大家收到後各自載入 */
  begin: function () { if (!this.host || this.me.L.length < 2) return false; var o = this.me.L.slice(), i, j, t; for (i = o.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = o[i]; o[i] = o[j]; o[j] = t; } this.put({ go: Date.now() % 1e9 + 1, ord: o, st: 0, ld: 0, fin: null, D: null, K: {}, E: [], sc: null }); this.seenGo = this.me.go; this.tell('go', this.me); return true; },
  follow: function (p) { if (this.host || !p.a.h || this.boss() !== p) return; var a = p.a; if (a.go && a.go !== this.seenGo) { this.seenGo = a.go; if (!a.st && a.cfg && a.ord.indexOf(this.me.i) >= 0) { this.put({ ld: 0, fin: null, D: null, K: {}, E: [], sc: null }); this.tell('go', a); } } },
  loaded: function () { this.put({ ld: this.seenGo }); this.wait = Date.now(); },
  /* 都載入好了嗎？房主等到齊（或等太久）就發出開始 */
  ready: function () { var b = this.boss(), s = this; if (!b || b.a.go !== this.seenGo) return true; if (this.host && !this.me.st) { var all = this.me.ord.every(function (i) { if (i === s.me.i) return s.me.ld === s.me.go; var p = s.P.find(function (q) { return q.a.i === i; }); return !p || p.a.ld === s.me.go; }); if (all || Date.now() - this.wait > 45000) this.put({ st: this.me.go }); } return b.a.st === this.seenGo; }
};
