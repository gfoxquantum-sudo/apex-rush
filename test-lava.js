/* 執行：jsc physics.js fly.js track.js ai.js hazards.js lava.js items.js test-lava.js
   岩漿：位置安全嗎（永遠有路可以閃）、升溫和降溫的時間合不合理、過熱後會不會自己恢復 */
var bad = 0; function ok(n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }
function car(id, T, i, d) { var sp = balance(CARS[id], CARS.gt); sp.fly = 0; var c = new Car(sp, T, 'dry'); c.use = USE.off; c.dmgMode = 'off'; c.place(T.x[i] + T.lx[i] * T.W(i, d), T.z[i] + T.lz[i] * T.W(i, d), T.hd[i]); return c; }
print('輻射熱 ' + (LAVA.Q / 1e6).toFixed(2) + ' MW，全部壓上去每秒升 ' + (LAVA.Q / LAVA.C).toFixed(1) + ' °C'); ok('每秒升溫 12～25 °C', LAVA.Q / LAVA.C > 12 && LAVA.Q / LAVA.C < 25);
['lav', 'volcano'].forEach(function (id) {
  var T = new Track(id), W = T.hw, B = null; print('== ' + id + '，半寬 ' + W);
  if (T.def.arena) { var c0 = car('gt', T, 0, 0); B = new Brawl(T, [{ car: c0, me: true, id: 'gt', prog: 0, pit: { st: '' } }], { level: 1, laps: 2 }); }
  var V = new Lava(T, B); V.P.sort(function (a, b) { return a.s - b.s; }); V.P.forEach(function (p) { print('  ' + p.s.toFixed(0) + '～' + (p.s + p.L).toFixed(0) + ' 公尺，d ' + Math.min.apply(null, p.l).toFixed(1) + '～' + Math.max.apply(null, p.h).toFixed(1)); });
  ok('有 ' + V.P.length + ' 處岩漿', V.P.length >= (T.def.arena ? 8 : 4));
  ok('兩處之間至少隔 30 公尺', V.P.every(function (p, i) { var q = V.P[i + 1]; return !q || q.s - p.s - p.L > 30; }));
  if (T.def.arena) ok('每一處至少留 5 公尺可以過', V.P.every(function (p) { for (var i = 0; i <= p.N; i++) if (Math.max(W - p.h[i], p.l[i] + W) < 5) return false; return true; }));
  else ok('全部在路肩外，正常跑不會碰到', V.P.every(function (p) { for (var i = 0; i <= p.N; i++) if (Math.min(Math.abs(p.l[i]), Math.abs(p.h[i])) < W + 1.2 && p.l[i] * p.h[i] > 0) return false; return true; }));
  ok('不在護欄外面', V.P.every(function (p) { for (var i = 0; i <= p.N; i++) if (Math.max(Math.abs(p.l[i]), Math.abs(p.h[i])) > T.wallD - .5) return false; return true; }));
  // 停在岩漿上：幾秒過熱；開走後多久恢復
  var p = V.P[1], u = Math.floor(p.N / 2), d = (p.l[u] + p.h[u]) / 2, i0 = Math.round((p.s + p.L / 2) / T.ds) % T.n, c = car('gt', T, i0, d), r = { car: c, pit: { st: '' }, K: null, me: true }, t = 0, ev = [], hot = 0, cold = 0, say = function (e) { ev.push(e); }, dt = 1 / 60, k;
  c.Tw = 92; c.in.brake = 1; for (t = 0; t < 12 && !hot; t += dt) { for (k = 0; k < dt / DT; k++) c.step(); AI.sense([r], T); V.step([r], dt, say); if (r.hot.b > 0) hot = t; }
  print('  停在上面 ' + hot.toFixed(1) + ' 秒過熱，事件 ' + ev.join(',')); ok('2～5 秒過熱', hot > 2 && hot < 5); ok('先提醒再過熱', ev[0] === 'in' && ev[1] === 'burn');
  c = car('gt', T, (i0 + 60) % T.n, 0); c.Tw = LAVA.TOP; r.car = c; for (t = 0; t < 60 && !cold; t += dt) { c.in.brake = 1; for (k = 0; k < dt / DT; k++) c.step(); AI.sense([r], T); V.step([r], dt, say); if (c.Tw < 104) cold = t; }
  print('  離開後 ' + cold.toFixed(1) + ' 秒降到 104 °C 以下'); ok('過熱結束會自己降溫（4～22 秒）', cold > 4 && cold < 22);
  // 高速衝過去：升溫有感但不會馬上過熱
  c = car('gt', T, (Math.round(p.s / T.ds) - 8 + T.n) % T.n, d); c.Tw = 92; c.v[0] = Math.sin(T.hd[i0]) * 38; c.v[2] = Math.cos(T.hd[i0]) * 38; r = { car: c, pit: { st: '' }, K: null, me: true }; var mx = 0; for (t = 0; t < 1.6; t += dt) { for (k = 0; k < dt / DT; k++) c.step(); AI.sense([r], T); V.step([r], dt); mx = Math.max(mx, c.Tw); } print('  時速 137 直接衝過去，最高 ' + mx.toFixed(0) + ' °C'); if (T.def.arena) ok('衝過去會變熱但不會過熱', mx > 96 && mx < 118);
  V.dispose(); ok('收掉之後賽道乾淨', !T.lava);
});
print(bad ? bad + ' 項失敗' : '全部通過');
