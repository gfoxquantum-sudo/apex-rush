/* 備用車：車子爆掉以後，車手站在場邊，等工作人員把備用車開過來。
   備用車是一台真的照物理開的車（同車款、同改裝），從後面開過來、煞停，車手再上車。
   電腦對手爆車後等一樣久（SPARE.T），所以沒有額外罰時。 */
var SPARE = { CUT: 3.1, T: 11.6, WALK: 9.7 }; // 秒，從起火算起：切到場邊、可以上車、開始走向車子
function SpareCar(W, r, R, mk, F) {
  var T = this.T = W.T, L = T.locate(r.car.p[0], r.car.p[2], {}), P = T.pit, hwy = !!T.def.hwy, n = T.n, ds = T.ds, q = hwy ? 1e9 : T.rel(L.i); this.W = W; this.r = r; this.F = F; this.t = 0; this.done = false; this.fire = 0; this.wd = L.d;
  var s = this.s = hwy ? -1 : q > P.i0 - 70 / ds && q < P.i3 + 70 / ds ? -P.side : L.d > 0 ? -1 : 1, vw = Math.sin(T.hd[L.i]) * r.car.v[0] + Math.cos(T.hd[L.i]) * r.car.v[2], roll = clamp(vw * 1.1 + vw * Math.abs(vw) / 13, -25, 70), K = this.K = (L.i + Math.round((15 + Math.max(roll, 0)) / ds)) % n, // 殘骸還在滑：停車點要留在它前面
     wall = T.wallAt(K, s);
  this.lane = Math.min(T.hw + (hwy ? 1 : -1.25), wall - 3.3); this.stand = Math.min(this.lane + 2.5, wall - .75); this.h = T.hd[K];
  var o = mk(), c = this.car = o.car, m = this.model = o.model, mu = Math.min(1, c.w.mu) * (c.w.water ? .8 : 1), a = this.a = 4.4 * mu, v = Math.min(23, a * 4.3, T.profile(c.s.grip * c.w.mu * .6)[(K - Math.round(45 / ds) + n) % n] * .8), back = v * v / (2 * a) + v * .95, i;
  // 起點不能壓到別的車：有車就往前後挪
  for (i = 0; i < 7; i++) { var g = back + [0, 9, -9, 18, -18, 28, 38][i], k = this.k0 = (K - Math.round(g / ds) + n * 2) % n; if (!R.concat(F ? F.L : []).some(function (e) { var p = e.car ? e.car.p : e.p, x = T.x[k] + T.lx[k] * s * this.lane - p[0], z = T.z[k] + T.lz[k] * s * this.lane - p[2]; return x * x + z * z < 81; }, this)) break; }
  c.place(T.x[k] + T.lx[k] * s * this.lane, T.z[k] + T.lz[k] * s * this.lane, T.hd[k]); c.v[0] = Math.sin(T.hd[k]) * v; c.v[2] = Math.cos(T.hd[k]) * v; c.wheels.forEach(function (w) { w.O = v / c.s.R0; }); c.shift(2); W.scene.add(m.root); m.pose(c, W.dark, .01);
  // 給電腦車手看的資料：當成一台慢車避開
  this.o = { traf: true, car: c, p: c.p, d: s * this.lane, s: 0, v: v, al: v, la: 0, face: 1, loc: {}, pit: null }; this.sense(); this.crowd = new People(W, 2, [TEAMS[r.pit.team].color, '#f0641a'], [r.col, '#f4f1e8']);
}
SpareCar.prototype = {
  sense: function () { AI.sense([this.o], this.T); },
  left: function () { var n = this.T.n, d = ((this.K - this.o.loc.i - this.o.loc.t) % n + n) % n; return (d > n / 2 ? d - n : d) * this.T.ds; },
  drive: function () {
    var c = this.car, s = this; if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); var g = this.left(), cap = g > .25 ? Math.max(1.1, Math.sqrt(2 * this.a * Math.max(g - .35, 0))) : 0; c.in.hand = 0; if (cap <= 0 || this.stop) { this.stop = true; c.in.throttle = 0; c.in.brake = 1; c.in.steer = 0; return; }
    this.T.drive(c, { off: 0, pace: .8, brk: 1, cap: Math.min(cap, 24), path: function () { return s.way(); } }); },
  /* 走停車線那一條；殘骸擋在前面就先往賽道內側繞過去再靠邊 */
  way: function () {
    var T = this.T, w = this.r.car, q = this.wl = T.locate(w.p[0], w.p[2], this.wl || {}), n = T.n, me = this.o.loc, g = ((q.i + q.t - me.i - me.t) % n + n) % n, d = this.s * this.lane; if (g > n / 2) g -= n; g *= T.ds;
    if (Math.abs(q.d - d) > 2.9 || g > 30 || g < -5) return d; var side = q.d > 0 ? -1 : 1, by = q.d + side * 3; return lerp(d, by, g > 0 ? smooth(30, 13, g) : smooth(-5, -2, g)); },
  /* 每個畫面一次。t 是起火後經過的時間 */
  run: function (t, dt, night, time) {
    this.t += dt; this.sense(); var T = this.T, c = this.car, s = this.s, K = this.K, far = this.left(), at = function (z, d) { var k = K + z / T.ds, i = Math.floor(k), f = k - i, a = (i % T.n + T.n) % T.n, b = (a + 1) % T.n, x = lerp(T.x[a] + T.lx[a] * d, T.x[b] + T.lx[b] * d, f), y = lerp(T.z[a] + T.lz[a] * d, T.z[b] + T.lz[b] * d, f); return [x, T.height(x, y, {}), y]; }; this.at = at; this.model.pose(c, night, dt); this.model.detail(0); c.impact = 0; c.hits.length = 0; if (this.model.pilot) this.model.pilot.run({ car: c, boom: null }, [], dt, 10, false);
    var u = clamp((t - SPARE.WALK) / 1.35, 0, 1), ready = this.stop && Math.abs(c.speed()) < .4, go = ready ? u : 0, w = this.r.car, B = this.r.boom;
    // 車手：先抱頭看著車子燒，嘆口氣，看到備用車就揮手，車停好了走過去
    var p = at(lerp(1.7, .15, smooth(0, 1, go)), s * lerp(this.stand, this.lane + 1.28, smooth(0, 1, go))), yF = function (q) { return Math.atan2(q[0] - p[0], q[2] - p[2]); }, tw = yF(w.p), tc = yF(c.p), sad = 1 - smooth(1.7, 2.4, this.t), wave = sad < .2 && far > 6 ? 1 : 0, y = go > 0 ? yF([c.p[0], 0, c.p[2]]) : tw + Math.atan2(Math.sin(tc - tw), Math.cos(tc - tw)) * smooth(1.9, 2.7, this.t), b = Math.sin(time * 1.7) * .006, walk = go > 0 && go < 1 ? .72 : 0, hip = (1 - sad) * (1 - (walk ? 1 : 0)); this.head = [p[0], p[1] + 1.6, p[2]];
    var hand = function (x, h, z) { return [Math.cos(y) * x + Math.sin(y) * z, h, -Math.sin(y) * x + Math.cos(y) * z]; }, sw = Math.sin(time * 8.5) * .17, hl = walk ? null : sad > .5 ? hand(.19, 1.62 + b, .02) : hand(.235, lerp(.86, .99, hip), .06), hr = walk ? null : wave > .5 ? hand(-.34 + sw, 1.98, .1) : sad > .5 ? hand(-.19, 1.62 + b, .02) : hand(-.235, lerp(.86, .99, hip), .06);
    if (hl && this.hl) { [[hl, this.hl], [hr, this.hr]].forEach(function (q) { for (var i = 0; i < 3; i++) q[0][i] = lerp(q[1][i], q[0][i], Math.min(1, dt * 9)); }); } this.hl = hl || this.hl; this.hr = hr || this.hr;
    var lookAt = go > 0 || this.t > 2.1 ? c.p : w.p, shake = sad > .3 ? Math.sin(time * 4.5) * .22 * smooth(.5, .9, this.t) : 0; this.crowd.cars = [c]; this.crowd.man(this.crowd.at(p), 0, { x: 0, z: 0, yaw: y, h: .93 + b, lean: sad * .16, run: walk, ph: time * 11, hl: hl, hr: hr, look: [lookAt[0] - p[0] + Math.cos(y) * shake * 9, 1.3 - sad * .5, lookAt[2] - p[2] - Math.sin(y) * shake * 9] });
    // 工作人員：拿滅火器壓低火勢
    var f = w.toWorld([0, 0, 1]), side = Math.sign(this.wd * s) > 0 || Math.abs(this.wd) < 2.2 ? -s : s, k0 = T.locate(w.p[0], w.p[2], {}), md = k0.d + side * 2.7, lim = T.wallAt(k0.i, Math.sign(md)) - .6; if (Math.abs(md) > lim) md = k0.d - side * 2.7; var dk = ((k0.i + k0.t - K) % T.n + T.n) % T.n, z0 = (dk > T.n / 2 ? dk - T.n : dk) * T.ds + 1.6 + 5 * (1 - smooth(0, 1.4, this.t)), mp = at(z0, md), my = Math.atan2(w.p[0] - mp[0], w.p[2] - mp[2]), ef = [Math.sin(my), 0, Math.cos(my)], es = [Math.cos(my), 0, -Math.sin(my)], run = this.t < 1.2 ? .8 : 0, ex = [ef[0] * .36, .98, ef[2] * .36];
    this.crowd.cars = []; this.crowd.man(this.crowd.at(mp), 1, { x: 0, z: 0, yaw: my, h: .9, lean: .16, run: run, ph: time * 13, hl: [ex[0] + es[0] * .08, 1.2, ex[2] + es[2] * .08], hr: [ex[0] - es[0] * .07, .84, ex[2] - es[2] * .07], look: [w.p[0] - mp[0], .4, w.p[2] - mp[2]] }); this.crowd.tool(this.crowd.at(mp), ex, ef);
    if (this.t > 1.3 && this.t < 7.5) { B.cool = clamp((this.t - 1.3) / 5, 0, .88); if (Math.random() < .85) { var o = [mp[0] + ex[0] + ef[0] * .4 + es[0] * .1, mp[1] + 1.12, mp[2] + ex[2] + ef[2] * .4 + es[2] * .1], j = function () { return (Math.random() - .5) * 1.4; }; this.W.fx.smoke(o, [ef[0] * 7 + j(), -.9 + j() * .5, ef[2] * 7 + j()], .12, 1.1, [.93, .95, .97], .55, { grow: 5, drag: 1.6 }); } }
    this.crowd.flush(); this.boardable = ready && go >= .97;
  },
  /* 鏡頭：從賽道內側往回看，車手在前景，後面是燒毀的車和開過來的備用車 */
  shot: function (tall) {
    var s = this.s, at = this.at, e = smooth(0, 9, this.t), a = at(lerp(6.3, 7.4, e) + (tall ? 2.6 : 0), s * (this.lane - lerp(1.2, 2.9, e) + (tall ? 1.3 : 0))), b = at(lerp(-1.2, .1, smooth(4, 7, this.t)), s * lerp(this.stand - .9, this.lane + .5, smooth(4, 7, this.t))); a[1] += lerp(1.35, 1.75, e); b[1] += lerp(1.22, .95, e); return { p: a, l: b, f: tall ? 74 : lerp(40, 46, e) }; },
  free: function (free) { this.W.scene.remove(this.model.root); free(this.model.root); Object.values(this.model.M).concat(this.model.discs).forEach(function (m) { m.dispose(); }); if (this.model.U.uNT.value) this.model.U.uNT.value.dispose(); this.crowd.free(); }
};
/* 幾個站在場邊的人，姿勢由 pit3d.js 的 man() 用反向運動學算 */
function People(W, n, suits, hats) {
  var G = PitStage.body(), M = function (r) { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r }); }, a = M(.8), b = PitStage.cloth(M(.22), 4), CL = { torso: PitStage.cloth(M(.82), 1), arm: PitStage.cloth(M(.82), 2), leg: PitStage.cloth(M(.86), 3) }, s = this, c = new THREE.Color(); this.W = W; this.T = W.T; this.cam = null; this.cars = []; this.m = [];
  [['torso', 1, a], ['head', 1, b], ['leg', 4, a], ['arm', 4, a], ['boot', 2, a], ['hand', 2, a]].forEach(function (q) { var g = new THREE.InstancedMesh(G[q[0]], CL[q[0]] || q[2], n * q[1]); g.castShadow = true; g.frustumCulled = false; for (var i = 0; i < n * q[1]; i++) { var p = i / q[1] | 0; c.set(q[0] === 'head' ? hats[p] : q[0] === 'boot' || q[0] === 'hand' ? '#ffffff' : suits[p]); if (q[0] === 'leg' && p) c.set('#20242b'); g.setColorAt(i, c); } s[q[0]] = g; s.m.push(g); W.scene.add(g); });
  this.ext = new THREE.InstancedMesh(PitStage.bottle(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .35 }), 1); this.ext.castShadow = true; this.ext.frustumCulled = false; this.m.push(this.ext); W.scene.add(this.ext);
}
['man', 'bone', 'basis', 'toW', 'dodge'].forEach(function (k) { People.prototype[k] = PitStage.prototype[k]; });
People.prototype.at = function (p) { return { X: p[0], Y: p[1], Z: p[2], f: [0, 1], l: [1, 0], b: 0 }; };
People.prototype.tool = function (F, p, fw) { this.basis(this.ext, 0, F, p, [0, 1, 0], fw); };
People.prototype.flush = function () { this.m.forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); };
People.prototype.free = function () { var W = this.W; this.m.forEach(function (m) { W.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); }); };

/* 精彩片段：比賽中記下值得回看的時刻，完賽後挑兩段加上衝線畫面 */
function Moments() { this.L = []; this.pos = 0; this.cand = 0; this.t = 0; }
Moments.prototype = {
  add: function (T, k, w, x) { this.L.push({ T: T, k: k, w: w, x: x }); if (this.L.length > 200) this.L.shift(); },
  cut: function (T) { this.L = this.L.filter(function (q) { return q.T <= T; }); this.pos = 0; },
  /* 名次：穩定一秒才算；進站的車不算被你超過 */
  watch: function (R, T, dt) { var me = R[0], n = 1, who = null; if (me.boom || me.fix || me.pit && me.pit.st || me.fin != null) { this.pos = 0; return; } R.forEach(function (r) { if (r !== me && r.prog > me.prog) n++; }); if (!this.pos) { this.pos = this.cand = n; return; } if (n !== this.cand) { this.cand = n; this.t = 0; this.at = T; } else if (n !== this.pos && (this.t += dt) > 1) {
    if (n < this.pos) { var near = 1e9; R.forEach(function (r) { var g = me.prog - r.prog; if (r !== me && g > 0 && g < near && !r.boom && !r.fix && !(r.pit && r.pit.inLane)) { near = g; who = r; } }); if (who && near < 60) this.add(this.at, 'pass', 5 + 6 / n + Math.random(), { n: n, who: who.name }); } this.pos = n; } },
  pick: function (t0, t1) { var fin = this.L.filter(function (q) { return q.k === 'fin'; }).pop(), end = fin ? fin.T - 2.6 : t1, out = [], L = this.L.filter(function (q) { return q.k !== 'fin' && q.T - 2.2 > t0 && q.T + 1.3 < end; }).sort(function (a, b) { return b.w - a.w; });
    L.forEach(function (q) { if (out.length < 2 && !out.some(function (o) { return Math.abs(o.T - q.T) < 4; })) out.push(q); }); out.sort(function (a, b) { return a.T - b.T; }); if (fin && fin.T - 1 > t0) out.push(fin); return out.map(function (q) { return { a: Math.max(t0 + .02, q.T - (q.k === 'fin' ? 2.3 : 2.1)), b: Math.min(t1, q.T + (q.k === 'fin' ? 1.3 : 1.2)), T: q.T, k: q.k, x: q.x }; }); }
};
