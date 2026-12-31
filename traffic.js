/* 公路車流與飆車計分（純計算）。
   平常的車用「智慧駕駛模型 IDM」跟車、打方向燈換車道；一被撞到就切換成平面剛體，
   和玩家交換動量、打滑、擦牆，最後停在路上變成障礙物。 */
var LANE = [-8.75, -5.25, -1.75, 1.75, 5.25, 8.75]; // 車道中心，負值在右側
var VEH = { // len/wide 為半長半寬
  sedan: { len: 2.35, wide: 0.92, tall: 1.45, m: 1480, p: 30, v: 1 }, hatch: { len: 2.02, wide: 0.88, tall: 1.5, m: 1180, p: 24, v: 0.98 }, suv: { len: 2.35, wide: 0.96, tall: 1.74, m: 1850, p: 22, v: 1 },
  taxi: { len: 2.35, wide: 0.92, tall: 1.6, m: 1520, p: 12, v: 1.03 }, van: { len: 2.6, wide: 1, tall: 2.15, m: 2150, p: 12, v: 0.93 },
  truck: { len: 4.1, wide: 1.2, tall: 3.35, m: 8800, p: 9, v: 0.82, big: 1 }, bus: { len: 5.8, wide: 1.25, tall: 3.3, m: 13500, p: 5, v: 0.84, big: 1 }, semi: { len: 7.9, wide: 1.25, tall: 3.95, m: 27000, p: 5, v: 0.8, big: 1 }
};
function Veh(kind, T) {
  var k = VEH[kind], h = k.tall * 0.36, L = k.len, B = this.box = [], z, n; this.kind = kind; this.T = T; this.len = L; this.wide = k.wide; this.tall = Math.min(k.tall, 1.6); this.m = k.m; this.traf = true; this.car = this; this.damage = 0;
  this.s0 = 0; this.a = this.b = 1.2; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.o = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.hits = []; this.impact = 0; this.time = 0; this.dmgMode = 'visual'; this.loc = {};
  var I = k.m * (4 * L * L + 4 * k.wide * k.wide) / 12; this.spec = { hcg: h, mass: k.m, I: [I, I, k.m * k.wide * k.wide * 0.5], body: { nose: L - 2.05, tail: L - 1.75, roof: 0 } };
  function add(kk, x, y, z) { B.push({ k: kk, r0: [x, y - h, z], r: [x, y - h, z], c: [0, 0, 0], d: 0, t: -9 }); }
  [-0.95, -0.5, 0, 0.5, 0.95].forEach(function (f) { [0.4, 0.75].forEach(function (y) { add('front', f * k.wide, y, L); add('rear', f * k.wide, y, -L); }); }); n = Math.max(3, Math.round(L * 1.3)); for (z = 0; z <= n; z++) [1, -1].forEach(function (x) { add('side', x * k.wide, 0.4, (z / n * 2 - 1) * L * 0.9); add('side', x * k.wide, 0.75, (z / n * 2 - 1) * L * 0.9); });
}
var VP = Veh.prototype = Object.create(Car.prototype);
VP.totalMass = function () { return this.m; };
VP.invMass = function (rb, d) { var b = this.toBody(d), c = rb[2] * b[0] - rb[0] * b[2]; return 1 / this.m + c * c / this.spec.I[1]; };
VP.push = function (rb, d, j) { var b = this.toBody(d); this.v[0] += d[0] * j / this.m; this.v[2] += d[2] * j / this.m; this.o[1] += (rb[2] * b[0] - rb[0] * b[2]) * j / this.spec.I[1]; this.kick = (this.kick || 0) + Math.abs(j) / this.m; if (this.kick > 0.25) this.loose = true; };
VP.yaw = function (y) { this.hd = y; var s = Math.sin(y), c = Math.cos(y); this.R = [c, 0, s, 0, 1, 0, -s, 0, c]; this.q = [0, Math.sin(y / 2), 0, Math.cos(y / 2)]; };
VP.speed = function () { return this.R[2] * this.v[0] + this.R[8] * this.v[2]; };
/* 1 毫秒一步：平常等速滑行；失控後輪胎在地上磨，撞牆會反彈 */
VP.tickMs = function (dt) {
  var v = this.v, p = this.p; this.time += dt; if (this.loose) {
    var f = [this.R[2], this.R[8]], l = [this.R[0], this.R[6]], vf = v[0] * f[0] + v[2] * f[1], vl = v[0] * l[0] + v[2] * l[1], sp = Math.hypot(vf, vl), mu = 0.72 * this.mu * G * dt, along = 0.55 * mu;
    if (sp > 0.02) { var df = Math.min(Math.abs(vf), along) * (vf > 0 ? 1 : -1), dl = Math.min(Math.abs(vl), mu * Math.min(1, Math.abs(vl) / 1.2 + 0.1)) * (vl > 0 ? 1 : -1); v[0] -= f[0] * df + l[0] * dl; v[2] -= f[1] * df + l[1] * dl; }
    var w = this.o[1]; this.o[1] -= clamp(w, -1, 1) * Math.min(Math.abs(w), 2.6 * this.mu * dt / Math.max(this.len / 2.3, 1)) / Math.max(Math.abs(clamp(w, -1, 1)), 1e-6) * Math.min(1, Math.abs(w)); this.yaw(this.hd + this.o[1] * dt);
    if (((this.wc = (this.wc || 0) + 1) & 3) === 0) { this.T.locate(p[0], p[2], this.loc); if (Math.abs(this.loc.d) + this.len + 0.5 > this.T.wallD) this.walls(); }
  } p[0] += v[0] * dt; p[2] += v[2] * dt;
};
VP.walls = function () { var o = {}, w = {}; for (var i = 0; i < this.box.length; i += 2) { var b = this.box[i], r = this.toWorld(b.r), x = this.p[0] + r[0], z = this.p[2] + r[2]; this.T.locate(x, z, o); if (!this.T.wall(o, w)) continue; var n = [w.x, 0, w.z], vp = this.velAt(b.r), vn = vp[0] * n[0] + vp[2] * n[2]; this.p[0] += n[0] * Math.min(w.pen, 0.02); this.p[2] += n[2] * Math.min(w.pen, 0.02); if (vn < 0) this.push(b.r, n, -1.2 * vn / this.invMass(b.r, n)); } };

function Traffic(T, o) { // o = {n 車數, two 雙向, wet}
  this.T = T; this.o = o; this.L = []; this.t = 0; this.ev = []; var i, bag = []; for (var k in VEH) for (i = 0; i < VEH[k].p; i++) bag.push(k); this.mu = o.mu || 1;
  for (i = 0; i < o.n; i++) { var v = new Veh(bag[Math.floor(Math.random() * bag.length)], T); v.id = i; v.mu = this.mu; v.col = Math.random(); this.L.push(v); }
}
var TF = Traffic.prototype;
TF.lanes = function (kind) { var big = VEH[kind].big, two = this.o.two, r = big ? (two ? [0, 5] : [0, 1, 2]) : [0, 1, 2, 3, 4, 5]; return r[Math.floor(Math.random() * r.length)]; };
TF.cruise = function (v) { var i = v.lane, rank = v.dir < 0 ? 5 - i : i, top = this.o.two ? 2 : 5; return lerp(19, 28.5, clamp(rank / top, 0, 1)) * VEH[v.kind].v * (0.93 + Math.random() * 0.14) * (this.mu < 0.5 ? 0.6 : this.mu < 1 ? 0.85 : 1); };
TF.put = function (v, me, first, must) { // 放到玩家前方看不清楚的遠處；first = 開場時散布在前方各處
  var Len = this.T.length, tries = 0, ok, lane, s; do { lane = this.lanes(v.kind); s = me.s + (first ? 70 + Math.random() * 720 : 560 + Math.random() * 330); ok = !this.L.some(function (o) { if (o === v || o.s === undefined) return false; var g = Math.abs(((o.s - s) % Len + Len * 1.5) % Len - Len / 2); return (o.lane === lane || o.tl === lane || Math.abs(o.d - LANE[lane]) < 2.4) && g < v.len + o.len + (first ? 11 : 22); }); } while (!ok && ++tries < 24);
  if (!ok) { if (!first && !must) return; s = me.s + 800 + v.id * 26; } // 太擠就下一格再試，寧可晚一點出現也不要疊在別台車上
  v.lane = v.tl = lane; v.dir = this.o.two && lane > 2 ? -1 : 1; v.s = (s % Len + Len) % Len; v.d = LANE[lane]; v.v0 = this.cruise(v); v.sp = v.v0 * (first || v.dir < 0 ? 0.95 : 0.55); /* 遠方的車本來就放慢在等玩家，新車要用同樣的速度進場，不然會追撞 */ v.loose = false; v.kick = 0; v.o = [0, 0, 0]; v.sig = 0; v.sigT = 0; v.wait = 2 + Math.random() * 9; v.stop = 0; v.hitT = -9; v.g0 = null; v.brakeOn = false; v.done = 0; v.fresh = true; v.impact = 0; v.damage = 0;
  v.box.forEach(function (p) { p.r = p.r0.slice(); p.c = [0, 0, 0]; p.d = 0; }); this.pose(v);
};
TF.pose = function (v) { var T = this.T, f = v.s / T.ds, i = Math.floor(f) % T.n, t = f - Math.floor(f), a = (i + 1) % T.n, lx = lerp(T.lx[i], T.lx[a], t), lz = lerp(T.lz[i], T.lz[a], t), x = lerp(T.x[i], T.x[a], t) + lx * v.d, z = lerp(T.z[i], T.z[a], t) + lz * v.d, dh = T.hd[a] - T.hd[i]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  var h = T.hd[i] + dh * t, vl = v.vl || 0; v.p[0] = x; v.p[2] = z; v.p[1] = lerp(T.y[i], T.y[a], t) - lerp(T.bank[i], T.bank[a], t) * v.d + v.spec.hcg; v.yaw(h + (v.dir < 0 ? Math.PI : 0) + Math.atan2(vl, Math.max(v.sp, 6)) * (v.dir < 0 ? -1 : 1)); var c = Math.cos(h), s = Math.sin(h); v.v = [s * v.sp * v.dir + lx * vl, 0, c * v.sp * v.dir + lz * vl]; v.al = v.sp * v.dir; v.la = vl; v.face = v.dir; };
TF.gap = function (a, b) { var g = b.s - a.s, L = this.T.length; if (g > L / 2) g -= L; if (g < -L / 2) g += L; return g; };
TF.update = function (R, dt) {
  var self = this, me = R[0], T = this.T, all = this.L.concat(R); this.t += dt;
  this.L.forEach(function (v) {
    if (v.s === undefined) { self.put(v, me, true); return; }
    if (!v.loose) { v.s = (v.s + v.sp * v.dir * dt + T.length) % T.length; v.d += (v.vl || 0) * dt; }
    else { var L = T.locate(v.p[0], v.p[2], v.loc); v.s = (L.i + L.t) * T.ds; v.d = L.d; var hh = T.hd[L.i]; v.al = v.v[0] * Math.sin(hh) + v.v[2] * Math.cos(hh); v.la = v.v[0] * L.lx + v.v[2] * L.lz; v.face = Math.cos(v.hd - hh); v.p[1] = T.height(v.p[0], v.p[2], v.loc) + v.spec.hcg; if (Math.hypot(v.v[0], v.v[2]) < 0.4) v.stop += dt; }
    var g = self.gap(me, v); if (g < -170 || g > 940 || (v.loose && v.stop > 25 && (g < -60 || g > 250))) { self.put(v, me); return; } if (v.loose) { v.brakeOn = true; return; }
    // IDM：a = a0[1 − (v/v0)⁴ − (s*/s)²]
    function lead(lane) { var best = null, bg = 1e9; all.forEach(function (o) { if (o === v) return; var q = self.gap(v, o) * v.dir; if (q <= 0 || q > 130) return; if (Math.abs(o.d - LANE[lane]) > (o.wide || 1) + v.wide + 0.25) return; q -= v.len + (o.len || 2.3); if (q < bg) { bg = q; best = o; } }); return [best, bg]; }
    var ez = v.dir > 0 && g > 260 ? lerp(1, 0.5, clamp((g - 260) / 260, 0, 1)) : 1; // 開太遠的車放慢一點，等玩家追上，公路才不會空掉
    function acc(l) { var a = 1 - Math.pow(v.sp / (v.v0 * ez), 4); if (l[0]) { var ov = Math.max(0, l[0].al * v.dir), dv = v.sp - ov, ss = 3.5 + Math.max(0, v.sp * 1.15 + v.sp * dv / (2 * Math.sqrt(1.6 * 3))); a -= Math.pow(ss / Math.max(l[1], 0.6), 2); } return a * 1.6; }
    var l0 = lead(v.lane), a = acc(l0), lim = -7.5 * self.mu; if (v.tl !== v.lane) a = Math.min(a, acc(lead(v.tl))); v.acc = clamp(a, lim, 1.8); v.sp = Math.max(0, v.sp + v.acc * dt); v.brakeOn = v.acc < -0.9;
    // 換車道：先打燈 1.4 秒，確認後方安全才移過去
    v.wait -= dt; if (v.sigT > 0) { v.sigT -= dt; if (v.sigT <= 0) { if (self.clear(v, v.next, all)) v.tl = v.next; else v.sig = 0; } } else if (v.tl === v.lane && v.wait <= 0) { v.wait = 4 + Math.random() * 10; var need = l0[0] && l0[1] < 45 && v.sp < v.v0 * 0.93, pushy = !need && me && v.dir > 0 && self.gap(me, v) > 6 && self.gap(me, v) < 45 && Math.abs(me.d - v.d) < 1.6 && me.v > v.sp + 6; if (need || pushy || Math.random() < 0.12) { var c = [v.lane - 1, v.lane + 1].filter(function (k) { return k >= 0 && k < 6 && (!self.o.two || (k > 2) === (v.lane > 2)) && !(VEH[v.kind].big && !self.o.two && k > 2) && self.clear(v, k, all); }); if (pushy) c = c.filter(function (k) { return k < v.lane; }); if (c.length) { v.next = c[Math.floor(Math.random() * c.length)]; v.sig = v.next > v.lane ? 1 : -1; v.sigT = 1.4; } } }
    var dd = LANE[v.tl] - v.d; v.vl = clamp(dd * 1.1, -1.5, 1.5) * clamp(v.sp / 8, 0, 1); if (v.tl !== v.lane && Math.abs(dd) < 0.25) { v.lane = v.tl; v.sig = 0; }
    self.pose(v); v.kick = 0;
  });
};
TF.clear = function (v, k, all) { var self = this; return !all.some(function (o) { if (o === v || Math.abs(o.d - LANE[k]) > 2.6 && o.tl !== k) return false; var g = self.gap(v, o) * v.dir, rel = (o.al || 0) * v.dir - v.sp, room = v.len + (o.len || 2.3); return g > 0 ? g < room + 8 + Math.max(0, -rel) * 1.5 : -g < room + 6 + Math.max(0, rel) * 2.6; }); };

/* 飆車計分：貼身超車、對向逆行、高速行駛都給分；連續動作讓倍率往上疊，撞車就歸零 */
function Rush(T, mode, top) { this.T = T; this.mode = mode; this.score = 0; this.mult = 1; this.comboT = 0; this.near = 0; this.onc = 0; this.best = 1; this.chain = 0; this.time = 45; this.cp = 0; this.dist = 0; this.step = T.length / 5; this.top = 0; this.over = ''; this.overtake = 0; this.k = clamp((top || 280) / 290, 0.76, 1.08); this.s0 = null; this.maxChain = 0; this.crash = 0; }
Rush.CT = 5; // 倍率維持秒數
Rush.prototype.nextIn = function () { return (this.cp + 1) * this.step - this.dist; };
Rush.prototype.update = function (dt, me, list, two, say) {
  if (this.over) return; var self = this, T = this.T, v = Math.max(me.al || 0, 0), kmh = v * 3.6; if (this.s0 === null) this.s0 = me.s; var ds = me.s - this.s0; if (ds < -T.length / 2) ds += T.length; if (ds > T.length / 2) ds -= T.length; this.s0 = me.s; this.dist += ds; this.top = Math.max(this.top, kmh);
  if (kmh > 100) this.score += (kmh - 100) * 0.35 * dt * this.mult; if (two && me.d > 0.6 && kmh > 80) { this.onc += dt; this.score += kmh * 0.7 * dt * this.mult; this.comboT = Math.max(this.comboT, 1.2); }
  list.forEach(function (o) {
    var L = T.length, g = o.s - me.s; if (g > L / 2) g -= L; if (g < -L / 2) g += L; if (o.fresh) { o.g0 = g; o.fresh = false; return; } var was = o.g0; o.g0 = g; if (o.hitT > 0) o.hitT -= dt; if (was === null || o.loose || !(was > 0 && g <= 0) || was - g > 12) return;
    var rel = (me.al || 0) - o.al, lat = Math.abs(o.d - me.d) - o.wide - 1; if (rel < 4 || kmh < 60) return; self.overtake++; if (lat > 1.25 || o.hitT > 0) { self.score += 10; if (say) say('pass', o, lat); return; }
    var on = o.al < 0, pts = Math.round((60 + 110 * clamp(1 - lat / 1.25, 0, 1)) * clamp(kmh / 140, 0.6, 2.2) * (on ? 2 : 1) * (VEH[o.kind].big ? 1.3 : 1)) * 1; self.near++; self.chain++; self.maxChain = Math.max(self.maxChain, self.chain); self.score += pts * self.mult; self.mult = Math.min(10, self.mult + (on ? 1 : 0.5)); self.best = Math.max(self.best, self.mult); self.comboT = Rush.CT; if (say) say('near', o, lat, pts);
  });
  if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.mult = 1; this.chain = 0; if (say) say('drop'); } }
  if (this.mode === 'run') { this.time -= dt; if (this.nextIn() <= 0) { this.cp++; var add = this.step / (Math.min(33 + this.cp * 1.3, 60) * this.k); this.time += add; this.score += 500 * this.cp; if (say) say('cp', null, add); } if (this.time <= 0) { this.time = 0; this.over = 'time'; if (say) say('over'); } }
};
Rush.prototype.hit = function (dv) { if (dv < 1.2) return; this.crash++; this.mult = 1; this.comboT = 0; this.chain = 0; };
