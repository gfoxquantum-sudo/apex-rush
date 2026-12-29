/* 改裝測試：原廠和全改裝各跑一圈，全改裝要更快、不失控、不出現壞數字。
   執行：jsc physics.js fly.js parts.js track.js test-parts.js -- <賽道> */
var a = typeof arguments !== 'undefined' ? arguments : [], tr = a[0] || 'forest', T = new Track(tr), fail = 0;
function lap(id, t) { var c = new Car(Tune.spec(id, t), T, 'dry'), k = T.n - 8, n = 0, last = k, prog = -8, t0 = 0, s = 0, dmg = 0; c.fuel = c.s.tank * .5; c.place(T.x[k], T.z[k], T.hd[k]); c.wheels.forEach(function (w) { w.T = 85; });
  while (s < 260) { if (n++ % 9 === 0) { T.drive(c, { off: 0, pace: .92 }); var L = T.locate(c.p[0], c.p[2], {}), d = L.i - last; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; prog += d; last = L.i; if (prog >= T.n) break; } c.step(); s += 1 / 1000; if (!(Math.abs(c.p[1]) < 500)) return { t: NaN, d: 9 }; } return { t: s, d: c.damage }; }
Object.keys(CARS).forEach(function (id) { var f = Tune.blank(); PARTS.forEach(function (p) { if (Tune.has(p, id)) f[p.k] = 3; }); var A = lap(id, Tune.blank()), B = lap(id, f), ok = B.t < A.t && B.d < .1; if (!ok) fail++; print((ok ? '  OK  ' : ' FAIL ') + id + ' 原廠 ' + A.t.toFixed(1) + ' s（損 ' + A.d.toFixed(2) + '），全改裝 ' + B.t.toFixed(1) + ' s（損 ' + B.d.toFixed(2) + '）'); });
print(fail ? fail + ' 項沒過' : '全部通過');
