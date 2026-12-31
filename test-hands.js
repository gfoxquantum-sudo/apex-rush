/* 新手手感測試。執行：jsc physics.js fly.js track.js hands.js test-hands.js */
var bad = 0; function ok(n, c, x) { print((c ? '  OK ' : '  FAIL ') + n + (x === undefined ? '' : '  ' + x)); if (!c) bad++; }
var flat = { query: function (x, z, o) { return Object.assign(o || {}, { h: 0, nx: 0, ny: 1, nz: 0, mu: 1, crr: .01, surf: 0 }); }, locate: function () { return {}; } };
var START = ['kei', 't86', 'lite']; // 和 career.js 的 Career.START 一樣：新手能選的三台車
/* 和 game.js 的 controls() 同一套：全油門起步，方向照 f(t) 按，4 秒後的時速 */
function go(id, f, soft) {
  var c = new Car(CARS[id], flat, 'dry'), k = 0, h = 0, s = c.s, I = c.in; c.place(0, 0, 0); for (var i = 0; i < 400; i++) c.step(); c.guard = soft; c.easy = soft && START.includes(id);
  for (var t = 0; t < 4; t += .01) {
    var w = f(t), v = c.speed(), r = Hands.rate(k, w, v, s.f.kb, soft), va = Math.max(Math.abs(v), 1), pk = s.f.ap[0] * c.w.peak; k += clamp(w - k, -r * .01, r * .01); h = Hands.held(h, w, .01); I.throttle = Math.min(1, I.throttle + .05);
    var full = Math.min(s.maxSteer, Math.atan(s.wb * s.grip * c.w.mu * G / (va * va)) + s.f.ap[0] * .9 * c.w.peak * (1 + (s.f.kb - 1) * .5)), lim = Hands.lock(s, v, I.throttle, h, full, pk, soft), vb = c.toBody(c.v), be = v > 6 ? Math.atan2(vb[0] + c.o[1] * c.a, v) : 0;
    I.steer = clamp((k * lim + clamp(be, -.5, .5) * .75 * (1 - Math.abs(k) * .6)) / s.maxSteer, -1, 1); for (i = 0; i < 10; i++) c.step();
  } return c.speed() * 3.6;
}
var weave = function (t) { return Math.floor(t / .4) % 2 ? 1 : -1; }, tap = function (t) { return t % .5 < .15 ? (Math.floor(t / .5) % 2 ? 1 : -1) : 0; };
['kei', 't86', 'lite', 'ff', 'fr', 'gt'].forEach(function (id) { var a = go(id, weave, false), b = go(id, weave, true), c = go(id, tap, false), d = go(id, tap, true); ok(id + ' 起步左右按不會卡住', b >= a && b > 30, a.toFixed(0) + ' → ' + b.toFixed(0)); ok(id + ' 起步點按加速更順', d > c * 1.2, c.toFixed(0) + ' → ' + d.toFixed(0)); });
/* 新手直線上修方向：反應慢 0.22 秒、看到偏了就點一下（常常按過頭）。20 秒內要能順順加速，也不能打滑 */
function novice(id, seed) {
  var c = new Car(CARS[id], flat, 'dry'), k = 0, h = 0, s = c.s, I = c.in, H = [], press = 0, rest = 0, dir = 0, mb = 0, sd = seed, rnd = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; c.place(-2.6, 0, 0); for (var i = 0; i < 400; i++) c.step(); c.guard = true; c.easy = START.includes(id);
  for (var n = 0; n < 2000; n++) {
    var f = c.toWorld([0, 0, 1]), t = n / 100; H.push([c.p[0], Math.atan2(f[0], f[2]), c.speed(), c.o[1]]);
    if (n % 8 === 0) { var q = H[Math.max(0, n - 22)], v = q[2], dl = 13 + v * .57, a = Math.atan2(3.5 + 1.35 * Math.sin(t * .5) - q[0] - Math.sin(q[1]) * v * .22, dl) - q[1] - q[3] * .25; if (press > 0) press -= .08; else if (rest > 0) rest -= .08; else if (Math.abs(a) > .035) { press = clamp(Math.abs(a) * 2.7 * (.7 + rnd() * .7), .05, .7); dir = Math.sign(a); rest = .2; } }
    var w = press > 0 ? dir : 0, v = c.speed(), r = Hands.rate(k, w, v, s.f.kb, true), va = Math.max(Math.abs(v), 1), pk = s.f.ap[0] * c.w.peak; k += clamp(w - k, -r * .01, r * .01); h = Hands.held(h, w, .01); I.throttle = Math.min(1, I.throttle + .05);
    var full = Math.min(s.maxSteer, Math.atan(s.wb * s.grip * c.w.mu * G / (va * va)) + s.f.ap[0] * .9 * c.w.peak * (1 + (s.f.kb - 1) * .5)), lim = Hands.lock(s, v, I.throttle, h, full, pk, true), vb = c.toBody(c.v), be = v > 6 ? Math.atan2(vb[0] + c.o[1] * c.a, v) : 0;
    I.steer = clamp((k * lim + clamp(be, -.5, .5) * .75 * (1 - Math.abs(k) * .6)) / s.maxSteer, -1, 1); for (i = 0; i < 10; i++) c.step(); mb = Math.max(mb, v > 6 ? Math.abs(Math.atan2(vb[0], vb[2])) * 57.3 : 0);
  } return [c.speed() * 3.6, mb];
}
START.forEach(function (id) { var r = [0, 0], N = [7, 21, 99, 1234, 5, 777, 31, 4242]; N.forEach(function (q) { var x = novice(id, q); r[0] += x[0] / N.length; r[1] = Math.max(r[1], x[1]); }); ok(id + ' 新手邊修方向邊加速，不會卡在低速也不會打滑', r[0] > 75 && r[1] < 25, r[0].toFixed(0) + ' km/h  側滑 ' + r[1].toFixed(0) + '°'); });
var K = CARS.kei, L = function (v, g, h, s) { return Hands.lock(K, v, g, h, .5, .16, s); };
ok('關掉防打轉時舵角完全不變', [0, 3, 8, 15, 40].every(function (v) { return L(v, 1, 0, false) === .5; }) && Hands.rate(.3, 1, 30, 1.3, false) === 3.6 * 1.3 && Hands.rate(.3, 0, 30, 1.3, false) === 6.5 * 1.3);
ok('按久了、放油門、倒車、時速 60 以上都能打到底', L(3, 1, 1.5, true) === .5 && L(3, 0, 0, true) === .5 && L(-2, 1, 0, true) === .5 && L(17, 1, 0, true) === .5);
var j = 0, p = L(0, 1, 0, true); for (var v = 0; v < 25; v += .05) { var q = L(v, 1, 0, true); j = Math.max(j, Math.abs(q - p)); p = q; } ok('舵角隨車速平順變化', j < .02, j.toFixed(4));
ok('高速輕點比較柔、按住還是越來越快', Hands.rate(0, 1, 35, 1.3, true) < 2.5 && Hands.rate(1, 1, 35, 1.3, true) > 4.5);
print(bad ? '失敗 ' + bad : '全部通過');
