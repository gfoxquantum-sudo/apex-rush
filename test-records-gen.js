/* 紀錄榜產生器：電腦車手用遊戲的物理真的跑，存下最乾淨的一圈。test-records.js 也用它重開幾圈，確認榜上的成績和現在的物理對得上。
   跑一張榜：jsc physics.js fly.js parts.js track.js ai.js replay.js records.js test-records-gen.js -- 地圖 天氣 車種[,車種…] */
var RecGen = (function () {
  var SEED = 1, P = Rec.P, f = 1 / 60, G = { runs: 0 };
  function rand() { SEED = SEED + 0x6D2B79F5 | 0; var x = Math.imul(SEED ^ SEED >>> 15, 1 | SEED); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }
  function car(T, x, id, lv) { var s = lv ? Tune.spec(id, Rec.tune(lv)) : CARS[id], c = new Car(s, T, x), w0 = c.w.air + 28, k = T.n - 12; c.fuel = s.tank; c.wheels.forEach(function (w) { w.T = w0; w.Tb = 80; }); c.use = USE.real; c.fit(x === 'dry' ? 'med' : 'wet', w0); c.place(T.x[k], T.z[k], T.hd[k]); return c; }
  function sit(c, drv, pace, p, i) { var r = { car: c, me: false, name: 'x', per: DRIVERS[drv], vo: drv, prog: p, lastI: i, stuck: 0, fin: null }; AI.init(r, 1, pace); AI.lvl = 3; AI.len = 0; Object.assign(c.assist, { abs: true, tc: true, esc: true, auto: true }); return r; }
  /* 從第 p 格開始開（第 n 格是起點線），每 1/60 秒問一次 stop 要不要停；撞到或停住不動就回傳 false */
  function drive(T, r, p, max, stop) {
    var c = r.car, R = [r], n = T.n, lo = {}, t = 0, acc = 0, sn = 0; T.locate(c.p[0], c.p[2], lo); var last = lo.i + lo.t; r.ai.tgt = lo.d; /* 從車子現在的左右位置接手，不然一接手就猛切方向 */
    while (t < max) {
      AI.sense(R, T); AI.think(r, R, T, f, false, []); acc += f; while (acc >= DT) { if (sn++ % 10 === 0) AI.drive(r, T); c.step(); acc -= DT; }
      T.locate(c.p[0], c.p[2], lo); var x = lo.i + lo.t, d = x - last; if (d < -n / 2) d += n; if (d > n / 2) d -= n; last = x; var q = p + d; r.prog = q; r.lastI = lo.i;
      if (stop(p, q, d, t, lo)) return true; p = q; t += f; if (c.damage > .004 || t > 40 && c.speed() < 1) return false;
    } return false;
  }
  /* 暖胎：站著起跑，用中等節奏開到半圈多的直路上，把整台車的狀態存起來。每一次挑戰都從這裡接手，開完剩下的路，飛馳過線開始計時。
     接手的地方前面至少還有一百公尺直路，節奏比較慢的車手才來得及煞車 */
  function warm(T, x, id, lv) {
    var n = T.n, H = 0, m = 1e9, i, j, a; for (i = n * .4 | 0; i < n * .78; i++) { for (a = (1 - i / n) * .02, j = -12; j <= 72; j += 4) a += Math.abs(T.c[i + j]) + Math.abs(T.bank[i + j]) * .05; if (a < m) { m = a; H = i; } }
    for (var pace = .9; pace > .45; pace -= .1) { SEED = 3; Math.random = rand; var c = car(T, x, id, lv), r = sit(c, 1, pace, -12, n - 12), w = null; if (drive(T, r, -12, 400, function (p, q) { if (q < H) return false; w = { s: Snap.save(c), p: q, i: r.lastI }; return true; })) return w; } return null;
  }
  /* 一圈計時。w 是暖胎存下來的狀態，沒有就從起跑格站著起跑、跑完整一圈暖胎。回傳 { t 秒, q 64 段, br 岔路走哪邊 }；四輪出界、撞到、開太久就是 null。飛天車也全程用輪子跑：電腦飛起來沒有比較快，玩家會飛就是優勢 */
  function lap(T, x, id, lv, w, drv, pace, seed) {
    G.runs++; SEED = seed; Math.random = rand; var n = T.n, c = car(T, x, id, lv); if (w) Snap.load(c, w.s); else w = { p: -12, i: n - 12 }; var r = sit(c, drv, pace, w.p, w.i), C = [], bad = false, br = 0, mark = n;
    drive(T, r, w.p, x === 'snow' ? 620 : 420, function (p, q, d, t, lo) {
      if (q >= n) { if (c.wheels.every(function (v) { return v.surf >= 2; })) bad = true; (T.forks || []).forEach(function (k, j) { var s = (q - n) * T.ds, h = (k.n0 + k.n1) / 2; if (s > h - 12 && s < h + 12 && lo.d > 0) br |= 1 << j; }); }
      if (d > 0) while (mark <= q && C.length <= P) { C.push(t + (mark - p) / d * f); mark = n + C.length * n / P; } return bad || C.length > P;
    });
    if (C.length <= P || bad) return null; var tt = C[P] - C[0], q = [], a = 0, m = tt / P; for (var i = 1; i <= P; i++) { var y = Math.max(1, Math.min(255, Math.round((C[i] - C[0] - a) / m * 64))); q.push(y); a += y * m / 64; } return { t: tt, q: q, br: br, p: pace };
  }
  var seed = function (drv, i) { return 11 + i * 97 + drv * 7; };
  /* 原廠（k = 5）或改裝三級（k = 11）的第一名。先找這台車的極限 b，再挑「比極限慢 2.5% 以上」裡面最快的一圈，玩家一定有空間追過去 */
  function top(T, m, x, id, k) {
    var lv = Rec.LV[k], drv = Rec.who(m, x, id)[k], w = warm(T, x, id, lv), b = 1e9, pb = 0, g = null, lo = 0, hi = 9, p, j; if (!w) return null;
    function lim(p, s) { var o = lap(T, x, id, lv, w, 1, p, s); if (o && o.t < b) { b = o.t; pb = p; } } lim(1.3, 5); if (b < 9e8) lim(1.42, 5); if (pb !== 1.42) lim(1.2, 5); for (p = 1.1; b > 9e8 && p > .55; p -= .1) { lim(p, 5); lim(p, 6); } if (b > 9e8) return null;
    for (p = pb - .05, j = 0; j < 14; j++) {
      var o = lap(T, x, id, lv, w, drv, p, seed(drv, 0)); if (o && o.t < b) b = o.t; if (g && g.t < b * 1.025) { hi = Math.min(hi, g.p); g = null; lo = 0; }
      if (o && o.t >= b * 1.025) { if (!g || o.t < g.t) g = o; if (p < pb) lo = Math.max(lo, p); else hi = Math.min(hi, p); /* 比極限那一圈還拚卻更慢：是開過頭了，要收 */ } else hi = Math.min(hi, p); if (g && (g.t < b * 1.034 || hi - lo < .012)) break;
      p = lo && hi < 9 ? (lo + hi) / 2 : hi < 9 ? hi - .035 : lo + Math.max(.02, Math.min(.1, (o.t / b - 1.03) * 1.2));
    }
    /* 這位車手剛好一拚就失誤，上面太早收手：換節奏、換狀態從快的往回再找一輪 */
    if (!g || g.t > b * 1.06) for (p = pb + .02; p > (g ? g.p + .005 : .55) && !(g && g.t < b * 1.045); p -= .04) for (j = 1; j < 4 && !(g && g.t < b * 1.045); j++) { var e = lap(T, x, id, lv, w, drv, p, seed(drv, j)); if (e && e.t < b) { b = e.t; if (g && g.t < b * 1.025) g = null; } else if (e && e.t >= b * 1.025 && (!g || e.t < g.t)) g = e; }
    return g && { o: g, b: b, w: w };
  }
  /* 第 k 位車手跑一圈。一直不順就慢慢放掉節奏，還是不行就改成站著起跑；不能比 min 秒快 */
  function one(T, x, id, k, drv, p, w, min) { for (var i = 0; i < 32; i++) { if (i && i % 2 === 0) p *= .975; var o = lap(T, x, id, Rec.LV[k], i < 4 ? w : null, drv, p, seed(drv, i % 2)); if (o && o.t >= min) return [Math.round(o.t * 1000), o.br, o.q, +o.p.toFixed(3)]; } return null; }
  /* 後面五位原廠車手（k = 0～4）的節奏，照第一名的節奏 a 按比例放。最後一名故意開得很保守（時間約第一名的 1.5 倍），新手幾圈內就追得到，往上每一位快一截。雪地本來就拉得很開，不用那麼慢 */
  function slow(x, k, a) { var F = x === 'snow' ? [.62, .76, .87, .97, 1.075] : [.45, .55, .67, .81, .98]; return F[0] + (a - F[0]) * (F[k] - F[0]) / (1.17 - F[0]); }
  /* 一張榜的 12 圈 */
  function board(T, m, x, id) {
    var W = Rec.who(m, x, id), a = top(T, m, x, id, 5), z = top(T, m, x, id, 11), V = [], L = [], k; if (!a || !z) return { c: id, err: 'no top' }; V[0] = a.w; V[3] = z.w;
    for (k = 0; k < 12; k++) {
      var lv = Rec.LV[k], g = k === 5 ? a.o : k === 11 ? z.o : null, w = V[lv] || (V[lv] = warm(T, x, id, lv)); if (!w) return { c: id, err: 'no warm ' + lv };
      var q = g ? [Math.round(g.t * 1000), g.br, g.q, +g.p.toFixed(3)] : one(T, x, id, k, W[k], k < 5 ? slow(x, k, a.o.p) : [1.09, 1.17, 1.09, 1.17, 1.1][k - 6] * (a.o.p + (z.o.p - a.o.p) * lv / 3) / 1.17, w, (lv ? z.b : a.b) * 1.028); if (!q) return { c: id, err: 'no ' + k }; L.push(q);
    }
    return { c: id, lim: [+a.b.toFixed(2), +z.b.toFixed(2)], L: L };
  }
  G.warm = warm; G.lap = lap; G.top = top; G.board = board; G.one = one; G.slow = slow; G.car = car; G.sit = sit; G.drive = drive; return G;
})();
if (typeof arguments !== 'undefined' && arguments.length > 2) (function (m, x, cars) { var T = new Track(m); cars.split(',').forEach(function (c) { var t = Date.now(), n = RecGen.runs, o = RecGen.board(T, m, x, c); o.m = m; o.x = x; o.runs = RecGen.runs - n; o.ms = Date.now() - t; print(JSON.stringify(o)); }); })(arguments[0], arguments[1], arguments[2]);
