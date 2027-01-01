/* 競技場的機關：蒸氣噴口、彈跳床、落石、滾球、巨鎚、壓板、閃電、龍捲風、冰面。只有規則和數字，畫面在 hazards3d.js。
   原則：每個機關出手前都有看得懂的預告，而且永遠留一條過得去的路；被打到只是打轉，不會壞車。
   位置用 s（沿賽道的公尺）和 d（離中心線的公尺）表示。 */
var ARENA = {
  gey: { vent: [10, 'steam'], hop: 3, roll: [4, 'log', 9] },
  bay: { hop: 11, roll: [6, 'ball', 9], vent: [5, 'water'] },
  drm: { hop: 9, roll: [8, 'lamp', 10], swing: [4, 'bell'] },
  sno: { roll: [10, 'snow', 13], ice: 8, fall: [2.4, 'ice'], hop: 3 },
  rok: { fall: [1.3, 'rock'], roll: [7, 'rock', 12], hop: 5, swing: [2, 'ball'] },
  neo: { crush: 9, swing: [6, 'ball'], hop: 4 },
  lav: { vent: [13, 'lava'], fall: [1.5, 'lava'], roll: [4, 'rock', 11], hop: 4 },
  sto: { fall: [.95, 'bolt'], twist: 4, ice: 6, swing: [3, 'bell'], hop: 4 }
};
function Hazards(T, B, used) {
  this.T = T; this.B = B; this.t = 0; this.rage = 1; var A = this.A = ARENA[T.id] || {}, s = this, W = T.hw, n = T.n, ds = T.ds, L = T.length, i, k = 0, rnd = function (q) { return hash2(q * 7.3 + T.id.charCodeAt(0), q + T.id.charCodeAt(1)); }; used = used || [];
  this.vents = []; this.hops = []; this.rolls = []; this.falls = []; this.stone = []; this.crush = []; this.swing = []; this.twist = []; this.ice = []; this.nf = 2;
  var ok = function (at, m, fk) { if (at < 85 || at > L - 82 /* 起跑格往後排到 -70 公尺：機關不能擺在還沒起跑的車頭上 */ || T.taken(at - 12, at + 26, fk)) return false; return used.every(function (u) { var g = Math.abs(u * ds - at); return Math.min(g, L - g) > m; }); }, spot = function (f, m, fk) { for (var q = 0; q < 40; q++) { var at = ((f * L + (q % 2 ? 1 : -1) * q * 6) % L + L) % L; if (ok(at, m || 16, fk)) { used.push(Math.round(at / ds)); return at; } } return 0; }, N = 0, tot = (A.vent ? A.vent[0] : 0) + (A.hop || 0) + (A.crush || 0) + (A.swing ? A.swing[0] : 0) + (A.ice || 0), f = function () { return ((N++ + .5) / tot + .08) % 1; }, seq = [], add = function (kind, c) { for (var q = 0; q < c; q++) seq.push([(q + .5) / c + rnd(kind.length + q) * .05, kind, q]); };
  if (A.vent) add('vent', A.vent[0]); if (A.hop) add('hop', A.hop); if (A.crush) add('crush', A.crush); if (A.swing) add('swing', A.swing[0]); if (A.ice) add('ice', A.ice); seq.sort(function (a, b) { return a[0] - b[0]; });
  seq.forEach(function (q) {
    var at = spot(f(), q[1] === 'ice' ? 22 : 15, q[1] === 'vent' || q[1] === 'hop'), sg = q[2] % 2 ? 1 : -1; if (!at) return; k++;
    if (q[1] === 'vent') { s.vents.push({ s: at, d: sg * W * (.28 + .3 * rnd(k)), r: 2.5, T: 3.9 + rnd(k + 9), ph: rnd(k + 4) * 4, k: A.vent[1], on: 0, u: 0 }); if (q[2] % 2) s.vents.push({ s: at, d: -sg * W * .62, r: 2.5, T: 3.9 + rnd(k + 9), ph: rnd(k + 4) * 4 + 2, k: A.vent[1], on: 0, u: 0 }); }
    if (q[1] === 'hop') s.hops.push({ s: at, d: q[2] % 3 === 2 && !T.forkAt(at, 20) ? 0 : sg * W * .48, w: 2.3, L: 4.2, sq: 0 });
    if (q[1] === 'crush') s.crush.push({ s: at, d: sg * W * .52, w: W * .44, L: 6, T: 3.8 + rnd(k) * .8, ph: rnd(k + 2) * 4, y: 1, st: 0 });
    if (q[1] === 'swing') s.swing.push({ s: at, A: W * .82, w: 1.35 + rnd(k) * .3, ph: rnd(k + 6) * 6, r: 1.9, d: 0, k: A.swing[1] });
    if (q[1] === 'ice') s.ice.push({ s: at, d: sg * W * .3, w: W * .5, L: 24 });
  });
  if (A.roll) for (i = 0; i < A.roll[0]; i++) s.rolls.push({ s: L * (i + .6) / A.roll[0], v: A.roll[2] * (.85 + .3 * rnd(i + 3)), ph: rnd(i + 1) * 6, w: .5 + .35 * rnd(i + 5), A: W * (.45 + .25 * rnd(i + 8)), r: (A.roll[1] === 'ball' ? 1.7 : A.roll[1] === 'lamp' ? 1.35 : 1.5) * (.85 + .4 * rnd(i + 2)), k: A.roll[1], d: 0, a: 0 });
  if (A.twist) for (i = 0; i < A.twist; i++) s.twist.push({ s: L * (i + .7) / A.twist, v: 7, ph: i * 3, A: W * .7, r: 2.6, d: 0 });
  s.hops.concat(s.vents).forEach(function (h) { h.i = Math.floor(h.s / ds) % n; }); T.haz = this;
}
Hazards.prototype = {
  dispose: function () { if (this.T.haz === this) this.T.haz = null; },
  /* 把車彈到空中：真的給車子往上的速度，之後照重力落下 */
  toss: function (r, vy, f) { var c = r.car, v = c.v, h = this.T.hd[r.loc ? r.loc.i : 0]; v[1] = Math.max(v[1], 0) + vy; if (f && r.v < 48) { v[0] += Math.sin(h) * f; v[2] += Math.cos(h) * f; } c.o[0] *= .3; c.o[2] *= .3; r.K.toss = .9; r.K.hz = 1.1; },
  /* 掉下斷軌：從對岸找一個空位放回去，慢慢起步 */
  fell: function (r, G) { var T = this.T, c = r.car, j, k, d = 0, R = this.B.R; for (j = 0; j < 8; j++) { k = (G.ib + Math.round((9 + j * 4) / T.ds)) % T.n; d = T.safe(k, [0, -4, 4][j % 3]); if (!R.some(function (q) { return q !== r && !q.gone && Math.hypot(q.car.p[0] - T.x[k] - T.lx[k] * T.W(k, d), q.car.p[2] - T.z[k] - T.lz[k] * T.W(k, d)) < 5.5; })) break; } this.B.say('fell', r, G); c.place(T.x[k] + T.lx[k] * T.W(k, d), T.z[k] + T.lz[k] * T.W(k, d), T.hd[k]); c.v[0] = Math.sin(T.hd[k]) * 7; c.v[2] = Math.cos(T.hd[k]) * 7; r.K.inv = 2; r.K.hz = 1; r.K.air = 0; if (r.ai) { r.ai.tgt = d; r.ai.rev = 0; } r.K.b = 0; },
  step: function (dt) {
    var this_ = this, s = this, T = this.T, B = this.B, L = T.length, R = B.R, W = T.hw, t = this.t += dt, A = this.A, i, q, n0 = T.n;
    this.vents.forEach(function (v) { var u = v.u = (t + v.ph) % v.T, on = u > v.T - 1.35 ? 1 : u > v.T - 2.35 ? .5 : 0; if (on === 1 && v.on !== 1) B.say('vent', R[0], v); v.on = on; });
    this.hops.forEach(function (h) { h.sq = Math.max(0, h.sq - dt * 2.4); });
    this.crush.forEach(function (c) { var u = (t + c.ph) % c.T, y = u < 1.7 ? 1 : u < 2.35 ? 1 - .06 * Math.abs(Math.sin(u * 30)) : u < 2.5 ? 1 - (u - 2.35) / .15 : u < 3.1 ? 0 : Math.min(1, (u - 3.1) / (c.T - 3.1)), st = u < 1.7 ? 0 : u < 2.35 ? 1 : u < 3.1 ? 2 : 3; if (st === 2 && c.st === 1) { c.slam = 1; B.say('slam', R[0], c); } else c.slam = 0; c.st = st; c.y = y; });
    this.swing.forEach(function (h) { h.d = h.A * Math.sin(t * h.w + h.ph); h.vd = h.A * h.w * Math.cos(t * h.w + h.ph); });
    this.rolls.forEach(function (b) { b.s = (b.s - b.v * dt + L) % L; b.a += b.v * dt / b.r; b.d = b.A * Math.sin(t * b.w + b.ph); if (T.FZ) { if (!T.split(Math.floor(b.s / T.ds) % T.n)) b.sg = b.d > 0 ? 1 : -1; b.d = T.hold(b.s, b.d, b.sg || 1); } var g = T.inGap(b.s, 6); b.up = g ? Math.sin(clamp((b.s - g.a + 6) / (g.b - g.a + 12), 0, 1) * 3.1416) * 2.2 : 0; });
    this.twist.forEach(function (b) { b.s = (b.s + b.v * dt) % L; b.d = b.A * Math.sin(t * .6 + b.ph); if (T.FZ) { if (!T.split(Math.floor(b.s / T.ds) % T.n)) b.sg = b.d > 0 ? 1 : -1; b.d = T.hold(b.s, b.d, b.sg || 1); } });
    // 落石、熔岩彈、冰柱、閃電：挑一台車前方的落點，先出現影子，1.5 秒後砸下來
    if (A.fall) { if ((this.nf -= dt * this.rage) <= 0) { this.nf = A.fall[0] * (.7 + .6 * B.rnd()); var G = R.filter(function (r) { return !r.gone && !r.net && r.fin == null && r.v > 8 && !(r.me && B.mercy > 0); }); if (G.length && !T.taken(G[0].s, G[0].s + 1)) { q = G[B.rnd() * G.length | 0]; var tt = A.fall[1] === 'bolt' ? 1.15 : 1.55; this.falls.push({ s: ((q.s + Math.max(q.v, 12) * tt + (B.rnd() - .3) * 16) % L + L) % L, d: clamp(q.d * .5 + (B.rnd() - .5) * W * 1.5, -W + 1.5, W - 1.5), t: tt, T: tt, r: A.fall[1] === 'bolt' ? 2.7 : 2.4, k: A.fall[1] }); var nf = this.falls[this.falls.length - 1]; nf.d = T.safe(Math.floor(nf.s / T.ds) % n0, nf.d); } }
      for (i = this.falls.length - 1; i >= 0; i--) { var f = this.falls[i]; if ((f.t -= dt) > 0) continue; this.falls.splice(i, 1); B.say('land0', R[0], f); R.forEach(function (r) { if (r.gone || Math.abs(B.gap(f.s, r.s)) > f.r + 1.2 || Math.abs(r.d - f.d) > f.r) return; B.hurt(r, null, f.k); }); if (f.k !== 'bolt' && this.stone.length < 9) this.stone.push({ s: f.s, d: f.d, t: 5, r: 1.15, k: f.k, a: 0 }); }
      for (i = this.stone.length - 1; i >= 0; i--) { var o = this.stone[i]; o.t -= dt; o.a += dt; var hit = null; R.forEach(function (r) { if (!hit && !r.gone && r.K.air < .15 && Math.abs(B.gap(o.s, r.s)) < 2.9 && Math.abs(r.d - o.d) < o.r + .85) hit = r; }); if (hit) { B.say('smash', hit, o); if (o.a > .35) B.hurt(hit, null, o.k); } if (hit || o.t <= 0) this.stone.splice(i, 1); } }
    R.forEach(function (r) {
      var K = r.K; if (r.gone || r.net) return; K.hz = Math.max(0, (K.hz || 0) - dt); K.toss = Math.max(0, (K.toss || 0) - dt); K.flat = Math.max(0, (K.flat || 0) - dt); K.ice = 0; if (r.fin != null) return; var low = K.air < .12 && !(K.toss > 0), g, y = r.car.p[1] - r.car.s.hcg - (r.loc ? r.loc.y : 0);
      if (T.gaps.length) { // 斷軌：速度夠就幫忙飛過去，太慢會掉下去，從對岸重新開始
        K.gp = Math.max(0, (K.gp || 0) - dt); var G0 = T.inGap(r.s, 3.2); if (G0) { var vf = Math.max(r.al, 1), yb = r.car.p[1] - r.car.s.hcg - G0.y; if (!K.gp && r.s < G0.a + 1.5 && vf > (r.me ? 12 : 6)) { K.gp = 2; var tt0 = (G0.b - r.s + 4.5) / vf; r.car.v[1] = Math.max(r.car.v[1], 4.9 * tt0 - 1 / tt0 + .5); r.car.o[0] *= .3; r.car.o[2] *= .3; K.toss = .9; B.say('leap', r, G0); } if (yb < -1.9) { this_.fell(r, G0); return; } }
        else if ((G0 = T.inGap(r.s, 45)) && r.loc && r.car.p[1] - r.car.s.hcg < r.loc.y - r.loc.bank * r.loc.d - 2.2) { this_.fell(r, G0); return; } } // 卡在路面底下
      if (low) {
        s.ice.forEach(function (p) { g = B.gap(p.s, r.s); if (g > 0 && g < p.L && Math.abs(r.d - p.d) < p.w) K.ice = 1; });
        if (!K.hz) s.hops.forEach(function (h) { g = B.gap(h.s, r.s); if (g < -1 || g > h.L || Math.abs(r.d - h.d) > h.w + .3) return; h.sq = 1; s.toss(r, 7.6, 4); B.say('hop', r, h); });
        if (!K.hz) s.vents.forEach(function (v) { if (v.on !== 1 || Math.abs(B.gap(v.s, r.s)) > v.r + .9 || Math.abs(r.d - v.d) > v.r) return; if (v.k === 'lava') { if (B.hurt(r, null, 'lava')) r.car.v[1] += 3; K.hz = 1.4; } else { s.toss(r, 8.4, 3); B.say('blow', r, v); } });
      }
      if (y > 2.6) return; // 飛在上面就不會撞到
      s.crush.forEach(function (c) { if (c.y > .3 || Math.abs(B.gap(c.s + c.L / 2, r.s)) > c.L / 2 + 1.6 || Math.abs(r.d - c.d) > c.w + .3) return; if (K.flat <= 0 && K.inv <= 0 && K.over <= 0) { if (B.hurt(r, null, 'flat')) K.flat = 3.2; else K.flat = .01; } });
      s.swing.forEach(function (h) { if (Math.abs(B.gap(h.s, r.s)) > h.r + 1.6 || Math.abs(r.d - h.d) > h.r + .7) return; if (B.hurt(r, null, 'swing')) { var k = clamp(h.vd, -9, 9), i = r.loc ? r.loc.i : 0; r.car.v[0] += T.lx[i] * k; r.car.v[2] += T.lz[i] * k; r.car.v[1] += 2; } });
      s.rolls.forEach(function (b) { if (Math.abs(B.gap(b.s, r.s)) > b.r + 1.7 || Math.abs(r.d - b.d) > b.r + .75) return; if (K.over > 0 || K.inv > 0) return; if (b.k === 'ball') { if (!K.hz) { s.toss(r, 6, -3); B.say('hop', r, b); } } else B.hurt(r, null, 'roll'); });
      s.twist.forEach(function (b) { if (K.hz || Math.abs(B.gap(b.s, r.s)) > b.r + 1.2 || Math.abs(r.d - b.d) > b.r) return; s.toss(r, 10, 2); K.hz = 2.5; r.car.o[1] += (B.rnd() - .5) * 5; B.say('blow', r, b); });
    });
  },
  /* 給電腦看的：前方哪些位置要閃。w = 要離多遠 */
  stones: function (r, v, L) {
    var s = this, T = this.T, B = this.B, W = T.hw, far = 16 + Math.max(v, 0) * 1.35, see = r.per ? .3 + .7 * hash2(r.per.n.length, r.vo || 1) : 1; if (!r.K) return; var add = function (at, d, w) { var g = B.gap(r.s, at); if (g > 2 && g < far) L.push({ g: g, d: d, m: 60, w: w }); }, eta = function (at) { return Math.max(0, B.gap(r.s, at)) / Math.max(v, 8); };
    this.vents.forEach(function (p) { if (p.k !== 'lava') return; var u = (s.t + eta(p.s) + p.ph) % p.T; if (u > p.T - 1.9 || u < .3) add(p.s, p.d, p.r + .9); }); if (T.lava) T.lava.stones(add); /* 岩漿（lava.js） */
    this.crush.forEach(function (c) { var u = (s.t + eta(c.s) + c.ph) % c.T; if (u > 1.7 && u < 3.6) add(c.s, c.d, c.w + 1.4); });
    this.swing.forEach(function (h) { add(h.s, h.A * Math.sin((s.t + eta(h.s)) * h.w + h.ph), h.r + 1.5); });
    this.rolls.forEach(function (b) { var e = Math.max(0, B.gap(r.s, b.s)) / (Math.max(v, 8) + b.v); add(b.s, T.hold(b.s, b.A * Math.sin((s.t + e) * b.w + b.ph), b.sg || 1), b.r + 1.5); });
    this.stone.forEach(function (o) { add(o.s, o.d, 2.4); }); T.decks.forEach(function (D) { var g = B.gap(r.s, D.a + 6); if (g > 2) add(D.a + 6, D.sd * (D.e + .3), 2.4); else if (r.s < D.b - 3) add(r.s + 5, D.sd * (D.e + .3), 2.4); }); if (see > .5) this.falls.forEach(function (f) { add(f.s, f.d, f.r + .6); }); this.ice.forEach(function (p) { if (Math.abs(T.c[(r.loc ? r.loc.i : 0) % T.n]) > .008) add(p.s + 6, p.d, p.w * .8); });
  }
};
if (typeof module !== 'undefined') module.exports = { ARENA: ARENA, Hazards: Hazards };
