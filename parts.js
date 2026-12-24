/* 改裝零件。每個零件都直接改 physics.js 用的真實參數（扭力曲線、彈簧、抓地、下壓力、車重…），
   加速與極速是拿改好的參數重新模擬出來的，不是寫死的加成。 */
var PARTS = [
  { k: 'eng', n: 'Engine', ev: 'Motor and inverter', d: 'Raises the whole torque curve', L: ['Stock', 'Street tune', 'Sport cams', 'Race engine'], E: ['Stock', 'Street tune', 'Sport inverter', 'Race motor'], P: [0, 6000, 16000, 38000] },
  { k: 'tur', n: 'Turbo', no: 'ev', d: 'Big turbos need revs before they pull', L: ['Stock', 'Small turbo', 'Twin turbo', 'Big turbo'], P: [0, 9000, 21000, 34000] },
  { k: 'gbx', n: 'Gearbox', d: 'Shorter power gap on every shift', L: ['Stock', 'Quick-shift kit', 'Dog-ring gears', 'Sequential'], P: [0, 4000, 12000, 26000] },
  { k: 'lsd', n: 'Differential', d: 'Keeps both driven wheels pulling out of corners', L: ['Stock', 'Street LSD', 'Sport LSD', 'Race LSD'], P: [0, 3000, 8000, 15000] },
  { k: 'sus', n: 'Suspension', d: 'Lower and stiffer: less roll, harsher over kerbs', L: ['Stock', 'Lowering springs', 'Sport coilovers', 'Race coilovers'], P: [0, 4000, 11000, 24000] },
  { k: 'brk', n: 'Brakes', d: 'More force and far less fade when hot', L: ['Stock', 'Sport pads', 'Big disc kit', 'Carbon ceramic'], P: [0, 3000, 10000, 28000] },
  { k: 'tyr', n: 'Tyre set', d: 'Grip for braking, corners and launches', L: ['Stock', 'Sport tyres', 'Wide tyres', 'Semi-slicks'], P: [0, 5000, 13000, 27000] },
  { k: 'aer', n: 'Aero', d: 'Presses the car down at speed but adds drag', L: ['Stock', 'Street kit', 'Track kit', 'GT wing kit'], P: [0, 5000, 14000, 30000] },
  { k: 'wgt', n: 'Lightweight', d: 'Lighter helps everything', L: ['Stock', 'Stripped cabin', 'Carbon panels', 'Full race diet'], P: [0, 4000, 18000, 45000] }
];
var TUNES = [
  { k: 'fd', n: 'Final drive', a: 'Top speed', b: 'Acceleration' }, { k: 'wing', n: 'Wing angle', a: 'Low drag', b: 'Downforce' }, { k: 'ride', n: 'Ride height', a: 'Low', b: 'High' },
  { k: 'bal', n: 'Handling balance', a: 'Stable', b: 'Lively' }, { k: 'bb', n: 'Brake balance', a: 'Rear', b: 'Front' }
];
var RIMS = ['', '#17181a', '#c9ccd0', '#e9e7e0', '#b9974e', '#8a5a34', '#b01208', '#1551a8', '#1c8a3c', '#d8b400'];
var Tune = {
  blank: function () { var t = {}; PARTS.concat(TUNES).forEach(function (p) { t[p.k] = 0; }); return t; },
  has: function (p, id) { return !(p.no === 'ev' && CARS[id].ev); },
  price: function (id, p, l) { return Math.round(p.P[l] * (.6 + CARS[id].price / 160000) / 100) * 100; },
  any: function (t) { return !!t && PARTS.concat(TUNES).some(function (p) { return t[p.k]; }); },
  spec: function (id, t) {
    var s = CARS[id]; if (!this.any(t)) return s; var o = Object.assign({}, s), e = t.eng, u = s.ev ? 0 : t.tur, R = s.red, rv = s.ev ? 1 : [1, 1, 1.03, 1.06][e], mul = [1, 1.06, 1.13, 1.22][e], pk = 1;
    o.torque = s.torque.map(function (q) { var r = q[0], b = u === 1 ? .15 * smooth(1200, R * .38, r) * (1 - .4 * smooth(R * .75, R, r)) : u === 2 ? .24 * smooth(R * .22, R * .5, r) : u === 3 ? .34 * smooth(R * .36, R * .66, r) : 0; pk = Math.max(pk, 1 + b); return [r * rv, q[1] * mul * (1 + b)]; });
    o.red = R * rv; if (u) o.turbo = 1 - (1 - s.turbo) * .95 / pk; o.clutch = s.clutch * mul * pk * 1.08; o.Ie = s.Ie * [1, 1, .94, .85][e];
    o.shiftT = Math.max(.035, s.f.sh * [1, .75, .53, .32][t.gbx]); o.eff = Math.min(.95, s.eff + .005 * t.gbx); o.final = s.final * (1 + .025 * t.fd);
    o.lsd = [s.lsd[0] + [0, 25, 50, 85][t.lsd], Math.min(.7, s.lsd[1] + [0, .06, .13, .2][t.lsd])];
    var K = [1, 1.14, 1.34, 1.6][t.sus], C = Math.sqrt(K) * (1 + .05 * t.sus), A = [1, 1.08, 1.22, 1.4][t.sus], two = function (a, f, r) { return [a[0] * f, a[1] * (r === undefined ? f : r)]; };
    o.k = two(s.k, K); o.cb = two(s.cb, C); o.cr = two(s.cr, C); o.arb = two(s.arb, A * (1 - .07 * t.bal), A * (1 + .07 * t.bal)); o.hcg0 = s.hcg; o.hcg = s.hcg - [0, .015, .024, .034][t.sus] + .0045 * t.ride;
    o.brake = two(s.brake, [1, 1.05, 1.13, 1.22][t.brk] * (1 + .025 * t.bb), [1, 1.05, 1.13, 1.22][t.brk] * (1 - .05 * t.bb)); o.bq = [1, 1.2, 1.5, 1.9][t.brk] * (s.bq || 1); o.Iw = s.Iw * [1, 1, 1, .92][t.brk] * [1, 1, 1.05, 1.03][t.tyr];
    o.grip = s.grip * [1, 1.03, 1.06, 1.095][t.tyr]; o.rub = s.rub * [1, 1, .92, 1.2][t.tyr];
    var low = 1 - .012 * t.ride, w = t.wing; o.ClA = [Math.max(0, (s.ClA[0] + [0, .07, .19, .36][t.aer]) * low * (1 + .03 * w)), Math.max(0, (s.ClA[1] + [0, .09, .28, .56][t.aer]) * low * (1 + .07 * w))]; o.CdA = s.CdA + [0, .008, .035, .08][t.aer] + [0, 0, .012, .01][t.tyr] + (.004 + .007 * (o.ClA[1] > .3 ? 1 : 0)) * w;
    var m = [1, .965, .925, .88][t.wgt]; o.mass = Math.round(s.mass * m + [0, 12, 26, 20][u] + 4 * (t.aer > 1 ? 2 : 0)); o.I = s.I.map(function (x) { return x * o.mass / s.mass; }); return o;
  },
  /* 停車起步到 100 km/h，用同一套物理實際跑一次 */
  zero: function (s) { var c = new Car(s, { query: function (x, z, o) { o.h = 0; o.nx = o.nz = 0; o.ny = 1; o.mu = 1; o.crr = .012; o.surf = 0; return o; } }), i; c.place(0, 0, 0); c.wheels.forEach(function (w) { w.T = 80; }); c.in.brake = 1; for (i = 0; i < 300; i++) c.step(); c.in.brake = 0; c.in.throttle = 1; for (i = 0; i < 16000 && c.speed() < 27.78; i++) c.step(); return i / 1000; },
  top: function (s) { var v, g, best = 0; for (v = 30; v < 130; v += .1) { var F = 0; for (g = 0; g < s.gears.length; g++) { var r = v / s.R0 * s.gears[g] * s.final * 30 / Math.PI; if (r <= s.red * 1.0) F = Math.max(F, table(s.torque, r) * s.gears[g] * s.final * s.eff / s.R0); } if (F > .5 * RHO_AIR * s.CdA * v * v + .012 * (s.mass * G + .5 * RHO_AIR * (s.ClA[0] + s.ClA[1]) * v * v)) best = v; } return best * 3.6; },
  power: function (s) { var p = 0, r; for (r = 1000; r < s.red; r += 50) p = Math.max(p, table(s.torque, r) * r * Math.PI / 30); return p / 745.7; },
  C: {}, base: {},
  stats: function (id, t) { // 以原廠實測值校正模擬結果
    var key = id + JSON.stringify(t || 0), c = this.C[key]; if (c) return c; var s0 = CARS[id], s = this.spec(id, t), b = this.base[id] || (this.base[id] = { z: this.zero(s0), v: this.top(s0) }), un = s === s0;
    c = { hp: this.power(s), nm: Math.max.apply(null, s.torque.map(function (q) { return q[1]; })), z: un ? s0.perf[0] : s0.perf[0] * this.zero(s) / b.z, v: un ? s0.perf[1] : s0.perf[1] * this.top(s) / b.v, kg: s.mass, mu: s.grip, dn: (s.ClA[0] + s.ClA[1]) * .5 * RHO_AIR * 3086 / G, s: s };
    c.f = feelBars(s); c.pi = Math.round(clamp(90 + 400 * Math.pow(c.hp / s.mass / .62, .65) + 300 * (s.grip - 1.05) / .4 + 110 * (s.ClA[0] + s.ClA[1]) / 3 + 60 * clamp((s.brake[0] + s.brake[1]) / s.mass - 2.7, 0, 1.6), 100, 999)); c.cl = c.pi < 340 ? 'D' : c.pi < 450 ? 'C' : c.pi < 570 ? 'B' : c.pi < 700 ? 'A' : 'S'; return this.C[key] = c;
  }
};
