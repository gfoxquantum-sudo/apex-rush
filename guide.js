/* 新手課：第一次玩的人從上車、過彎、道具，到選車、比賽、進站、改裝的完整旅程。五章，只會自動出現一次。
   原則：先玩再說明；一次只教一件事，做到了才換下一件；字很少；卡住一陣子才給提示；太久沒過就放行，永遠不會卡死；隨時可以跳過。
   這個檔案只有規則：看車子的狀態決定現在教什麼、回報要顯示什麼。畫面在 game.js，可以單獨測試（test-guide.js）。
   say(事件, 內容)：
     step 換下一步　ok 做到了　pass 時間到先放行　hint 卡住了給提示　text 同一步換一句話
     lay 擺門或停車格　gate／miss 過門　stop 停好　far 停太遠　again 再來一次　duel 衝刺開始　auto 幫忙叫進站　end 這一章結束 */
var GUIDE = {
  CH: [{ id: 'drive', t: 'Behind the wheel' }, { id: 'items', t: 'Drift and items' }, { id: 'car', t: 'Your first car' }, { id: 'race', t: 'Your first race' }, { id: 'home', t: 'Garage and modes' }],
  /* 五章以外的一課：接上手機之後，從「手機方向盤」畫面隨時能玩。規則沿用前兩章，說明都在教手機上的按鈕 */
  PAD: { id: 'phone', t: 'Phone wheel' }, PI: 5,
  /* key：要亮出來的按鍵　max：幾秒後放行　hw：幾秒沒進展就給提示　rest：做到之後停多久再換　quiet：只是看一下，不用慶祝 */
  S: {
    drive: [
      { id: 'gas', key: 'gas', t: 'Hold the throttle', s: 'The car shifts gears by itself', h: 'Keep it pressed, do not let go yet', max: 25, hw: 5 },
      { id: 'gate', key: 'str', t: 'Drive through the gates', s: 'Short, gentle taps', h: 'Look at the next gate, not at your bonnet', max: 60, hw: 14 },
      { id: 'stop', key: 'brk', t: 'Stop in the yellow box', s: 'Brake early, wheels straight', h: 'Roll into the box, then hold the brake', max: 50, hw: 14 },
      { id: 'back', key: 'brk', t: 'Now drive backwards', s: 'Stopped? Keep holding the brake', h: 'Let go once, then hold the brake again', max: 18, hw: 6 },
      { id: 'cam', key: 'cam', t: 'Try another view', s: 'Press again for more, keep the one you like', max: 14, hw: 7, rest: 2.6 },
      { id: 'line', key: '', t: 'Follow the line through the corner', s: 'Green: go. Red: brake', h: 'Slow down before the corner, not in it', max: 60, hw: 16 },
      { id: 'rst', key: 'rst', t: 'Stuck? Jump back on track', s: 'Try it once, it always works', max: 14, hw: 7 }
    ],
    items: [
      { id: 'dft', key: 'dft', t: 'Drift through a corner', s: 'Steer and hold drift together', h: 'Steer first, then hold drift until it sparks', max: 75, hw: 12 },
      { id: 'coin', key: '', t: 'Grab three coins', s: 'Each coin raises your top speed', max: 45, hw: 30 },
      { id: 'box', key: '', t: 'Drive into a crystal', s: 'There is an item inside', max: 45, hw: 25 },
      { id: 'use', key: 'use', t: 'Send it after your coach', s: 'The drone chases the car ahead', max: 20, hw: 5 },
      { id: 'duel', key: '', t: 'Beat your coach to the finish', s: 'Use everything you just learned', max: 90, hw: 999 }
    ],
    race: [
      { id: 'chg', key: 'gas', t: 'Charge up before the start', s: 'Tap the throttle, stay in the green', max: 30, hw: 99 },
      { id: 'tow', key: '', t: 'Tuck in right behind a car', s: 'Less air, more speed. Pull out to pass', max: 26, hw: 99 },
      { id: 'wear', key: '', t: 'Fuel and tyres run down', s: 'This panel shows how much is left', max: 9, hw: 99, quiet: 1 },
      { id: 'pit', key: 'pit', t: 'Call your pit crew', s: 'One press. The car drives itself in', max: 999, hw: 6 },
      { id: 'crew', key: '', t: 'Hands off, the car drives itself', s: 'It knows the way to your crew', max: 999, hw: 99 },
      { id: 'last', key: '', t: 'Last lap. Go for the line!', s: '', max: 999, hw: 999, quiet: 1 }
    ],
    phone: [
      { id: 'gas', key: 'gas', t: 'Hold the throttle', s: 'Right thumb: hold the gas', h: 'Keep it pressed, do not let go yet', max: 25, hw: 5 },
      { id: 'gate', key: 'str', t: 'Drive through the gates', s: 'Turn the phone like a steering wheel', h: 'Small turns are enough. Look at the next gate', max: 60, hw: 14 },
      { id: 'stop', key: 'brk', t: 'Stop in the yellow box', s: 'Left thumb: hold the brake', h: 'Roll into the box, then hold the brake', max: 50, hw: 14 },
      { id: 'dft', key: 'dft', t: 'Drift through a corner', s: 'Tilt and hold the Drift button', h: 'Steer first, then hold drift until it sparks', max: 60, hw: 12 },
      { id: 'cam', key: 'cam', t: 'Try another view', s: 'Tap Camera on your phone', max: 16, hw: 7, rest: 2.6 },
      { id: 'rst', key: 'rst', t: 'Stuck? Jump back on track', s: 'On your phone: More, then Reset', max: 18, hw: 7 }
    ]
  },
  /* 同一步裡換的句子：[標題, 說明] */
  X: { dft: [null, ['Now let go!', 'The sparks turn into a boost']], crew: [null, ['Your crew is on it', 'Fuel first, then fresh tyres'], ['Get ready, full throttle!', 'You take over at the end of the pit lane']] },
  /* 第一場比賽：疾風環道兩圈、三個對手，油和胎調成一定要進站一次 */
  RACE: { track: 'oval', wx: 'dry', tod: 'day', laps: 2, rivals: 3, level: 0, tyre: 'med', mix: 'mix', foe: 'match', use: 'two' },
  GW: 2.5, BL: 15, FAR: 650,
  /* 每一步的小圖（24×24 線條）。.dn 往下壓、.lr 左右擺、.up 往上飄、.sp 轉圈、.pl 一亮一暗 */
  I: {
    gas: '<path d="M5 21h14"/><path class="dn" d="M9 3h6v12H9zM9 7h6M9 11h6"/>',
    gate: '<path d="M5 21V10.500a7 7 0 0 1 14 0V21"/><path class="up" d="M12 20v-7M8.800 15.500l3.200-3.200 3.200 3.200"/>',
    stop: '<path stroke-dasharray="4 2.700" d="M5 9h14v12H5z"/><path class="dn" d="M12 2.500V14M8.800 11l3.200 3.200 3.200-3.200"/>',
    back: '<path d="M6 21h12"/><path class="dn" d="M12 3v13M7 11.500l5 5 5-5"/>',
    cam: '<path d="M3 8a2 2 0 0 1 2-2h3l1.500-2h5L16 6h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle class="pl" cx="12" cy="12.500" r="3.600"/>',
    line: '<path stroke="#5fe39a" d="M4.500 21c0-3.500 1-5.500 3-7"/><path stroke="#ff6a55" d="M9.500 12.700c2-1.200 4.200-1.700 6-3.200"/><path class="up" stroke="#5fe39a" d="M17.200 7.800C18.800 6 19.500 4.800 19.500 3"/>',
    rst: '<path class="sp" d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500M4.500 3.500v4.500H9"/>',
    dft: '<path d="M4 16c6 1.500 11-1.500 13.500-8M12.800 8.700 17.500 7l1.700 4.700"/><path class="pl" d="M4.500 20.500 6 19M8.500 21.500l.9-1.800M12.500 20.500l.3-1.700"/>',
    coin: '<g class="up"><circle cx="12" cy="12" r="8"/><path d="M12 8v8"/></g>',
    box: '<g class="up"><path d="M12 2.500 19 9l-7 12.500L5 9zM5 9h14M12 2.500 9.300 9 12 21.500 14.700 9z"/></g>',
    use: '<circle cx="12" cy="12" r="6.500"/><path class="pl" d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    duel: '<path d="M6 21.500V4"/><path class="up" d="M6 4h12.500L15 8l3.500 4H6"/>',
    chg: '<path d="M4 17a8 8 0 0 1 16 0"/><path class="lr" d="M12 17l3.500-5.500"/>',
    tow: '<path class="pl" d="M3 8h9M3 12h6M3 16h9"/><path d="M15 6.500 20.500 12 15 17.500"/>',
    wear: '<path class="dn" d="M12 3c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z"/>',
    pit: '<path class="lr" d="M14.500 6.200a4 4 0 0 1 5.200-1.600l-2.600 2.600.5 2 2 .5 2.600-2.600a4 4 0 0 1-5.400 4.600L8.600 19.900a2 2 0 0 1-2.900 0l-.6-.6a2 2 0 0 1 0-2.900l8.200-8.200a4 4 0 0 1 1.200-2z"/>',
    ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>'
  }
};
GUIDE.I.crew = GUIDE.I.pit; GUIDE.I.last = GUIDE.I.duel;

function Guide(ch, T, R, say) {
  this.ch = ch; this.C = (GUIDE.CH[ch] || GUIDE.PAD).id; this.L = GUIDE.S[this.C]; this.T = T; this.R = R; this.me = R[0]; this.co = R[1]; this.say = say;
  this.i = -1; this.t = this.p = this.top = this.idle = 0; this.wait = this.C === 'race' ? 1.9 : 2.2; /* 先讓章節標題演完 */ this.m = {}; this.told = this.over = this.win = false; this.mini = this.used = this.hits = this.tries = this.redo = 0; this.gates = []; this.box = null; this.n = { ok: 0, pass: 0 };
}
/* 每一步怎麼算做到：回傳 0～1 的進度，1 = 做到了，-1 = 不用教了直接下一步 */
var GSTEP = {
  gas: function (g, q) { return q.v / 15; },
  gate: function (g, q) {
    var left = 0, hit = 0; g.gates.forEach(function (x, i) {
      if (!x.ok) { var d = g.gap(x.s, g.me.s); if (d > -1 && d < 9) { x.ok = Math.abs(g.me.d - x.d) < GUIDE.GW ? 1 : 2; g.say(x.ok === 1 ? 'gate' : 'miss', i); } else if (d >= 9 && d < 200) x.ok = 2; if (!x.ok) left++; } if (x.ok === 1) hit++; });
    if (left) return Math.min(.97, hit / g.gates.length); if (hit > 1 || ++g.tries > 2) return 1; g.say('again', hit); g.layGates(); return 0;
  },
  stop: function (g, q) {
    var d = g.gap(g.box.s, g.me.s), L = g.box.L, inn = d > -1.5 && d < L + 1.5; if (inn && q.v < 1.2) { g.say('stop'); return 1; }
    if (d > L + 10 && d < 300) { if (++g.tries > 2) return -1; g.say('far'); g.layBox(); return 0; } return inn ? clamp(1 - q.v / 14, .1, .95) : 0;
  },
  back: function (g, q, dt) { g.m.b = (g.m.b || 0) + Math.max(0, -q.vf) * dt; return g.m.b / 6; },
  cam: function (g, q) { if (g.m.c === undefined) g.m.c = q.cam; return q.cam !== g.m.c ? 1 : 0; },
  line: function (g) { if (!g.m.e) { g.m.s = g.me.s; g.m.e = g.corner(g.me.s); g.m.x = 0; } var L = g.T.length, far = ((g.m.e - g.m.s) % L + L) % L; g.m.x = Math.max(g.m.x, g.gap(g.m.s, g.me.s)); return g.m.x / far; },
  rst: function (g, q) { if (g.m.r === undefined) g.m.r = q.rst; return q.rst > g.m.r ? 1 : 0; },
  dft: function (g) { var K = g.me.K; if (g.m.n === undefined) g.m.n = g.mini; if (g.mini > g.m.n) return 1; g.text(K.dr && K.lv > 0 ? 1 : 0); return K.dr ? clamp(K.ch / DRIFT.T[0], 0, .95) : 0; },
  coin: function (g) { var K = g.me.K; if (g.m.c === undefined) g.m.c = K.got; return (K.got - g.m.c) / 3; },
  box: function (g) { var K = g.me.K; return K.roll > 0 ? .6 : K.it ? 1 : 0; },
  /* 發射之後等它飛過去打中，才算完成 */
  use: function (g, q, dt) { if (g.m.u === undefined) { g.m.u = g.used; g.m.h = g.hits; g.m.w = 0; } if (g.used === g.m.u) return g.me.K.it || g.me.K.roll > 0 ? 0 : -1; g.m.w += dt; return g.hits > g.m.h && g.m.w > .5 || g.m.w > 3.4 ? 1 : .6; },
  duel: function (g) { var a = g.gap(g.me.s, g.fin); if (a < 0 && a > -200 && g.t > 3) { g.win = g.gap(g.co.s, g.fin) > 0; return 1; } return clamp(1 - a / GUIDE.FAR, 0, .99); },
  chg: function (g, q) { if (q.hold) { g.m.c = Math.max(g.m.c || 0, q.charge); g.m.l = q.charge; return clamp(q.charge, 0, .99); } return g.m.l >= .8 ? 1 : -1; },
  tow: function (g, q, dt) { g.m.d = (g.m.d || 0) + (q.draft > .3 ? dt : 0); return q.st || q.want ? -1 : g.m.d / 1.2; },
  wear: function (g, q) { return q.st || q.want ? -1 : g.t / 5.5; },
  /* 快到入口還沒按，車隊就自己叫你進來：每個人都學得到進站 */
  pit: function (g, q) { if (q.st || q.want) return 1; if (q.last || q.fin) return -1; if (q.ent < 480 && g.t > .5) { if (!g.m.a) { g.m.a = 1; g.say('auto'); } } else g.m.a = 0; return 0; },
  crew: function (g, q) {
    if (g.m.n === undefined) g.m.n = q.pn; var k = q.st === 'stop' ? 1 : q.st === 'out' ? 2 : 0; if (!q.st && q.pn > g.m.n) return 1; if (!q.st && !q.want) { if (!q.last && !q.fin) g.redo = 2; return -1; } g.text(k);
    return k === 1 ? .35 + .5 * clamp(q.pt / Math.max(q.need, .1), 0, 1) : k === 2 ? .92 : .1;
  },
  last: function (g, q) { return q.fin ? 1 : clamp(1 - q.left / g.T.length, 0, .99); }
};
Guide.prototype = {
  get cur() { return this.L[this.i]; }, get part() { return Math.max(0, this.i) / this.L.length; },
  gap: function (a, b) { var L = this.T.length, g = b - a; return g > L / 2 ? g - L : g < -L / 2 ? g + L : g; },
  /* 找一段直的路：從 s 往前，長 len 公尺，彎度最小 */
  flat: function (s, len) { var T = this.T, best = s, bc = 1e9; for (var a = 0; a < 420; a += 12) { var m = a / 60000; for (var k = 0; k < len; k += 6) m = Math.max(m, Math.abs(T.c[Math.floor((s + a + k) / T.ds) % T.n]) + a / 60000); if (m < bc) { bc = m; best = s + a; } } return best % T.length; },
  /* 下一段彎道的出口：連在一起的彎算同一段 */
  corner: function (s) { var T = this.T, L = T.length, A = T.turns().map(function (t) { return { d: ((t.a * T.ds - s) % L + L) % L, n: (t.b - t.a) * T.ds }; }).filter(function (t) { return t.d > 40; }).sort(function (x, y) { return x.d - y.d; }), e = A[0] ? A[0].d + A[0].n : 400; for (var i = 1; i < A.length && A[i].d - e < 60 && e < 560; i++) e = A[i].d + A[i].n; return (s + Math.min(e, 900)) % L; },
  layGates: function () { var s = this.flat(this.me.s + 95, 130), self = this; this.gates = [3, -3, 2].map(function (d, i) { return { s: (s + i * 55) % self.T.length, d: d, ok: 0 }; }); this.say('lay', this.gates); },
  layBox: function () { this.box = { s: this.flat(this.me.s + 105, 60), L: GUIDE.BL }; this.say('lay', this.box); },
  text: function (k) { if ((this.m.k || 0) !== k) { this.m.k = k; this.say('text', k); } },
  next: function () {
    this.i++; if (this.redo) { this.i = Math.max(0, this.i - this.redo); this.redo = 0; } this.t = this.p = this.top = this.idle = this.wait = this.tries = 0; this.told = this.nag = false; this.still = 0; this.m = {}; var c = this.cur; if (!c) { this.over = true; return; }
    if (c.id === 'gate') this.layGates(); if (c.id === 'stop') this.layBox(); if (c.id === 'duel') { this.fin = (this.me.s + GUIDE.FAR) % this.T.length; this.say('duel', this.fin); } this.say('step', c);
  },
  /* ok：玩家自己做到的；不是的話就安靜地換下一步 */
  end: function (ok) {
    var c = this.cur; this.p = 1; this.n[ok ? 'ok' : 'pass']++; this.box = null; if (this.i === this.L.length - 1) { this.over = true; this.say('end', this.win); return; }
    this.say(ok && !c.quiet ? 'ok' : 'pass', c); this.wait = ok && !c.quiet ? c.rest || 1 : .35;
  },
  event: function (e) { if (e === 'mini') this.mini++; else if (e === 'use') this.used++; else if (e === 'hit') this.hits++; },
  step: function (dt, q) {
    if (this.over) return; if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); return; } if (this.i < 0) return this.next();
    var c = this.cur, p, K = this.me.K; if (this.C === 'items' && K && K.roll > 0 && c.id !== 'duel') K.next = 'drone'; /* 這一課的水晶一定開出無人機：最看得懂的道具 */
    this.t += dt; p = GSTEP[c.id](this, q, dt); if (this.over || this.cur !== c) return; if (p < 0) return this.end(false); if (p > this.top + .03) { this.top = p; this.idle = 0; } else this.idle += dt; this.p = clamp(p, 0, 1);
    if (p >= 1) return this.end(true); if (this.t > c.max) return this.end(false); if (!this.told && this.idle > c.hw) { this.told = true; this.say('hint', c); }
    /* 停在原地超過五秒：先提醒踩油門，動起來之後換回原本的說明 */
    var still = q.v < 1 && !q.st && !q.hold && !/^(gas|stop|back|cam|chg|rst)$/.test(c.id); this.still = still ? (this.still || 0) + dt : q.v > 3 ? 0 : this.still || 0; if (this.still > 5 !== !!this.nag) { this.nag = !this.nag; this.say('still', this.nag); }
  },
  /* 電腦車的速限（公尺／秒），0 = 不限。上課時教練在前面不遠處帶路；衝刺和第一場比賽會咬著你跑，但越接近終點越給機會。一直不踩油門的話還是會輸 */
  cap: function (r) {
    var m = this.me, v = Math.max(8, m.car.speed()), g, u;
    if (this.C !== 'race') { g = this.gap(m.s, r.s); if (this.cur && this.cur.id === 'duel') { u = clamp(1 - this.gap(m.s, this.fin) / GUIDE.FAR, 0, 1); return Math.max(17, v + clamp((22 - 40 * u - g) * .3, -7, 4)); } return Math.max(.01, clamp(v + (45 - g) * .35, 0, 48)); }
    if (m.pit && m.pit.st || r.pit && r.pit.st) return 0; var ds = this.T.ds, left = (GUIDE.RACE.laps * this.T.n - m.prog) * ds; g = (r.prog - m.prog) * ds; u = left < 1300 ? -30 + 75 * Math.max(0, left) / 1300 : 45;
    return g > u ? Math.max(20, v + clamp((u - g) * .22, -8, 3)) : g > u - 25 && left < 900 ? Math.max(20, v - 1) : 0;
  }
};
