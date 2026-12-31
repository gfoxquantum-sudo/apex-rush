/* 計時賽紀錄榜測試：排名、幽靈車曲線、朋友的戰帖（含髒資料）、每一張榜的資料合不合理，最後真的開一圈對照。
   執行：jsc physics.js fly.js track.js ai.js pit.js parts.js replay.js wheel.js net.js records.js recdata.js ghosts.js test-records-gen.js test-records.js */
/* 全域變數的名字不可以和遊戲的常數一樣（例如 G 是重力）：蓋掉之後最後重開的車會動不了 */
var bad = 0; function ok(c, t) { if (!c) { bad++; print('  ✗ ' + t); } }
var S = 7; Math.random = function () { S = S + 0x6D2B79F5 | 0; var x = Math.imul(S ^ S >>> 15, 1 | S); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
var rnd = function (n) { return Math.floor(Math.random() * n); }, same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

/* 地圖、天氣、車種的順序就是存檔和連結的格式，只能往後加，不能調換 */
ok(same(Rec.MAP, ['forest', 'coast', 'sakura', 'desert', 'alpine', 'city', 'volcano', 'oval']) && same(Rec.WX, ['dry', 'wet', 'snow']), '地圖或天氣的順序被改了，舊的連結會對不上');
ok(Rec.CAR.every(function (c) { return CARS[c]; }) && Object.keys(CARS).every(function (c) { return Rec.CAR.indexOf(c) >= 0; }), '有車子沒有紀錄榜'); ok(CIRCUITS.every(function (m) { return Rec.MAP.indexOf(m) >= 0; }), '有賽道沒有紀錄榜');

/* 誰排第幾：每張榜 12 位車手各一次，而且每次都一樣（成績就是照這個順序開出來的） */
var h = 0; Rec.MAP.forEach(function (m) { Rec.WX.forEach(function (x) { Rec.CAR.forEach(function (c) { var W = Rec.who(m, x, c); ok(same(W.slice().sort(function (a, b) { return a - b; }), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), '車手重複 ' + [m, x, c]); W.forEach(function (d) { h = Math.imul(h ^ d, 16777619) + 1 | 0; }); }); }); });
ok(h === 1577105080, '車手的順序變了，成績要重跑：' + h);

/* 文字 ⇄ 位元組 */
for (var i = 0; i < 200; i++) { var B = []; for (var j = rnd(90); j >= 0; j--) B.push(rnd(256)); ok(same(Array.from(Rec.bytes(Rec.text(B))), B), '來回不一樣'); } ok(Rec.bytes('ab!d') === null, '怪字元要擋');

/* 排名 */
(function () {
  var D = RECD, C = Rec.C, T = [], b = new Array(22 * 36).fill(0); for (var k = 0; k < 12; k++) { T.push(100000 - k * 1000); var o = k * 3; b[o] = T[k] >> 16; b[o + 1] = T[k] >> 8 & 255; b[o + 2] = T[k] & 255; } RECD = { 'forest.dry': Rec.text(b) }; Rec.C = {};
  var L = Rec.rows('forest', 'dry', 'kei', null, []); ok(L.length === 12 && L[0].t === 89 && L[11].t === 100 && L[0].lv === 3 && L[11].lv === 0, '基本排名'); ok(Rec.next(L, 0) === L[11], '還沒有成績就從最後一名開始追');
  var F = [{ i: 'a', n: '小明', m: 'forest', x: 'dry', c: 'kei', u: 1, t: 88500, br: 0, q: [] }, { i: 'b', n: 'x', m: 'forest', x: 'wet', c: 'kei', t: 1 }], M = { t: 95, u: 0 }; L = Rec.rows('forest', 'dry', 'kei', M, F);
  ok(L.length === 14 && L[0].fr === F[0] && L.filter(function (r) { return r.me; }).length === 1, '加上自己和朋友'); var me = L.findIndex(function (r) { return r.me; }); ok(L[me + 1].t === 95 && L[me - 1].t === 94, '同時間算贏'); ok(Rec.place(L, 95) === me + 1 && Rec.next(L, 95) === L[me - 1], '名次和下一個目標');
  ok(Rec.next(Rec.rows('forest', 'dry', 'kei', { t: 80 }, F), 80) === null, '已經第一就沒有目標'); ok(Rec.rows('forest', 'dry', 'kei', { t: 80, u: 1 }, F)[0].me === 1, '第一名是自己');
  ok(same(Rec.held('dry', 'kei', function (m) { return m === 'forest' ? { t: 80 } : null; }, F), 1) && Rec.held('dry', 'kei', function () { return { t: 200 }; }, F) === 0, '拿下幾張地圖');
  ok(Rec.top('forest', 'dry', false, null, []).c === 'kei' && Rec.top('forest', 'dry', true, null, []) === null, '整張地圖的紀錄不混飛天車'); ok(Rec.rows('coast', 'dry', 'kei', null, []).length === 0 && Rec.next([], 0) === null, '沒有資料也不會壞');
  for (var N = 1; N < 26; N++) for (var at = -1; at < N; at++) { var Q = []; for (k = 0; k < N; k++) Q.push(k === at ? { me: 1 } : {}); for (var n = 2; n < 10; n++) { var s = Rec.some(Q, n), c = at < 0 ? N - 1 : at; if (s.length !== Math.min(n, N) || s[0] !== 0 || s.indexOf(c) < 0 || s.some(function (v, i) { return v < 0 || v >= N || i && v <= s[i - 1]; })) ok(false, '挑出來的列不對 ' + [N, at, n]); } }
  RECD = D; Rec.C = C;
})();

/* 自己的最佳：原廠和改裝取快的 */
var st = {}, get = function (k) { return st[k]; }; ok(Rec.mine(get, 'oval', 'dry', 'gt') === null, '沒有成績'); st['best2.oval.gt.dry'] = 60; ok(same(Rec.mine(get, 'oval', 'dry', 'gt'), { t: 60, u: 0, k: 'best2.oval.gt.dry' }), '原廠'); st['best2.oval.gt.dry.tuned'] = 58; ok(Rec.mine(get, 'oval', 'dry', 'gt').u === 1, '改裝比較快'); st['best2.oval.gt.dry.tuned'] = 'x'; ok(Rec.mine(get, 'oval', 'dry', 'gt').t === 60, '壞掉的存檔');
(function () { var t = Math.min.apply(0, Rec.times('oval', 'dry', 'gt')) / 1000, g = function (a, b) { return Rec.mine(function (k) { return /tuned$/.test(k) ? b : a; }, 'oval', 'dry', 'gt'); }; ok(g(t * .7, t * 1.2).t === t * 1.2 && g(t * .7, null) === null && g(t * .9, null).t === t * .9 && g(NaN, 'x') === null && g(-5, Infinity) === null, '不可能的舊成績不算'); })();

/* 幽靈車的曲線：不會倒退、頭尾對、反過來也對 */
for (i = 0; i < 80; i++) {
  var q = [], real = i < 60, m = Rec.MAP[rnd(8)], x = Rec.WX[rnd(3)], c = Rec.CAR[rnd(22)], k = rnd(12), T = Rec.times(m, x, c); if (real && !T) continue; if (real) q = Rec.lap(m, x, c, k).q; else for (j = 0; j < 64; j++) q.push(20 + rnd(120)); // 前 60 次用真的成績，後 20 次用亂數
  var t = real ? T[k] / 1000 : 60 + rnd(90), K = Rec.curve(q, t), p = -1, up = true; for (j = 0; j <= 400; j++) { var u = Rec.at(K, t * j / 400); if (u < p - 1e-9 || u < 0 || u > 1 || Math.abs(Rec.when(K, u) - t * j / 400) > (real ? .05 : .2)) up = false; p = u; } ok(up && Rec.at(K, 0) === 0 && Rec.at(K, t) === 1 && Rec.at(K, 1e9) === 1, '曲線倒退或反查不對');
  var tr = Rec.trace(K); ok(tr.length === 91 && tr[0] === 0 && Math.abs(tr[90] - t) < 1e-6 && tr.every(function (v, i) { return !i || v > tr[i - 1]; }), '91 個時間點'); var q2 = Rec.split(tr), K2 = Rec.curve(q2, t), e = 0; for (j = 0; j <= 200; j++) e = Math.max(e, Math.abs(Rec.at(K, t * j / 200) - Rec.at(K2, t * j / 200))); ok(e < (real ? .003 : .012), '壓縮後差太多 ' + e.toFixed(4));
} ok(Rec.split([0, 1, 1, 2]) === null, '時間停住的紀錄不收');

/* 戰帖：打包、拆開、改名、竄改 */
var got = Rec.MAP.filter(function (m) { return Rec.WX.every(function (x) { return Rec.CAR.every(function (c) { return Rec.times(m, x, c); }); }); }); print('  資料完整的地圖：' + got.length + ' / 8');
var A = null; Rec.MAP.some(function (m) { return Rec.WX.some(function (x) { return Rec.CAR.some(function (c) { var T = Rec.times(m, x, c); if (T) A = { i: 'abcd1234', n: '小明 🚗', m: m, x: x, c: c, u: 1, t: T[4] - 7, br: 3, q: Rec.lap(m, x, c, 4).q }; return !!T; }); }); });
var pak = Rec.pack(A), O = Rec.unpack(pak); ok(pak.length > 99 && pak.length < 260 && same(O, A), '戰帖來回不一樣'); ['Javen', '一二三四五六七八九十一二三四', '<b>x</b>', '', '👨‍👩‍👧‍👦👨‍👩‍👧‍👦'].forEach(function (n) { var o = Rec.unpack(Rec.pack(Object.assign({}, A, { n: n }))); ok(o && o.n === NetSafe.name(n) && !/[<>]/.test(o.n), '名字 ' + n); });
[null, undefined, 1, {}, [], '', 'x', pak.slice(0, -2), pak + 'AAAA', pak.slice(1), 'A'.repeat(118), pak.toUpperCase(), pak + pak, '__proto__'].forEach(function (s, i) { var r; try { r = Rec.unpack(s); } catch (e) { r = 'throw ' + e; } ok(r === null, '髒資料 ' + i + ' ' + r); });
var AB = Rec.AB, hit = 0; for (i = 0; i < pak.length; i++) for (j = 0; j < 4; j++) { var ch = AB[rnd(64)]; if (ch === pak[i]) continue; var w; try { w = Rec.unpack(pak.slice(0, i) + ch + pak.slice(i + 1)); } catch (e) { w = 'throw'; } if (w && !same(w, A)) hit++; } ok(hit === 0, '改一個字還是收下 ' + hit + ' 次');
var cheat = function (o) { return Rec.unpack(Rec.pack(Object.assign({}, A, o))); }, T = Rec.times(A.m, A.x, A.c), lo = Math.min.apply(0, T), hi = Math.max.apply(0, T); ok(cheat({ t: 1000 }) === null && cheat({ t: lo * .79 }) === null && cheat({ t: hi * 4.1 }) === null && cheat({ t: lo * .82 }) !== null, '離譜的時間要擋'); Rec.MAP.some(function (m) { var F = Rec.times(m, 'snow', 'vapor') ? 'snow' : 'dry', V = Rec.times(m, F, 'vapor'); if (!V) return false; var v = Math.min.apply(0, V), o = { m: m, x: F, c: 'vapor', q: Rec.lap(m, F, 'vapor', 4).q }; ok(cheat(Object.assign({ t: v * .52 }, o)) !== null && cheat(Object.assign({ t: v * .48 }, o)) === null, '飛天車可以用飛的，範圍要放寬'); return true; }); ok(cheat({ q: A.q.map(function () { return 0; }) }) === null && cheat({ q: A.q.map(function () { return 255; }) }) === null, '離譜的過程要擋');
['q', 'i', 'm', 'x', 'c'].forEach(function (k) { var o = Object.assign({}, A); o[k] = 'bad!'; ok(Rec.pack(o) === '', '打包時就要擋 ' + k); });

/* 朋友清單：同一個人只留最快的、改名一起改、有上限、壞掉的存檔不會壞 */
var L = []; ok(Rec.add(L, O) === 'new' && Rec.add(L, Object.assign({}, O, { t: O.t + 5 })) === '' && Rec.add(L, Object.assign({}, O, { t: O.t - 5, n: '大明' })) === 'up' && L.length === 1 && L[0].t === O.t - 5 && L[0].n === '大明', '只留最快的'); ok(same(Rec.load(Rec.save(L)), L), '存檔來回'); ok(Rec.load('x').length === 0 && Rec.load([1, null, 'x', pak]).length === 1, '壞掉的存檔');
for (i = 0; i < 300; i++) Rec.add(L, Object.assign({}, O, { i: ('0000000' + i).slice(-8) })); ok(L.length === Rec.MAX, '朋友清單上限');

/* 每一張榜的資料：12 個時間都在合理範圍、改裝的第一名比原廠快、名次之間有差距、過程加起來剛好一圈 */
var none = 0, gapL = [], wide = [], room = []; Rec.MAP.forEach(function (m) {
  Rec.WX.forEach(function (x) { Rec.CAR.forEach(function (c) {
    var T = Rec.times(m, x, c), id = [m, x, c].join('.'); if (!T) { none++; return; } var a = Math.min.apply(0, T.slice(0, 6)), b = Math.min.apply(0, T.slice(6)), top = Math.min(a, b), low = Math.max.apply(0, T), Z = T.slice().sort(function (p, q) { return p - q; });
    ok(top > 25000 && low < 420000, id + ' 時間離譜 ' + [top, low]); ok(low / top > 1.12 && low / top < 2.6, id + ' 第一名和最後一名差距不對 ' + (low / top).toFixed(2)); if (b >= a) wide.push(id); gapL.push(Z[1] / Z[0] - 1); room.push(low / top);
    for (var k = 0; k < 12; k++) { var g = Rec.lap(m, x, c, k), s = g.q.reduce(function (p, q) { return p + q; }, 0) / 4096; if (g.q.some(function (v) { return v < 1; }) || Math.abs(s - 1) > .02) ok(false, id + ' 第 ' + k + ' 圈的過程不對'); }
  }); });
}); ok(none === 0, '有 ' + none + ' 台車還沒有紀錄（共 528）'); ok(wide.length < 6, '改裝車的第一名沒有比原廠快：' + wide.length + ' ' + wide.slice(0, 6)); gapL.sort(function (a, b) { return a - b; }); room.sort(function (a, b) { return a - b; });
print('  第一名和第二名差：中位數 ' + (gapL[gapL.length >> 1] * 100).toFixed(2) + '%；最後一名是第一名的 ' + room[room.length >> 1].toFixed(2) + ' 倍（中位數）');

/* 真的重開：產生器（test-records-gen.js）現在再跑一次原廠第一名那一圈，要開出跟榜上一樣的時間。改了物理、賽道、零件或電腦的開法，這裡會先發現，那時就要重跑全部成績 */
[['oval', 'dry', 'kei'], ['forest', 'dry', 'gt'], ['alpine', 'wet', 'fr']].forEach(function (q) {
  var T = Rec.times(q[0], q[1], q[2]), o; if (!T) return; o = RecGen.top(new Track(q[0]), q[0], q[1], q[2], 5); var a = T[5] / 1000, t = o ? o.o.t : 0, d = Math.abs(t / a - 1);
  print('  重開 ' + q.join(' ') + '：榜上 ' + a.toFixed(3) + '，現在 ' + t.toFixed(3) + '，這台車的極限約 ' + (o ? o.b.toFixed(2) : '?')); ok(d < .002, q + ' 的紀錄和現在的物理對不上，差 ' + (d * 100).toFixed(1) + '%');
});
print(bad ? 'records: 有 ' + bad + ' 項沒過' : 'records: 全部通過');
