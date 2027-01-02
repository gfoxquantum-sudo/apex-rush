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
  field: function (R) { return R.filter(function (r) { return !r.boom && r.fin == null && !r.fix && !(r.park > 2.5) && !(r.pit && (r.pit.want || r.pit.st)); }).sort(function (a, b) { return b.prog - a.prog; }); },
  path: function () {
    var T = this.T, P = T.pit, s = this.side, e = T.hw - 1.5, m = this, home = this.home, out = this.st === 'out' || this.st === 'lead'; return function (k) {
      var q = T.rel(k); if (out) { if (q > P.i3 || q < P.i1) return lerp(s * e, T.line[k], q < 0 ? 1 : smooth(P.i3, P.i3 + 45, q)); return s * (q < P.i2 ? lerp(m.lat, P.lane, smooth(home, P.i2 + 4 / T.ds, q)) : lerp(lerp(m.lat, P.lane, smooth(home, P.i2 + 4 / T.ds, q)), T.pitOut(q), smooth(P.i2, P.i2 + 16 / T.ds, q))); }
      if (q < P.i0) return lerp(T.line[k], s * e, smooth(P.i0 - 42, P.i0, q)); if (q < P.i1) return s * (e + (P.lane - e) * smooth(P.i0, P.i1, q)); return s * lerp(P.lane, m.lat, smooth(home - 24 / T.ds, home - 6 / T.ds, q)); }; },
  /* 每個畫面一次；回傳發生的事件 */
  update: function (R, dt, laps) {
    var T = this.T, P = T.pit, n = T.n, ds = T.ds, ev = null, F, L, q, mu = Math.min(1, this.car.w.mu), slip = clamp(Math.sqrt(mu), .5, 1), vt = Math.min(P.limit, 19, Math.sqrt(.5 * mu * G / .0176)); /* 雪地、雨天入口要更慢 */ this.R = R; this.t += dt; this.cd -= dt; this.rs -= dt; this.parked(R, dt); if (!this.st) { this.J = null; return null; } this.sense(); F = this.field(R); L = F[0]; q = this.rel();
    if (this.st === 'wait') { if (this.t > 150 || !L) { this.st = ''; return null; }
      var lr = T.rel(L.loc.i), dx = ((P.i3 - lr) % n + n) % n * ds, k = Math.floor((L.prog + dx / ds) / n), need = 250 + L.v * 3.2; if (laps - k < 2) { this.st = ''; return null; } if (dx > need && dx < need + 330) { this.st = 'out'; this.t = 0; this.n++; if (this.why === 'my' || this.why === 'pit') this.np++; this.lamp = this.hold = true; this.rs = 0; this.near = 0; this.got = false; this.own = null; ev = 'out'; } return ev; }
    var g = L ? ((L.loc.i + L.loc.t - this.loc.i - this.loc.t) % n + n) % n : 0; g = L ? (n - g) % n * ds : 0; if (g > T.length * .8) g = 0; this.gap = g; // 領先車離安全車多遠
    if (this.st === 'out' && q > P.i3 && q < n / 3) { this.st = 'lead'; this.t = 0; }
    var ent = ((P.i0 - q) % n + n) % n * ds; this.cap = this.st === 'out' ? (q < P.i2 ? 11 : 20) : this.st === 'lead' ? (g > 160 ? 14 : g > 60 ? 19 : g > 38 ? 24 : this.TOP) * slip : this.TOP * slip;
    if (this.st === 'lead') { this.near = g < 50 ? this.near + dt : 0; if (!this.got && this.near > 1.2) { this.got = true; ev = 'lead'; } if (this.t > 12 && ent < 430 / slip) { this.st = 'in'; this.t = 0; this.lamp = false; ev = 'in'; } }
    if (this.st === 'in') { this.cap = Math.min(this.cap, Math.sqrt(vt * vt + 7 * mu * Math.max(0, q < P.i0 && q > -n / 2 ? ent : q > 0 ? ent : 0))); if (q >= P.i0 && q < P.i2) { this.st = 'home'; this.t = 0; } }
    if (this.st === 'home') { var dB = (this.home - q) * ds; this.cap = Math.min(vt, dB > .3 ? Math.max(.9, Math.sqrt(4.4 * mu * Math.max(dB - .4, 0))) : 0); if (dB < .8 && Math.abs(this.v) < .35 && !this.hold) { this.st = ''; this.cd = 50; this.put(); this.car.in.throttle = 0; this.car.in.brake = 1; } }
    this.around(R, dt); if (this.st === 'out' && this.t > 40 && q < P.i3 && q > -n / 3 && Math.abs(this.v) < .6) { this.free(); this.cd = 30; return 'green'; } /* 維修道出口被擋住出不去：取消這次出動 */
    if (this.st === 'home' && !this.hold && this.t > 45 && Math.abs(this.v) < .6) { this.st = ''; this.cd = 50; this.put(); this.car.in.throttle = 0; this.car.in.brake = 1; return ev; } /* 回車位的路被擋住：直接收車 */
    if (this.hold && (this.st === 'home') && (!L || T.rel(L.loc.i) >= 0 && T.rel(L.loc.i) < n / 4 || this.t > 14)) { this.hold = false; this.rs = 25; ev = 'green'; } this.capped(R); return ev;
  },
  capped: function (R) { var s = this, J = this.J; R.forEach(function (o) { var g = AI.gap(s, o, s.T); if (g < .5 || g > 60 || o.boom) return; if (J && J.o === o) { if (Math.abs(o.d - s.d) > J.w + 1.45) return; s.cap = Math.min(s.cap, Math.max(g > J.a + 3.5 ? 2.6 : 0, Math.sqrt(6 * Math.max(g - 4.7 - J.a, 0)))); return; } if (Math.abs(o.d - s.d) > 2.3) return; s.cap = Math.min(s.cap, Math.sqrt(Math.max(o.v, 0) * Math.max(o.v, 0) + 6 * Math.max(g - 7, 0))); }); },
  /* 誰停在場上不動：超過兩秒半就不算隊伍的一員，安全車不等它，後面的車也不用排在它後面。
     排在安全車隊伍裡跟著慢下來的不算（前面十幾公尺內有還在隊伍裡的車或安全車）。 */
  parked: function (R, dt) {
    var s = this, T = this.T, out = this.st === 'out' || this.st === 'lead' || this.st === 'in'; R.forEach(function (r) {
      if (Math.abs(r.v || 0) > 3 || r.fix || r.pit && (r.pit.st || r.pit.inLane)) { r.park = 0; return; } var held = false; if (out && r.loc) (s.loc ? R.concat([s]) : R).forEach(function (o) { if (held || o === r || o !== s && (o.park > 2 || o.boom || !o.loc)) return; var g = AI.gap(r, o, T); if (g > 0 && g < 15 && Math.abs(o.d - r.d) < 2.6) held = true; });
      r.park = held && !(r.park > 2.5) ? 0 : (r.park || 0) + dt; }); }, // 已經算停著的車，安全車從旁邊過也還是停著
  /* 平常要走的橫向位置（還沒考慮擋路的車） */
  base: function () { var T = this.T, P = T.pit; return this.st === 'lead' && !(this.rel() > 0 && this.rel() < P.i3 + 45) || this.st === 'in' && AI.gap(this, { s: ((P.i0 + T.n) % T.n) * T.ds }, T) > 130 ? function (k) { return T.line[k]; } : this.path(); },
  /* 前面有車擋路（停住、慢慢晃、橫在路上）：安全車不會停下來等，從比較寬的那一側繞過去；
     貼得太近沒空間打方向盤，就先倒一點再繞。回傳的 J 給 capped 和 drive 用。 */
  around: function (R, dt) {
    var s = this, T = this.T, P = T.pit, n = T.n, b = null, bg = 75, base = this.base(), on = (this.st === 'out' || this.st === 'lead' || this.st === 'in') && Math.abs(this.d) < T.hw + 1.2; this.bk = Math.max(0, (this.bk || 0) - dt);
    if (on) R.forEach(function (o) { if (o.boom || !o.loc || Math.abs(o.v) > 4 || Math.abs(o.d) > T.hw + 1.6 || o.fix) return; var g = AI.gap(s, o, T); if (g < -7 || g >= bg) return; var f = Math.min(1, Math.abs(o.face == null ? 1 : o.face)), x = Math.sqrt(1 - f * f), w = .95 * f + 2.3 * x; if (Math.abs(o.d - s.d) > w + 1.9 && Math.abs(o.d - base(o.loc.i)) > w + 1.9) return; bg = g; b = { o: o, g: g, w: w, a: 2.3 * f + .95 * x }; });
    if (!b) { this.J = null; this.jt = 0; return; }
    var o = b.o, q = T.rel(o.loc.i), pitZ = q > P.i0 - 12 && q < P.i3 + 12, road = T.hw - .6, verge = Math.min(T.wallD - 1.7, T.hw + 2.2), need = b.w + 1.85, old = this.J && this.J.o === o ? this.J.side : 0, best = 0, bc = 1e9;
    [1, -1].forEach(function (sd) { var td = o.d + sd * need, lim = pitZ && sd === P.side ? road : verge; if (td * sd > lim) return; var c = Math.abs(td - s.d) + (td * sd > road ? 6 : 0) - (sd === old ? 3 : 0); if (c < bc) { bc = c; best = sd; } });
    b.side = best; b.td = best ? best * Math.min((o.d + best * (need + (b.g < 16 ? 1.5 : 0))) * best, pitZ && best === P.side ? road : verge) : o.d; b.i = o.loc.i; this.J = b; /* 貼近時目標再往外抓一點，方向盤才打得夠 */
    this.sk = b.g > 0 && b.g < 16 && Math.abs(this.v) < .9 ? (this.sk || 0) + dt : Math.max(0, (this.sk || 0) - dt * .5); if (this.sk > (best ? 11 : 6)) { this.hop(R, base); return; } if (!best) return; // 兩邊都過不去：等場務
    // 貼太近、橫向又還沒錯開：停住超過半秒就倒車拉開距離
    var tight = b.g > 0 && b.g < b.a + 5.2 && Math.abs(o.d - this.d) < b.w + 1.3; this.jt = tight && Math.abs(this.v) < .7 ? (this.jt || 0) + dt : 0; if (this.jt > .6 && !this.bk) { this.bk = 5; this.jt = 0; }
    if (this.bk > 0) { var rear = false; R.forEach(function (r) { var g = AI.gap(s, r, T); if (r !== o && g < -1 && g > -6.2 && Math.abs(r.d - s.d) < 2.3) rear = true; }); if (rear || b.g > b.a + 8.8) this.bk = 0; }
    this.cap = Math.min(this.cap, b.g > 0 ? 8 + Math.max(0, b.g - 18) * .45 : 12);
  },
  /* 怎麼試都出不來（被頂在牆邊、兩側都沒空間）：場務把安全車吊到擋路車前面的空位，跟對手卡住時一樣 */
  hop: function (R, base) { var T = this.T, n = T.n, k = (this.J.i + Math.round(15 / T.ds)) % n, tries = 0, ok, d; do { ok = true; d = base(k); R.forEach(function (o) { if (!o.loc || o.boom) return; var dq = ((o.loc.i - k) % n + n) % n; if (dq > n / 2) dq -= n; if (Math.abs(dq * T.ds) < 9 && Math.abs(o.d - d) < 2.7) ok = false; }); if (!ok) k = (k + Math.round(9 / T.ds)) % n; } while (!ok && ++tries < 8);
    this.car.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); this.sense(); this.bk = this.sk = this.jt = 0; this.J = null; this.hops = (this.hops || 0) + 1; },
  drive: function () { var c = this.car, wk = this.R && this.st === 'lead' && AI.work(this.R, this), T1 = this.T, J = this.J;
    if (J && J.side && !(wk && wk.g > -14 && wk.g < J.g)) {
      var gr = c.gear || c.nextGear, sg = c.toBody([T1.lx[this.loc.i], 0, T1.lz[this.loc.i]])[0] > 0 ? 1 : -1;
      if (this.bk > 0) { /* 倒車：直直退，把車頭前面的空間拉出來，再往前就有地方打方向盤 */ if (gr > 0) { c.in.throttle = 0; c.in.brake = 1; c.in.steer = 0; if (c.shiftT <= 0) c.shift(-c.gear - 1); return; } var bv = -c.speed(), fw = c.toWorld([0, 0, 1]), nose = fw[0] * T1.lx[this.loc.i] + fw[2] * T1.lz[this.loc.i]; c.in.hand = 0; c.in.steer = clamp(nose * sg * 2.5, -.6, .6); c.in.brake = clamp((bv - 2.8) * .4, 0, .7); c.in.throttle = clamp((2.4 - bv) * .4, 0, .45); return; }
      if (gr < 0) { c.in.throttle = 0; c.in.brake = 1; if (c.shiftT <= 0) c.shift(2); return; } if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear);
      var base = this.base(), n = T1.n, ds = T1.ds; T1.drive(c, { off: 0, pace: .6, brk: 1, cap: Math.max(this.cap, .02), path: function (k) { var dq = ((k - J.i) % n + n) % n; if (dq > n / 2) dq -= n; dq *= ds; var u = smooth(-48, -16, dq) * (1 - smooth(9, 24, dq)), b0 = base(k); return lerp(b0, J.side > 0 ? Math.max(b0, J.td) : Math.min(b0, J.td), u); } }); if (this.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; } return; }
    if ((c.gear || c.nextGear) < 0) { c.in.throttle = 0; c.in.brake = 1; if (c.shiftT <= 0) c.shift(2); return; } if (wk && wk.g > -14 && wk.g < 110) { if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); T1.drive(c, { off: 0, pace: .6, brk: 1, cap: Math.max(this.cap, .02), path: function (k) { return wk.s > 0 ? Math.min(T1.line[k], wk.d) : Math.max(T1.line[k], wk.d); } }); if (this.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; } return; } if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); this.T.drive(c, { off: 0, pace: .66, brk: 1, cap: Math.max(this.cap, .02), path: this.st === 'lead' && !(this.rel() > 0 && this.rel() < this.T.pit.i3 + 45) || this.st === 'in' && AI.gap(this, { s: ((this.T.pit.i0 + this.T.n) % this.T.n) * this.T.ds }, this.T) > 130 ? null : this.path() }); if (this.cap <= 0) { c.in.throttle = 0; c.in.brake = 1; } },
  /* 跟在安全車後面能開多快：看正前方那台，保持固定距離；離車隊還遠時可以快一點追上 */
  limit: function (r, R, dt) {
    if (!this.hold && !this.before(r) || r.owe) { r.lim = null; return 0; } var want = this.want(r, R); r.lim = r.foll && r.follG < 22 ? want : Math.max(want, (r.lim == null ? Math.max(r.v, 0) + 1 : r.lim) - (dt || 1 / 60) * 6); return r.lim; }, // 收油要平順，不會一看到安全車就在彎裡急煞
  want: function (r, R) {
    var T = this.T, s = this, b = null, bg = 1e9, on = this.st === 'lead' || this.st === 'in' || this.st === 'out' && this.rel() > T.pit.i2; (on ? R.concat([this]) : R).forEach(function (o) { if (o === r || o.boom || o !== s && (o.fix || o.park > 2 || o.pit && o.pit.inLane || o.v < 5 && Math.abs(o.d - r.d) > 2)) return; var g = AI.gap(r, o, T); if (g > 0 && g < bg) { bg = g; b = o; } });
    var free = this.st === 'home' || !this.hold ? 32 : 40, dodge = false; R.forEach(function (o) { if (o === r || !(o.park > 2) || o.boom) return; var g = AI.gap(r, o, T); if (g > 0 && g < 80) { dodge = true; if (g < 45) free = Math.min(free, 11 + g * .45); } }); r.dodge = dodge; /* 前面有車停在場上：可以離開賽車線閃過去，經過時放慢 */
    if (!b || bg > 260) { r.foll = null; return free; } r.foll = b; r.follG = bg; var vq = Math.max(b.v, 0), D = 8 + vq * .32 + (b === this && this.J ? 4.5 : 0), e = bg - D; return Math.min(free, e > 0 ? Math.sqrt(vq * vq + 3.6 * e) : Math.max(vq < 3 ? .05 : 3, vq + e * .55)); },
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
