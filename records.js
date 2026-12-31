/* 計時賽紀錄榜：每張地圖 × 天氣 × 車種都有 12 位車手的成績，玩家和朋友的成績插在中間一起排名。
   車手的成績不是隨便寫的數字：是遊戲裡的電腦車手用同一套物理真的開出來的一圈（產生器是 test-records-gen.js，改了物理或賽道要重跑）。
   時間表 RECD 在 recdata.js；每一圈 64 段的過程（給幽靈車用）比較大，放在 ghosts.js 的 RECG，進計時賽才載入。 */
var Rec = {
  MAP: ['forest', 'coast', 'sakura', 'desert', 'alpine', 'city', 'volcano', 'oval'], WX: ['dry', 'wet', 'snow'],
  CAR: ['kei', 'retro', 't86', 'lite', 'ff', 'fr', 'truck', 'muscle', 'rally', 'suv', 'ev', 'drift', 'awd', 'gt', 'r9', 'f2', 'wasp', 'v12', 'hyper', 'proto', 'sky', 'vapor'],
  N: 12, P: 64, LV: [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3], // 12 個名次裡，前六個開原廠車，後面開改裝到第 1、2、3 級的車
  MAX: 240, // 朋友的成績最多存幾筆
  /* 這張地圖、天氣、車種的 12 個名次各是哪一位車手：用名字算出來的固定順序，每次打開都一樣 */
  who: function (m, x, c) { var h = 2166136261, s = m + '/' + x + '/' + c, L = [], i, j, q; for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); for (i = 0; i < 12; i++) L[i] = i; for (i = 11; i > 0; i--) { h = Math.imul(h ^ h >>> 15, 2246822519); h ^= h >>> 13; j = (h >>> 0) % (i + 1); q = L[i]; L[i] = L[j]; L[j] = q; } return L; },
  tune: function (l) { if (!l) return null; var t = Tune.blank(); PARTS.forEach(function (p) { if (p.k !== 'tnk') t[p.k] = l; }); return t; },

  // ── 位元組 ⇄ 文字（網址也能用的 base64）
  AB: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  text: function (B) { var A = this.AB, s = '', i; for (i = 0; i < B.length; i += 3) { var a = B[i], b = B[i + 1], c = B[i + 2]; s += A[a >> 2] + A[(a & 3) << 4 | (b || 0) >> 4]; if (i + 1 < B.length) s += A[(b & 15) << 2 | (c || 0) >> 6]; if (i + 2 < B.length) s += A[c & 63]; } return s; },
  bytes: function (s) { var M = this.M, i, n = s.length, o = new Uint8Array(Math.floor(n * 3 / 4)), k = 0, w = 0, b = 0; if (!M) { M = this.M = {}; for (i = 0; i < 64; i++) M[this.AB[i]] = i; } for (i = 0; i < n; i++) { var v = M[s[i]]; if (v === undefined) return null; w = w << 6 | v; b += 6; if (b >= 8) { b -= 8; o[k++] = w >> b & 255; } } return o; },

  // ── 車手的成績
  C: {}, G: {},
  /* 12 個時間（毫秒），從最慢的名次到最快的；沒有資料就是 null */
  times: function (m, x, c) { var i = this.CAR.indexOf(c), k = m + '.' + x, b = this.C[k], L = [], j, o; if (i < 0 || typeof RECD === 'undefined' || !RECD[k]) return null; if (!b) b = this.C[k] = this.bytes(RECD[k]); for (j = 0; j < 12; j++) { o = (i * 12 + j) * 3; L.push(b[o] << 16 | b[o + 1] << 8 | b[o + 2]); } return L[11] ? L : null; },
  /* 那一圈的過程：{ q 64 段, br 岔路走哪邊 }。ghosts.js 還沒載入就是 null */
  lap: function (m, x, c, k) { var i = this.CAR.indexOf(c), key = m + '.' + x, b = this.G[key], o; if (i < 0 || typeof RECG === 'undefined' || !RECG[key]) return null; if (!b) b = this.G[key] = this.bytes(RECG[key]); o = (i * 12 + k) * 65; return { q: Array.from(b.subarray(o, o + 64)), br: b[o + 64] }; },

  // ── 排名。mine = { t 秒, u 有沒有改裝 } 或 null；friends = 朋友的成績陣列
  rows: function (m, x, c, mine, friends) {
    var T = this.times(m, x, c), W = this.who(m, x, c), L = [], s = this; if (T) T.forEach(function (t, k) { L.push({ t: t / 1000, d: W[k], n: DRIVERS[W[k]].n, lv: s.LV[k], k: k, c: c }); });
    (friends || []).forEach(function (f) { if (f.m === m && f.x === x && f.c === c) L.push({ t: f.t / 1000, n: f.n, fr: f, lv: f.u ? 4 : 0, c: c }); }); if (mine && mine.t > 0) L.push({ t: mine.t, me: 1, lv: mine.u ? 4 : 0, c: c });
    return L.sort(function (a, b) { return a.t - b.t || (b.me || 0) - (a.me || 0); });
  },
  /* 用 t 秒可以排第幾（不算自己原本那一筆） */
  place: function (L, t) { return 1 + L.filter(function (r) { return !r.me && r.t < t; }).length; },
  /* 下一個要追的人：比 t 快的裡面最接近的；還沒有成績就從最慢的開始；已經第一就是 null */
  next: function (L, t) { var o = L.filter(function (r) { return !r.me; }), i; if (!o.length) return null; if (!(t > 0)) return o[o.length - 1]; for (i = o.length - 1; i >= 0; i--) if (o[i].t < t) return o[i]; return null; },
  /* 玩家自己的最佳：原廠和改裝分開存，取快的那一個。get(k) 讀存檔 */
  mine: function (get, m, x, c) { var k = 'best2.' + m + '.' + c + '.' + x, a = +get(k), b = +get(k + '.tuned'); a = this.sane(m, x, c, a) ? a : 0; b = this.sane(m, x, c, b) ? b : 0; return a && (!b || a <= b) ? { t: a, u: 0, k: k } : b ? { t: b, u: 1, k: k + '.tuned' } : null; },
  /* 畫不下全部的時候挑 n 列：第一名一定要有，其他以玩家為中心；還沒有成績就從最後一名往上。回傳位置（0 開始） */
  some: function (L, n) { var N = L.length, m = L.findIndex(function (r) { return r.me; }), c = m < 0 ? N - 1 : m, S = [], i, add = function (k) { if (k >= 0 && k < N && S.length < n && S.indexOf(k) < 0) S.push(k); }; add(0); add(c); add(c - 1); add(c + 1); for (i = 2; i < N; i++) { add(c - i); add(c + i); } return S.sort(function (a, b) { return a - b; }); },
  /* 這台車、這種天氣，玩家拿下幾張地圖的紀錄 */
  held: function (x, c, mine, friends) { var s = this; return this.MAP.filter(function (m) { var L = s.rows(m, x, c, mine(m, x, c), friends); return L.length > 1 && L[0].me; }).length; },
  /* 整張地圖的紀錄。飛天車另外算，免得還沒解鎖就看到。mine(c) 給那台車的個人最佳 */
  top: function (m, x, air, mine, friends) { var s = this, b = null; this.CAR.forEach(function (c) { if (!!(CARS[c] && CARS[c].fly) !== !!air) return; var r = s.rows(m, x, c, mine ? mine(c) : null, friends)[0]; if (r && (!b || r.t < b.t)) b = r; }); return b; },

  // ── 幽靈車的時間曲線：只有 64 個點，中間用不會過頭的平滑曲線補，車速才不會一頓一頓
  slope: function (X, Y) { var n = X.length - 1, d = [], M = [], i; for (i = 0; i < n; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]); for (i = 0; i <= n; i++) { var a = d[(i - 1 + n) % n], b = d[i % n]; M[i] = a * b > 0 ? 2 * a * b / (a + b) : 0; } return M; }, // 頭尾接在一起：計時圈是飛馳而過起點的
  ev: function (X, Y, M, x) { var n = X.length - 1, a = 0, b = n, k; if (x <= X[0]) return Y[0]; if (x >= X[n]) return Y[n]; while (b - a > 1) { k = a + b >> 1; if (X[k] <= x) a = k; else b = k; } var h = X[a + 1] - X[a], t = (x - X[a]) / h, u = 1 - t; return Y[a] * (1 + 2 * t) * u * u + Y[a + 1] * t * t * (3 - 2 * t) + h * (M[a] * t * u * u - M[a + 1] * t * t * u); },
  curve: function (q, t) { var n = q.length, s = 0, i, X = [0], U = [0], a = 0; for (i = 0; i < n; i++) s += q[i]; for (i = 0; i < n; i++) { a += q[i]; X.push(t * a / s); U.push((i + 1) / n); } return { t: t, X: X, U: U, M: this.slope(X, U), W: this.slope(U, X) }; },
  at: function (C, t) { return this.ev(C.X, C.U, C.M, t); }, // 過了 t 秒，跑到一圈的哪裡（0～1）
  when: function (C, u) { return this.ev(C.U, C.X, C.W, u); }, // 跑到 u 的時候是幾秒
  /* 換成 LapTrace 用的 91 個時間點，即時差距就能直接比 */
  trace: function (C) { var L = [], i, n = 90; for (i = 0; i <= n; i++) L.push(this.when(C, i / n)); return L; },
  /* 反過來：把玩家自己的 91 個時間點壓成 64 段 */
  split: function (tr) { var n = tr.length - 1, U = [], i, P = this.P, t = tr[n], q = [], a = 0, m = t / P, y, X = tr.map(function (v, i) { return i ? v : 0; }); for (i = 0; i <= n; i++) U.push(i / n); for (i = 1; i <= n; i++) if (!(X[i] > X[i - 1])) return null; var W = this.slope(U, X); for (i = 1; i <= P; i++) { y = Math.max(1, Math.min(255, Math.round((this.ev(U, X, W, i / P) - a) / m * 64))); q.push(y); a += y * m / 64; } return q; },

  // ── 朋友的成績：{ i 代號, n 名字, m 地圖, x 天氣, c 車, u 有改裝, t 毫秒, br, q 64 段 }
  hash: function (B, n) { var h = 2166136261, i; for (i = 0; i < n; i++) h = Math.imul(h ^ B[i], 16777619); h ^= h >>> 15; return h & 65535; },
  /* 合不合理：比車手最快的成績再快兩成以上（飛天車五成：車手全程用輪子跑，玩家可以飛），或慢到四倍，就不收 */
  fair: function (m, x, c, t) { var T = this.times(m, x, c); return !!T && this.sane(m, x, c, t / 1000) && t <= Math.max.apply(0, T) * 4; },
  /* 自己存檔裡的時間（秒）也用同一條下限：早期版本留下、物理上不可能的時間不算，不然會永遠「保持」一個追不到的紀錄。沒有榜可以比就照收 */
  sane: function (m, x, c, t) { var T = this.times(m, x, c); return t > 0 && isFinite(t) && (!T || t * 1000 >= Math.min.apply(0, T) * (CARS[c].fly ? .5 : .8)); },
  pack: function (o) {
    var m = this.MAP.indexOf(o.m), x = this.WX.indexOf(o.x), c = this.CAR.indexOf(o.c), t = Math.round(o.t), i; if (m < 0 || x < 0 || c < 0 || !NetSafe.id(o.i) || !Array.isArray(o.q) || o.q.length !== this.P) return ''; var N = unescape(encodeURIComponent(NetSafe.name(o.n))), B = [1, m | x << 4, c | (o.u ? 128 : 0), t >> 16 & 255, t >> 8 & 255, t & 255, o.br & 255];
    for (i = 0; i < 8; i++) B.push(o.i.charCodeAt(i)); B.push(N.length); for (i = 0; i < N.length; i++) B.push(N.charCodeAt(i)); o.q.forEach(function (v) { B.push(v & 255); }); var h = this.hash(B, B.length); B.push(h >> 8, h & 255); return this.text(B);
  },
  /* 收到的文字不能相信：長度、範圍、檢查碼、名字、時間合不合理都要看，任何一項不對就當作沒收到 */
  unpack: function (s) {
    if (typeof s !== 'string' || s.length < 100 || s.length > 260 || !/^[A-Za-z0-9_-]+$/.test(s)) return null; var B = this.bytes(s), n = B && B.length, i, N = '', id = '', q = [], sum = 0; if (!B || n < 83 || B[0] !== 1) return null; var L = B[15]; if (n !== 16 + L + this.P + 2 || L > 60) return null; if (this.hash(B, n - 2) !== (B[n - 2] << 8 | B[n - 1])) return null;
    var m = this.MAP[B[1] & 15], x = this.WX[B[1] >> 4], c = this.CAR[B[2] & 127], t = B[3] << 16 | B[4] << 8 | B[5]; if (!m || !x || !c || !CARS[c] || !TRACKS[m]) return null; for (i = 0; i < 8; i++) id += String.fromCharCode(B[7 + i]); if (!NetSafe.id(id)) return null; for (i = 0; i < L; i++) N += String.fromCharCode(B[16 + i]); try { N = decodeURIComponent(escape(N)); } catch (e) { return null; }
    for (i = 0; i < this.P; i++) { q.push(B[16 + L + i]); sum += q[i]; if (!q[i]) return null; } if (Math.abs(sum / this.P / 64 - 1) > .15 || !this.fair(m, x, c, t)) return null; return { i: id, n: NetSafe.name(N), m: m, x: x, c: c, u: B[2] >> 7, t: t, br: B[6], q: q };
  },
  /* 收進清單：同一個人、同一張榜只留最快的；改了名字就一起換。回傳 'new'、'up'（進步了）或 '' */
  add: function (L, o) {
    var k = L.findIndex(function (f) { return f.i === o.i && f.m === o.m && f.x === o.x && f.c === o.c; }), r = ''; L.forEach(function (f) { if (f.i === o.i) f.n = o.n; });
    if (k < 0) { L.push(o); r = 'new'; } else if (o.t < L[k].t) { L.splice(k, 1); L.push(o); r = 'up'; } while (L.length > this.MAX) L.shift(); return r;
  },
  /* 存檔讀回來也檢查一次，壞掉的丟掉 */
  load: function (L) { var s = this; return Array.isArray(L) ? L.map(function (p) { return s.unpack(p); }).filter(Boolean).slice(-this.MAX) : []; },
  save: function (L) { var s = this; return L.map(function (o) { return s.pack(o); }).filter(Boolean); }
};
