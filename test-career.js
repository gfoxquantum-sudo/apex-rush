/* 執行：jsc physics.js fly.js track.js season.js career.js test-career.js */
var bad = 0; function ok(n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }
var S = Career.fresh(); ok('一開始只開第一章', Career.open(S, 0) && !Career.open(S, 1)); ok('決賽先鎖著', !Career.can(S, 0, 4)); ok('第一場可以跑', Career.next(S) === '0.0');
CAREER.forEach(function (c, i) { ok(c.n + ' 對手車款都存在', c.pool.every(function (k) { return CARS[k]; }) && CARS[c.ref]); c.E.forEach(function (e) { var T = TRACKS[e.track]; if (!T || !!T.hwy !== (e.k === 'road' || e.k === 'duel')) ok(e.n + ' 賽道不對', false); }); ok(c.n + ' 最後一場是決賽', c.E[4].end && c.E.length === 5); });
var r = Career.score(S, '0.0', 1); ok('第一名三顆星、拿全部獎金', r.got === 3 && r.pay === 6000); r = Career.score(S, '0.0', 1); ok('重跑不再給生涯獎金', r.pay === 0); r = Career.score(S, '0.1', 5); ok('第五名沒有星', r.got === 0);
r = Career.score(S, '0.1', 3); ok('第三名一顆星', r.got === 1); r = Career.score(S, '0.2', 2); ok('兩個檢查點兩顆星', r.got === 2); ok('六顆星打開決賽', Career.can(S, 0, 4)); r = Career.score(S, '0.4', 3); ok('決賽有星就開第二章', r.next === 1 && Career.open(S, 1));
ok('下一場是第一章沒跑過的那場', Career.next(S) === '0.3'); var g = Career.score(S, '4.4', 1); ok('最後決賽送飛天車', g.gift === 'sky' && !Career.score(S, '4.4', 1).gift); ok('滿星 75', Career.max() === 75);
['coast', 'city', 'forest', 'alpine', 'sakura', 'desert', 'volcano', 'oval'].forEach(function (k) {
  /* 飛行環：用簡單的自動駕駛飛一圈，看金牌時間合不合理 */
  var T = new Track(k), c = new Car(CARS.sky, T, 'dry'), i0 = T.n - 12, Q = new SkyRun(T), prog = -12, last = i0, t = 0, g = {}, L = {}; c.flyFree = true; c.place(T.x[i0], T.z[i0], T.hd[i0]); for (var i = 0; i < 300; i++) c.step(); c.fly(true);
  while (!Q.over && t < 200) { for (var j = 0; j < 20; j++) c.step(); t += .02; T.locate(c.p[0], c.p[2], L); var d = L.i - last; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; prog += d; last = L.i;
    var R = Q.R[Q.i] || Q.R[Q.R.length - 1], v = c.speed(), look = Math.round((8 + v * .6) / T.ds), a = (L.i + look) % T.n, f = clamp((prog + look - (Q.i ? Q.R[Q.i - 1].k : 0)) / (R.k - (Q.i ? Q.R[Q.i - 1].k : 0)), 0, 1), dd = (Q.i ? Q.R[Q.i - 1].d : 0) * (1 - f) + R.d * f, x = T.x[a] + T.lx[a] * dd - c.p[0], z = T.z[a] + T.lz[a] * dd - c.p[2], F = c.toWorld([0, 0, 1]), e = Math.atan2(x * F[2] - z * F[0], x * F[0] + z * F[2]);
    c.in.stick = clamp(e * 2.4, -1, 1); var vm = 99; for (var m = 0; m < 130; m += 6) { var kp = Math.abs(Math.atan2(Math.sin(T.hd[(L.i + m + 8) % T.n] - T.hd[(L.i + m) % T.n]), Math.cos(T.hd[(L.i + m + 8) % T.n] - T.hd[(L.i + m) % T.n]))) / (8 * T.ds); vm = Math.min(vm, Math.sqrt(6 / Math.max(kp, 1e-4) + 2 * 5 * m * T.ds)); } c.in.throttle = v < vm ? 1 : 0; c.in.brake = v > vm + 1.5 ? clamp((v - vm) * .25, 0, 1) : 0; c.in.lift = clamp((R.h - c.hgt) * .5, -1, 1); if (Math.abs(R.h - c.hgt) < .5) c.in.lift = 0; Q.step(.02, prog, L.d, c.hgt, function () { }); }
  print('    ' + k + ' 用時 ' + Q.time.toFixed(1) + ' 秒，穿過 ' + Q.hit + '/' + Q.R.length + '，獎牌 ' + Q.medal() + '，銅銀金 ' + Q.par.map(function (x) { return x.toFixed(0); }).join('/')); ok(k + ' 飛得完而且拿得到獎牌', Q.over && Q.hit >= Q.R.length * .5 && Q.medal() >= 1);
});
print(bad ? '\n' + bad + ' 項沒過' : '\n全部通過'); if (bad) throw new Error('fail');
