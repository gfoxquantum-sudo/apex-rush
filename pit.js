/* 維修站：車隊能力、進站路線、停車、換胎加油、出站，以及電腦車手的進站策略。
   車子全程由同一套物理驅動，這裡只決定「走哪條線、開多快、停在哪」；加進去的油真的會變成車重。 */
/* 加油規則，所有人（含玩家）一樣：
   1. 大會統一的加油機。每台車的流量孔依油箱大小配好，從全空加到滿都是 FILL 秒。
   2. 先熄火、車停在地上加油，油管拔掉以後才能頂車、換胎、修車。
   3. 每台車的油耗倍率依油箱換算，一箱油能跑的距離相同（見 Pit.use）；開得兇還是比較耗油。
   車隊之間只差在人：接油管的手腳、換胎快慢、會不會失誤。 */
var RIG = { FILL: 9, OFF: 0.6,
  // 實測油耗對公式的修正（test-fuel.js 量的）：高轉小車和電動車的實際用量比公式多
  BURN: { fr: .9, ff: .92, awd: 1.02, muscle: .89, rally: .94, gt: .89, suv: .82, proto: 1.16, lite: 1, t86: 1.01, r9: 1.1, f2: .9, v12: 1.08, ev: .64, sky: .61, vapor: .61, kei: 1.18, drift: .93, hyper: .84, wasp: 2.48, truck: .84, retro: .94 },
  // 每公尺用掉幾公升（倍率 1）。馬力重量比越高，全油門時燒得越多
  need: function (s) { var pk = function (q) { return Math.max.apply(0, q.torque.map(function (t) { return t[0] * t[1]; })) / q.mass; }, id = 'fr'; for (var k in CARS) if (CARS[k].name === s.name) id = k;
    return 0.00042 * s.mass / 1400 * s.eat * (RIG.BURN[id] || 1) * (CARS[id].ev || id === 'wasp' ? 1 : Math.pow(pk(s) / pk(CARS.fr), 0.35)); } };
var TEAMS = {
  bolt: { name: 'Bolt', note: 'Fastest tyre change, but a nut may stick', color: '#ffc21a', tyre: 2.3, plug: 1.1, err: 0.2, slip: 3.4, fix: 1 },
  rock: { name: 'Bedrock', note: 'Never slips up, average pace', color: '#8b98a5', tyre: 3.6, plug: 1.1, err: 0.01, slip: 1.5, fix: 0.9 },
  river: { name: 'River', note: 'Quickest hands on the fuel hose, slower tyre change', color: '#1f8fd6', tyre: 3.9, plug: 0.6, err: 0.05, slip: 2, fix: 1 },
  clock: { name: 'Clockwork', note: 'Fast and steady, careful with the hose', color: '#d7dde2', tyre: 2.8, plug: 1.6, err: 0.05, slip: 1.6, fix: 1 },
  forge: { name: 'Forge', note: 'Repairs twice as fast', color: '#d2491c', tyre: 3.9, plug: 1.1, err: 0.06, slip: 2, fix: 0.45 },
  alley: { name: 'Corner Garage', note: 'Local crew: slow but trying hard', color: '#2f9e55', tyre: 5.4, plug: 1.2, err: 0.1, slip: 2.6, fix: 0.8 }
};
/* 起跑蓄力：踩住油門讓引擎帶動發電機，把能量存進電容 */
var LAUNCH = { E: 260000, time: 2.3, grace: 0.45, lo: 0.8 };
function Launch() { this.c = 0; this.over = 0; this.hot = false; }
Launch.prototype.step = function (on, dt) {
  if (this.hot) { this.c = Math.max(0.22, this.c - dt * 2); if (!on) { this.hot = false; this.over = 0; } return; }
  if (on) { if (this.c < 1) this.c = Math.min(1, this.c + dt / LAUNCH.time); else if ((this.over += dt) > LAUNCH.grace) { this.hot = true; this.bang = true; } } else { this.over = 0; this.c = Math.max(0, this.c - dt * 0.4); }
};
var Pit = {
  // 消耗倍率：以中等油耗的車（62 公升）與中性胎為基準，換算成「一箱油、一組胎可以撐多少賽程」。
  // 給了車種 s 時，油耗倍率再依油箱、車重、耗油程度換算，讓每台車一箱油能跑的距離相同；吃胎程度仍各有不同。
  use: function (mode, T, laps, s) {
    if (mode === 'off') return USE.off; if (mode === 'real' || !laps) return USE.real; var L = T.length * laps, m = { long: [1.3, 1.7, 2.6], one: [0.74, 1.05, 2], two: [0.42, 0.6, 1.5] }[mode] || [1.3, 1.7, 2.6], far = function (k) { return Math.max(L * k, T.length * m[2]); };
    return { fuel: s ? Math.max(1, s.tank / (RIG.need(s) * far(m[0]))) : Math.max(1, 62 / (0.00042 * far(m[0]))), wear: Math.max(1, 1 / (0.0000055 * far(m[1]))),
      cap: 1 / Math.max(T.length * 1.6, far(m[1]) / 2.2) }; // 中性胎每公尺最多磨多少：大馬力車在高速彎會吃掉三、四倍的胎，沒有上限的話半圈就磨光，來不及進站
  },
  /* 這次停站各步驟的時間：接油管、加油、拔管 → 換胎 → 修車。失誤不算在內 */
  time: function (c, team, K) {
    var t = TEAMS[team], f = K.fuel > 0.05 ? t.plug + K.fuel / (c.s.tank / RIG.FILL) + RIG.OFF : 0, y = K.tyre ? f + t.tyre : 0, x = K.fix ? (c.damage > .01 ? 4.2 + 11 * c.damage : 1) * t.fix : 0;
    return { fuel: f, tyre: y, fix: x, all: Math.max(y ? y + 0.3 : 0, f, 0.8) + x }; },
  init: function (r, box, team) { r.pit = { st: '', want: false, box: box, team: team, t: 0, n: 0, log: [], jack: 0, seen: -1 }; r.d0 = 0; r.dist = 0; r.burn = 0; r.fuelL = r.car.fuel; r.tdist = 0; },
  life: function (r) { var c = r.car, u = c.use, m = 0; c.wheels.forEach(function (w) { m = Math.max(m, w.wear); }); // 每公尺油耗與胎耗：先用公式估，跑一段後改用實測
    return { f: r.dist > 500 ? r.burn / r.dist : u.fuel * RIG.need(c.s), w: r.tdist > 500 ? m / r.tdist : 0.000006 * u.wear * c.s.rub * TYRES[c.tyre].wear, m: m }; },
  startTyre: function (c, T, laps, mode) { if (c.w.mu < 1) return 'wet'; var st = Math.max(T.length * 1.2, T.length * laps / (mode === 'two' ? 3 : mode === 'one' ? 2 : 1.3)), ok = ['soft', 'med', 'hard'].filter(function (k) { return 0.000006 * c.use.wear * c.s.rub * TYRES[k].wear * st < 0.92; }); return ok.length ? ok[Math.random() * ok.length | 0] : 'hard'; },
  // 沒油：拖吊車把車拖進自己的維修格，已跑的距離要重跑，另外多花 6 秒
  tow: function (r, T) { var P = T.pit, c = r.car, n = T.n, i = P.boxes[r.pit.box], k = (i + n) % n, d = P.side * P.box, b = Math.floor((r.prog - i) / n); r.prog = b * n + i; r.lastI = k; c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); r.dist = r.burn = 0; r.fuelL = c.fuel; r.stuck = 0; r.pit.tow = true; r.pit.st = 'in'; r.pit.want = true; r.pit.skip = false; T.locate(c.p[0], c.p[2], r.loc || (r.loc = {})); },
  // 完賽的電腦車改成一般油耗並留一點油，免得沒油停在路中間擋住還在比的人
  done: function (r) { r.car.use = USE.off; r.car.fuel = Math.max(r.car.fuel, 3); r.fuelL = r.car.fuel; },
  left: function (r, T, laps) { return laps ? Math.max(0, laps * T.n - r.prog) * T.ds : 1e9; },
  // 電腦車手：在入口前 250~420 公尺決定這圈進不進站
  decide: function (r, T, laps) {
    var L = Pit.life(r), rem = Pit.left(r, T, laps), lap = T.length, c = r.car, P = r.pit; if (rem < lap * 0.35 || r.fin != null) return false;
    var sp = c.w.mu < 0.5 ? 1.15 : 1.02, needF = c.fuel < Math.min(L.f * rem * sp + 0.2, L.f * lap * (1.1 * sp) + 0.6), nextW = L.m + L.w * lap, lim = 0.86 + (r.per.agg - 0.6) * 0.12, needT = c.use.wear && nextW > lim && rem > lap * 0.6 && L.m + L.w * rem > 0.9;
    if (needF || needT || c.wheels.some(function (w) { return w.flat; }) || (c.damage > 0.45 && rem > lap)) return true;
    // 提早進站：反正都要停一次，前面塞車或個性急的人會先進來
    var must = c.fuel < L.f * rem * 1.01, ok = L.f * (rem) < c.s.tank * 0.97 && L.m > 0.45; return must && ok && Math.random() < 0.25 + r.per.agg * 0.3;
  },
  plan: function (r, T, laps, o) { // o = 玩家的選擇；沒給就自動決定
    var L = Pit.life(r), rem = Pit.left(r, T, laps), c = r.car, wetT = c.w.mu < 1, need = Math.min(c.s.tank, L.f * rem * (c.w.mu < 0.5 ? 1.2 : 1.05) + 1.2), base = L.w / TYRES[c.tyre].wear, ty = null;
    if (rem > 1e8) need = c.s.tank;
    if (o) return { tyre: o.ty === 'no' ? null : o.ty, fuel: o.fu === 'no' ? 0 : Math.max(0, (o.fu === 'full' ? c.s.tank : o.fu === 'half' ? Math.min(c.s.tank, c.fuel + 20) : need) - c.fuel), fix: !!o.fix };
    if (c.use.wear && (L.m + L.w * rem > 0.72 || L.m > 0.35) || c.wheels.some(function (w) { return w.flat; })) { if (wetT) ty = 'wet'; else ty = base * TYRES.soft.wear * rem < 0.6 ? 'soft' : base * rem < 0.75 ? 'med' : 'hard'; }
    return { tyre: ty, fuel: Math.max(0, need - c.fuel), fix: c.damage > 0.25 };
  },
  offset: function (r, T) { var P = T.pit, p = r.pit, bx = P.boxes[p.box], e = T.hw - 1.5, tp = Math.min(20 / T.ds, (P.boxes[1] - P.boxes[0]) * 0.9); return function (k) {
    var q = T.rel(k); if (q < P.i0) return lerp(T.line[k], P.side * e, smooth(P.i0 - 42, P.i0, q)); if (q > P.i3) return P.side * e; if (q > P.i2) return P.side * T.pitOut(q);
    return P.side * (e + (P.lane - e) * smooth(P.i0, P.i1, q) + (p.skip ? 0 : (P.box - P.lane) * smooth(bx - tp, bx - 1.5, q) * smooth(bx + tp, bx + 1.5, q))); }; },
  // 每個畫面一次；回傳 true 表示這台車由維修站流程接管
  update: function (r, R, T, dt, laps, choice, say) {
    var p = r.pit, P = T.pit, c = r.car, q = T.rel(r.loc.i) + r.loc.t, ds = T.ds, v = Math.max(r.v, 0), n = T.n, mu = Math.min(c.w.mu, 1), self = this;
    var mv = r.v * dt; if (mv > 0) { r.dist += mv; r.tdist += mv; } if (c.fuel < r.fuelL) r.burn += r.fuelL - c.fuel; r.fuelL = c.fuel; p.jack += clamp((p.st === 'stop' && p.t > p.tF + 0.35 && p.t < Math.min(p.need - 0.25, p.plan.fix ? p.t0 + 0.1 : 1e9) && p.plan.tyre ? 1 : 0) - p.jack, -dt * 4, dt * 4);
    c.off = p.st === 'stop' && p.t < p.tF; // 加油時熄火
    var ent = ((P.i0 - q) % n + n) % n * ds, vt = Math.min(P.limit, Math.sqrt(0.5 * mu * G / 0.0176)); p.ent = ent;
    if (!p.st) {
      p.inLane = false; var lapN = Math.floor((r.prog - P.i0) / n);
      if (!r.me && !r.net && ent < 420 && ent > 200 && p.seen !== lapN && r.prog > 0) { p.seen = lapN; p.want = this.decide(r, T, laps); }
      var br = Math.max(0, (v * v - vt * vt) / (2 * 5 * mu)) + 45; if (p.want && ent < Math.max(br, 70) && r.fin == null) { p.st = 'in'; p.skip = false; if (say) say('call', r); }
      else if (r.me && r.d * P.side > T.hw + 1.6 && q > P.i0 + 8 && q < P.i2 - 4 && r.face > 0.7 && v > 2 && r.moved) { p.st = 'in'; p.skip = q > P.boxes[p.box] - 14; if (say) say('call', r); }
      if (!p.st) return false;
    }
    r.moved = true; r.stuck = 0; p.inLane = Math.abs(r.d) > P.m - 0.4; var bx = P.boxes[p.box], dB = (bx - q) * ds, cap;
    if (p.st === 'stop') {
      p.t += dt; var K = p.plan; if (p.fuelLeft > 0 && p.t > TEAMS[p.team].plug) { var a = Math.min(p.fuelLeft, c.s.tank / RIG.FILL * dt, c.s.tank - c.fuel); c.fuel += a; p.fuelLeft -= Math.max(a, 1e-4); r.fuelL = c.fuel; if (c.fuel >= c.s.tank - 1e-3) p.fuelLeft = 0; }
      if (K.tyre && !p.fitted && p.t > p.tT) { p.fitted = true; c.fit(K.tyre, 72); r.tdist = 0; if (say) say('tyre', r); }
      if (K.fix && !p.fixed && c.damage + (c.hurt ? 1 : 0) > 0 && p.t > p.t0) { c.mend(clamp((p.t - p.t0) / Math.max(p.need - 1 - p.t0, .1), 0, 1)); p.had = c.hurt.Z.length > 0; } // 看得到的修復過程
      if (p.t >= p.need && p.fuelLeft <= 0) { if (K.fix && !p.fixed) { p.fixed = true; c.repair(); if (say) say('fix', r); }
        var busy = R.some(function (o) { if (o === r || Math.abs(o.d) < P.m || o.d * P.side < 0 || !o.pit || o.pit.st === 'stop') return false; var g = AI.gap(o, r, T); return g > -9 && g < 9 + Math.max(o.v, 0) * 1.6 && (o.v > 0.8 || o.pit.st === 'out'); });
        p.clr = Math.min(1, (p.clr || 0) + dt / 0.75); // 工作人員先退到兩側，前方淨空才放行
        if (!busy && p.clr >= 1) { p.st = 'out'; p.n++; p.log.push({ lap: Math.max(1, Math.floor(r.prog / n) + 1), tyre: K.tyre, fuel: K.fuel, t: p.t }); p.want = false; if (say) say('go', r); } }
      return true;
    }
    if (p.st === 'in' && !p.skip) { if (Math.abs(dB) < 0.9 && v < 0.35) { var t = TEAMS[p.team]; p.plan = this.plan(r, T, laps, choice); p.bad = p.plan.tyre && Math.random() < t.err; p.badW = Math.random() * 4 | 0; var tm = this.time(c, p.team, p.plan); if (!tm.fuel) p.plan.fuel = 0; p.tF = tm.fuel; p.tT = p.plan.tyre ? p.tF + t.tyre * (0.92 + Math.random() * 0.16) + (p.bad ? t.slip : 0) : 0; p.fuelLeft = p.plan.fuel; p.need = Math.max(p.tT + (p.tT ? 0.3 : 0), p.tF, 0.8) + tm.fix + (p.tow ? 6 : 0); p.tow = false; p.had = false; p.t = 0; p.t0 = Math.max(p.tT, p.tF, .7); p.clr = 0; p.fitted = p.fixed = false; p.st = 'stop'; if (say) say('stop', r); return true; } if (dB < -2.5) p.skip = true; }
    if (q > P.i3 || (p.st === 'out' && q > P.i3 - 1)) { if (q < P.i3 + 40) { p.st = ''; p.want = false; p.inLane = false; if (r.ai) { r.ai.tgt = r.d; r.ai.st = 'line'; } if (say) say('end', r); return false; } }
    // 車速：入口前減到速限、車道內 80 km/h、停進自己的格子
    if (q < P.i0) cap = Math.sqrt(vt * vt + 2 * 5 * mu * (P.i0 - q) * ds); else if (q < P.i1 + 4) cap = vt; else if (q < P.i2) cap = P.limit; else cap = vt;
    if (p.st === 'in' && !p.skip) cap = Math.min(cap, dB > 0.25 ? Math.max(0.9, Math.sqrt(2 * 3.4 * mu * Math.max(dB - 0.4, 0))) : 0);
    R.forEach(function (o) { if (o === r) return; var g = AI.gap(r, o, T); if (g < 0.5 || g > 60 || Math.abs(o.d - r.d) > (p.inLane && o.pit && o.pit.st === 'out' ? 4 : 2.1)) return; if (o.pit && o.pit.st === 'stop' && Math.abs(r.d) < P.lane + 1 && Math.abs(o.d) > P.box - 1) return; cap = Math.min(cap, Math.sqrt(Math.max(o.v, 0) * Math.max(o.v, 0) + 2 * 4 * mu * Math.max(g - 6.2, 0)) * (g < 5.6 ? 0.4 : 1)); });
    p.cap = Math.max(cap, 0.02);
    /* 車道裡動不了：自己被卡住 4 秒，或排在不動的車後面 14 秒，就往前找第一個空位放（只看原地的話，後面貼著一台車就永遠放不了，整排跟著卡死） */
    p.jam = v < 0.4 && cap > 1.5 ? (p.jam || 0) + dt : 0; p.wait = v < 0.4 ? (p.wait || 0) + dt : 0;
    if (p.jam > 4 || p.wait > 14) { var of = this.offset(r, T), far = p.st === 'in' && !p.skip ? Math.max(0, dB - 3) : 1e9; p.jam = p.wait = 0;
      for (var m = 0; m <= 48 && m <= far; m += 3) { var k = (r.loc.i + Math.round(m / ds)) % n, d = of(k), gm = (k - r.loc.i + n) % n * ds; if (R.some(function (o) { return o !== r && Math.abs(AI.gap(r, o, T) - gm) < 5.4 && Math.abs(o.d - d) < 2.3; })) continue; c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); break; } }
    return true;
  },
  drive: function (r, T) { var c = r.car, p = r.pit; if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); if (p.st === 'stop') { c.in.throttle = 0; c.in.brake = 1; c.in.steer = 0; c.in.hand = 0; return; } T.drive(c, { off: 0, pace: 0.85, brk: 1, cap: p.cap, path: this.offset(r, T) }); }
};
