/* 賽道：中心線樣條 → 等距取樣。物理的地面查詢與畫面建模共用同一個高度函式。 */
var KERB = 1.3;
var TRACKS = {
  forest: { name: 'Mistwood Forest', place: 'Rolling woodland', hw: 6, wall: 15, amp: 7, theme: 'forest', pts: [
    [0, -200, 0], [0, -60, 0], [0, 90, 0], [0, 230, 1], [35, 350, 3], [140, 405, 7], [245, 365, 11], [285, 270, 13], [280, 170, 11], [335, 95, 8], [430, 100, 5], [515, 102, 4], [556, 62, 4], [520, 16, 5], [445, 0, 6], [412, -70, 8], [428, -160, 10], [385, -240, 10], [300, -255, 7], [235, -300, 4], [205, -375, 2], [140, -430, 1], [55, -420, 0], [5, -330, 0]] },
  coast: { name: 'Azure Bay', place: 'Fast coastal road', hw: 6.5, wall: 13, amp: 8, theme: 'coast', sea: 0, pts: [
    [0, 0, 5], [0, 160, 5], [10, 320, 6], [60, 440, 9], [170, 500, 13], [290, 470, 16], [370, 380, 17], [480, 350, 18], [600, 390, 21], [710, 350, 22], [750, 230, 20], [700, 120, 17], [590, 80, 15], [520, 0, 13], [560, -110, 12], [540, -230, 13], [430, -300, 14], [300, -270, 12], [210, -180, 9], [115, -205, 7], [40, -270, 6], [-5, -160, 5]] },
  alpine: { name: 'Snowpeak Pass', place: 'Narrow alpine road', hw: 4.8, wall: 7.6, amp: 14, theme: 'alpine', pts: [
    [0, 0, 10], [0, 150, 12], [-10, 290, 18], [50, 390, 24], [160, 400, 30], [230, 330, 35], [215, 220, 40], [280, 140, 45], [390, 150, 50], [440, 240, 55], [425, 350, 60], [500, 430, 64], [620, 420, 65], [680, 320, 62], [640, 210, 57], [560, 120, 51], [590, 10, 45], [540, -90, 39], [420, -110, 34], [330, -30, 30], [230, -70, 25], [200, -180, 20], [100, -230, 15], [15, -150, 11]] },
  city: { name: 'Harbour Streets', place: 'City street circuit', hw: 6.5, wall: 8.6, amp: 0.6, theme: 'city', pts: [
    [0, 0, 2], [0, 120, 2], [0, 225, 2], [28, 268, 2], [80, 280, 2], [150, 282, 2.5], [198, 312, 3], [215, 360, 3], [255, 398, 3], [320, 405, 3], [400, 400, 3], [440, 365, 3], [450, 300, 3], [450, 200, 3], [436, 142, 3], [390, 120, 3], [325, 118, 3], [288, 88, 2.5], [280, 30, 2], [280, -60, 2], [302, -112, 2], [350, -130, 2], [415, -134, 2], [456, -172, 2], [452, -230, 2], [405, -260, 2], [300, -262, 2], [150, -262, 2], [58, -258, 2], [10, -222, 2], [0, -120, 2]] },
  sakura: { name: 'Sakura Hill', place: 'Old town in bloom', hw: 5.8, wall: 12, amp: 7, theme: 'sakura', pts: [
    [0, -100, 4], [0, 60, 4], [0, 220, 5], [40, 325, 8], [140, 345, 12], [205, 270, 15], [195, 165, 16], [250, 80, 17], [350, 95, 20], [400, 190, 23], [390, 305, 25], [450, 395, 26], [565, 385, 24], [610, 275, 20], [560, 170, 16], [505, 70, 13], [525, -40, 11], [480, -140, 9], [370, -165, 8], [275, -95, 9], [165, -75, 9], [120, -150, 7], [130, -250, 6], [80, -330, 5], [10, -290, 4]] },
  desert: { name: 'Redrock Desert', place: 'High-speed canyon', hw: 7, wall: 16, amp: 9, theme: 'desert', pts: [
    [0, -60, 6], [0, 90, 6], [0, 250, 7], [30, 400, 10], [130, 485, 14], [270, 470, 17], [385, 510, 19], [520, 565, 20], [645, 505, 19], [670, 370, 16], [585, 275, 14], [460, 245, 13], [415, 145, 12], [495, 55, 11], [605, -5, 10], [625, -130, 9], [525, -225, 8], [385, -215, 8], [280, -140, 9], [165, -160, 8], [120, -270, 7], [40, -320, 6], [0, -210, 6]] },
  volcano: { name: 'Molten Heart', place: 'Lava island', hw: 6, wall: 12, amp: 9, theme: 'volcano', pts: [
    [0, -80, 9], [0, 80, 9], [0, 240, 10], [50, 355, 13], [170, 395, 17], [285, 340, 21], [300, 225, 23], [230, 135, 24], [245, 30, 25], [345, -15, 27], [450, 40, 29], [500, 150, 30], [475, 270, 29], [530, 375, 27], [645, 370, 24], [705, 260, 21], [690, 130, 18], [645, 10, 16], [595, -110, 14], [480, -180, 12], [350, -170, 11], [240, -230, 10], [130, -310, 9], [30, -295, 9], [0, -190, 9]] },
  oval: { name: 'Gale Speedway', place: 'Steep banked oval', hw: 8.5, wall: 13, amp: 3, theme: 'oval', bank: 0.24, pts: [
    [0, -120, 3], [0, 60, 3], [0, 230, 3], [45, 370, 3], [175, 445, 3], [310, 400, 3], [375, 270, 3], [385, 60, 3], [380, -130, 3], [335, -300, 3], [200, -385, 3], [60, -335, 3], [5, -230, 3]] },
  // 公路（飆車模式用）：六線道、沒有維修站與緩衝區
  hwcity: { name: 'City Loop Expressway', place: 'Six-lane city highway', hw: 11, wall: 13.2, amp: 0.6, theme: 'city', hwy: 1, pts: [
    [0, -470, 3], [0, -220, 3], [0, 40, 4], [10, 300, 7], [90, 540, 10], [300, 690, 10], [560, 690, 7], [740, 520, 4], [770, 270, 3], [745, 20, 3], [800, -230, 5], [800, -480, 8], [650, -690, 9], [400, -740, 7], [150, -690, 4]] },
  hwcoast: { name: 'East Coast Highway', place: 'Long seaside curves', hw: 11, wall: 13.2, amp: 9, theme: 'coast', sea: 0, hwy: 1, pts: [
    [0, -420, 6], [0, -160, 7], [0, 110, 9], [20, 380, 12], [130, 620, 16], [370, 730, 21], [620, 660, 25], [760, 440, 27], [740, 170, 24], [800, -90, 20], [830, -360, 16], [700, -600, 13], [450, -690, 10], [190, -640, 7]] }
};
function hash2(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
function noise2(x, z) {
  var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v) * 2 - 1;
}
function Track(id) {
  var def = this.def = TRACKS[id]; this.id = id; this.hw = def.hw; this.wallD = def.wall; var C = def.pts, N = C.length, pts = [], i, j, t, self = this;
  function cr(a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
  for (i = 0; i < N; i++) for (j = 0; j < 200; j++) { t = j / 200; var p = [0, 1, 2, 3].map(function (k) { return C[(i - 1 + k + N) % N]; }); pts.push([0, 1, 2].map(function (c) { return cr(p[0][c], p[1][c], p[2][c], p[3][c], t); })); }
  var len = [0]; for (i = 1; i <= pts.length; i++) { var a = pts[i - 1], b = pts[i % pts.length]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  this.length = len[pts.length]; var n = this.n = Math.round(this.length / 1.5), ds = this.ds = this.length / n; j = 0;
  this.x = []; this.z = []; this.y = []; this.lx = []; this.lz = []; this.c = []; this.bank = []; this.hd = [];
  for (i = 0; i < n; i++) { while (len[j + 1] < i * ds) j++; t = (i * ds - len[j]) / (len[j + 1] - len[j]); a = pts[j]; b = pts[(j + 1) % pts.length]; this.x.push(lerp(a[0], b[0], t)); this.z.push(lerp(a[1], b[1], t)); this.y.push(lerp(a[2], b[2], t)); }
  function blur(arr, r) { return arr.map(function (_, i) { var s = 0; for (var k = -r; k <= r; k++) s += arr[(i + k + n) % n]; return s / (2 * r + 1); }); }
  var br = def.theme === 'city' ? 3 : 6;
  for (var q = 0; q < 4; q++) { this.x = blur(this.x, br); this.z = blur(this.z, br); this.y = blur(this.y, 10); }
  for (i = 0; i < n; i++) { var e = (i + 1) % n, o = (i - 1 + n) % n, tx = this.x[e] - this.x[o], tz = this.z[e] - this.z[o], l = Math.hypot(tx, tz); this.hd.push(Math.atan2(tx, tz)); this.lx.push(tz / l); this.lz.push(-tx / l); }
  for (i = 0; i < n; i++) { var dh = this.hd[(i + 1) % n] - this.hd[(i - 1 + n) % n]; this.c.push(Math.atan2(Math.sin(dh), Math.cos(dh)) / (2 * ds)); }
  this.c = blur(blur(this.c, 4), 4); this.kc = blur(this.c.map(Math.abs), 8);
  this.bank = blur(blur(this.c.map(function (c) { return def.bank ? clamp(c * 48, -def.bank, def.bank) : clamp(c * (def.theme === 'city' ? 1 : 5), -0.09, 0.09); }), 12), 12);
  this.bounds = [Math.min.apply(0, this.x), Math.max.apply(0, this.x), Math.min.apply(0, this.z), Math.max.apply(0, this.z)];
  var cx0 = this.cx = (this.bounds[0] + this.bounds[1]) / 2, cz0 = this.cz = (this.bounds[2] + this.bounds[3]) / 2; this.rad = Math.max(this.bounds[1] - this.bounds[0], this.bounds[3] - this.bounds[2]) / 2;
  // 空間索引與大範圍地勢（讓山坡跟著路的海拔走）
  this.gw = 260; this.gh = 260; this.gx = cx0 - 1040; this.gz = cz0 - 1040; this.idx = new Int16Array(this.gw * this.gh);
  for (j = 0; j < this.gh; j++) for (i = 0; i < this.gw; i++) { var cx = this.gx + (i + 0.5) * 8, cz = this.gz + (j + 0.5) * 8, best = 1e12, bi = 0; for (q = 0; q < n; q += 6) { var dd = (this.x[q] - cx) * (this.x[q] - cx) + (this.z[q] - cz) * (this.z[q] - cz); if (dd < best) { best = dd; bi = q; } } this.idx[j * this.gw + i] = bi; }
  this.bw = 66; this.base = new Float32Array(66 * 66);
  for (j = 0; j < 66; j++) for (i = 0; i < 66; i++) { cx = this.gx + i * 32; cz = this.gz + j * 32; var sw = 0, sy = 0; for (q = 0; q < n; q += 12) { dd = 1 / Math.pow((this.x[q] - cx) * (this.x[q] - cx) + (this.z[q] - cz) * (this.z[q] - cz) + 500, 1.6); sw += dd; sy += dd * this.y[q]; } this.base[j * 66 + i] = sy / sw; }
  this.pave = def.theme === 'city' || !!def.hwy; this.speeds = {}; this.initPit(); this.raceLine();
}
var TP = Track.prototype;
TP.hills = function (x, z) {
  var u = clamp((x - this.gx) / 32, 0, 64.99), v = clamp((z - this.gz) / 32, 0, 64.99), i = u | 0, j = v | 0, B = this.base, w = 66; u -= i; v -= j;
  var h = lerp(lerp(B[j * w + i], B[j * w + i + 1], u), lerp(B[(j + 1) * w + i], B[(j + 1) * w + i + 1], u), v), A = this.def.amp, r = Math.hypot(x - this.cx, z - this.cz), th = this.def.theme, far = smooth(this.rad * 1.15, this.rad * 2.6, r);
  h += (noise2(x / 150, z / 150) * 0.9 + noise2(x / 55, z / 55) * 0.28) * A + (A > 5 ? 1.5 : 0);
  if (th === 'desert') { var ms = noise2(x / 190 + 4, z / 190 - 7) + .25 * noise2(x / 60, z / 60); h += far * (70 * smooth(.12, .22, ms) + 45 * smooth(.4, .48, ms) + 10 * noise2(x / 45, z / 45)); } else if (th === 'volcano') { var vx = this.cx + this.rad * 2.2, vz = this.cz + this.rad * 1.9, vr = Math.hypot(x - vx, z - vz) / 620; h += far * (24 + 34 * noise2(x / 130, z / 130) + 14 * noise2(x / 45, z / 45)) - 7 * smooth(.15, .55, noise2(x / 85 + 11, z / 85)) + (vr < 1 ? 330 * Math.pow(1 - vr, 1.6) - 120 * smooth(.17, .05, vr) : 0); } else if (th === 'oval') h += far * (40 + 30 * noise2(x / 260, z / 260)); else if (th === 'alpine') h += far * (150 + 170 * noise2(x / 330 + 9, z / 330) + 60 * noise2(x / 110, z / 110) + 22 * noise2(x / 40, z / 40)); else if (th === 'city') h += 0; else h += far * (60 + 62 * noise2(x / 260 + 9, z / 260) + 22 * noise2(x / 90, z / 90) + 6 * noise2(x / 35, z / 35));
  if (th === 'coast') h = lerp(-9, h, smooth(-95, -28, x + 14 * noise2(z / 70, 3)));
  if (th === 'city') h = lerp(-6, h, smooth(-75, -60, x));
  return h;
};
TP.locate = function (x, z, o) {
  var i = clamp(Math.floor((x - this.gx) / 8), 0, this.gw - 1), j = clamp(Math.floor((z - this.gz) / 8), 0, this.gh - 1), k = this.idx[j * this.gw + i], n = this.n, X = this.x, Z = this.z;
  function D(k) { var a = X[k] - x, b = Z[k] - z; return a * a + b * b; }
  var d = D(k), e, m;
  for (m = 0; m < 40; m++) { e = D((k + 1) % n); if (e < d) { d = e; k = (k + 1) % n; continue; } e = D((k - 1 + n) % n); if (e < d) { d = e; k = (k - 1 + n) % n; continue; } break; }
  var a = (k + 1) % n, p = (k - 1 + n) % n; if (D(p) < D(a)) k = p; a = (k + 1) % n;
  var ex = X[a] - X[k], ez = Z[a] - Z[k], t = clamp(((x - X[k]) * ex + (z - Z[k]) * ez) / (ex * ex + ez * ez), 0, 1);
  o.i = k; o.t = t; o.lx = lerp(this.lx[k], this.lx[a], t); o.lz = lerp(this.lz[k], this.lz[a], t);
  o.d = (x - lerp(X[k], X[a], t)) * o.lx + (z - lerp(Z[k], Z[a], t)) * o.lz;
  o.y = lerp(this.y[k], this.y[a], t); o.bank = lerp(this.bank[k], this.bank[a], t); o.c = lerp(this.c[k], this.c[a], t); o.kc = lerp(this.kc[k], this.kc[a], t);
  return o;
};
TP.height = function (x, z, o) {
  this.locate(x, z, o); var ad = Math.abs(o.d), w = this.wallO(o), road = o.y - o.bank * clamp(o.d, -18, 18);
  var e = w > this.wallD + .01 ? (w - this.wallD) / (this.pit.out - this.wallD) : 0; // 維修大樓底下整平，草坡退到樓房後面
  if (e > 0) { var q = w + 12 * e; road -= .3 * e * smooth(w + .3, w + 1.4, ad); return ad < q ? road : lerp(road, this.hills(x, z), smooth(q, q + (this.def.theme === 'city' ? 14 : 30), ad)); }
  if (ad < w - 2) return road; return lerp(road, this.hills(x, z), smooth(w - 2, w + (this.def.theme === 'city' ? 14 : 30), ad));
};
var tmpA = {}, tmpB = {};
TP.kerbAt = function (c) { return !this.def.hwy && Math.abs(c) > 0.0055 && this.wallD > this.hw + KERB + 0.6; };
TP.query = function (x, z, o) {
  var h = this.height(x, z, o), e = 0.35, hx = this.height(x + e, z, tmpA), hz = this.height(x, z + e, tmpB), HW = this.hw;
  var nx = -(hx - h) / e, nz = -(hz - h) / e, l = Math.sqrt(nx * nx + nz * nz + 1); o.nx = nx / l; o.ny = 1 / l; o.nz = nz / l;
  var ad = Math.abs(o.d), s = (o.i + o.t) * this.ds, w0 = this.wallO(o), city = this.pave;
  if (ad < HW || city || (o.d * this.pit.side > 0 && ad < w0 && w0 > this.wallD + 0.05)) { o.surf = 0; o.mu = city ? 0.96 : 1; o.crr = 0.012; h += (city ? 0.003 : 0.0016) * noise2(x * 2.3, z * 2.3) + (city ? 0.005 : 0.003) * noise2(x * 0.45, z * 0.45); }
  else if (ad < HW + KERB && this.kerbAt(o.kc)) { o.surf = 1; o.mu = 0.92; o.crr = 0.014; var f = (ad - HW) / KERB; h += 0.045 * smooth(0, 0.6, f) + 0.012 * Math.abs(Math.sin(s * 5)) * smooth(0, 0.3, f); }
  else if (this.gravel(o)) { o.surf = 3; o.mu = 0.6; o.crr = 0.22; h += 0.018 * noise2(x * 2.5, z * 2.5); }
  else { o.surf = 2; o.mu = 0.55; o.crr = 0.06; h += 0.016 * noise2(x * 1.7, z * 1.7) + 0.02 * noise2(x * 0.5, z * 0.5); }
  o.h = h; return o;
};
TP.gravel = function (o) { return this.wallD > 11 && !this.def.hwy && this.def.theme !== 'oval' && Math.abs(o.c) > 0.0095 && o.d * o.c < 0 && Math.abs(o.d) > this.hw + 2.5 && Math.abs(o.d) < this.wallD; };
/* 維修道：主直道旁的平行車道。i0 開始岔出、i1 隔離牆起點、i2 隔離牆終點、i3 併回。
   m = 隔離牆離中心線距離，lane/box = 快車道與維修格的中心位置 */
TP.initPit = function () {
  var n = this.n, ds = this.ds, d = this.def, b = 0, f = 0, side = d.theme === 'coast' ? -1 : 1, self = this, K = 0.0042, max = Math.round(368 / ds);
  while (b < 90 && this.kc[(n - b - 1) % n] < K) b++; while (f < 260 && this.kc[f + 1] < K) f++;
  if (d.hwy) { this.ext = new Float32Array(n); this.pit = { side: -1, i0: 1e7, i1: 1e7, i2: -1e7, i3: -1e7, m: this.wallD + 0.7, lane: 0, box: 0, out: 0, len: 0, limit: 22, boxes: [] }; return; }
  var tot = Math.min(b + f, max), tp = Math.round(46 / ds), tx = Math.round(84 / ds), i0 = -Math.min(b, Math.max(tot - f, Math.round(60 / ds))), m = this.hw + 2.2;
  this.pit = { side: side, i0: i0, i1: i0 + tp, i2: i0 + tot - tx, i3: i0 + tot, m: m, lane: m + 2.2, box: m + 6.3, out: m + 10.8, len: tot * ds, limit: 80 / 3.6 };
  var P = this.pit, c0 = P.i1 + Math.round(20 / ds), c1 = P.i2 - Math.round(16 / ds), N = 10; P.boxes = []; for (var k = 0; k < N; k++) P.boxes.push(Math.round(c0 + (c1 - c0) * k / (N - 1)));
  this.ext = new Float32Array(n); for (k = P.i0; k <= P.i3; k++) this.ext[(k + n) % n] = (P.out - this.wallD) * smooth(P.i0, P.i1, k) * smooth(P.i3, P.i2, k);
};
TP.rel = function (i) { return i > this.n / 2 ? i - this.n : i; }; // 以起跑線為 0 的索引
/* 出口車道的中心線（離賽道中心的距離）：先平移到賽道旁、沿著白線直走，最後一段才併進賽道 */
TP.pitOut = function (q) { var P = this.pit, u = clamp((q - P.i2) / (P.i3 - P.i2), 0, 1), c = lerp(P.lane, this.hw + 1.75, smooth(0, 0.42, u)); c = lerp(c, this.hw - 1.5, smooth(0.5, 1, u)); return Math.min(c, this.wallAt(Math.round(q), P.side) - 1.7); };
TP.wallAt = function (i, side) { return this.wallD + (side * this.pit.side > 0 ? this.ext[(i + this.n) % this.n] : 0); };
TP.wallO = function (o) { if (o.d * this.pit.side <= 0) return this.wallD; var e = this.ext, a = e[o.i]; return this.wallD + a + (e[(o.i + 1) % this.n] - a) * o.t; };
TP.near = function (o) { var ad = Math.abs(o.d); if (ad + 2.6 > this.wallO(o)) return true; if (o.d * this.pit.side < 0) return false; var r = this.rel(o.i); return r > this.pit.i1 - 4 && r < this.pit.i2 + 4 && Math.abs(ad - this.pit.m) < 3.2; };
TP.wall = function (o, w) {
  var P = this.pit, r = this.rel(o.i) + o.t; if (o.d * P.side > 0 && r > P.i1 && r < P.i2) { // 隔離牆：兩面都擋，端頭也擋
    var q = Math.abs(o.d) - P.m, pl = 0.5 - Math.abs(q); if (pl > 0) { var pe = (r - P.i1) * this.ds, px = (P.i2 - r) * this.ds, sg = (q > 0 ? 1 : -1) * P.side; if (Math.min(pe, px) < pl) { sg = pe < px ? -1 : 1; w.x = -o.lz * sg; w.z = o.lx * sg; w.pen = Math.min(pe, px); } else { w.x = o.lx * sg; w.z = o.lz * sg; w.pen = pl; } return true; }
  }
  var p = Math.abs(o.d) - this.wallO(o); if (p < 0 || p > 6) return false; var s = o.d > 0 ? -1 : 1; w.x = o.lx * s; w.z = o.lz * s; w.pen = p; return true; };
/* 賽車線：在路寬內反覆拉直，得到曲率最小的走線 */
/* 彎道清單：編號、方向（1 左 -1 右）、半徑、急彎等級 1–4（4 = 髮夾彎）。給工程師報路況用 */
TP.turns = function () {
  if (this.tl) return this.tl; var n = this.n, ds = this.ds, L = [], cur = null, i; if (this.def.hwy) return this.tl = L;
  for (i = 0; i < n; i++) { var c = this.c[i], s = c > 0 ? 1 : -1; if (Math.abs(c) < 0.0062) continue; if (cur && cur.s === s && (i - cur.b) * ds < 20) cur.b = i; else L.push(cur = { a: i, b: i, s: s, m: 0, ang: 0 }); cur.m = Math.max(cur.m, Math.abs(c)); cur.ang += Math.abs(c) * ds; }
  L = L.filter(function (q) { return q.ang > 0.3; }); L.forEach(function (q, k) { q.n = k + 1; q.r = 1 / q.m; q.g = q.r < 34 || q.r < 62 && q.ang > 2.1 ? 4 : q.r < 68 ? 3 : q.r < 98 ? 2 : 1; }); return this.tl = L;
};
TP.where = function (i) { var n = this.n, ds = this.ds, L = this.turns(), w = 0; L.forEach(function (q) { if (i > q.a - 45 / ds && i < q.b + 35 / ds) w = q.n; }); return w; }; // 0 = 在直線上
TP.setTwo = function (on) { on = !!on; if (!!this.two === on) return; this.two = on; this.speeds = {}; this.raceLine(); }; // 雙向對開時，行車線只走右半邊
TP.raceLine = function () {
  var n = this.n, off = new Float32Array(n), lim = this.hw - 1.5, top = this.two ? -1.4 : lim, X = this.x, Z = this.z, LX = this.lx, LZ = this.lz, st, it, i;
  for (st = 24; st >= 3; st = st >> 1) for (it = 0; it < 260; it++) for (i = 0; i < n; i++) {
    var a = (i + st) % n, b = (i - st + n) % n, mx = (X[a] + LX[a] * off[a] + X[b] + LX[b] * off[b]) / 2 - X[i], mz = (Z[a] + LZ[a] * off[a] + Z[b] + LZ[b] * off[b]) / 2 - Z[i];
    off[i] = clamp(off[i] + (mx * LX[i] + mz * LZ[i] - off[i]) * 0.5, -lim, top);
  }
  this.line = off; var px = [], pz = [], k = []; for (i = 0; i < n; i++) { px.push(X[i] + LX[i] * off[i]); pz.push(Z[i] + LZ[i] * off[i]); }
  for (i = 0; i < n; i++) { a = (i + 5) % n; b = (i - 5 + n) % n; var ax = px[i] - px[b], az = pz[i] - pz[b], bx = px[a] - px[i], bz = pz[a] - pz[i], cr = az * bx - ax * bz, m = Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(px[a] - px[b], pz[a] - pz[b]); k.push(2 * cr / m); } this.lc = k;
};
TP.profile = function (mu) {
  mu = Math.round(mu * 50) / 50; if (this.speeds[mu]) return this.speeds[mu];
  var n = this.n, B = this.bank, v = this.lc.map(function (c, i) { return Math.min(95, Math.sqrt((mu * 0.84 + Math.max(0, Math.abs(B[i]) - 0.09) * Math.min(1, mu * mu)) * G / Math.max(Math.abs(c), 1e-4))); });
  for (var r = 0; r < 2; r++) for (var i = n - 1; i >= 0; i--) { var e = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[e] * v[e] + 2 * mu * G * 0.6 * this.ds)); }
  return this.speeds[mu] = v;
};
/* 電腦車手：ai = {off:橫向偏移, pace:速度倍率} */
TP.drive = function (car, ai) {
  car.stab = 1; // 自動駕駛與電腦車手用比較緊的穩定系統
  var o = this.locate(car.p[0], car.p[2], car.lo || (car.lo = {})), v = Math.max(car.speed(), 0), look = 5 + v * 0.4, k = (o.i + Math.round(look / this.ds)) % this.n, lim = this.hw - 1.3, off = ai && ai.path ? ai.path(k) : clamp(this.line[k] + (ai ? ai.off : 0), -lim, lim);
  var b = car.toBody([this.x[k] + this.lx[k] * off - car.p[0], this.y[k] - car.p[1], this.z[k] + this.lz[k] * off - car.p[2]]), d2 = b[0] * b[0] + b[2] * b[2];
  var de = Math.atan(2 * car.s.wb * b[0] / d2) * (1 + 0.0011 * v * v) - car.o[1] * 0.02 + (this.lc[o.i] * v) * 0.02; if (b[2] < 0) de = b[0] > 0 ? 0.5 : -0.5;
  var icy = car.w.mu < 0.5, vb = icy && v > 3 ? car.toBody(car.v) : null, beta = vb && vb[2] > 1 ? Math.atan2(vb[0], vb[2]) : 0; de += beta * 0.8; // 雪地：車尾滑開就反打
  car.in.steer = clamp(de / car.s.maxSteer, -1, 1);
  var mu = car.s.grip * car.tyreK() * car.w.mu * (car.w.water ? 0.76 : car.w.mu < 0.5 ? 0.68 : 0.91) * (1 - 0.35 * car.dmg.total) * (ai ? ai.pace : 1);
  var tv = this.profile(mu)[(o.i + Math.round(v * 0.12 / this.ds)) % this.n]; if (Math.abs(o.d) > this.hw && !(ai && ai.path)) tv = Math.min(tv, 22); if (ai) { if (Math.abs(this.c[k]) > 0.005) tv *= 1 - 0.014 * Math.abs(ai.off); tv *= ai.brk || 1; } if (ai && ai.cap) tv = Math.min(tv, ai.cap); if (this.def.hwy && car.w.water) tv = Math.min(tv, 40); var er = tv - v;
  car.in.throttle = clamp(er * 0.35 + (tv < 3 ? 0 : 0.12), 0, 1); car.in.brake = clamp(-er * 0.3 - 0.05, 0, 1); car.in.hand = 0;
  if (icy) { var use = Math.min(1, v * v * Math.abs(this.lc[o.i]) / (mu * G)); car.in.throttle *= Math.max(0.15, Math.sqrt(1 - use * use)) * clamp(1.25 - Math.abs(beta) * 7, 0.05, 1); } return o; // 抓地力分給過彎後，剩下的才拿來加速
};
