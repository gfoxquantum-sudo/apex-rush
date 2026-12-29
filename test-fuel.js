/* 每台車單獨跑兩圈的實際油耗（公升／公里，倍率 1），用來校正 pit.js 的 RIG.BURN：讓每台車一箱油跑一樣遠。
   執行：jsc physics.js fly.js track.js ai.js pit.js test-fuel.js -- <賽道,賽道> */
var a = typeof arguments !== 'undefined' ? arguments : [], tr = (a[0] || 'forest,coast,oval').split(',');
Object.keys(CARS).forEach(function (id) {
  var out = [0, 1].map(function (own) { return tr.map(function (tid) {
    var T = new Track(tid), c = new Car(own ? CARS[id] : balance(CARS[id], CARS.fr), T, 'dry'), k = 5; c.use = USE.real; c.fuel = c.s.tank; c.place(T.x[k], T.z[k], T.hd[k]); c.fit('med', 60); var L = {}, last = k, p = 0, f0 = 0, s0 = 0, t = 0, n = 0;
    while (p < T.n * 2.1 && t < 900) { if (n++ % 10 === 0) { if (c.gear < 1 && c.shiftT <= 0) c.shift(1 - c.gear); T.drive(c, { off: 0, pace: .92, brk: 1 }); T.locate(c.p[0], c.p[2], L); var d = L.i - last; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; last = L.i; if (p < T.n * .5 && p + d >= T.n * .5) { f0 = c.fuel; s0 = p; } p += d; } c.step(); t += DT; }
    return (f0 - c.fuel) / ((p - s0) * T.ds) * 1000; }); }), s = CARS[id], e = 0.42 * s.mass / 1400 * s.eat;
  print(id + ' 公式 ' + e.toFixed(3) + ' 平衡後 ' + out[0].map(function (x) { return (x / e).toFixed(2); }) + ' 原廠 ' + out[1].map(function (x) { return (x / e).toFixed(2); }));
});
