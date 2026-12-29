/* 重播、倒轉。
   Recorder：比賽中每 1/15 秒記下每台車的位置、姿態、輪子與踏板，另外記下「板金變形」和「撞擊」發生的時間。
   Replay：把記錄寫回同一批車，再交給原本的模型、特效和引擎聲去畫，所以重播看到的就是當時真正發生的事。
   Snap：存下整台車的完整狀態（含懸吊、引擎、輪胎溫度），倒轉和看完重播回到比賽時用。 */
var REC = { HZ: 15, C: 23, W: 6, MAX: 15 * 60 * 9 }; REC.F = REC.C + REC.W * 4;
function Recorder(cars) { this.cars = cars; this.f = []; this.t0 = 0; this.T = 0; this.a = 1; this.ev = []; this.sum = cars.map(function () { return -1; }); this.ty0 = cars.map(function (c) { return c.tyre; }); }
Recorder.prototype = {
  tick: function (dt) { this.T += dt; if ((this.a += dt * REC.HZ) < 1) return; this.a %= 1; this.take(); },
  take: function () {
    var F = REC.F, A = new Float32Array(this.cars.length * F + 1), s = this; A[0] = this.T;
    this.cars.forEach(function (c, i) {
      var o = 1 + i * F, W = c.wheels, j; for (j = 0; j < 3; j++) { A[o + j] = c.p[j]; A[o + 7 + j] = c.v[j]; } for (j = 0; j < 4; j++) A[o + 3 + j] = c.q[j];
      A[o + 10] = c.o[1]; A[o + 11] = c.rack; A[o + 12] = c.in.throttle; A[o + 13] = c.in.brake; A[o + 14] = c.gear || c.nextGear; A[o + 15] = c.we; A[o + 16] = c.wingA || 0;
      A[o + 17] = c.air ? 1 : 0; A[o + 18] = c.fold || 0; A[o + 19] = c.fan || 0; A[o + 20] = c.jet || 0; A[o + 21] = c.hgt || 0; A[o + 22] = c.sg ? c.sg.e : 0; // fly
      for (j = 0; j < 4; j++) { var w = W[j], k = o + REC.C + j * REC.W; A[k] = w.q; A[k + 1] = w.rot; A[k + 2] = w.steer; A[k + 3] = w.Fz > 0 ? w.rho : 0; A[k + 4] = w.slip; A[k + 5] = w.surf + (w.Fz > 0 ? 0 : 10); }
      // 變形有改變才記
      var sum = 0; c.box.forEach(function (p) { sum += p.d; }); W.forEach(function (w) { sum += w.bend + (w.flat ? 7 : 0); }); if (Math.abs(sum - s.sum[i]) > 1e-4) { s.sum[i] = sum; s.ev.push({ t: s.T, i: i, k: 'dmg', d: Damage.save(c) }); }
    });
    this.f.push(A); if (this.f.length > REC.MAX) { this.f.splice(0, 150); this.t0 = this.f[0][0]; }
  },
  hit: function (i, h) { this.ev.push({ t: this.T, i: i, k: 'hit', h: { x: h.x.slice(), n: h.n.slice(), v: h.v, vt: h.vt } }); },
  /* 記下的事件供精彩片段使用，見 spare.js 的 Moments */
  mark: function (i, k, v) { this.ev.push({ t: this.T, i: i, k: k, v: v }); },
  /* 倒轉之後，把倒掉的那段記錄也剪掉 */
  cut: function (T) { while (this.f.length > 1 && this.f[this.f.length - 1][0] > T) this.f.pop(); this.ev = this.ev.filter(function (e) { return e.t <= T; }); this.T = T; this.sum = this.sum.map(function () { return -1; }); }
};
var Damage = {
  save: function (c) { return { d: c.box.map(function (p) { return p.d; }), c: c.box.map(function (p) { return p.c.slice(); }), m: Object.assign({}, c.dmg), w: c.wheels.map(function (w) { return [w.flat, w.bend, w.toe, w.camber, w.line]; }), Tw: c.Tw }; },
  load: function (c, s) { c.box.forEach(function (p, i) { p.d = s.d[i]; p.c = s.c[i].slice(); for (var a = 0; a < 3; a++) p.r[a] = p.r0[a] + p.c[a]; }); Object.assign(c.dmg, s.m); c.damage = s.m.total; c.Tw = s.Tw; c.wheels.forEach(function (w, i) { var q = s.w[i]; w.flat = q[0]; w.bend = q[1]; w.toe = q[2]; w.camber = q[3]; w.line = q[4]; }); c.dirty = true; }
};
function Replay(rec) { this.r = rec; this.t0 = rec.f[0][0]; this.t1 = rec.f[rec.f.length - 1][0]; this.t = this.t0; this.i = 0; this.e = 0; }
Replay.prototype = {
  /* 跳到時間 t，回傳這段時間內發生的事件。往回跳時 back = true：呼叫端要先把模型復原，事件再從頭補到 t */
  seek: function (t) {
    t = clamp(t, this.t0, this.t1); var back = t < this.t - 1e-6, E = this.r.ev, L = []; if (back) this.e = 0; while (this.e < E.length && E[this.e].t <= t) L.push(E[this.e++]); this.t = t;
    var f = this.r.f, i = Math.min(this.i, f.length - 2); if (i < 0) i = 0; while (i > 0 && f[i][0] > t) i--; while (i < f.length - 2 && f[i + 1][0] <= t) i++; this.i = i; this.pose(i, t); return { back: back, ev: L };
  },
  pose: function (i, t) {
    var a = this.r.f[i], b = this.r.f[i + 1] || a, h = Math.max(b[0] - a[0], 1e-3), u = clamp((t - a[0]) / h, 0, 1), F = REC.F, L = function (o) { return a[o] + (b[o] - a[o]) * u; };
    var h00 = (1 + 2 * u) * (1 - u) * (1 - u), h10 = u * (1 - u) * (1 - u), h01 = u * u * (3 - 2 * u), h11 = u * u * (u - 1);
    this.r.cars.forEach(function (c, n) {
      var o = 1 + n * F, j, far = Math.hypot(b[o] - a[o], b[o + 2] - a[o + 2]) > 12 + Math.hypot(a[o + 7], a[o + 9]) * h * 2; // 被拖回賽道是瞬間移動，不要插值
      for (j = 0; j < 3; j++) { c.p[j] = far ? a[o + j] : h00 * a[o + j] + h10 * h * a[o + 7 + j] + h01 * b[o + j] + h11 * h * b[o + 7 + j]; c.v[j] = L(o + 7 + j); }
      var dot = 0, m = 0; for (j = 3; j < 7; j++) dot += a[o + j] * b[o + j]; for (j = 0; j < 4; j++) { c.q[j] = far ? a[o + 3 + j] : a[o + 3 + j] * (1 - u) + b[o + 3 + j] * u * (dot < 0 ? -1 : 1); m += c.q[j] * c.q[j]; } m = Math.sqrt(m) || 1; for (j = 0; j < 4; j++) c.q[j] /= m; c.updateR();
      var dv = [(b[o + 7] - a[o + 7]) / h, (b[o + 8] - a[o + 8]) / h + G, (b[o + 9] - a[o + 9]) / h]; c.acc = far ? [0, G, 0] : c.toBody(dv); c.o[1] = L(o + 10); c.o[0] = c.o[2] = 0; c.rack = L(o + 11); c.in.throttle = c.thr = L(o + 12); c.in.brake = L(o + 13); c.gear = a[o + 14]; c.we = L(o + 15); c.wingA = L(o + 16); if (c.s.fly) { c.air = a[o + 17] > .5; c.fold = L(o + 18); c.fan = L(o + 19); c.jet = L(o + 20); c.hgt = L(o + 21); c.fanT = c.fanT || [0, 0, 0, 0]; c.sg = c.sg || { on: false, e: 1 }; c.sg.e = L(o + 22); c.mdot = c.s.cold && c.air ? 32 * c.fan : 0; } c.time = t; c.impact = 0; c.kersP = 0;
      c.wheels.forEach(function (w, k) { var z = o + REC.C + k * REC.W, sf = a[z + 5], x; w.q = L(z); w.rot = L(z + 1); w.steer = L(z + 2); w.rho = L(z + 3); w.slip = L(z + 4); w.surf = sf % 10; w.Fz = sf >= 10 ? 0 : 3200; x = c.toWorld([w.x, w.y + w.q - c.s.R0, w.z]); w.cp = [c.p[0] + x[0], c.p[1] + x[1], c.p[2] + x[2]]; w.n = [0, 1, 0]; w.ld = c.toWorld([Math.cos(w.steer), 0, -Math.sin(w.steer)]); w.fd = c.toWorld([Math.sin(w.steer), 0, Math.cos(w.steer)]); });
    });
  }
};
/* 整台車的狀態：數字、布林、字串、純數字陣列，加上輪子、潰縮點和幾個小物件 */
var Snap = {
  flat: function (o) { var r = {}, k, v; for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) { v = o[k]; if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') r[k] = v; else if (Array.isArray(v) && v.every(function (x) { return typeof x === 'number'; })) r[k] = v.slice(); } return r; },
  put: function (o, r) { for (var k in r) o[k] = Array.isArray(r[k]) ? r[k].slice() : r[k]; },
  save: function (c) { return { c: this.flat(c), w: c.wheels.map(this.flat), b: c.box.map(this.flat), d: this.flat(c.dmg), i: this.flat(c.in), a: this.flat(c.assist), g: c.sg ? this.flat(c.sg) : null }; },
  load: function (c, s) { var P = this.put; P(c, s.c); c.wheels.forEach(function (w, i) { P(w, s.w[i]); if (s.w[i].patch === undefined) w.patch = undefined; }); c.box.forEach(function (p, i) { P(p, s.b[i]); }); P(c.dmg, s.d); P(c.in, s.i); P(c.assist, s.a); if (s.g) P(c.sg || (c.sg = {}), s.g); c.hurt = null; c.hits.length = 0; c.impact = 0; c.dirty = true; }
};
