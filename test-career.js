/* 執行：jsc physics.js fly.js track.js season.js career.js test-career.js */
var bad = 0; function ok(n, v) { if (!v) bad++; print((v ? '  OK  ' : ' FAIL ') + n); }
var S = Career.fresh(); ok('一開始只開第一章', Career.open(S, 0) && !Career.open(S, 1)); ok('決賽先鎖著', !Career.can(S, 0, 4)); ok('第一場可以跑', Career.next(S) === '0.0');
CAREER.forEach(function (c, i) { ok(c.n + ' 對手車款都存在', c.pool.every(function (k) { return CARS[k]; }) && CARS[c.ref]); c.E.forEach(function (e) { var T = TRACKS[e.track]; if (!T || !!T.hwy !== (e.k === 'road' || e.k === 'duel')) ok(e.n + ' 賽道不對', false); }); ok(c.n + ' 最後一場是決賽', c.E[4].end && c.E.length === 5); });
var r = Career.score(S, '0.0', 1); ok('第一名三顆星、拿全部獎金', r.got === 3 && r.pay === 6000); r = Career.score(S, '0.0', 1); ok('重跑不再給生涯獎金', r.pay === 0); r = Career.score(S, '0.1', 5); ok('第五名沒有星', r.got === 0);
r = Career.score(S, '0.1', 3); ok('第三名一顆星', r.got === 1); r = Career.score(S, '0.2', 2); ok('兩個檢查點兩顆星', r.got === 2); ok('六顆星打開決賽', Career.can(S, 0, 4)); r = Career.score(S, '0.4', 3); ok('決賽有星就開第二章', r.next === 1 && Career.open(S, 1));
ok('下一場是第一章沒跑過的那場', Career.next(S) === '0.3'); var g = Career.score(S, '4.4', 1); ok('飛天車不再由生涯贈送，改成集滿星屑的彩蛋', !g.gift && g.got === 3); ok('滿星 75', Career.max() === 75);
print(bad ? '\n' + bad + ' 項沒過' : '\n全部通過'); if (bad) throw new Error('fail');
