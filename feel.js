/* 手感回饋：超車、過彎評分、最後衝刺、差一點。只有規則和數字，畫面和聲音在 game.js。
   依據：大腦的多巴胺反應的是「比預期好多少」，所以回饋要跟玩家做得好不好直接連在一起，做得普通就安靜；
   快到目標時人會更努力，所以把最近的目標講清楚。沒有抽獎、沒有隨機獎金、失誤不會倒扣。 */
var FEEL = { PERF: .97, GOOD: .9, HOLD: .7, CR: { place: 400, perf: 150 } };
var Feel = function (T, n) { this.T = T; this.n = n; this.p = 0; this.cand = 0; this.ct = 0; this.best = n; this.worst = 0; /* 比賽過三分之一之後最差的名次；一開始大家都從後面起跑，不能算逆轉 */ this.gain = 0; this.pass = []; this.cur = null; this.chain = 0; this.top = 0; this.perf = 0; this.good = 0; this.spun = false; this.trick = 0; this.last = false; this.mem = {}; };
/* 名次：新名次要穩住一下才算，兩台車並排來回時不會一直跳。回傳 null 或 { p, up, n: 五秒內連過幾台, lead, fresh: 這場第一次到這個名次 } */
Feel.prototype.pos = function (p, t, dt, quiet) {
  if (!this.p || quiet) { this.p = this.cand = p; this.ct = 0; this.best = Math.min(this.best, p); return null; }
  if (p !== this.cand) { this.cand = p; this.ct = 0; } if (p === this.p) return null; if ((this.ct += dt) < FEEL.HOLD) return null;
  var o = this.p, up = p < o, k; this.p = p; var r = { p: p, up: up, n: 0, lead: p === 1, fresh: p < this.best };
  if (up) { for (k = 0; k < o - p; k++) this.pass.push(t); this.pass = this.pass.filter(function (q) { return t - q < 5; }); r.n = this.pass.length; if (r.fresh) { this.gain += this.best - p; this.best = p; } } else this.pass = []; return r;
};
/* 過彎：從入彎到出彎的平均速度和這台車的理想速度比。出界、撞車、維修中都不算。回傳 null 或 { g: 2 完美 1 不錯 0 普通, k, chain } */
Feel.prototype.corner = function (i, d, v, mu, dt, bad) {
  var T = this.T, L = T.turns(), q = this.cur, s; if (!L.length) return null;
  if (!q) { if (bad) { this.chain = 0; return null; } for (s = 0; s < L.length; s++) if (i >= L[s].a && i < L[s].a + 6 && L[s].b < T.n) { this.cur = { q: L[s], t: 0, bad: false }; break; } return null; }
  if (bad || Math.abs(d) > T.hw + .8) q.bad = true; q.t += dt; if (i <= q.q.b && i >= q.q.a - 8 && q.t < 40) return null;
  this.cur = null; if (i < q.q.a || i > q.q.b + 30) return null; /* 被拖回賽道或倒轉過 */
  var V = T.profile(mu), id = 0; for (s = q.q.a; s <= q.q.b; s++) id += T.ds / V[s]; var k = id / Math.max(q.t, .01), g = q.bad ? 0 : k >= FEEL.PERF ? 2 : k >= FEEL.GOOD ? 1 : 0;
  if (g === 2) { this.perf++; this.chain++; this.top = Math.max(this.top, this.chain); } else if (g === 1) this.good++; else this.chain = 0;
  /* 還開不到完美也有回饋：同一個彎比自己之前最快的一次又快了一截 */ var m = this.mem[q.q.n], up = !q.bad && m != null && k > m * 1.025; if (!q.bad && (m == null || k > m)) this.mem[q.q.n] = k; return { g: g, k: k, chain: this.chain, up: up && g < 2 };
};
/* 結算頁的「下一個目標」：挑最接近完成的兩個。L = [{ k: 進度 0–1, … }]，做完的和還早的都不列 */
Feel.near = function (L, m) { return L.filter(function (q) { return q.k > .02 && q.k < 1; }).sort(function (a, b) { return b.k - a.k; }).slice(0, m || 2); };
/* 衝線後：離前一名多近（秒）。超過 2.5 秒就不說，免得變成挖苦 */
Feel.gap = function (rows, p) { if (p < 2) return 0; var d = rows[p - 1].t - rows[p - 2].t; return d > 0 && d < 2.5 ? d : 0; };
