/* 安全車與路邊換胎的規則。安全車本身也是一台照物理開的車：平常停在維修道出口，
   出事或你要進站時，算好領先車的距離開出去，帶全場慢跑一圈，再從維修道回來。 */
function SafetyCar(T, wx, mk) {
  var P = T.pit, ds = T.ds; this.T = T; this.car = mk(); this.st = ''; this.t = 0; this.cd = 0; this.n = 0; this.lamp = false; this.hold = false; this.np = 0; this.rs = 0; this.own = null; this.v = 0; this.s = 0; this.d = 0; this.pit = { st: 'out', inLane: true }; this.side = P.side; this.home = P.i2 - 5 / ds; this.lat = P.out - 1.75; this.pass = []; this.fx = null;
  this.put(); for (var i = 0; i < 350; i++) { this.car.in.brake = 1; this.car.step(); } this.sense();
}
SafetyCar.prototype = {
  put: function () { var T = this.T, k = (Math.round(this.home) + T.n) % T.n, d = this.side * this.lat; this.car.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); },
  sense: function () { AI.sense([this], this.T); },
  rel: function () { return this.T.rel(this.loc.i) + this.loc.t; },
  /* 提出需求；真正出場要等領先車到合適的位置。
     why：'my' 你要進站、'pit' 對手進站（有次數上限）；'boom' 爆炸、'crash' 重撞、'stop' 車停在場上、'fix' 路邊修車（事故，隨時可出動） */
  ask: function (why, who) { var p = why === 'my' || why === 'pit'; if (this.st === 'wait' && !p && (this.why === 'my' || this.why === 'pit')) { this.why = why; this.who = who; return true; } if (this.st || this.cd > (p ? 0 : 35) || p && this.np >= this.max) return false; this.st = 'wait'; this.why = why; this.who = who; this.t = 0; return true; },
  /* 場上只剩一台：取消出動、解除禁止超車，已經在外面的就自己開回去 */
  free: function () { if (this.st === 'wait') this.st = ''; if (this.st === 'out' || this.st === 'lead') { this.st = this.st === 'out' && this.rel() < this.T.pit.i2 ? 'home' : 'in'; this.t = 0; } this.hold = this.lamp = false; this.rs = 0; this.own = null; },
  drop: function (why) { if (this.st === 'wait' && (!why || this.why === why)) this.st = ''; },
  field: function (R) { return R.filter(function (r) { return !r.boom && r.fin == null && !r.fix && !(r.pit && (r.pit.want || r.pit.st)); }).sort(function (a, b) { return b.prog - a.prog; }); },
  path: function () {
    var T = this.T, P = T.pit, s = this.side, e = T.hw - 1.5, m = this, home = this.home, out = this.st === 'out' || this.st === 'lead'; return function (k) {
      var q = T.rel(k); if (out) { if (q > P.i3 || q < P.i1) return lerp(s * e, T.line[k], q < 0 ? 1 : smooth(P.i3, P.i3 + 45, q)); return s * (q < P.i2 ? lerp(m.lat, P.lane, smooth(home, P.i2 + 4 / T.ds, q)) : lerp(lerp(m.lat, P.lane, smooth(home, P.i2 + 4 / T.ds, q)), T.pitOut(q), smooth(P.i2, P.i2 + 16 / T.ds, q))); }
      if (q < P.i0) return lerp(T.line[k], s * e, smooth(P.i0 - 42, P.i0, q)); if (q < P.i1) return s * (e + (P.lane - e) * smooth(P.i0, P.i1, q)); return s * lerp(P.lane, m.lat, smooth(home - 24 / T.ds, home - 6 / T.ds, q)); }; },
  /* 每個畫面一次；回傳發生的事件 */
  update: function (R, dt, laps) {
    var T = this.T, P = T.pit, n = T.n, ds = T.ds, ev = null, F, L, q, mu = Math.min(1, this.car.w.mu), slip = clamp(Math.sqrt(mu), .5, 1), vt = Math.min(P.limit, 19, Math.sqrt(.5 * mu * G / .0176)); /* 雪地、雨天入口要更慢 */ this.R = R; this.t += dt; this.cd -= dt; this.rs -= dt; if (!this.st) return null; this.sense(); F = this.field(R); L = F[0]; q = this.rel();
    if (this.st === 'wait') { if (this.t > 150 || !L) { this.st = ''; return null; }
      var lr = T.rel(L.loc.i), dx = ((P.i3 - lr) % n + n) % n * ds, k = Math.floor((L.prog + dx / ds) / n), need = 250 + L.v * 3.2; if (laps - k < 2) { this.st = ''; return null; } if (dx > need && dx < need + 330) { this.st = 'out'; this.t = 0; this.n++; if (this.why === 'my' || this.why === 'pit') this.np++; this.lamp = this.hold = true; this.rs = 0; this.near = 0; this.got = false; this.own = null; ev = 'out'; } return ev; }
    var g = L ? ((L.loc.i + L.loc.t - this.loc.i - this.loc.t) % n + n) % n : 0; g = L ? (n - g) % n * ds : 0; if (g > T.length * .8) g = 0; this.gap = g; // 領先車離安全車多遠
    if (this.st === 'out' && q > P.i3 && q < n / 3) { this.st = 'lead'; this.t = 0; }
    var ent = ((P.i0 - q) % n + n) % n * ds; this.cap = this.st === 'out' ? (q < P.i2 ? 11 : 20) : this.st === 'lead' ? (g > 160 ? 14 : g > 60 ? 19 : g > 38 ? 24 : this.TOP) * slip : this.TOP * slip;
    if (this.st === 'lead') { this.near = g < 50 ? this.near + dt : 0; if (!this.got && this.near > 1.2) { this.got = true; ev = 'lead'; } if (this.t > 12 && ent < 430 / slip) { this.st = 'in'; this.t = 0; this.lamp = false; ev = 'in'; } }
    if (this.st === 'in') { this.cap = Math.min(this.cap, Math.sqrt(vt * vt + 7 * mu * Math.max(0, q < P.i0 && q > -n / 2 ? ent : q > 0 ? ent : 0))); if (q >= P.i0 && q < P.i2) { this.st = 'home'; this.t = 0; } }
    if (this.st === 'home') { var dB = (this.home - q) * ds; this.cap = Math.min(vt, dB > .3 ? Math.max(.9, Math.sqrt(4.4 * mu * Math.max(dB - .4, 0))) : 0); if (dB < .8 && Math.abs(this.v) < .35 && !this.hold) { this.st = ''; this.cd = 50; this.put(); this.car.in.throttle = 0; this.car.in.brake = 1; } }
    if (this.hold && (this.st === 'home') && (!L || T.rel(L.loc.i) >= 0 && T.rel(L.loc.i) < n / 4 || this.t > 14)) { this.hold = false; this.rs = 25; ev = 'green'; } this.capped(R); return ev;
  },
  capped: function (R) { var s = this; R.forEach(function (o) { var g = AI.gap(s, o, s.T); if (g < .5 || g > 60 || Math.abs(o.d - s.d) > 2.3 || o.boom) return; s.cap = Math.min(s.cap, Math.sqrt(Math.max(o.v, 0) * Math.max(o.v, 0) + 6 * Math.max(g - 7, 0))); }); },
  drive: function () { var c = this.car, wk = this.R && this.st === 'lead' && AI.work(this.R, this), T1 = this.T; if (wk && wk.g > -14 && wk.g < 110) { if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); T1.drive(c, { off: 0, pace: .6, brk: 1, cap: Math.max(this.cap, .02), path: function (k) { return wk.s > 0 ? Math.min(T1.line[k], wk.d) : Math.max(T1.line[k], wk.d); } }); if (this.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; } return; } if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); this.T.drive(c, { off: 0, pace: .66, brk: 1, cap: Math.max(this.cap, .02), path: this.st === 'lead' && !(this.rel() > 0 && this.rel() < this.T.pit.i3 + 45) || this.st === 'in' && AI.gap(this, { s: ((this.T.pit.i0 + this.T.n) % this.T.n) * this.T.ds }, this.T) > 130 ? null : this.path() }); if (this.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; } },
  /* 跟在安全車後面能開多快：看正前方那台，保持固定距離；離車隊還遠時可以快一點追上 */
  limit: function (r, R, dt) {
    if (!this.hold && !this.before(r) || r.owe) { r.lim = null; return 0; } var want = this.want(r, R); r.lim = r.foll && r.follG < 22 ? want : Math.max(want, (r.lim == null ? Math.max(r.v, 0) + 1 : r.lim) - (dt || 1 / 60) * 6); return r.lim; }, // 收油要平順，不會一看到安全車就在彎裡急煞
  want: function (r, R) {
    var T = this.T, s = this, b = null, bg = 1e9, on = this.st === 'lead' || this.st === 'in' || this.st === 'out' && this.rel() > T.pit.i2; (on ? R.concat([this]) : R).forEach(function (o) { if (o === r || o.boom || o !== s && (o.fix || o.pit && o.pit.inLane || o.v < 5 && Math.abs(o.d - r.d) > 2)) return; var g = AI.gap(r, o, T); if (g > 0 && g < bg) { bg = g; b = o; } });
    var free = this.st === 'home' || !this.hold ? 32 : 40; if (!b || bg > 260) { r.foll = null; return free; } r.foll = b; r.follG = bg; var vq = Math.max(b.v, 0), D = 8 + vq * .32, e = bg - D; return Math.min(free, e > 0 ? Math.sqrt(vq * vq + 3.6 * e) : Math.max(3, vq + e * .55)); },
  TOP: 28, // 最高約 100 km/h，彎中更慢
  /* 重新開賽：每台車要自己通過起跑線才可以超車 */
  before: function (r) { var q = this.rs > 0 && r.loc ? this.T.rel(r.loc.i) : 0; return q < 0 && q > -this.T.n / 3; },
  /* 超車規則。以賽道上的實際前後順序判斷，也包含安全車本身。例外：對方進站、爆胎、停住、出界、起火；你自己進出維修道。
     回傳 'warn'／'warnSC'（請退回去）、'ok'（位置還了）、'pen'／'penSC'（沒還，罰時） */
  foul: function (R, dt) {
    var me = R[0], T = this.T, n = T.n, s = this, out = null, pen = null, my = me.prog; if (!this.hold && !this.before(me) || me.boom || me.fix || me.fin != null || me.pit && (me.pit.st || me.pit.inLane)) { if (this.own) { this.own = null; R.forEach(function (r) { r.owe = false; }); } return null; }
    var own = this.own || (this.own = new Map()), chk = function (r, d, skip) { // d：對方在你前方幾個索引
      var q = own.get(r); if (!q) own.set(r, q = { a: false, t: 0 }); if (skip || Math.abs(d) > n / 4) { q.a = false; q.t = 0; } else if (d > 0) { if (q.t > 0) out = out || 'ok'; q.a = true; q.t = 0; }
      else if (q.a && d < -3) { if (!q.t) out = r === s ? 'warnSC' : 'warn'; q.t += dt; if (q.t > 7) { pen = r === s ? 'penSC' : 'pen'; if (r === s) q.t = -6; } } r.owe = q.t > 0; };
    R.forEach(function (r) { if (r === me) return; var d = ((r.prog - my) % n + n) % n; if (d > n / 2) d -= n; chk(r, d, r.boom || r.fix || r.fin != null || r.pit && r.pit.st || r.v < 6 || Math.abs(r.d) > T.hw + 1.5 || Roadside.flat(r.car)); });
    var on = this.st === 'lead' || this.st === 'in' && this.rel() < T.pit.i0 || this.st === 'in' && this.rel() > T.pit.i3, g = AI.gap(me, this, T) / T.ds; chk(this, g, !on); if (pen) { out = pen; own.forEach(function (q, r) { if (r !== s && q.t) { q.a = false; q.t = 0; r.owe = false; } }); } return out; } // 同一次違規只罰一次；一直跑在安全車前面會繼續加罰
};
/* 路邊換胎：靠邊停下、換上新輪胎、總時間加 20 秒 */
var Roadside = {
  COST: 20, NEED: 7.2,
  flat: function (c) { return c.wheels.some(function (w) { return w.flat; }); },
  start: function (r, T) { var P = T.pit, q = T.rel(r.loc.i), s = q > P.i0 - 60 && q < P.i3 + 30 ? -P.side : Math.sign(r.d) || -P.side, v = Math.max(r.v, 0); r.fix = { st: 'over', t: 0, side: s, d: s * Math.min(T.hw + .5, T.wallD - 2.3), mv: v < 2.5 ? 0 : 1, left: v < 2.5 ? 0 : v * v / 7 + 22, d0: r.d, s0: 0, jack: 0, u: 0, who: r.car.wheels.map(function (w) { return !!w.flat; }) }; return r.fix; },
  update: function (r, T, dt) { // 回傳 'stop'（停好了）、'done'（換好了）
    var f = r.fix, c = r.car, v = c.speed(); f.t += dt; if (f.st === 'over') { f.left -= Math.max(v, 0) * dt; if (f.d0 !== undefined && f.t > .1 && f.t < 11 && Math.abs(r.d - f.d) > .9 && f.mv !== 0) f.left = Math.max(f.left, f.go === undefined ? 30 : 9); f.cap = f.left > .3 ? Math.max(1.2, Math.sqrt(6 * f.left)) : 0; if (Math.abs(v) < .3 && (f.left < 2 || f.t > 14) || f.t > 22) { f.st = 'stop'; f.t = 0; return 'stop'; } return null; }
    f.u = clamp(f.t / this.NEED, 0, 1); f.jack = smooth(.16, .24, f.u) - smooth(.8, .87, f.u); if (!f.fit && f.u > .66) { f.fit = true; c.patch(f.who); } if (f.u >= 1) return 'done'; return null; },
  drive: function (r, T) { var c = r.car, f = r.fix; c.in.hand = 0; if (f.st === 'stop' || f.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; c.in.steer = 0; return; } if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); var n = T.n, lim = T.hw - 1.5, i = r.loc.i; if (f.go === undefined && Math.max(r.v, 0) < 15) { f.go = i; f.d1 = r.d; } // 爆胎的車抓地力差：先沿著車道減速，慢下來才往路邊靠
    T.drive(c, { off: 0, pace: .52, brk: 1, cap: f.cap, path: function (k) { if (f.go === undefined) return clamp(f.d0, -lim, lim) * .5 + T.line[k] * .5; var q = (k - f.go + n) % n; return q > n / 2 ? f.d1 : lerp(f.d1, f.d, smooth(0, 30 / T.ds, q)); } }); }
};
