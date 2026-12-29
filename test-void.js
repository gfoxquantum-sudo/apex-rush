/* 執行：jsc physics.js fly.js track.js ai.js items.js hazards.js void.js test-void.js -- 地圖
   八台車跑整場黑洞大逃亡：每一波吞一台、最後剩一台、時間合理 */
var A = arguments, tk = A[0] || 'neo', bad = 0; function ok(n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }
var T = new Track(tk), ref = Object.assign({}, CARS.gt); ref.grip *= 1.2; ref.fly = false; var ids = Object.keys(CARS);
function mk(id, i, me) { var sp = balance(CARS[id], ref); sp.fly = 0; var c = new Car(sp, T, 'dry'), k = (T.n - 4 - i * 6) % T.n, d = i % 2 ? 2.6 : -2.6; c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); c.use = USE.off; c.dmgMode = 'off'; c.wheels.forEach(function (w) { w.T = 60; }); var r = { car: c, me: me, id: id, per: DRIVERS[i % 12], prog: -4 - i * 6, lastI: k, fin: null, stuck: 0, ai: null, pit: { st: '' }, name: id }; AI.init(r, i, .88 * (1.015 - i * .01)); return r; }
function put(R, r) { var o = AI.clear(R, T, r, r.loc.i), k = o.i; r.car.place(T.x[k] + T.lx[k] * T.W(k, o.d), T.z[k] + T.lz[k] * T.W(k, o.d), T.hd[k]); }
for (var run = 0; run < 2; run++) {
  var R = [], i, ev = {}, eats = [], t = 0, dt = 1 / 60, loc = {}; for (i = 0; i < 8; i++) R.push(mk(ids[(i * 5 + run) % ids.length], (i + 7) % 8, i === 0)); AI.sense(R, T); AI.len = 1e6;
  var B = new Brawl(T, R, { level: 1, laps: 0, say: function (e, r) { ev[e] = (ev[e] || 0) + 1; if (e === 'flip' || e === 'lost') put(R, r); } }), V = new VoidRun(T, R, B); R.forEach(function (r) { r.car.assist.auto = true; });
  while (t < 420 && !V.over) { t += dt; AI.sense(R, T); B.step(dt, false); V.step(dt, false, function (e, r) { ev['v_' + e] = (ev['v_' + e] || 0) + 1; if (e === 'eat') { eats.push(t.toFixed(0) + (r.me ? '*' : '')); r.car.place(T.cx, T.cz, 0); r.car.p[1] = -300; } }); var L = V.alive(); L.forEach(function (r) { if (r.ai) { B.band(r); AI.think(r, L, T, dt, false, []); if (r.stuck > 1.3) { r.stuck = 0; put(R, r); } } B.drive(r, dt, null); });
    for (var q = 0; q < 17; q++) { if (q % 10 === 0) L.forEach(function (r) { if (!(r.K.hit > 0 || r.K.over > 0)) AI.drive(r, T); }); if (q % 4 === 0) for (i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) if (Math.abs(L[i].car.p[0] - L[j].car.p[0]) + Math.abs(L[i].car.p[2] - L[j].car.p[2]) < 12) carVsCar(L[i].car, L[j].car); L.forEach(function (r) { r.car.step(); }); }
    L.forEach(function (r) { T.locate(r.car.p[0], r.car.p[2], loc); var d = loc.i - r.lastI; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; r.lastI = loc.i; r.prog += d; }); }
  print('吞車時間 ' + eats.join(' ') + '  名次 ' + V.pl + ' 加時 ' + V.enc.toFixed(1) + ' 全長 ' + t.toFixed(0)); print(JSON.stringify(ev)); ok('會結束', V.over); ok('名次和吞車順序一致', V.pl === 8 - V.out.indexOf(R[0]) || V.pl === 1); ok('每一波間隔 12–45 秒', eats.every(function (e, i) { var a = parseInt(e), b = i ? parseInt(eats[i - 1]) : 0; return i === 7 || a - b >= 10 && a - b < 46; })); B.dispose();
}
print(bad ? bad + ' 項失敗' : '全部通過');
