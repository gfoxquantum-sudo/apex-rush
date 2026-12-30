/* 第一堂課：一開始就能玩的教學。一次教一件事，做到了才換下一件；太久沒過關就自動放行，不會卡住。
   只有規則：看車子的位置、速度和道具狀態，回報要顯示什麼。畫面由 game.js 接。
   say(事件, 內容)：step 換下一步、ok 過關、gate 過門、miss 沒過、stop 停好、far 停太遠、end 全部完成 */
var LESSON = [
  { id: 'gas', key: 'gas', t: 'Hold the throttle', s: 'The car shifts gears by itself', max: 25 },
  { id: 'gate', key: 'str', t: 'Steer through the three gates', s: 'Short, gentle taps. The car follows', max: 60 },
  { id: 'stop', key: 'brk', t: 'Brake and stop in the yellow box', s: 'Brakes work best in a straight line', max: 50 },
  { id: 'drift', key: 'dft', t: 'In a corner, steer and hold drift, then let go', s: 'Wait for the sparks to change colour. That is your boost', max: 75 },
  { id: 'box', key: '', t: 'Drive into a floating crystal', s: 'There is an item inside', max: 60 },
  { id: 'use', key: 'use', t: 'Use the item', s: 'Every item does something different', max: 20 },
  { id: 'race', key: '', t: 'Beat your coach to the finish', s: 'Everything you just learned. Go!', max: 90 }
];
function Lesson(T, me, coach, say) { this.T = T; this.me = me; this.co = coach; this.say = say; this.i = -1; this.t = 0; this.wait = 1.2; this.gates = []; this.box = null; this.tries = 0; this.mini = 0; this.used = 0; this.fin = 0; this.over = false; this.win = false; }
Lesson.GW = 2.5; Lesson.BL = 15;
Lesson.prototype = {
  get cur() { return LESSON[this.i]; }, get part() { return Math.max(0, this.i) / LESSON.length; },
  gap: function (a, b) { var L = this.T.length, g = b - a; return g > L / 2 ? g - L : g < -L / 2 ? g + L : g; },
  /* 找一段直的路：從 s 往前，長 len 公尺，彎度最小 */
  flat: function (s, len) { var T = this.T, best = s, bc = 1e9; for (var a = 0; a < 420; a += 12) { var m = a / 60000; for (var k = 0; k < len; k += 6) m = Math.max(m, Math.abs(T.c[Math.floor((s + a + k) / T.ds) % T.n]) + a / 60000); if (m < bc) { bc = m; best = s + a; } } return best % T.length; },
  layGates: function () { var s = this.flat(this.me.s + 95, 130), H = [3, -3, 2], self = this; this.gates = H.map(function (d, i) { return { s: (s + i * 55) % self.T.length, d: d, ok: 0 }; }); this.say('lay', this.gates); },
  layBox: function () { this.box = { s: this.flat(this.me.s + 105, 60), L: Lesson.BL }; this.say('lay', this.box); },
  next: function () {
    this.i++; this.t = 0; this.wait = 0; this.tries = 0; var c = this.cur; if (!c) { this.over = true; return; }
    if (c.id === 'gate') this.layGates(); if (c.id === 'stop') this.layBox(); if (c.id === 'race') { this.fin = (this.me.s + 650) % this.T.length; this.far = 650; this.p0 = this.me.s; this.c0 = 0; this.say('race', this.fin); } this.say('step', c);
  },
  ok: function () { this.say('ok', this.cur); this.wait = 1.1; this.box = null; },
  event: function (e) { if (e === 'mini') this.mini++; if (e === 'use') this.used++; },
  step: function (dt) {
    if (this.over) return; if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); return; } if (this.i < 0) return this.next(); this.t += dt; var m = this.me, c = this.cur, s = this, v = m.car.speed(), K = m.K || {};
    if (c.id === 'gas') { if (v > 15) return this.ok(); }
    else if (c.id === 'gate') {
      var left = 0; this.gates.forEach(function (g, i) { if (g.ok) return; var q = s.gap(g.s, m.s); if (q > -1 && q < 9) { g.ok = Math.abs(m.d - g.d) < Lesson.GW ? 1 : 2; s.say(g.ok === 1 ? 'gate' : 'miss', i); } else if (q > 9 && q < 200) g.ok = 2; if (!g.ok) left++; });
      if (!left) { var n = this.gates.filter(function (g) { return g.ok === 1; }).length; if (n >= 2 || ++this.tries > 2) return this.ok(); this.say('again', n); this.layGates(); }
    } else if (c.id === 'stop') { var q = this.gap(this.box.s, m.s); if (v < 1.2 && q > -1.5 && q < this.box.L + 1.5) { this.say('stop'); return this.ok(); } if (q > this.box.L + 10 && q < 300) { if (++this.tries > 2) return this.ok(); this.say('far'); this.layBox(); } }
    else if (c.id === 'drift') { if (this.mini0 === undefined) this.mini0 = this.mini; if (this.mini > this.mini0) return this.ok(); }
    else if (c.id === 'box') { if (K.it && !(K.roll > 0)) return this.ok(); }
    else if (c.id === 'use') { if (this.u0 === undefined) this.u0 = this.used; if (this.used > this.u0) return this.ok(); }
    else if (c.id === 'race') { var a = this.gap(m.s, this.fin); if (a < 0 && a > -200 && this.t > 3) { this.win = this.gap(this.co.s, this.fin) > 0; this.over = true; this.say('end', this.win); return; } }
    if (this.t > c.max) { if (c.id === 'race') { this.over = true; this.say('end', false); } else this.ok(); }
  },
  /* 教練車的速限（公尺／秒）：上課時在前面不遠處帶路，最後一段才認真跑，但會留一點機會 */
  cap: function () { var g = this.gap(this.me.s, this.co.s), v = Math.max(8, this.me.car.speed()); if (this.cur && this.cur.id === 'race') { /* 一開始領先，越接近終點越給機會；一直沒全力跑的話還是會輸 */ var u = clamp(1 - this.gap(this.me.s, this.fin) / (this.far || 650), 0, 1); return Math.max(17, v + clamp((22 - 40 * u - g) * .3, -7, 4)); } return clamp(v + (45 - g) * .35, 0, 48); }
};
