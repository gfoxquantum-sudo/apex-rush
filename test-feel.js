/* 執行：jsc physics.js fly.js track.js feel.js test-feel.js */
var bad = 0; function ok(n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }
var T = new Track('forest'), f = new Feel(T, 8), r, i;
f.pos(8, 0, .1, true); ok('起步混亂時不報', f.p === 8); r = f.pos(7, 5, .1); ok('要穩住才算', !r); for (i = 0; i < 9 && !r; i++) r = f.pos(7, 5.1, .1); ok('超過一台', r && r.up && r.n === 1 && r.fresh && f.gain === 1);
r = null; for (i = 0; i < 9 && !r; i++) r = f.pos(5, 7, .1); ok('五秒內連過三台', r && r.n === 3 && f.gain === 3); r = null; for (i = 0; i < 9 && !r; i++) r = f.pos(6, 8, .1); ok('被超過', r && !r.up); r = null; for (i = 0; i < 9 && !r; i++) r = f.pos(5, 9, .1); ok('超回來不重複給獎金', r && r.up && !r.fresh && f.gain === 3);
for (i = 0; i < 40; i++) f.pos(i % 2 ? 4 : 5, 12, .1); ok('並排來回不會亂跳', f.p === 5);
function lap(k, bd) { var g = new Feel(T, 1), V = T.profile(1), s = 0, out = [], dt = .02; while (s < T.n) { var q = g.corner(Math.floor(s), 0, 0, 1, dt, bd); if (q) out.push(q); s += V[Math.floor(s)] * k * dt / T.ds; } return [out, g]; }
var a = lap(1), b = lap(.92), c = lap(.7), e = lap(1, true); print('彎道 ' + T.turns().length + '，評分 ' + a[0].length); ok('開到理想速度就是完美', a[0].length >= T.turns().length - 1 && a[0].every(function (q) { return q.g === 2; }) && a[1].chain === a[0].length); ok('慢一點是不錯', b[0].every(function (q) { return q.g === 1; })); ok('太慢就安靜', c[0].every(function (q) { return !q.g; })); ok('撞車不算', !e[1].perf);
var w = new Feel(T, 1), U = []; [.7, .7, .8].forEach(function (k) { var V = T.profile(1), s = 0; while (s < T.n) { var q = w.corner(Math.floor(s), 0, 0, 1, .02, false); if (q) U.push(q.up); s += V[Math.floor(s)] * k * .02 / T.ds; } }); var n3 = U.length / 3; ok('比自己上一圈快才說', U.slice(0, n3 * 2).every(function (x) { return !x; }) && U.slice(n3 * 2).every(function (x) { return x; }));
ok('下一個目標挑最近的', Feel.near([{ k: .3 }, { k: .9 }, { k: 1 }, { k: .6 }, { k: 0 }]).map(function (q) { return q.k; }).join() === '0.9,0.6'); ok('差一點', Math.abs(Feel.gap([{ t: 60 }, { t: 60.6 }, { t: 70 }], 2) - .6) < 1e-9 && !Feel.gap([{ t: 60 }, { t: 60.6 }, { t: 70 }], 3) && !Feel.gap([{ t: 60 }], 1));
print(bad ? bad + ' 項失敗' : '全部通過');
