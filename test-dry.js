/* 進站的五個時間點突然沒油：車子會不會被推進自己的格子、加好油再開出來，不會永遠停在半路。
   執行：jsc physics.js fly.js track.js ai.js pit.js test-dry.js -- <賽道,賽道> */
var a = typeof arguments !== 'undefined' ? arguments : [], bad = 0;
(a[0] ? a[0].split(',') : ['forest', 'coast', 'alpine', 'city', 'sakura', 'desert', 'volcano', 'oval']).forEach(function (tid) {
  var T = new Track(tid), out = [];
  [['入口前200', function (r, P) { return r.pit.st === 'in' && r.pit.ent < 200; }], ['入口前40', function (r, P) { return r.pit.st === 'in' && T.rel(r.loc.i) > P.i0 - 40 / T.ds; }], ['車道裡', function (r, P) { return r.pit.st === 'in' && r.pit.inLane; }], ['格子前20', function (r, P) { return r.pit.st === 'in' && (P.boxes[r.pit.box] - T.rel(r.loc.i)) * T.ds < 20; }], ['出站時', function (r, P) { return r.pit.st === 'out'; }]].forEach(function (K, ki) {
    var c = new Car(CARS.t86, T, 'dry'), P = T.pit, k0 = ((P.i0 - Math.round(900 / T.ds)) % T.n + T.n) % T.n, r = { me: ki % 2 === 0, car: c, id: 't86', name: 'x', per: DRIVERS[0], prog: k0 - T.n, lastI: k0, stuck: 0, fin: null }, t = 0, n = 0, ev = [], cut = false, tc = 0, p0 = 0, done = false, laps = 5, top = null, lp = 0;
    c.use = Pit.use('one', T, laps, c.s); c.fuel = c.s.tank * .5; c.place(T.x[k0], T.z[k0], T.hd[k0]); c.fit('med', 60); AI.init(r, 0, .9); Pit.init(r, 2, 'clock'); r.pit.want = true;
    var ch = { ty: 'med', fu: 'fit', fix: false };
    while (t < 200 && !done) {
      if (n % 17 === 0) { AI.sense([r], T); r.ctl = Pit.update(r, [r], T, 1 / 60, laps, r.me ? ch : null, function (e) { ev.push(e); }); if (!r.ctl) AI.think(r, [r], T, 1 / 60, false, []); var d = r.loc.i - r.lastI; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; r.lastI = r.loc.i; var A = Math.floor(r.prog / T.n); r.prog += d; if (Math.floor(r.prog / T.n) > A) lp++; if (!r.ctl && r.stuck > 4 && c.fuel <= 0) { Pit.tow(r, T); ev.push('TOW'); } if (!r.ctl && r.me && c.fuel <= 0 && c.speed() < 2) { Pit.tow(r, T); ev.push('TOWme'); } }
      if (n % 9 === 0) { if (r.ctl) Pit.drive(r, T); else AI.drive(r, T); }
      if (!cut && r.loc && K[1](r, P)) { cut = true; c.fuel = 0; tc = t; p0 = r.prog; }
      if (cut && !r.pit.st && ev.indexOf('end') >= 0) done = true;
      c.step(); c.impact = 0; t += DT; n++;
    }
    var ok = done && c.fuel > 1 && (ev.indexOf('tow') >= 0 || ev.indexOf('TOW') >= 0 || ev.indexOf('TOWme') >= 0 || ki === 4 || ki === 3); if (!ok) bad++;
    out.push((ok ? '  OK  ' : ' FAIL ') + K[0] + ' ' + (t - tc).toFixed(0) + 's 前進' + ((r.prog - p0) * T.ds).toFixed(0) + 'm 過線' + lp + ' ' + ev.join('>') + ' 油' + c.fuel.toFixed(0));
  }); print('== ' + tid + '\n' + out.join('\n'));
}); print(bad ? bad + ' 項失敗' : '全部通過');
