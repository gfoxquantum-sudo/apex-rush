/* 獎金平衡測試：獎金要照時間給、難的圖給得多、沒有哪張圖特別好刷。
   執行：jsc physics.js fly.js track.js parts.js progress.js career.js season.js test-pay.js */
var bad = 0, ok = function (n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }, L = Object.keys(Pay.PAR), W = {};
Object.keys(TRACKS).forEach(function (k) { var T = new Track(k); if (T.def.school) return; var p = T.profile(1.1, 1), t = 0, v = T.def.arena ? 62 : TRACKS[k].hwy ? 55 : 58; for (var i = 0; i < T.n; i++) t += T.ds / Math.min(p[i], v); t *= 1.12; if (!(Math.abs(t - Pay.PAR[k]) < 3)) ok(k + ' 標準時間 ' + t.toFixed(0) + ' 和表上 ' + Pay.PAR[k] + ' 不同', false); });
var rate = function (t, p, laps, lv) { var A = MAPS.list.indexOf(t) >= 0; return (Pay.finish({ t: t, laps: laps, p: p, n: 8, lv: lv }) + (A ? 25 * 120 + 4 * 400 : Pay.clean(t, laps))) / (Pay.PAR[t] * laps / 60 + .5); };
L.forEach(function (k) { var A = MAPS.list.indexOf(k) >= 0; W[k] = rate(k, 1, A ? 2 : 3, 1); print('  ' + k + ' 每分鐘 第一名 ' + Math.round(W[k]) + '，第五名 ' + Math.round(rate(k, 5, A ? 2 : 3, 1))); });
var C = L.filter(function (k) { return MAPS.list.indexOf(k) < 0 && !/^hw/.test(k); }).map(function (k) { return W[k]; }); ok('賽道之間差不到三成', Math.max.apply(0, C) / Math.min.apply(0, C) < 1.3); ok('短圈的橢圓場不是最好賺的', W.oval <= Math.min.apply(0, C) + 1);
ok('越貴的道具地圖賺越多', MAPS.list.every(function (k, i) { return !i || W[k] > W[MAPS.list[i - 1]]; }));
ok('跑 1 圈和跑 10 圈每分鐘差不多', rate('forest', 1, 10, 1) / rate('forest', 1, 1, 1) < 1.25 && rate('forest', 1, 10, 1) >= rate('forest', 1, 1, 1) * .95);
ok('名次越好越多，最後一名也有三成', Pay.PF.every(function (v, i) { return v >= .3 && (!i || v < Pay.PF[i - 1]); })); ok('和朋友比賽不會比單機普通難度少', Pay.finish({ t: 'forest', laps: 2, p: 1, n: 2, net: 1 }) >= Pay.finish({ t: 'forest', laps: 2, p: 1, n: 8, lv: 1 }) * .9);
ok('計時賽：故意慢跑再進步划不來', Pay.time('forest', 130, 80) < Pay.time('forest', 84, 80) * .15); ok('計時賽一圈不會比比賽好賺', Pay.time('forest', 80, 80) < W.forest * 80 / 60);
var last = 0; CAREER.forEach(function (c, i) { var s = c.E.reduce(function (a, e) { return a + e.pay; }, 0); print('  生涯第 ' + (i + 1) + ' 章共 ' + s); ok('後面的章節獎金更多', s > last * 1.3); last = s; });
var cars = Object.keys(CARS).map(function (k) { return CARS[k].price; }), sum = cars.reduce(function (a, b) { return a + b; }, 0) + MAPS.price.reduce(function (a, b) { return a + b; }, 0), top = Math.max.apply(0, cars), med = 9000 * .78; print('  全部車和地圖 ' + sum + '：普通難度常拿第二名約 ' + (sum / med / 60).toFixed(1) + ' 小時（還沒算任務、生涯、挑戰）；最貴的車 ' + (top / rate('forest', 1, 3, 2)).toFixed(0) + ' 分鐘（專家難度第一名）'); ok('最貴的車一小時內買得到', top / rate('forest', 1, 3, 2) < 60);
print(bad ? bad + ' 項失敗' : '全部通過');
