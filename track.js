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
  // 競技場（道具賽和黑洞逃生專用）：路更寬、沒有維修站，機關寫在 hazards.js。arena = 機關表的名字，hue = 燈光主色
  /* 駕訓場：只給第一堂課用。開頭一段長直線，沒有跳台、斷軌、岔路和機關，路面素色才看得清楚黃色停車格 */
  sch: { name: 'Driving School', place: 'Wide, flat and empty', hw: 9.5, wall: 15, amp: 2, theme: 'forest', arena: 1, school: 1, hue: ['#ffc52e', '#2f6b4a'], pts: [
    [0, -290, 4], [0, -110, 4], [0, 80, 4], [0, 270, 4], [55, 385, 4.5], [170, 415, 5], [262, 345, 5.5], [262, 225, 5.5], [310, 130, 5], [410, 75, 5], [450, -40, 5], [405, -150, 5], [290, -200, 4.5], [235, -290, 4], [175, -385, 4], [75, -405, 4], [10, -355, 4]] },
  gey: { name: 'Geyser Gulch', place: 'Steam vents throw you skyward', hw: 9, wall: 13.5, amp: 7, theme: 'forest', arena: 1, hue: ['#5ff0c8', '#1c6b58'], fork: [[.127, 24, 20, 5, -3, 0, 390], [.739, 18, 28, -2, 6, 1, 430]], pts: [
    [0, -238, 4], [0, 0, 4], [84, 140, 7.5], [0, 274, 6], [19, 430, 15], [153, 512, 12], [259, 447, 18], [367, 511, 21], [458, 422, 22.5], [358, 218, 17.5], [391, -42, 8.5], [625, 35, 3], [837, -164, 4.5], [704, -328, 5.5], [511, -328, 9], [290, -529, 12.5], [187, -460, 7], [90, -445, 5.5]] },
  bay: { name: 'Bounce Bay', place: 'Trampolines by the sea', hw: 9, wall: 13.5, amp: 6, theme: 'coast', sea: 0, arena: 1, hue: ['#ff7ac8', '#0f6f8f'], fork: [[.11, 26, 18, 6, -1, 0, 420], [.54, 18, 28, -2, 7, 1, 430]], pts: [
    [39, -171, 5], [39, 51, 5], [103, 129, 6], [72, 296, 10.5], [161, 405, 13], [400, 374, 21.5], [458, 313, 26.5], [476, 252, 23], [599, 85, 20], [701, 125, 14.5], [753, 229, 14], [845, 238, 8.5], [887, 91, 13.5], [821, 22, 8], [649, -114, 12], [547, -134, 16], [440, -170, 14.5], [352, -18, 14], [291, -16, 13], [258, -146, 10], [302, -263, 8], [212, -319, 6.5], [150, -409, 7], [39, -351, 5]] },
  rok: { name: 'Rockfall Canyon', place: 'Watch the shadows above', hw: 9, wall: 13.5, amp: 9, theme: 'desert', arena: 1, hue: ['#ffb24a', '#7a2c12'], fork: [[.164, 20, 30, 8, -3, -1, 460], [.644, 28, 20, -3, 8, 1, 430]], pts: [
    [0, -237, 6], [0, 34, 6], [84, 174, 8], [-23, 294, 12], [27, 471, 17.5], [304, 482, 25.5], [380, 317, 28.5], [467, 275, 31.5], [517, 327, 32], [640, 405, 25.5], [709, 395, 24], [779, 377, 19], [856, 110, 15], [623, 51, 10], [541, 124, 15.5], [338, 127, 19], [225, -94, 14.5], [423, -202, 6], [322, -338, 10], [223, -358, 3.5], [117, -417, 6]] },
  sno: { name: 'Snowball Slope', place: 'Giant snowballs and sheet ice', hw: 9, wall: 13.5, amp: 13, theme: 'alpine', arena: 1, hue: ['#9fe0ff', '#2b4c7a'], fork: [[.159, 28, 20, -3, 8, 1, 430], [.527, 20, 28, 8, -3, 0, 460]], pts: [
    [0, -190, 21], [0, 76, 26.5], [-55, 301, 38], [232, 406, 51], [385, 305, 52.5], [497, 157, 57.5], [587, 204, 58], [562, 329, 59], [645, 410, 62], [740, 315, 65.5], [915, 325, 57], [954, 201, 47], [811, 22, 40], [585, 8, 30], [444, -167, 26], [523, -324, 20], [266, -477, 17.5], [169, -425, 19], [63, -431, 18]] },
  lav: { name: 'Lava Leap', place: 'The road spits fire', hw: 9, wall: 13.5, amp: 8, theme: 'volcano', arena: 1, hue: ['#ff6a1e', '#3a0c08'], fork: [[.302, 20, 28, 8, -2, -1, 430], [.829, 28, 20, -2, 7, 0, 430]], pts: [
    [0, -242, 10], [0, 19, 11.5], [14, 257, 17.5], [-24, 358, 23.5], [74, 445, 24.5], [337, 368, 30], [354, 282, 32], [409, 176, 33.5], [608, 137, 34.5], [817, 305, 29.5], [866, 312, 26], [946, 302, 28], [1029, 66, 17], [860, -156, 17.5], [713, -45, 16], [636, -55, 16.5], [596, -151, 24.5], [404, -192, 18.5], [404, -341, 15], [242, -493, 7], [3, -414, 10]] },
  neo: { name: 'Piston Works', place: 'Giant crushers and swinging hammers', hw: 9, wall: 11.6, amp: 0.6, theme: 'city', arena: 1, hue: ['#ff3df0', '#1c1450'], fork: [[.215, 26, 22, 8, 0, -1, 430], [.557, 22, 26, 0, 8, 1, 420]], pts: [
    [0, -195, 2], [0, 78, 2], [46, 159, 5], [10, 264, 3.5], [121, 391, 3.5], [231, 430, 4], [340, 581, 7], [477, 612, 8], [647, 587, 7.5], [698, 439, 5], [631, 306, 6.5], [670, 231, 5], [778, 205, 3.5], [807, 55, 4], [842, -26, 0], [693, -222, 6], [483, -227, 4], [426, -267, 5.5], [423, -427, 4], [354, -634, 4], [151, -503, 2.5], [21, -517, 1.5], [-14, -394, 2]] },
  drm: { name: 'Lantern Festival', place: 'Bounce on the giant drums', hw: 9, wall: 13, amp: 7, theme: 'sakura', arena: 1, hue: ['#ff5a7a', '#4f1a3c'], fork: [[.31, 28, 20, 7, -2, 0, 430], [.583, 20, 28, -2, 7, 1, 430]], pts: [
    [0, -199, 4], [0, 36, 4], [-38, 120, 5.5], [35, 211, 13.5], [205, 220, 13.5], [254, 341, 18], [345, 368, 18.5], [405, 315, 24.5], [411, 150, 26], [635, 0, 26.5], [837, 125, 24.5], [898, 87, 23], [894, 1, 18.5], [959, -120, 14.5], [783, -226, 11], [586, -244, 7], [406, -17, 16], [281, -169, 13.5], [324, -277, 9.5], [231, -464, 9], [58, -418, 4]] },
  sto: { name: 'Storm Bowl', place: 'Lightning and roaming twisters', hw: 10, wall: 14, amp: 3, theme: 'oval', bank: 0.2, arena: 1, hue: ['#8fb4ff', '#1b2140'], fork: [[.235, 20, 28, 8, -2, 0, 460], [.581, 28, 20, -2, 8, 1, 430]], pts: [
    [0, -223, 3], [0, 111, 3], [136, 217, 3.5], [32, 411, 4.5], [352, 572, 12.5], [540, 458, 10.5], [682, 424, 13], [667, 257, 7], [620, 77, 10.5], [520, 78, 7.5], [470, -10, 6.5], [616, -246, 6], [516, -482, -1.5], [363, -438, 2], [296, -593, 7.5], [164, -591, 1], [158, -404, 1], [24, -377, 3]] },
  // 公路（飆車模式用）：六線道、沒有維修站與緩衝區
  hwcity: { name: 'City Loop Expressway', place: 'Six-lane city highway', hw: 11, wall: 13.2, amp: 0.6, theme: 'city', hwy: 1, pts: [
    [0, -470, 3], [0, -220, 3], [0, 40, 4], [10, 300, 7], [90, 540, 10], [300, 690, 10], [560, 690, 7], [740, 520, 4], [770, 270, 3], [745, 20, 3], [800, -230, 5], [800, -480, 8], [650, -690, 9], [400, -740, 7], [150, -690, 4]] },
  hwcoast: { name: 'East Coast Highway', place: 'Long seaside curves', hw: 11, wall: 13.2, amp: 9, theme: 'coast', sea: 0, hwy: 1, pts: [
    [0, -420, 6], [0, -160, 7], [0, 110, 9], [20, 380, 12], [130, 620, 16], [370, 730, 21], [620, 660, 25], [760, 440, 27], [740, 170, 24], [800, -90, 20], [830, -360, 16], [700, -600, 13], [450, -690, 10], [190, -640, 7]] }
};
function hash2(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
/* 連續取樣幾乎都落在同一個格子：四個角的值記起來重複用（結果和每次重算完全一樣） */
var NZ = { i: new Float64Array(4096).fill(NaN), j: new Float64Array(4096), h: new Float64Array(16384) };
function noise2(x, z) {
  var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, k = (i * 53 + j * 997) & 4095, q = k << 2, H = NZ.h; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  if (NZ.i[k] !== i || NZ.j[k] !== j) { NZ.i[k] = i; NZ.j[k] = j; H[q] = hash2(i, j); H[q + 1] = hash2(i + 1, j); H[q + 2] = hash2(i, j + 1); H[q + 3] = hash2(i + 1, j + 1); }
  return lerp(lerp(H[q], H[q + 1], u), lerp(H[q + 2], H[q + 3], u), v) * 2 - 1;
}
function Track(id) {
  var def = this.def = TRACKS[id]; this.id = id; this.hw = def.hw; this.wallD = def.wall; var C = def.k ? def.pts.map(function (p) { return [p[0] * def.k, p[1] * def.k, p[2]]; }) : def.pts, N = C.length, pts = [], i, j, t, self = this;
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
  this.pave = def.theme === 'city' || !!def.hwy; this.speeds = {}; this.initPit(); this.feats(); this.raceLine();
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
  o.y = lerp(this.y[k], this.y[a], t); o.isl = -99; /* -99 = 這裡不是岔路。以前用 -9，但岔路外側的牆本來就超過 9 公尺，會被當成直路，車子就沿著牆滑出去 */ if (this.FZ && this.FZ[k]) { // 分岔：d 一律從自己那條路的內緣算起，o.isl = 踏進中間島幾公尺
    var A = lerp(this.SP[k], this.SP[a], t), B = lerp(this.SN[k], this.SN[a], t), wd = A + B, D0 = o.d, L = D0 >= (A - B) / 2; o.wd = wd; if (wd > .02) { var yL = lerp(this.YP[k], this.YP[a], t), yR = lerp(this.YN[k], this.YN[a], t); o.isl = L ? A - D0 : D0 + B; o.d = L ? Math.max(D0 - A, .001) : Math.min(D0 + B, -.001); o.yi = o.y + lerp(yR, yL, smooth(0, 1, (D0 + B) / wd)); o.y += L ? yL : yR; o.sl = (L ? this.SP[a] - this.SP[k] : this.SN[k] - this.SN[a]) / this.ds / Math.max(.3, 1 - lerp(this.c[k], this.c[a], t) * D0); } } o.bank = lerp(this.bank[k], this.bank[a], t); o.c = lerp(this.c[k], this.c[a], t); o.kc = lerp(this.kc[k], this.kc[a], t);
  return o;
};
TP.height = function (x, z, o) {
  this.locate(x, z, o); if (o.isl > 0) { /* 中間島的土丘：離兩邊越遠越高，山頂附近修圓，不會變成一條尖稜 */ var mI = o.wd / 2, rI = Math.min(6, mI * .6), dI = mI - o.isl, e = dI < rI ? mI - (dI * dI + rI * rI) / (2 * rI) : o.isl; return o.yi + (Math.min(3.2, o.wd * .17) * smooth(.7, 5, e) + Math.max(0, Math.min(4.5, (o.wd - 24) * .2)) * smooth(4, 17, e)) * (1 + .35 * noise2(x / 5, z / 5)); } var ad = Math.abs(o.d), w = this.wallO(o), road = o.y - o.bank * clamp(o.d, -18, 18);
  var e = o.d * this.pit.side > 0 && this.ext[o.i] > .01 && w > this.wallD + .01 ? (w - this.wallD) / (this.pit.out - this.wallD) : 0; // 維修大樓底下整平，草坡退到樓房後面
  if (e > 0) { var q = w + 12 * e; road -= .3 * e * smooth(w + .3, w + 1.4, ad); return ad < q ? road : lerp(road, this.hills(x, z), smooth(q, q + (this.def.theme === 'city' ? 14 : 30), ad)); }
  if (ad < w - 2) return road; return lerp(road, this.hills(x, z), smooth(w - 2, w + (this.def.theme === 'city' ? 14 : 30), ad));
};
var tmpA = {}, tmpB = {};
TP.kerbAt = function (c) { return !this.def.hwy && !this.def.arena && Math.abs(c) > 0.0055 && this.wallD > this.hw + KERB + 0.6; };
TP.query = function (x, z, o) {
  var h = this.height(x, z, o), e = 0.35, hx = this.height(x + e, z, tmpA), hz = this.height(x, z + e, tmpB), HW = this.hw;
  var nx = -(hx - h) / e, nz = -(hz - h) / e, l = Math.sqrt(nx * nx + nz * nz + 1); o.nx = nx / l; o.ny = 1 / l; o.nz = nz / l;
  var ad = Math.abs(o.d), s = (o.i + o.t) * this.ds, w0 = this.wallO(o), city = this.pave;
  if (o.isl > .35) { o.surf = 2; o.mu = .6; o.crr = .05; }
  else if (ad < HW || city || (o.d * this.pit.side > 0 && ad < w0 && this.ext[o.i] > 0.05)) { o.surf = 0; o.mu = city ? 0.96 : 1; o.crr = 0.012; h += (city ? 0.003 : 0.0016) * noise2(x * 2.3, z * 2.3) + (city ? 0.005 : 0.003) * noise2(x * 0.45, z * 0.45); }
  else if (ad < HW + KERB && this.kerbAt(o.kc)) { o.surf = 1; o.mu = 0.92; o.crr = 0.014; var f = (ad - HW) / KERB; h += 0.045 * smooth(0, 0.6, f) + 0.012 * Math.abs(Math.sin(s * 5)) * smooth(0, 0.3, f); }
  else if (this.side.length && this.sideAt(o.i, o.d) && ad > this.sideAt(o.i, o.d).m - 1) { o.surf = 2; o.mu = 0.86; o.crr = 0.02; h += 0.014 * noise2(x * 0.7, z * 0.7); }
  else if (this.gravel(o)) { o.surf = 3; o.mu = 0.6; o.crr = 0.22; h += 0.018 * noise2(x * 2.5, z * 2.5); }
  else { o.surf = 2; o.mu = 0.55; o.crr = 0.06; h += 0.016 * noise2(x * 1.7, z * 1.7) + 0.02 * noise2(x * 0.5, z * 0.5); }
  if (this.ramps) { var rp = this.rampAt(o); if (rp) { h += rp.h; var fx = Math.sin(this.hd[o.i]), fz = Math.cos(this.hd[o.i]), nl; o.nx -= rp.k * fx; o.nz -= rp.k * fz; nl = Math.sqrt(o.nx * o.nx + o.ny * o.ny + o.nz * o.nz); o.nx /= nl; o.ny /= nl; o.nz /= nl; } }
  if (this.decks.length) { var dk = this.deckO(o); if (dk) { h += dk.h; if (dk.k) { fx = Math.sin(this.hd[o.i]); fz = Math.cos(this.hd[o.i]); o.nx -= dk.k * fx; o.nz -= dk.k * fz; nl = Math.sqrt(o.nx * o.nx + o.ny * o.ny + o.nz * o.nz); o.nx /= nl; o.ny /= nl; o.nz /= nl; } } }
  if (this.gaps.length && this.inGap(s, 0)) { h -= 40; o.nx = o.nz = 0; o.ny = 1; }
  o.h = h; return o;
};
/* 道具賽的跳台：高度是拋物線（越後面越陡），k 是坡度 */
TP.rampAt = function (o) { var R = this.ramps, s = (o.i + o.t) * this.ds; for (var j = 0; j < R.length; j++) { var q = R[j], u = (s - q.s) / q.L, e = q.w + .5 - Math.abs(o.d - q.d); if (u > 0 && u <= 1 && e > 0) { e = Math.min(1, e / .5); return { h: q.H * u * u * e, k: 2 * q.H * u / q.L * e }; } } return null; };
TP.gravel = function (o) { return this.wallD > 11 && !this.def.hwy && this.def.theme !== 'oval' && Math.abs(o.c) > 0.0095 && o.d * o.c < 0 && Math.abs(o.d) > this.hw + 2.5 && Math.abs(o.d) < this.wallD; };
/* 維修道：主直道旁的平行車道。i0 開始岔出、i1 隔離牆起點、i2 隔離牆終點、i3 併回。
   m = 隔離牆離中心線距離，lane/box = 快車道與維修格的中心位置 */
TP.initPit = function () {
  var n = this.n, ds = this.ds, d = this.def, b = 0, f = 0, side = d.theme === 'coast' ? -1 : 1, self = this, K = 0.0042, max = Math.round(368 / ds);
  while (b < 90 && this.kc[(n - b - 1) % n] < K) b++; while (f < 260 && this.kc[f + 1] < K) f++;
  if (d.hwy || d.arena) { this.ext = new Float32Array(n); this.pit = { side: -1, i0: 1e7, i1: 1e7, i2: -1e7, i3: -1e7, m: this.wallD + 0.7, lane: 0, box: 0, out: 0, len: 0, limit: 22, boxes: [] }; return; }
  var tot = Math.min(b + f, max), tp = Math.round(46 / ds), tx = Math.round(84 / ds), i0 = -Math.min(b, Math.max(tot - f, Math.round(60 / ds))), m = this.hw + 2.2;
  this.pit = { side: side, i0: i0, i1: i0 + tp, i2: i0 + tot - tx, i3: i0 + tot, m: m, lane: m + 2.2, box: m + 6.3, out: m + 10.8, len: tot * ds, limit: 80 / 3.6 };
  var P = this.pit, c0 = P.i1 + Math.round(20 / ds), c1 = P.i2 - Math.round(16 / ds), N = 10; P.boxes = []; for (var k = 0; k < N; k++) P.boxes.push(Math.round(c0 + (c1 - c0) * k / (N - 1)));
  this.ext = new Float32Array(n); for (k = P.i0; k <= P.i3; k++) this.ext[(k + n) % n] = (P.out - this.wallD) * smooth(P.i0, P.i1, k) * smooth(P.i3, P.i2, k);
};
TP.rel = function (i) { return i > this.n / 2 ? i - this.n : i; }; // 以起跑線為 0 的索引
/* 出口車道的中心線（離賽道中心的距離）：先平移到賽道旁、沿著白線直走，最後一段才併進賽道 */
TP.pitOut = function (q) { var P = this.pit, u = clamp((q - P.i2) / (P.i3 - P.i2), 0, 1), c = lerp(P.lane, this.hw + 1.75, smooth(0, 0.42, u)); c = lerp(c, this.hw - 1.5, smooth(0.5, 1, u)); return Math.min(c, this.wallAt(Math.round(q), P.side) - 1.7); };
/* ── 分岔路的座標換算：W 把「離自己那條路內緣的距離」換成離中心線的距離；pos 直接給世界座標 */
TP.nrm = function (o, w, s) { var x = o.lx + o.lz * o.sl, z = o.lz - o.lx * o.sl, l = Math.hypot(x, z) * s; w.x = x / l; w.z = z / l; };
TP.W = function (k, d) { return this.FZ && this.FZ[k] ? d >= 0 ? d + this.SP[k] : d - this.SN[k] : d; };
TP.yAt = function (k, d) { return this.y[k] - this.bank[k] * d + (this.FZ && this.FZ[k] ? (d >= 0 ? this.YP : this.YN)[k] : 0); };
TP.pos = function (s, d, y) { var n = this.n, x = ((s / this.ds) % n + n) % n, a = Math.floor(x) % n, f = x - Math.floor(x), b = (a + 1) % n, p = this.W(a, d), q = this.W(b, d); return [lerp(this.x[a] + this.lx[a] * p, this.x[b] + this.lx[b] * q, f), lerp(this.yAt(a, d), this.yAt(b, d), f) + (y || 0), lerp(this.z[a] + this.lz[a] * p, this.z[b] + this.lz[b] * q, f), this.hd[a] + (this.FZ && this.FZ[a] ? Math.atan2(q - p, this.ds) : 0)]; };
TP.split = function (k) { return this.FZ && this.FZ[k] ? this.SP[k] + this.SN[k] : 0; };
TP.forkAt = function (s, m) { var F = this.forks; for (var j = 0; F && j < F.length; j++) if (s > F[j].a - (m || 0) && s < F[j].b + (m || 0)) return F[j]; return null; };
/* 滾來滾去的東西（滾球、龍捲風、無人機）進了分岔就留在自己那條路上 */
TP.hold = function (s, d, sg) { var w = smooth(0, 2, this.split(((Math.floor(s / this.ds) % this.n) + this.n) % this.n)); return w ? lerp(d, sg * (this.hw * .5 + clamp(d, -this.hw, this.hw) * .36), w) : d; };
TP.mid = function (s) { var k = ((Math.round(s / this.ds) % this.n) + this.n) % this.n, D = this.FZ && this.FZ[k] ? (this.SP[k] - this.SN[k]) / 2 : 0; return [this.x[k] + this.lx[k] * D, this.y[k], this.z[k] + this.lz[k] * D, this.hd[k]]; };
/* 放車子用：分岔的地方不要放在中間島上 */
TP.safe = function (k, d) { return this.split(k) > .6 && Math.abs(d) < 2.2 ? (d < 0 ? -1 : 1) * this.hw * .5 : d; };
TP.wallAt = function (i, side) { return this.wallD + (side > 0 ? this.exP : this.exN)[(i + this.n) % this.n]; };
TP.wallO = function (o) { var e = o.d > 0 ? this.exP : this.exN, a = e[o.i]; return this.wallD + a + (e[(o.i + 1) % this.n] - a) * o.t; };
TP.near = function (o) { var ad = Math.abs(o.d); if (o.isl > -2.8 && o.wd > 2) return true; if (ad + 2.6 > this.wallO(o)) return true; if (this.side.length) { var q = this.sideAt(o.i, o.d); if (q && Math.abs(ad - q.m) < 3.2) return true; } if (this.decks.length && this.deckNear(o)) return true; if (o.d * this.pit.side < 0) return false; var r = this.rel(o.i); return r > this.pit.i1 - 4 && r < this.pit.i2 + 4 && Math.abs(ad - this.pit.m) < 3.2; };
TP.wall = function (o, w, y) {
  if (o.isl > 1 && o.wd > 2) { var ig = o.d > 0 ? 1 : -1; this.nrm(o, w, ig); w.pen = Math.min(o.isl - 1, .6); return true; }
  var SD = this.side.length ? this.sideAt(o.i, o.d) : null, s0 = (o.i + o.t) * this.ds; if (SD) { // 捷徑和主路之間的石堆：兩面和兩端都擋
    var q = Math.abs(o.d) - SD.m, pl = .7 - Math.abs(q), pe = s0 - SD.a - 20, px = SD.b - 20 - s0; if (pl > 0 && pe > 0 && px > 0) { var sg = (q > 0 ? 1 : -1) * SD.sd; if (Math.min(pe, px) < pl) { sg = pe < px ? -1 : 1; w.x = -o.lz * sg; w.z = o.lx * sg; w.pen = Math.min(pe, px); } else { w.x = o.lx * sg; w.z = o.lz * sg; w.pen = pl; } return true; } }
  if (this.decks.length && y !== undefined) { var D = this.deckNear(o); if (D) { var u = o.d * D.sd - D.e, h = this.deckS(D, s0); if (u > 0 && u < 1.6 && h > .5 && y < o.y - o.bank * o.d + h - .35) { w.x = -o.lx * D.sd; w.z = -o.lz * D.sd; w.pen = Math.min(u, .5); return true; } } }
  var P = this.pit, r = this.rel(o.i) + o.t; if (o.d * P.side > 0 && r > P.i1 && r < P.i2) { // 隔離牆：兩面都擋，端頭也擋
    var q = Math.abs(o.d) - P.m, pl = 0.5 - Math.abs(q); if (pl > 0) { var pe = (r - P.i1) * this.ds, px = (P.i2 - r) * this.ds, sg = (q > 0 ? 1 : -1) * P.side; if (Math.min(pe, px) < pl) { sg = pe < px ? -1 : 1; w.x = -o.lz * sg; w.z = o.lx * sg; w.pen = Math.min(pe, px); } else { w.x = o.lx * sg; w.z = o.lz * sg; w.pen = pl; } return true; }
  }
  var p = Math.abs(o.d) - this.wallO(o); if (p < 0) return false; var s = o.d > 0 ? -1 : 1; if (o.isl > -90) this.nrm(o, w, s); else { var E = o.d > 0 ? this.exP : this.exN; o.sl = -s * (E[(o.i + 1) % this.n] - E[o.i]) / this.ds / Math.max(.3, 1 - o.c * o.d); this.nrm(o, w, s); } /* 捷徑和維修道口的牆是斜的，推力方向要跟著牆轉 */ w.pen = p; return true; };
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
  if (!this.forks || !this.forks.length) { var q = this.solve(0); this.line = q.line; this.lc = q.lc; this.LN = null; return; }
  // 有分岔：左右各算一條，再看每個岔口走哪邊快，那邊就是預設路線
  var A = this.solve(1), B = this.solve(-1), n = this.n, ds = this.ds, s = this, i; this.LN = { '1': A, '-1': B }; this.line = new Float32Array(n); this.lc = A.lc.slice(); this.speeds = {}; var va = this.profile(1, 1), vb = this.profile(1, -1), P = new Float32Array(n).fill(1);
  this.forks.forEach(function (f) { var ta = 0, tb = 0, k; for (k = f.i0; k <= f.i1; k++) { ta += Math.max(.6, 1 - s.c[k] * s.W(k, 4)) / va[k]; tb += Math.max(.6, 1 - s.c[k] * s.W(k, -4)) / vb[k]; } f.ta = ta * ds; f.tb = tb * ds; f.br = ta <= tb ? 1 : -1; var m = Math.round(46 / ds), g = Math.round(40 / ds); for (k = f.i0 - m - g; k <= f.i1 + m + g; k++) P[(k + n) % n] = lerp(1, f.br, Math.min(1, smooth(f.i0 - m - g, f.i0 - m, k) * smooth(f.i1 + m + g, f.i1 + m, k))); });
  for (i = 0; i < n; i++) { var u = (P[i] + 1) / 2; this.line[i] = A.line[i] * u + B.line[i] * (1 - u); this.lc[i] = A.lc[i] * u + B.lc[i] * (1 - u); }
};
TP.lineAt = function (k, br) { return br && this.LN && this.FZ[k] ? this.LN[br].line[k] : this.line[k]; };
TP.solve = function (br) {
  var n = this.n, off = new Float32Array(n), lim = this.hw - 1.5, top = this.two ? -1.4 : lim, X = this.x, Z = this.z, LX = this.lx, LZ = this.lz, st, it, i, lo = new Float32Array(n).fill(-lim), hi = new Float32Array(n).fill(top);
  if (br) for (i = 0; i < n; i++) { var w = this.split(i); if (w <= .5) continue; if (br > 0) { lo[i] = this.SP[i] + 1.7; hi[i] = this.SP[i] + lim; } else { hi[i] = -this.SN[i] - 1.7; lo[i] = -this.SN[i] - lim; } off[i] = (lo[i] + hi[i]) / 2; }
  // 反覆拉直幾百萬次：座標先搬進連續的數字陣列才快。算式和先後順序不能改，紀錄榜的圈速都靠這條線
  var XF = Float64Array.from(X), ZF = Float64Array.from(Z), LXF = Float64Array.from(LX), LZF = Float64Array.from(LZ), a, b;
  for (st = 24; st >= 3; st = st >> 1) for (it = 0; it < 260; it++) for (i = 0; i < n; i++) {
    a = i + st; b = i - st; if (a >= n) a -= n; if (b < 0) b += n; var oa = off[a], ob = off[b], o = off[i], lx = LXF[i], lz = LZF[i], mx = (XF[a] + LXF[a] * oa + XF[b] + LXF[b] * ob) / 2 - XF[i], mz = (ZF[a] + LZF[a] * oa + ZF[b] + LZF[b] * ob) / 2 - ZF[i], to = o + (mx * lx + mz * lz - o) * 0.5;
    off[i] = to < lo[i] ? lo[i] : to > hi[i] ? hi[i] : to;
  }
  var px = [], pz = [], k = [], ln = new Float32Array(n); for (i = 0; i < n; i++) { px.push(X[i] + LX[i] * off[i]); pz.push(Z[i] + LZ[i] * off[i]); ln[i] = br && this.split(i) > .02 ? br > 0 ? Math.max(off[i] - this.SP[i], .5) : Math.min(off[i] + this.SN[i], -.5) : off[i]; }
  for (i = 0; i < n; i++) { a = (i + 5) % n; b = (i - 5 + n) % n; var ax = px[i] - px[b], az = pz[i] - pz[b], bx = px[a] - px[i], bz = pz[a] - pz[i], cr = az * bx - ax * bz, m = Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(px[a] - px[b], pz[a] - pz[b]); k.push(2 * cr / m); }
  return { line: ln, lc: k };
};
TP.profile = function (mu, br, kb) {
  mu = Math.round(mu * 50) / 50; br = br && this.LN ? br : 0; kb = kb || .6; var key = mu + (br ? br > 0 ? 'L' : 'R' : '') + (kb === .6 ? '' : 'k' + kb); if (this.speeds[key]) return this.speeds[key];
  var n = this.n, B = this.bank, v = (br ? this.LN[br].lc : this.lc).map(function (c, i) { return Math.min(95, Math.sqrt((mu * 0.84 + Math.max(0, Math.abs(B[i]) - 0.09) * Math.min(1, mu * mu)) * G / Math.max(Math.abs(c), 1e-4))); });
  var cc = br ? this.LN[br].lc : this.lc, A = mu * 0.84 * G, ds = this.ds;
  for (var r = 0; r < 2; r++) for (var i = n - 1; i >= 0; i--) { var e = (i + 1) % n;
    if (kb === .6) v[i] = Math.min(v[i], Math.sqrt(v[e] * v[e] + 2 * mu * G * 0.6 * ds));
    else { var la = v[e] * v[e] * Math.abs(cc[e]) / A; v[i] = Math.min(v[i], Math.sqrt(v[e] * v[e] + 2 * A * kb * Math.sqrt(Math.max(.04, 1 - la * la)) * ds)); } /* 王牌車手：直線上煞到接近極限；越靠近彎心、輪胎越忙著轉彎，能分給煞車的越少（摩擦圓） */
  }
  return this.speeds[key] = v;
};
/* 王牌車手的參數：kb 煞車用掉多少抓地力（一般車手 .6）；s0 車尾滑幾弧度開始救、cs 反打多少、st 收油多快、tmin 最少留多少油門；ug/uk/ub 車頭推出去時的門檻、收多快、煞多重 */
var ACE = { kb: .9, s0: .06, cs: .55, st: 7, tmin: .06, ug: 1.8, uk: 2.2, ub: .45 };
/* 電腦車手：ai = {off:橫向偏移, pace:速度倍率} */
TP.drive = function (car, ai) {
  car.stab = 1; // 自動駕駛與電腦車手用比較緊的穩定系統
  var o = this.locate(car.p[0], car.p[2], car.lo || (car.lo = {})), v = Math.max(car.speed(), 0), look = 5 + v * 0.4, k = (o.i + Math.round(look / this.ds)) % this.n, lim = this.hw - 1.3, br = this.LN && this.FZ[o.i] ? this.split(o.i) > .6 ? o.d > 0 ? 1 : -1 : ai && ai.br || 0 : 0, off = ai && ai.path ? ai.path(k) : clamp(this.lineAt(k, br) + (ai ? ai.off : 0), -lim, lim), lc = br ? this.LN[br].lc : this.lc; if (br && this.split(k) > .6) off = br * clamp(off * br, 1.5, lim); var wo = this.W(k, off);
  var b = car.toBody([this.x[k] + this.lx[k] * wo - car.p[0], this.yAt(k, off) - car.p[1], this.z[k] + this.lz[k] * wo - car.p[2]]), d2 = b[0] * b[0] + b[2] * b[2];
  var de = Math.atan(2 * car.s.wb * b[0] / d2) * (1 + 0.0011 * v * v) - car.o[1] * 0.02 + (lc[o.i] * v) * 0.02; if (b[2] < 0) de = b[0] > 0 ? 0.5 : -0.5;
  var icy = car.w.mu < 0.5, vb = icy && v > 3 ? car.toBody(car.v) : null, beta = vb && vb[2] > 1 ? Math.atan2(vb[0], vb[2]) : 0; de += beta * 0.8; // 雪地：車尾滑開就反打
  car.in.steer = clamp(de / car.s.maxSteer, -1, 1);
  var mu = car.s.grip * car.tyreK() * car.w.mu * (car.w.water ? 0.76 : car.w.mu < 0.5 ? 0.68 : 0.91) * (1 - 0.35 * car.dmg.total) * (ai ? ai.pace : 1);
  var ace = ai && ai.ace && !icy ? ai.ace : 0, tv = this.profile(mu, br, ace ? ACE.kb : 0)[(o.i + Math.round(v * 0.12 / this.ds)) % this.n]; if (Math.abs(o.d) > this.hw && !(ai && ai.path)) tv = Math.min(tv, 22); if (ai) { if (Math.abs(this.c[k]) > 0.005) tv *= 1 - 0.014 * Math.abs(ai.off); tv *= ai.brk || 1; } if (ai && ai.cap) tv = Math.min(tv, ai.cap); if (this.def.hwy && car.w.water) tv = Math.min(tv, 40); var er = tv - v;
  car.in.throttle = clamp(er * 0.35 + (tv < 3 ? 0 : 0.12), 0, 1); car.in.brake = clamp(-er * 0.3 - 0.05, 0, 1); car.in.hand = 0;
  if (ace && v > 8) {
    /* 王牌車手（高手、職業級）：不只照著算好的速度開，還會「感覺」車子——
       車尾滑開：反打、收油到輪胎咬回來；車頭推出去（要回到線上需要的轉彎比輪胎給得出來的還多）：收油、帶一點煞車。
       有了這兩個回饋，才敢把基本速度開到接近極限而不會一滑就衝出去。紀錄榜的幽靈車和其他難度不走這段 */
    var w = car.toBody(car.v), sl = w[2] > 2 ? Math.atan2(w[0], w[2]) : 0, as = Math.abs(sl);
    if (as > ACE.s0) { car.in.steer = clamp((de + sl * ACE.cs) / car.s.maxSteer, -1, 1); car.in.throttle *= clamp(1 - (as - ACE.s0) * ACE.st, ACE.tmin, 1); }
    var need = v * v * Math.abs(2 * b[0] / d2), have = car.s.grip * car.tyreK() * car.w.mu * (car.w.water ? .76 : 1) * G * ACE.ug;
    if (need > have) { var x = clamp((need / have - 1) * ACE.uk, 0, 1); car.in.throttle *= 1 - x; car.in.brake = Math.max(car.in.brake, x * ACE.ub); }
  }
  if (icy) { var use = Math.min(1, v * v * Math.abs(lc[o.i]) / (mu * G)); car.in.throttle *= Math.max(0.15, Math.sqrt(1 - use * use)) * clamp(1.25 - Math.abs(beta) * 7, 0.05, 1); } return o; // 抓地力分給過彎後，剩下的才拿來加速
};

/* 哪些地圖給哪種玩法用 */
var isArena = function (k) { return !!(TRACKS[k] && TRACKS[k].arena); }, CIRCUITS = Object.keys(TRACKS).filter(function (k) { return !TRACKS[k].hwy && !TRACKS[k].arena; }), ARENAS = Object.keys(TRACKS).filter(function (k) { return isArena(k) && !TRACKS[k].school; });

/* ── 地形變化：斷軌、雙層岔路、捷徑、起伏路。道具賽每張地圖的組合不同；一般賽道只有一條小捷徑（藏東西用）
   side 捷徑：沿著彎道內側走的小路，中間用石堆和主路隔開 { a, b 起訖公尺, sd 哪一側, m 石堆離中心線, c 小路中心, o 外緣 }
   gaps 斷軌：整條路斷掉，要飛過去 { a, b }；decks 高架：半邊路面升高 { a, b, up 上坡長, H 高度, e 內緣離中心線 } */
var FEAT = {
  sch: {},
  gey: { side: 2, gap: 1, hump: 1, mat: ['wood', 3] }, bay: { side: 2, gap: 2, deck: 1, mat: ['wood', 3] }, rok: { side: 2, gap: 2, deck: 1, hump: 1, mat: ['sand', 3] }, sno: { side: 2, gap: 2, hump: 1, mat: ['snow', 4] },
  lav: { side: 2, gap: 3, deck: 1, mat: ['grate', 2] }, neo: { side: 2, gap: 2, deck: 2, mat: ['grate', 3] }, drm: { side: 2, gap: 2, deck: 1, mat: ['wood', 4] }, sto: { side: 2, gap: 3, deck: 1, hump: 1, mat: ['grate', 2] }
};
TP.feats = function () {
  var s = this, n = this.n, ds = this.ds, L = this.length, F = this.def.arena ? FEAT[this.id] || {} : this.def.hwy ? {} : { side: 1 }, i, k, occ = this.occ = []; this.side = []; this.gaps = []; this.decks = []; this.mats = []; this.F = F;
  this.exP = new Float32Array(n); this.exN = new Float32Array(n); (this.pit.side > 0 ? this.exP : this.exN).set(this.ext);
  var I = function (m) { return ((Math.round(m / ds) % n) + n) % n; }, free = function (a, b, m) { return a > (s.def.arena ? 92 : 30) && b < L - 60 && occ.every(function (o) { return b + m < o.a || a - m > o.b; }); }, bend = function (a, b) { var m = 0; for (var q = a; q <= b; q += 3) m = Math.max(m, Math.abs(s.c[I(q)])); return m; };
  // 分岔路：一條路分成左右兩條各自的路，隔著一座島，過一段再合起來
  this.forks = []; this.SP = new Float32Array(n); this.SN = new Float32Array(n); this.YP = new Float32Array(n); this.YN = new Float32Array(n); this.FZ = null;
  (this.def.fork || []).forEach(function (q) {
    var dm = Math.max(q[1], q[2]), ra = Math.max(74, Math.sqrt(dm * 4.93 / ((q[6] || 0) > 300 ? .0088 : .0145))), rh = Math.max(92, 15 * Math.max(Math.abs(q[3]), Math.abs(q[4]))), ln0 = q[6] || 200, best = null, bv = 1e9, o = {}, E = function (u) { u = clamp(u, 0, 1); return (1 - Math.cos(u * Math.PI)) / 2; };
    for (var a = 96; a < L - 300; a += 8) [ln0, ln0 - 40, ln0 - 80].forEach(function (len) {
      var b = a + len; if (!free(a - 30, b + 26, 0)) return; var mx = 0, g; for (g = a; g <= b; g += 8) { var k = I(g), e = E((g - a) / ra) * E((b - g) / ra), h = 6, e1 = E((g + h - a) / ra) * E((b - g - h) / ra), e0 = E((g - h - a) / ra) * E((b - g + h) / ra), dd = (e1 - 2 * e + e0) / h / h, c = s.c[k];
        [[q[1], 1], [-q[2], -1]].forEach(function (w) { var D = w[0] * e + w[1] * s.hw / 2; mx = Math.max(mx, Math.abs(c / Math.max(.2, 1 - c * D) + w[0] * dd)); if (1 - c * (w[0] * e + w[1] * (s.wallD + 10)) < .3) mx = 9; }); if (mx > .03 || s.def.theme === 'coast' && s.x[k] - (s.lx[k] < 0 ? q[1] : q[2]) * e < -14) { mx = 9; return; }
        [q[1] * e + s.wallD + 13, -q[2] * e - s.wallD - 13].forEach(function (D) { s.locate(s.x[k] + s.lx[k] * D, s.z[k] + s.lz[k] * D, o); if (Math.abs(o.i - k) * ds > 34) mx = 9; }); }
      var v = mx * 34 + Math.abs(a / L - q[0]) * 3 - len * .0015; if (mx < .03 && v < bv) { bv = v; best = [a, b]; }
    });
    if (!best) return; var f = { a: best[0], b: best[1], L: q[1], R: q[2], hL: q[3], hR: q[4], tun: q[5] || 0, i0: I(best[0]), i1: I(best[1]) }, N = f.i1 - f.i0, k, t; if (!s.FZ) s.FZ = new Uint8Array(n);
    for (k = 0; k <= N; k++) { t = k * ds; var e = E(t / ra) * E((f.b - f.a - t) / ra), hh = E(t / rh) * E((f.b - f.a - t) / rh), j = f.i0 + k; s.SP[j] = f.L * e; s.SN[j] = f.R * e; s.YP[j] = f.hL * hh; s.YN[j] = f.hR * hh; if (!f.n0 && f.L * e + f.R * e > 2) f.n0 = j * ds; if (f.L * e + f.R * e > 2) f.n1 = j * ds; }
    for (k = -Math.round(120 / ds); k <= N + Math.round(46 / ds); k++) s.FZ[(f.i0 + k + n) % n] = s.forks.length + 1; s.forks.push(f); occ.push({ a: f.a - 12, b: f.b + 12, f: 1 });
  });
  // 捷徑：挑轉角大、內側放得下的彎
  var m0 = Math.max(this.hw + 2, Math.min(this.wallD - 1.6, this.hw + 2.8)), out = m0 + 8.8, C = [], o = {}; for (var a = 40; a < L - 130; a += 9) [84, 104, 126].forEach(function (len) {
    if (!free(a, a + len, 0)) return; var g = 0, q, b = a + len; for (q = a; q < b; q += ds) g += s.c[I(q)] * ds; var sd = g > 0 ? 1 : -1; if (Math.abs(g) < .55) return; if (!s.def.arena) for (q = a - 20; q < b + 20; q += 6) { var r = s.rel(I(q)); if (r > s.pit.i0 - 14 && r < s.pit.i3 + 14) return; }
    for (q = a; q <= b; q += 5) { k = I(q); if (s.c[k] * sd * (out + 5) > .82) return; var d = sd * (out + 5); s.locate(s.x[k] + s.lx[k] * d, s.z[k] + s.lz[k] * d, o); if (Math.abs(o.i - k) * ds > 22) return; if (s.def.theme === 'coast' && s.x[k] + s.lx[k] * d < 6) return; } C.push({ a: a, b: b, sd: sd, m: m0, c: m0 + 4.7, o: out, g: Math.abs(g) - len * .004 });
  });
  C.sort(function (p, q) { return q.g - p.g; }); C.forEach(function (c) { if (s.side.length >= (F.side || 0) || !free(c.a, c.b, 30)) return; s.side.push(c); occ.push({ a: c.a - 4, b: c.b + 4 }); var E = c.sd > 0 ? s.exP : s.exN; for (var q = c.a; q <= c.b; q += ds) { k = I(q); E[k] = Math.max(E[k], Math.max(0, c.o - s.wallD) * smooth(c.a, c.a + 18, q) * smooth(c.b, c.b - 18, q)); } });
  this.side.forEach(function (c) { c.i0 = I(c.a); c.i1 = I(c.b); });
  var pick = function (N, len, pre, post, cm, put, up) { for (var t = 0; t < N; t++) { var best = null, bv = 1e9; for (var a = 92; a < L - 60 - len; a += 5) { if (!free(a - pre, a + len + post, 6)) continue; var c = bend(a - pre, a + len + post); if (c > cm) continue; var v = c * 60 + Math.abs(a / L - (t + .5) / N) * (N > 1 ? 1.6 : .3) + (up ? Math.max(0, s.y[I(a + len)] - s.y[I(a)]) * .5 : 0); if (v < bv) { bv = v; best = a; } } if (best === null) return; put(best); } };
  // 斷軌：起跳端翹起來，落地端先低一點再接回原來的高度
  pick(F.gap || 0, 12, 34, 34, .0125, function (a) { var ia = Math.round(a / ds), ib = Math.round((a + 12) / ds), N = Math.round(14 / ds), g = { a: ia * ds, b: ib * ds, ia: ia, ib: ib }, q; for (q = -N; q <= 0; q++) s.y[ia + q] += 1.15 * Math.pow((q + N) / N, 2); s.y[ia + 1] += 1.2; g.y = s.y[ib]; for (q = 0; q < 5; q++) s.y[ib + q] -= .8 * (1 - q / 5); s.gaps.push(g); occ.push({ a: g.a - 26, b: g.b + 26 }); }, true);
  pick(F.deck || 0, 58, 6, 26, .0135, function (a) { var c = 0; for (var q = a; q < a + 58; q += 4) c += s.c[I(q)]; s.decks.push({ a: a, b: a + 58, up: 25, H: 3, e: .9, sd: c > 0 ? -1 : 1 }); occ.push({ a: a - 4, b: a + 80 }); });
  // 起伏：連續三個大緩坡，速度夠快會輕輕離地
  pick(F.hump || 0, 150, 0, 0, .05, function (a) { for (var q = a; q < a + 150; q += ds) s.y[I(q)] += .95 * (1 - Math.cos((q - a) / 50 * 6.2832)) * .9; s.humps = { a: a, b: a + 150 }; });
  if (F.mat) for (i = 0; i < F.mat[1]; i++) { var at = L * ((i + .62) / F.mat[1] % 1), ln = 46, ok = function () { return !s.forkAt(at, 6) && !s.forkAt(at + ln, 6) && s.gaps.every(function (g) { return at > g.b + 8 || at + ln < g.a - 18; }) && at + ln < L - 20; }; for (k = 0; k < 40 && !ok(); k++) at = (at + 12) % L; if (ok()) this.mats.push({ a: at, b: at + ln, k: F.mat[0] }); }
};
TP.sideAt = function (i, d) { for (var k = 0; k < this.side.length; k++) { var q = this.side[k]; if (i >= q.i0 && i <= q.i1 && d * q.sd > 0) return q; } return null; };
TP.inGap = function (s, m) { for (var k = 0; k < this.gaps.length; k++) { var g = this.gaps[k]; if (s > g.a - m && s < g.b + m) return g; } return null; };
TP.taken = function (a, b, ok) { return this.occ.some(function (o) { return !(ok && o.f) && b > o.a && a < o.b; }); };
TP.deckS = function (D, s) { return s < D.a || s > D.b ? 0 : D.H * smooth(0, D.up, s - D.a); };
TP.deckNear = function (o) { var s = (o.i + o.t) * this.ds; for (var k = 0; k < this.decks.length; k++) { var D = this.decks[k]; if (s > D.a && s < D.b && o.d * D.sd > D.e - 3.2 && o.d * D.sd < D.e + 2.2) return D; } return null; };
TP.deckO = function (o) { var s = (o.i + o.t) * this.ds; for (var k = 0; k < this.decks.length; k++) { var D = this.decks[k], u = o.d * D.sd - D.e; if (s < D.a || s > D.b || u <= 0) continue; var t = clamp((s - D.a) / D.up, 0, 1), e = Math.min(1, u / .5); return { h: D.H * t * t * (3 - 2 * t) * e, k: D.H * 6 * t * (1 - t) / D.up * e }; } return null; };
TP.deckH = function (s, d) { if (!this.decks.length) return 0; s = (s % this.length + this.length) % this.length; for (var k = 0; k < this.decks.length; k++) { var D = this.decks[k]; if (s >= D.a && s <= D.b && d * D.sd > D.e) return this.deckS(D, s); } return 0; };
