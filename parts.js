/* 改裝零件。每個零件都直接改 physics.js 用的真實參數（扭力曲線、彈簧、抓地、下壓力、車重…），
   加速與極速是拿改好的參數重新模擬出來的，不是寫死的加成。 */
var PGROUPS = [['en', 'Engine'], ['dr', 'Drivetrain'], ['ch', 'Chassis'], ['wh', 'Wheels'], ['ae', 'Aero'], ['bo', 'Body shell']];
var PARTS = [
  { g: 'en', k: 'eng', n: 'Engine internals', ev: 'Motor and inverter', d: 'Pistons, rods and cams. Raises the whole torque curve and the rev limit', L: ['Stock', 'Street cams', 'Forged internals', 'Race engine'], E: ['Stock', 'Street tune', 'Sport inverter', 'Race motor'], P: [0, 5000, 14000, 32000] },
  { g: 'en', k: 'int', n: 'Intake', no: 'ev', d: 'More air in, a little more power everywhere', L: ['Stock', 'Sport filter', 'Cold air intake', 'Individual throttles'], P: [0, 900, 2600, 7500] },
  { g: 'en', k: 'exh', n: 'Exhaust', no: 'ev', d: 'Lets the engine breathe out and saves weight', L: ['Stock', 'Sport silencer', 'Full steel system', 'Titanium system'], P: [0, 1200, 3800, 9500] },
  { g: 'en', k: 'ecu', n: 'Engine computer', ev: 'Control software', d: 'New fuel and spark maps. Works best on turbo engines', L: ['Stock', 'Street map', 'Sport map', 'Race computer'], P: [0, 1500, 4000, 9000] },
  { g: 'en', k: 'tur', n: 'Turbo', no: 'ev', d: 'Big turbos need revs before they pull', L: ['Stock', 'Small turbo', 'Twin turbo', 'Big turbo'], P: [0, 9000, 21000, 34000] },
  { g: 'en', k: 'ico', n: 'Intercooler', no: 'ev', d: 'Cooler, denser air. Only helps an engine with a turbo', L: ['Stock', 'Larger core', 'Front mounted', 'Race core'], P: [0, 1500, 3500, 7000] },
  { g: 'dr', k: 'flw', n: 'Clutch and flywheel', no: 'ev', d: 'Revs climb faster and the clutch holds more torque', L: ['Stock', 'Sport clutch', 'Light flywheel', 'Carbon twin plate'], P: [0, 1400, 3600, 9000] },
  { g: 'dr', k: 'gbx', n: 'Gearbox', d: 'Shorter power gap on every shift. Dog-ring gears unlock final drive tuning', L: ['Stock', 'Quick-shift kit', 'Dog-ring gears', 'Sequential'], P: [0, 4000, 12000, 26000] },
  { g: 'dr', k: 'lsd', n: 'Differential', d: 'Keeps both driven wheels pulling out of corners', L: ['Stock', 'Street LSD', 'Sport LSD', 'Race LSD'], P: [0, 2500, 7000, 14000] },
  { g: 'dr', k: 'dsh', n: 'Driveshafts', d: 'Less weight to spin and less power lost on the way to the wheels', L: ['Stock', 'Balanced steel', 'Aluminium', 'Carbon fibre'], P: [0, 1000, 3000, 8000] },
  { g: 'ch', k: 'sus', n: 'Springs and dampers', d: 'Lower and stiffer: less roll, harsher over kerbs. Coilovers unlock height, damper and camber tuning', L: ['Stock', 'Lowering springs', 'Sport coilovers', 'Race coilovers'], P: [0, 3000, 9000, 21000] },
  { g: 'ch', k: 'arb', n: 'Anti-roll bars', d: 'The body leans less in corners. Unlocks balance tuning', L: ['Stock', 'Street bars', 'Sport bars', 'Race bars'], P: [0, 1200, 3200, 7000] },
  { g: 'ch', k: 'str', n: 'Steering rack', d: 'The front wheels turn faster for the same movement', L: ['Stock', 'Quick rack', 'Sport rack', 'Race rack'], P: [0, 1000, 2800, 6500] },
  { g: 'ch', k: 'brk', n: 'Brake discs', d: 'Bigger discs and calipers: more force, slower to overheat', L: ['Stock', 'Vented discs', 'Big disc kit', 'Carbon ceramic'], P: [0, 2500, 8000, 23000] },
  { g: 'ch', k: 'pad', n: 'Brake pads', d: 'More bite and less fade. Unlocks brake balance tuning', L: ['Stock', 'Sport pads', 'Track pads', 'Race pads'], P: [0, 700, 1900, 4500] },
  { g: 'wh', k: 'tyr', n: 'Tyre compound', d: 'Grip for braking, corners and launches. Semi-slicks wear faster', L: ['Stock', 'Sport tyres', 'Track tyres', 'Semi-slicks'], P: [0, 3500, 9000, 19000] },
  { g: 'wh', k: 'wid', n: 'Tyre width', d: 'A wider footprint grips more and lasts longer, but adds drag', L: ['Stock', '+10 mm', '+20 mm', '+30 mm'], P: [0, 1200, 3000, 6500] },
  { g: 'wh', k: 'whl', n: 'Wheels', d: 'Light wheels speed up and stop sooner and follow bumps better', L: ['Stock', 'Cast alloy', 'Forged alloy', 'Carbon fibre'], P: [0, 1800, 5500, 16000] },
  { g: 'ae', k: 'spl', n: 'Front splitter', d: 'Presses the nose down. Match it with a rear wing or the tail gets loose', L: ['Stock', 'Street lip', 'Track splitter', 'GT splitter'], P: [0, 1800, 5000, 11000] },
  { g: 'ae', k: 'skt', n: 'Side skirts', d: 'Seals the air under the car', L: ['Stock', 'Street skirts', 'Track skirts', 'Carbon skirts'], P: [0, 1000, 2600, 6000] },
  { g: 'ae', k: 'aer', n: 'Rear wing', d: 'Presses the tail down at speed but adds drag. Track wing and up can be adjusted', L: ['Stock', 'Street spoiler', 'Track wing', 'GT wing'], P: [0, 2200, 6500, 14000] },
  { g: 'ae', k: 'dif', n: 'Rear diffuser', d: 'Downforce from under the tail with very little drag', L: ['Stock', 'Street diffuser', 'Track diffuser', 'Carbon diffuser'], P: [0, 1500, 4000, 9500] },
  { g: 'bo', k: 'crb', n: 'Body panels', d: 'Lighter doors, bonnet and roof', L: ['Stock', 'Aluminium bonnet', 'Carbon bonnet and doors', 'Full carbon body'], P: [0, 3000, 11000, 30000] },
  { g: 'bo', k: 'wgt', n: 'Cabin', d: 'Takes out seats, trim and sound deadening', L: ['Stock', 'No rear seats', 'Stripped cabin', 'Race cabin'], P: [0, 1500, 5000, 12000] },
  { g: 'bo', k: 'cge', n: 'Roll cage', d: 'A stiffer shell answers the wheel sooner and bends less in a crash, but it is heavy', L: ['Stock', 'Strut braces', 'Half cage', 'Full cage'], P: [0, 1200, 4000, 9000] },
  { g: 'bo', k: 'tnk', n: 'Fuel tank', ev: 'Battery pack', d: 'Longer between stops, heavier when full', L: ['Stock', 'Long range', 'Sport cell', 'Endurance cell'], P: [0, 900, 2400, 5500] }
];
/* 微調：q = [需要的零件, 等級]，沒裝那個零件就不能調（跟真車一樣，原廠件沒有調整孔） */
var TUNES = [
  { k: 'prs', n: 'Tyre pressure', a: 'More grip', b: 'Sharper' }, { k: 'fd', n: 'Final drive', a: 'Top speed', b: 'Acceleration', q: ['gbx', 2] }, { k: 'wing', n: 'Wing angle', a: 'Low drag', b: 'Downforce', q: ['aer', 2] },
  { k: 'ride', n: 'Ride height', a: 'Low', b: 'High', q: ['sus', 2] }, { k: 'dmp', n: 'Damper stiffness', a: 'Softer', b: 'Firmer', q: ['sus', 2] }, { k: 'cam', n: 'Camber', a: 'Upright', b: 'Tilted in', q: ['sus', 2] },
  { k: 'bal', n: 'Handling balance', a: 'Stable', b: 'Lively', q: ['arb', 1] }, { k: 'bb', n: 'Brake balance', a: 'Rear', b: 'Front', q: ['pad', 1] }
];
var RIMS = ['', '#17181a', '#c9ccd0', '#e9e7e0', '#b9974e', '#8a5a34', '#b01208', '#1551a8', '#1c8a3c', '#d8b400'];
/* 外觀改裝：g 分頁、p 價錢、c 是顏色選項，L 是文字選項。空字串＝原廠，不用錢 */
var LOOKP = [
  { g: 'body', k: 'paint', n: 'Body paint', p: 1800 }, { g: 'body', k: 'fin', n: 'Paint finish', p: 3200, L: [['', 'Factory'], ['solid', 'Solid gloss'], ['metal', 'Metallic'], ['pearl', 'Pearl'], ['candy', 'Candy'], ['satin', 'Satin'], ['matte', 'Matte']] }, { g: 'body', k: 'liv', n: 'Livery', p: 2600 },
  { g: 'wheel', k: 'rim', n: 'Wheel colour', p: 1200 }, { g: 'wheel', k: 'cal', n: 'Brake calipers', p: 700, c: ['', '#c01510', '#e0b400', '#1650b8', '#1d9a46', '#e8641a', '#d8dade', '#141517', '#c4459a'] },
  { g: 'more', k: 'tint', n: 'Window tint', p: 900, L: [['', 'Factory'], ['clear', 'See-through'], ['smoke', 'Light smoke'], ['dark', 'Dark smoke'], ['limo', 'Limousine']] }, { g: 'more', k: 'lamp', n: 'Headlight colour', p: 1100, c: ['', '#ffd98a', '#ffffff', '#7db4ff', '#b48cff', '#7dffb0', '#ff9a4a'] }, { g: 'more', k: 'glow', n: 'Underglow', p: 4500, c: ['', '#ff2a2a', '#ff8a1a', '#ffe02a', '#2aff6a', '#22e0ff', '#2a62ff', '#a83aff', '#ff3ac0', '#ffffff'] }
];
var Tune = {
  blank: function () { var t = {}; PARTS.concat(TUNES).forEach(function (p) { t[p.k] = 0; }); return t; },
  has: function (p, id) { return !(p.no === 'ev' && CARS[id].ev); },
  /* 越貴的車零件越貴：一萬的小車約 0.65 倍，八十萬的賽車約 3.2 倍 */
  price: function (id, p, l) { var v = p.P[l] * (.35 + .3 * Math.sqrt(CARS[id].price / 9000)); return Math.round(v / (v < 5000 ? 50 : 100)) * (v < 5000 ? 50 : 100); },
  open: function (x, t) { return !x.q || t[x.q[0]] >= x.q[1]; },
  any: function (t) { return !!t && PARTS.concat(TUNES).some(function (p) { return t[p.k]; }); },
  spec: function (id, t0) {
    var s = CARS[id]; if (!this.any(t0)) return s; var t = Object.assign(this.blank(), t0), self = this, o = Object.assign({}, s), ev = s.ev; TUNES.forEach(function (x) { if (!self.open(x, t)) t[x.k] = 0; }); if (ev) PARTS.forEach(function (p) { if (p.no === 'ev') t[p.k] = 0; });
    var e = t.eng, u = t.tur, R = s.red, rv = ev ? 1 : [1, 1, 1.03, 1.06][e], boosted = u > 0 || s.turbo > .05, pk = 1;
    var mul = [1, 1.035, 1.075, 1.12][e] * [1, 1.008, 1.018, 1.03][t.int] * [1, 1.01, 1.022, 1.035][t.exh] * (1 + [0, .01, .02, .032][t.ecu] * (boosted && !ev ? 1.6 : 1)) * (boosted ? [1, 1.01, 1.02, 1.032][t.ico] : 1);
    o.torque = s.torque.map(function (q) { var r = q[0], b = u === 1 ? .15 * smooth(1200, R * .38, r) * (1 - .4 * smooth(R * .75, R, r)) : u === 2 ? .24 * smooth(R * .22, R * .5, r) : u === 3 ? .34 * smooth(R * .36, R * .66, r) : 0; pk = Math.max(pk, 1 + b); return [r * rv, q[1] * mul * (1 + b)]; });
    o.red = R * rv; if (u) o.turbo = 1 - (1 - s.turbo) * .95 / pk; o.clutch = s.clutch * mul * pk * [1.08, 1.12, 1.2, 1.35][t.flw]; o.Ie = s.Ie * [1, 1, .97, .92][e] * [1, .95, .87, .78][t.flw];
    o.shiftT = Math.max(.035, s.f.sh * [1, .75, .53, .32][t.gbx] * [1, .97, .94, .9][t.flw]); o.eff = Math.min(.955, s.eff + .005 * t.gbx + .003 * t.dsh); o.final = s.final * (1 + .025 * t.fd);
    o.lsd = [s.lsd[0] + [0, 25, 50, 85][t.lsd], Math.min(.7, s.lsd[1] + [0, .06, .13, .2][t.lsd])];
    var K = [1, 1.14, 1.34, 1.6][t.sus], C = Math.sqrt(K) * (1 + .05 * t.sus) * (1 + .05 * t.dmp), A = [1, 1.03, 1.08, 1.13][t.sus] * [1, 1.06, 1.14, 1.24][t.arb], two = function (a, f, r) { return [a[0] * f, a[1] * (r === undefined ? f : r)]; };
    o.k = two(s.k, K); o.cb = two(s.cb, C); o.cr = two(s.cr, C); o.arb = two(s.arb, A * (1 - .07 * t.bal), A * (1 + .07 * t.bal)); o.hcg0 = s.hcg; o.hcg = s.hcg - [0, .015, .024, .034][t.sus] + .0045 * t.ride; o.cbr = .007 * t.cam;
    var B = [1, 1.03, 1.075, 1.125][t.brk] * [1, 1.025, 1.055, 1.085][t.pad]; o.brake = two(s.brake, B * (1 + .025 * t.bb), B * (1 - .05 * t.bb)); o.bq = [1, 1.12, 1.3, 1.5][t.brk] * [1, 1.08, 1.17, 1.27][t.pad] * (s.bq || 1);
    o.Iw = s.Iw * [1, 1, 1, .95][t.brk] * [1, .95, .9, .83][t.whl] * [1, 1.015, 1.03, 1.045][t.wid]; o.mu = s.mu * [1, .97, .94, .89][t.whl];
    o.grip = s.grip * [1, 1.022, 1.045, 1.07][t.tyr] * [1, 1.008, 1.016, 1.024][t.wid] * (1 - .003 * t.prs); o.rub = s.rub * [1, 1, .98, 1.26][t.tyr] * [1, .97, .95, .93][t.wid] * (1 - .02 * t.prs) * (1 + .02 * Math.abs(t.cam));
    var g = [1, .97, .93, .88][t.cge] * (1 - .035 * t.prs); o.f = Object.assign({}, s.f, { st: s.f.st * [1, 1.08, 1.16, 1.25][t.str], rx: two(s.f.rx, g), ls: s.f.ls * [1, .99, .975, .955][t.cge], sh: o.shiftT }); o.cage = [1, 1.08, 1.2, 1.4][t.cge];
    var low = 1 - .012 * t.ride, w = t.wing, sk = [0, .01, .02, .035][t.skt]; o.ClA = [Math.max(0, (s.ClA[0] + [0, .06, .16, .31][t.spl] + sk) * low * (1 + .03 * w)), Math.max(0, (s.ClA[1] + [0, .07, .2, .4][t.aer] + [0, .02, .06, .125][t.dif] + sk) * low * (1 + .07 * w))];
    o.CdA = s.CdA + [0, .003, .011, .026][t.spl] + [0, .004, .019, .044][t.aer] + [0, .001, .003, .006][t.dif] + [0, 0, .001, .002][t.skt] + [0, .003, .006, .01][t.wid] + (.004 + .007 * (o.ClA[1] > .3 ? 1 : 0)) * w;
    o.tank = s.tank * (ev ? [1, 1.08, 1.16, 1.25] : [1, 1.15, 1.3, 1.5])[t.tnk];
    var m = [1, .985, .965, .935][t.crb] * [1, .985, .965, .945][t.wgt], z = Math.min(1, s.mass / 1400); o.mass = Math.round(s.mass * m + z * ([0, 12, 26, 20][u] - [0, 3, 8, 14][t.exh] - 2 * t.dsh - [0, 5, 10, 17][t.whl] + [0, 6, 18, 32][t.cge] + 2 * (t.spl + t.aer + t.dif) + (ev ? [0, 30, 60, 95] : [0, 2, 4, 7])[t.tnk])); o.I = s.I.map(function (x) { return x * o.mass / s.mass; }); return o;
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
