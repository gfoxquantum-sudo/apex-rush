/* 錦標賽積分、單圈比較（分段與即時差距）、甩尾計分。只有規則和數字，沒有畫面，可以單獨測試。 */
var SEASONS = {
  sprint: { n: 'Sprint Cup', t: 'Four short rounds', laps: 2, prize: 60000, R: [['forest', 'dry', 'day'], ['coast', 'dry', 'dusk'], ['city', 'wet', 'night'], ['oval', 'dry', 'day']] },
  tour: { n: 'Grand Tour', t: 'All eight circuits', laps: 3, prize: 160000, R: [['forest', 'dry', 'day'], ['coast', 'dry', 'day'], ['sakura', 'dry', 'dusk'], ['desert', 'dry', 'day'], ['alpine', 'snow', 'day'], ['city', 'wet', 'night'], ['volcano', 'dry', 'dusk'], ['oval', 'dry', 'night']] },
  storm: { n: 'Storm Cup', t: 'Five wet and snowy rounds', laps: 2, prize: 95000, R: [['coast', 'wet', 'dusk'], ['sakura', 'wet', 'day'], ['alpine', 'snow', 'night'], ['volcano', 'wet', 'day'], ['forest', 'wet', 'night']] }
};
var Season = {
  PTS: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], FAST: 1,
  /* foes：每位對手固定整季 [{ vo 車手編號, id 車款 }]。你的編號是 -1 */
  start: function (cup, level, foes) { return { cup: cup, level: level, i: 0, foes: foes, pts: {}, wins: {}, res: [], done: false }; },
  now: function (S) { return SEASONS[S.cup].R[S.i]; }, count: function (S) { return SEASONS[S.cup].R.length; },
  /* rows：依名次排好的 [{ vo, best, out }]；out＝沒跑完，不給分。全場最快圈加 1 分（要在前十名內） */
  score: function (S, rows) {
    var f = null, self = this; rows.forEach(function (r) { if (r.best != null && (!f || r.best < f.best)) f = r; });
    var got = rows.map(function (r, i) { var p = r.out ? 0 : (self.PTS[i] || 0) + (r === f && i < 10 ? self.FAST : 0); S.pts[r.vo] = (S.pts[r.vo] || 0) + p; if (!i && !r.out) S.wins[r.vo] = (S.wins[r.vo] || 0) + 1; return p; });
    S.res.push(1 + rows.findIndex(function (r) { return r.vo === -1; })); S.i++; if (S.i >= this.count(S)) S.done = true; return got;
  },
  table: function (S) { return [-1].concat(S.foes.map(function (f) { return f.vo; })).map(function (v) { return { vo: v, pts: S.pts[v] || 0, wins: S.wins[v] || 0 }; }).sort(function (a, b) { return b.pts - a.pts || b.wins - a.wins || a.vo - b.vo; }); },
  place: function (S) { return 1 + this.table(S).findIndex(function (r) { return r.vo === -1; }); }
};
/* 一圈的時間軌跡：每 1/90 圈記一次時間，拿來算即時差距和三個分段 */
function LapTrace() { this.t = []; }
LapTrace.N = 90;
LapTrace.prototype = {
  put: function (f, t) { var k = Math.floor(f * LapTrace.N); if (k < 0 || k >= LapTrace.N) return; var L = this.t, a = L.length; if (k < a) return; var t0 = a ? L[a - 1] : 0; for (var i = a; i <= k; i++) L[i] = a && k > a ? t0 + (t - t0) * (i - a + 1) / (k - a + 1) : t; },
  end: function (t) { this.t[LapTrace.N] = t; var L = this.t; if (L.length !== LapTrace.N + 1) return false; for (var i = 0; i < L.length; i++) if (L[i] == null || !isFinite(L[i])) return false; return true; }
};
/* 目前位置 f、時間 t，比參考圈 ref（數字陣列）慢多少秒；負的是比較快 */
LapTrace.delta = function (ref, f, t) { if (!ref) return null; var x = clamp(f, 0, 1) * LapTrace.N, i = Math.min(LapTrace.N - 1, Math.floor(x)); return t - (ref[i] + (ref[i + 1] - ref[i]) * (x - i)); };
LapTrace.sector = function (L, n) { var k = LapTrace.N / 3; return L[(n + 1) * k] - (n ? L[n * k] : 0); };
/* 甩尾計分：角度 × 車速，連著滑倍率會變高；撞牆、打轉、四輪出界整串歸零。
   車身角 beta 是物理算出來的側滑角（弧度），不是動畫。 */
function DriftRun(time) { this.time = time; this.total = time; this.score = 0; this.chain = 0; this.mult = 1; this.grace = 0; this.held = 0; this.best = 0; this.top = 0; this.long = 0; this.links = 0; this.lost = 0; this.dir = 0; this.ang = 0; this.over = false; this.on = false; }
DriftRun.GRACE = 1.5; DriftRun.MEDAL = [3000, 9000, 20000];
DriftRun.prototype = {
  step: function (dt, o, say) {
    if (this.over) return; this.time -= dt; var b = o.v > 8 ? o.beta : 0, a = Math.abs(b), on = a > .16 && a < 1.65 && !o.off; this.ang = a * 57.3; this.on = on;
    if (o.hit || o.off || a >= 1.65 && o.v > 5) { if (this.chain > 0) { this.lost++; this.wipe(); say('lost', o.hit ? 'hit' : o.off ? 'off' : 'spin'); } }
    else if (on) {
      var d = b > 0 ? 1 : -1; if (this.dir && d !== this.dir && this.chain > 150) { this.links++; this.mult = Math.min(8, this.mult + .5); say('link', this.mult); } this.dir = d; this.held += dt; this.long = Math.max(this.long, this.held); this.top = Math.max(this.top, this.ang); this.grace = DriftRun.GRACE;
      this.mult = Math.min(8, this.mult + dt * .22); this.chain += Math.min(this.ang, 65) * Math.min(o.v, 45) * .42 * dt * (o.wall ? 1.6 : 1);
    } else if (this.chain > 0 && (this.grace -= dt) <= 0) this.bank(say);
    if (this.time <= 0) { this.time = 0; if (this.chain > 0) this.bank(say); this.over = true; say('over'); }
  },
  bank: function (say) { var p = Math.round(this.chain * this.mult); this.best = Math.max(this.best, p); this.score += p; this.wipe(); if (p > 0) say('bank', p); },
  wipe: function () { this.chain = 0; this.mult = 1; this.held = 0; this.dir = 0; this.grace = 0; },
  medal: function () { var s = this.score; return DriftRun.MEDAL.filter(function (m) { return s >= m; }).length; }
};
