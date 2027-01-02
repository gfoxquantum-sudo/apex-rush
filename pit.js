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
  /* 玩家畫面上的「還能跑幾圈」（無線電也用同一個數字）。
     以前直接拿 life() 的「到目前為止平均每公尺油耗」去除：起步那幾百公尺全油門、車速又低，每公尺燒得特別多，平均被拉高；
     之後越開平均越低，換算出來的圈數反而越開越多（實測 150 秒往上跳 38 次，實際油量一路在減少），看起來像油越開越多。
     現在 (1) 起步 400 公尺之後才開始量，量到的和公式估的照距離加權（公式占半圈的份量），不會在某一刻突然跳；
          (2) 顯示的圈數只會往下：真的有油進來（進站加油、電動車回充）才照加進來的量往上。
              開得比估的省（估算值比畫面上的高）時不往上補，改成掉得比較慢（用掉的油只算一半），慢慢跟估算值會合；
              只鎖住不動的話實測會連續一百秒停在同一個數字，看起來像壞掉。開得比估的兇就直接跟著估算值往下。
     電腦車手決定進站用的還是 life()，這裡不影響比賽。 */
  laps: function (r, T) { var c = r.car, p = r.pit, L = Math.max(T.length, 1), z = p.fz && p.fz.c === c ? p.fz : (p.fz = { c: c, d0: -1, b0: 0, f: c.fuel, cap: null });
    if (z.d0 < 0 ? r.dist >= 400 : r.dist < z.d0) { z.d0 = r.dist; z.b0 = r.burn; } /* 後面那個條件：沒油被拖回維修站，里程歸零重量 */
    var f = c.use.fuel * RIG.need(c.s), D = Math.max(500, L * 0.5); if (z.d0 >= 0) f = (f * D + Math.max(0, r.burn - z.b0)) / (D + Math.max(0, r.dist - z.d0));
    var k = Math.max(f * L, 1e-9), est = c.fuel / k, d = c.fuel - z.f; if (z.cap == null) z.cap = est; else { if (d > 1e-7) z.cap += d / k; else if (z.cap < est) z.cap += 0.5 * d / k; z.cap = Math.max(0, Math.min(z.cap, est)); } z.f = c.fuel; return z.cap; },
  /* hard（選填）：這位車手開得多兇，胎耗是公式的幾倍。高手、職業級貼著極限跑，實際胎耗量起來是公式的 1.25～2 倍（上限是 use.cap），
     以前照公式挑胎，常挑到撐不完的軟胎，三圈的比賽第一圈跑完就進站，等於白白送掉二十幾秒。給了 hard 就改成：挑「照自己的開法跑完還剩兩成」的胎裡最軟的那一種（磨超過七成抓地力掉得很快，見 physics.js 的 wornGrip）；
     耐久模式（不打算停）要撐完整場，一停、兩停模式撐完自己那一段。 */
  startTyre: function (c, T, laps, mode, hard) { if (c.w.mu < 1) return 'wet'; var st = Math.max(T.length * 1.2, T.length * laps / (mode === 'two' ? 3 : mode === 'one' ? 2 : 1.3)), ok;
    if (hard) { var far = mode === 'two' || mode === 'one' ? st : Math.max(st, T.length * laps), cap = c.use.cap || 1; ok = ['soft', 'med', 'hard'].filter(function (k) { return Math.min(0.000006 * c.use.wear * c.s.rub * TYRES[k].wear * hard, cap * Math.sqrt(TYRES[k].wear)) * far < 0.8; }); return ok.length ? ok[0] : 'hard'; }
    ok = ['soft', 'med', 'hard'].filter(function (k) { return 0.000006 * c.use.wear * c.s.rub * TYRES[k].wear * st < 0.92; }); return ok.length ? ok[Math.random() * ok.length | 0] : 'hard'; },
  /* 沒油：拖吊車把車拖進自己的維修格，已跑的距離要重跑，另外多花 6 秒。
     已經開到維修區口或車道裡才沒油的，工作人員直接往前推進格子，只多花 6 秒，不用重跑 */
  tow: function (r, T) { var P = T.pit, c = r.car, n = T.n, i = P.boxes[r.pit.box], k = (i + n) % n, d = P.side * P.box, b = Math.floor((r.prog - i) / n), q = r.pit.st && r.loc ? T.rel(r.loc.i) : 1e9; if (!(q > P.i0 - 60 / T.ds && q < i)) { r.prog = b * n + i; r.lastI = k; } c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); r.dist = r.burn = 0; r.fuelL = c.fuel; r.stuck = 0; r.pit.tow = true; r.pit.q0 = null; r.pit.st = 'in'; r.pit.want = true; r.pit.skip = false; T.locate(c.p[0], c.p[2], r.loc || (r.loc = {})); },
  // 完賽的電腦車改成一般油耗並留一點油，免得沒油停在路中間擋住還在比的人
  done: function (r) { if (r.pit) { r.pit.want = false; if (r.pit.st === 'in') r.pit.skip = true; } /* 比完了就直接開過去，不再停車 */ r.car.use = USE.off; r.car.fuel = Math.max(r.car.fuel, 3); r.fuelL = r.car.fuel; },
  left: function (r, T, laps) { return laps ? Math.max(0, laps * T.n - r.prog) * T.ds : 1e9; },
  /* 「這裡還來得及減速進站」的最高車速：從入口往回推，彎中先扣掉過彎用掉的抓地力，剩下的才拿來煞車。
     k = 用多少抓地力煞車（平常 .55，最後機會 .72）。進站照這條曲線減速；車速已經高過它就不硬切，留到下一圈 */
  prof: function (c, T, k) {
    var mu = Math.max(.08, Math.round(this.mu(c) * 25) / 25), wm = Math.min(c.w.mu, 1), key = mu + '/' + wm + '/' + k, C = T.pitV || (T.pitV = {}); if (C[key]) return C[key];
    var P = T.pit, n = T.n, m = Math.min(n - 1, Math.round(900 / T.ds)), V = C[key] = new Float32Array(m + 1), v = this.vIn(T, wm), g = mu * G, i;
    for (V[0] = v, i = 1; i <= m; i++) { var j = ((P.i0 - i) % n + n) % n, u = Math.min(v * v * Math.abs(T.lc[j]) / g, .96); v = Math.min(Math.sqrt(v * v + 2 * k * g * Math.sqrt(1 - u * u) * T.ds), 130); V[i] = v; }
    return V;
  },
  mu: function (c) { return c.s.grip * c.tyreK() * c.w.mu * (c.w.water ? .76 : c.w.mu < .5 ? .68 : .91) * (1 - .35 * c.dmg.total); }, // 和自動駕駛估的抓地力一樣
  vIn: function (T, wm) { return Math.min(T.pit.limit, Math.sqrt(0.5 * wm * G / 0.0176)); }, // 切進車道時的車速
  at: function (V, T, m) { var x = clamp(m / T.ds, 0, V.length - 1), i = Math.min(Math.floor(x), V.length - 2); return V[i] + (V[i + 1] - V[i]) * (x - i); }, // 離入口 m 公尺處的值
  slide: function (d, v, mu, a) { return Math.max(20, v * Math.sqrt(6 * Math.abs(d) / Math.max((a || .36) * mu * G, .4))); }, // 平順橫移 d 公尺要多長的路（a = 用多少抓地力）
  /* 現在接手來不來得及：車速煞得下來、橫移得過去、車身沒有在打滑 */
  can: function (r, T, ent) { var c = r.car, P = T.pit, v = Math.max(r.v, 0); return v <= this.at(this.prof(c, T, .72), T, ent - v * .15) + .5 && (v < P.limit * 1.1 || r.face > .94) && this.slide(P.side * (T.hw - 1.5) - r.d, v * .85, this.mu(c), .5) < ent + 10; },
  /* 接手：記住車子現在的位置，從這裡平順地併進進站路線，不會突然往旁邊甩 */
  take: function (r, T, ent) {
    var p = r.pit, P = T.pit, c = r.car, n = T.n, ds = T.ds, v = Math.max(r.v, 0), mu = this.mu(c), q = T.rel(r.loc.i) + r.loc.t, f; p.st = 'in'; p.q0 = null; p.D = 0;
    p.W = clamp(this.slide(P.side * (T.hw - 1.5) - T.line[((P.i0 - 60) % n + n) % n], this.at(this.prof(c, T, .55), T, 60), mu) / ds, 42, 130); p.k = v <= this.at(this.prof(c, T, .55), T, ent) + .5 ? .55 : .72;
    p.D = r.d - this.offset(r, T)(r.loc.i); f = this.slide(p.D, v, mu) / ds; p.ei = 0; p.F = q < P.i0 ? Math.min(f, Math.max(10, P.i0 - q - 2)) : q < P.i1 ? Math.min(f, Math.max(6, P.i1 - q - 8)) : Math.min(f, 14); p.q0 = q;
  },
  /* 下一個維修站入口就在終點線前：進去只會在維修道裡完賽，沒有意義 */
  last: function (r, T, laps) { return !!laps && this.left(r, T, laps) < r.pit.ent + (T.length * .5 - T.pit.i0 * T.ds); },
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
  /* 重播用：依記下來的停站時間表 L（每次停站 [開始, 結束, 計畫]）算出時間 t 的停站狀態。
     維修人員只照這個演，不看比賽當下的狀態，所以不會跟著重播的車跑 */
  replay: function (r, L, t) {
    var p = r.pit, q = null, i; for (i = 0; i < L.length && !q; i++) if (t < L[i][1] + 5) q = L[i]; p.st = ''; p.inLane = p.skip = p.had = p.fixed = false; p.jack = p.fuelLeft = p.clr = 0; r.car.hurt = null; if (!q || t < q[0] - 5) return;
    Object.assign(p, q[2]); p.inLane = true; if (t < q[0]) { p.st = 'in'; return; } if (t >= q[1]) { p.st = 'out'; return; }
    var K = p.plan, u = p.t = t - q[0]; p.st = 'stop'; p.fuelLeft = clamp(K.fuel - Math.max(0, u - TEAMS[p.team].plug) * r.car.s.tank / RIG.FILL, 0, K.fuel); p.fixed = !!K.fix && u >= p.need; p.clr = clamp(1 - (q[1] - t) / .75, 0, 1);
    if (K.fix && q[3] && q[3].length && u > p.t0 && !p.fixed) r.car.hurt = { Z: q[3], now: q[3][Math.min(q[3].length - 1, Math.floor((u - p.t0) / Math.max(p.need - 1 - p.t0, .1) * q[3].length))] };
    if (K.tyre) p.jack = clamp(Math.min((u - p.tF - .35) * 4, (Math.min(p.need - .25, K.fix ? p.t0 + .1 : 1e9) - u) * 4), 0, 1);
  },
  /* 出站：過了牆尾就加速，沿一條平順的線一路併回賽道邊上（以前是先急煞、再慢慢滑出去） */
  outAt: function (T, q) { var P = T.pit, n = T.n; return Math.min(lerp(P.lane, T.hw - 1.5, smooth(P.i2, P.i3, q)), T.wallAt(((Math.round(q) % n) + n) % n, P.side) - 1.7); },
  /* 這條線每一點最快能開多快：把路本身的彎和往旁邊併的彎加在一起，用六成抓地力過彎；往回推，該先減速的地方才來得及 */
  outV: function (c, T, q) {
    var P = T.pit, n = T.n, m = Math.round(this.mu(c) * 25) / 25, A = T.pitX || (T.pitX = {}), V = A[m], a = P.i2 - 30, N = P.i3 + 16 - a, i, s = this;
    if (!V) { var at = function (k) { var j = ((k % n) + n) % n, w = P.side * (k > P.i3 ? T.hw - 1.5 : k < P.i2 ? P.lane : s.outAt(T, k)); return [T.x[j] + T.lx[j] * w, T.z[j] + T.lz[j] * w]; }; V = A[m] = new Float32Array(N + 1);
      for (i = N; i >= 0; i--) { var u = at(a + i - 5), v = at(a + i), w = at(a + i + 5), x1 = v[0] - u[0], z1 = v[1] - u[1], x2 = w[0] - v[0], z2 = w[1] - v[1], L = (Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2, k = Math.abs(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2)) / L; V[i] = Math.min(60, Math.sqrt(.6 * m * G / Math.max(k, 1e-4)), i < N ? Math.sqrt(V[i + 1] * V[i + 1] + 2 * .4 * m * G * T.ds) : 60); } }
    return this.at(V, T, (q - a) * T.ds);
  },
  offset: function (r, T) { var P = T.pit, p = r.pit, bx = P.boxes[p.box], e = T.hw - 1.5, tp = Math.min(20 / T.ds, (P.boxes[1] - P.boxes[0]) * 0.9), W = p.W || 42, q0 = p.q0, D = q0 == null || Math.abs(p.D) < .15 ? 0 : p.D; return function (k) { var b = base(k); return D ? b + D * (1 - smooth(q0, q0 + p.F, T.rel(k))) : b; }; function base(k) {
    var q = T.rel(k); if (q < P.i0) return lerp(T.line[k], P.side * e, smooth(P.i0 - W, P.i0 - 3, q)); if (q > P.i3) return P.side * e; if (q > P.i2) return P.side * Pit.outAt(T, q);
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
      if (p.want && r.fin != null) p.want = false; if (p.want && this.last(r, T, laps)) { p.want = false; if (say) say('last', r); }
      if (p.want && p.late !== lapN && !c.air && (ent < Math.max(70, Math.min(320, 14 + 1.12 * this.slide(P.side * (T.hw - 1.5) - r.d, Math.max(v, 14), this.mu(c)))) || ent < 880 && v > this.at(this.prof(c, T, .55), T, ent - 14 - v * .3))) { if (this.can(r, T, ent)) { this.take(r, T, ent); p.skip = false; if (say) say('call', r); } else { p.late = lapN; if (say) say('late', r); } }
      else if (r.me && r.d * P.side > T.hw + 1.6 && q > P.i0 + 8 && q < P.i2 - 4 && r.face > 0.7 && v > 2 && r.moved) { this.take(r, T, 0); p.skip = q > P.boxes[p.box] - 14 || r.fin != null || !!laps && this.left(r, T, laps) < T.length * .5; if (say) say('call', r); }
      if (!p.st) return false;
    }
    r.moved = true; r.stuck = 0; p.inLane = Math.abs(r.d) > P.m - 0.4; var bx = P.boxes[p.box], dB = (bx - q) * ds, cap;
    /* 自動駕駛接手之後才沒油：等兩秒就推回格子裡，不然車子會永遠停在那裡 */
    if (p.st !== 'stop' && c.use.fuel && c.fuel <= 0 && Math.abs(r.v) < 1.5 && r.fin == null && (r.me || r.ai)) { if ((p.dry = (p.dry || 0) + dt) > 2) { p.dry = 0; this.tow(r, T); if (say) say('tow', r); return true; } } else p.dry = 0;
    if (p.st === 'stop') {
      p.t += dt; var K = p.plan; if (p.fuelLeft > 0 && p.t > TEAMS[p.team].plug) { var a = Math.min(p.fuelLeft, c.s.tank / RIG.FILL * dt, c.s.tank - c.fuel); c.fuel += a; p.fuelLeft -= Math.max(a, 1e-4); r.fuelL = c.fuel; if (c.fuel >= c.s.tank - 1e-3) p.fuelLeft = 0; }
      if (K.tyre && !p.fitted && p.t > p.tT) { p.fitted = true; c.fit(K.tyre, 72); r.tdist = 0; if (say) say('tyre', r); }
      if (K.fix && !p.fixed && c.damage + (c.hurt ? 1 : 0) > 0 && p.t > p.t0) { c.mend(clamp((p.t - p.t0) / Math.max(p.need - 1 - p.t0, .1), 0, 1)); p.had = c.hurt.Z.length > 0; p.zs = c.hurt.Z.slice(); } // 看得到的修復過程
      if (p.t >= p.need && p.fuelLeft <= 0) { if (K.fix && !p.fixed) { p.fixed = true; c.repair(); if (say) say('fix', r); }
        var busy = R.some(function (o) { if (o === r || Math.abs(o.d) < P.m || o.d * P.side < 0 || !o.pit || o.pit.st === 'stop') return false; var g = AI.gap(o, r, T); return g > -9 && g < 9 + Math.max(o.v, 0) * 1.6 && (o.v > 0.8 || o.pit.st === 'out'); });
        p.clr = Math.min(1, (p.clr || 0) + dt / 0.75); // 工作人員先退到兩側，前方淨空才放行
        p.gapT = busy && p.clr >= 1 ? (p.gapT || 0) + dt : 0; // 等旁邊的車先過，等了幾秒（畫面上會說明）
        if (!busy && p.clr >= 1) { p.st = 'out'; p.n++; p.log.push({ lap: Math.max(1, Math.floor(r.prog / n) + 1), tyre: K.tyre, fuel: K.fuel, t: p.t }); p.want = false; if (say) say('go', r); } }
      return true;
    }
    if (p.st === 'in' && !p.skip) { if (Math.abs(dB) < 0.9 && v < 0.35) { var t = TEAMS[p.team]; p.plan = this.plan(r, T, laps, choice); p.bad = p.plan.tyre && Math.random() < t.err; p.badW = Math.random() * 4 | 0; var tm = this.time(c, p.team, p.plan); if (!tm.fuel) p.plan.fuel = 0; p.tF = tm.fuel; p.tT = p.plan.tyre ? p.tF + t.tyre * (0.92 + Math.random() * 0.16) + (p.bad ? t.slip : 0) : 0; p.fuelLeft = p.plan.fuel; p.need = Math.max(p.tT + (p.tT ? 0.3 : 0), p.tF, 0.8) + tm.fix + (p.tow ? 6 : 0); p.tow = false; p.had = false; p.t = 0; p.t0 = Math.max(p.tT, p.tF, .7); p.clr = 0; p.gapT = 0; p.fitted = p.fixed = false; p.st = 'stop'; if (say) say('stop', r); return true; } if (dB < -2.5) p.skip = true; }
    if (q > P.i3 || p.st === 'out' && (q > P.i3 - 1 || q > (P.i2 + P.i3) / 2 && Math.abs(r.d) < T.hw - .9 && r.face > .995)) { /* 整台車已經在賽道上、方向也擺正了，就把車交還 */ if (q < P.i3 + 40) { p.st = ''; p.want = false; p.inLane = false; if (r.ai) { r.ai.tgt = r.d; r.ai.st = 'line'; } if (say) say('end', r); return false; } }
    // 車速：入口前減到速限、車道內 80 km/h、停進自己的格子
    if (p.st === 'in' && q > P.i0 - 24 / ds && q < P.i0 + 2 && v > vt + 8) { p.st = ''; p.late = Math.floor((r.prog - P.i0 - 6) / n); if (say) say('late', r); return false; } // 被撞或打滑，沒慢下來：放棄這次，車子留在賽道上
    if (q < P.i0) cap = this.at(this.prof(c, T, p.k || .55), T, ent - v * .4); else if (q < P.i1 + 4) { cap = vt; /* 快到牆頭了還沒橫移到位：先慢下來再轉進去 */ var dn = (P.i1 - q) * ds - 2.5, nd = P.m + 1.5 - r.d * P.side; if (dn > 0 && nd > 0) cap = lerp(vt, Math.min(vt, 4), clamp((nd / dn - .16) / .2, 0, 1)); } else cap = q < P.i2 - 28 ? P.limit : Math.min(q < P.i2 ? P.limit : 99, this.outV(c, T, q));
    if (p.st === 'in' && !p.skip) cap = Math.min(cap, dB > 0.25 ? Math.max(0.9, Math.sqrt(2 * 3.4 * mu * Math.max(dB - 0.4, 0))) : 0);
    R.forEach(function (o) { if (o === r) return; var g = AI.gap(r, o, T); if (g < 0.5 || g > 60 || Math.abs(o.d - r.d) > (p.inLane && o.pit && o.pit.st === 'out' ? 4 : 2.1)) return; if (o.pit && o.pit.st === 'stop' && Math.abs(r.d) < P.lane + 1 && Math.abs(o.d) > P.box - 1) return; cap = Math.min(cap, Math.sqrt(Math.max(o.v, 0) * Math.max(o.v, 0) + 2 * 4 * mu * Math.max(g - 6.2, 0)) * (g < 5.6 ? 0.4 : 1)); });
    p.cap = Math.max(cap, 0.02);
    /* 車道裡動不了：自己被卡住 4 秒，或排在不動的車後面 14 秒，就往前找第一個空位放（只看原地的話，後面貼著一台車就永遠放不了，整排跟著卡死） */
    p.jam = v < 0.4 && cap > 1.5 ? (p.jam || 0) + dt : 0; p.wait = v < 0.4 ? (p.wait || 0) + dt : 0;
    if (p.jam > 4 || p.wait > 14) { var of = this.offset(r, T), far = p.st === 'in' && !p.skip ? Math.max(0, dB - 3) : 1e9; p.jam = p.wait = 0;
      for (var m = 0; m <= 48 && m <= far; m += 3) { var k = (r.loc.i + Math.round(m / ds)) % n, d = of(k), gm = (k - r.loc.i + n) % n * ds; if (R.some(function (o) { return o !== r && Math.abs(AI.gap(r, o, T) - gm) < 5.4 && Math.abs(o.d - d) < 2.3; })) continue; c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); break; } }
    return true;
  },
  drive: function (r, T) { var c = r.car, p = r.pit; if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); if (p.st === 'stop') { c.in.throttle = 0; c.in.brake = 1; c.in.steer = 0; c.in.hand = 0; return; } var of = this.offset(r, T), P = T.pit, qn = T.rel(r.loc.i), ei = p.ei || 0, e0 = ei; if (p.st === 'in' && qn > P.i0 - 40 && ei * P.side < -.15) e0 = -.15 * P.side; /* 進站時絕不往牆頭那邊補 */ var ld = p.st === 'in' && qn < P.i1 + 3 ? Math.round(4 * smooth(P.i0 - 26, P.i0 - 8, qn)) : 0; /* 切進車道時車子總會落後路線半公尺多，提早 6 公尺看路線剛好補回來 */ var o = T.drive(c, { off: 0, pace: 0.85, brk: 1, cap: p.cap, path: function (k) { return of(k + ld) + e0; } }), er = of(o.i) - o.d;
    /* 撞壞的車會自己往旁邊偏：偏掉的量慢慢補回來，才不會擦到維修道的牆頭 */ if (r.v > 2 && c.dmg.total > .02 && Math.abs(of(o.i + 12) - of(o.i)) + Math.abs(of(o.i + 5) - of(o.i)) < .3) p.ei = clamp(ei + (Math.abs(er) > .15 ? er - .15 * Math.sign(er) : 0) * .011 - ei * .0015, -1.4, 1.4); // 只在直走時累積；橫移中車子本來就會走在路線前面
   
    if (!p.inLane && c.in.brake > .1) { var v = Math.max(r.v, 0), u = Math.min(1, v * v * Math.abs(T.lc[c.lo.i]) / (this.mu(c) * G)); c.in.brake *= Math.max(.3, Math.sqrt(1 - u * u)); } } // 彎中煞車留抓地力給轉向
};
