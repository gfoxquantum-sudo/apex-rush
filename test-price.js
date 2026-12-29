/* 價錢測試：越強的車越貴，零件每一級都更貴也更強。執行：jsc physics.js fly.js parts.js test-price.js */
var bad = 0, ok = function (c, m) { if (!c) { bad++; print('  錯  ' + m); } };
var L = Object.keys(CARS).map(function (k) { return { k: k, n: Tune.stats(k, null).pi, p: CARS[k].price, fly: k === 'sky' || k === 'vapor' }; }), G = L.filter(function (c) { return !c.fly; }).sort(function (a, b) { return a.n - b.n; });
G.forEach(function (c, i) { if (i) ok(c.p > G[i - 1].p, G[i - 1].k + ' ' + G[i - 1].p + ' >= ' + c.k + ' ' + c.p); });
L.filter(function (c) { return c.fly; }).forEach(function (c) { G.forEach(function (g) { if (g.n <= c.n) ok(c.p > g.p, '會飛的 ' + c.k + ' 應該比 ' + g.k + ' 貴'); }); });
L.forEach(function (c) { PARTS.forEach(function (p) { if (!Tune.has(p, c.k)) return; for (var l = 1; l < 4; l++) ok(Tune.price(c.k, p, l) > (l > 1 ? Tune.price(c.k, p, l - 1) : 0), c.k + ' ' + p.k + l + ' 價錢'); });
  var all = {}, sum = 0; PARTS.forEach(function (p) { all[p.k] = 3; if (Tune.has(p, c.k)) sum += Tune.price(c.k, p, 3); }); var n = Tune.stats(c.k, all).pi; ok(n > c.n, c.k + ' 全改裝沒有變強'); print('  ' + c.k + ' 強度 ' + c.n + ' 價錢 ' + c.p + '，最高級零件共 ' + sum + '，全改裝強度 ' + n); });
/* 沒有對應零件就不能微調 */
var a = Tune.spec('fr', { sus: 1, ride: 5 }), b = Tune.spec('fr', { sus: 1 }); ok(a.hcg === b.hcg, '沒有絞牙避震卻可以調車高'); ok(Tune.spec('fr', { sus: 2, ride: 5 }).hcg !== Tune.spec('fr', { sus: 2 }).hcg, '有絞牙避震卻不能調車高');
print(bad ? '有 ' + bad + ' 個問題' : '全部通過');
