/* 電腦車手測試：六台車跑兩圈，統計超車、閃避、碰撞。
   執行：/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc physics.js track.js ai.js test-ai.js */
var fail = 0, only = typeof arguments !== 'undefined' && arguments[0];
function race(tid, ref, wx, laps, slowMe) {
  var T = new Track(tid), R = [], ids = ['fr', 'ff', 'awd'], t = 0, hold = false, st = {}, over = 0, big = 0, order = null, i;
  for (i = 0; i < 6; i++) { var id = i ? ids[i % 3] : ref, c = new Car(balance(CARS[id], CARS[ref]), T, wx), slot = i ? i - 1 : 5, k = (T.n - 4 - slot * 6) % T.n, d = (slot % 2 ? -2.6 : 2.6) * Math.min(1, T.hw / 6); c.place(T.x[k] + T.lx[k] * d, T.z[k] + T.lz[k] * d, T.hd[k]); c.wheels.forEach(function (w) { w.T = c.w.air + 28; }); R.push({ car: c, me: !i, name: i ? DRIVERS[i - 1].n : '你', per: DRIVERS[i - 1], prog: k - T.n, lastI: k, stuck: 0, resc: 0, fin: null, sec: {} }); if (i) AI.init(R[i], i, 0.88); }
  for (var n = 0; n < 300; n++) R.forEach(function (r) { r.car.in.brake = 1; r.car.step(); });
  while (t < 260 * laps) {
    AI.sense(R, T); if (Math.round(t * 60) % 6 === 0) slipstream(R.map(function (r) { return r.car; }));
    R.forEach(function (r) { if (r.ai) { AI.think(r, R, T, 1 / 60, false, []); r.sec[r.ai.st] = (r.sec[r.ai.st] || 0) + 1 / 60; if (r.stuck > 6) { var L = T.locate(r.car.p[0], r.car.p[2], {}); r.car.place(T.x[L.i], T.z[L.i], T.hd[L.i]); r.stuck = 0; r.resc++; r.ai.tgt = 0; } } });
    for (n = 0; n < 17; n++) { if (n % 9 === 0) R.forEach(function (r) { if (r.ai) AI.drive(r, T); else { T.drive(r.car, { off: 0, pace: 0.8, cap: slowMe ? 22 : 0 }); } }); for (i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) { var A = R[i].car, B = R[j].car; if (Math.abs(A.p[0] - B.p[0]) + Math.abs(A.p[2] - B.p[2]) < 10) carVsCar(A, B); } R.forEach(function (r) { r.car.step(); if (r.car.impact > 3) { big++; } r.car.impact = 0; }); }
    t += 0.017; R.forEach(function (r) { var d = r.loc.i - r.lastI; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; r.lastI = r.loc.i; r.prog += d; if (r.fin === null && r.prog >= laps * T.n) r.fin = t; });
    var o = R.slice().sort(function (a, b) { return b.prog - a.prog; }).map(function (r) { return R.indexOf(r); }).join(''); if (t > 8 && order && o !== order) over++; order = o; if (R.every(function (r) { return r.fin !== null; })) break;
  }
  print('\n' + tid + ' ' + ref + ' ' + wx + (slowMe ? '（玩家龜速擋路）' : '') + '：名次變動 ' + over + '，重撞 ' + big);
  R.forEach(function (r) { print('  ' + r.name + ' ' + (r.per ? r.per.t : '') + '  完賽 ' + (r.fin === null ? '未完' : r.fin.toFixed(1)) + '  車損 ' + r.car.damage.toFixed(2) + '  吊回 ' + r.resc + '  ' + Object.keys(r.sec).map(function (k) { return k + ' ' + r.sec[k].toFixed(0); }).join(' ')); });
  var bad = R.filter(function (r) { return r.ai && r.fin === null; }).length; if (bad) { fail++; print('  FAIL 有 ' + bad + ' 台沒完賽'); } return over;
}
var L = [['forest', 'fr', 'dry', 2, 0], ['coast', 'ff', 'dry', 2, 1], ['city', 'awd', 'dry', 1, 0], ['alpine', 'fr', 'dry', 1, 1], ['forest', 'awd', 'wet', 1, 0], ['alpine', 'awd', 'snow', 1, 0]];
L.forEach(function (a, i) { if (!only || +only === i) race.apply(null, a); }); print(fail ? '失敗 ' + fail : '全部通過');
