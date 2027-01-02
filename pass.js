/* 優惠代碼：輸入正確就送一台車（CAR），同一份存檔只能領一次；已經有這台車的人改送同樣價值的獎金。
   這裡只放代碼的指紋，不放代碼本身。遊戲沒有伺服器，所以同一組代碼可以給很多人用，也沒辦法限次數。
   為什麼送狐 R4：讓「反應慢、煞車抓不準、常常轉過頭」的模擬新手在八條賽道、晴雨雪都開過，它比三台入門車快 6～9%，
   出事的次數卻差不多；下雨下雪不容易打滑，衝到草地上也不太會慢下來。
   第 45 版以前的代碼是全部打開（存檔裡的 vip），已經輸入過的人照樣保留，所以 fill 還在。 */
var Pass = {
  CAR: 'rally',
  /* 第一組是私下給朋友的；第二組是正式上架時公開的上線序號（2027-01）。兩組送的東西一樣，同一份存檔只能領其中一次 */
  KEYS: ['3bba633b33913a653fe17a669dc43c3a84a4597b6ee67d9ff8bcbc466e692b33', '52f51a3bf994b77bcfb91c75179b06c7e781a6d76162b9e710d85cd6391447b3'], N: 4000, on: false,
  clean: function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); },
  sha: function (s) {
    var K = this.K, H, i, j; if (!K) { K = this.K = []; this.H0 = []; for (i = 2; K.length < 64; i++) { for (j = 2; j * j <= i && i % j; j++); if (j * j <= i) continue; if (this.H0.length < 8) this.H0.push((Math.sqrt(i) % 1) * 4294967296 | 0); K.push((Math.cbrt(i) % 1) * 4294967296 | 0); } }
    H = this.H0.slice(); var n = s.length, W = [], L = ((n + 8 >> 6) + 1) * 16, r = function (x, k) { return x >>> k | x << 32 - k; }; for (i = 0; i < L; i++) W[i] = 0; for (i = 0; i < n; i++) W[i >> 2] |= s.charCodeAt(i) << 24 - i % 4 * 8; W[n >> 2] |= 128 << 24 - n % 4 * 8; W[L - 1] = n * 8;
    for (j = 0; j < L; j += 16) { var w = W.slice(j, j + 16), a = H.slice(); for (i = 0; i < 64; i++) { if (i > 15) { var p = w[i - 15], q = w[i - 2]; w[i] = w[i - 16] + (r(p, 7) ^ r(p, 18) ^ p >>> 3) + w[i - 7] + (r(q, 17) ^ r(q, 19) ^ q >>> 10) | 0; } var e = a[4], t = a[7] + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & a[5] ^ ~e & a[6]) + K[i] + w[i] | 0, b = a[0], u = (r(b, 2) ^ r(b, 13) ^ r(b, 22)) + (b & a[1] ^ b & a[2] ^ a[1] & a[2]) | 0; a = [t + u | 0, b, a[1], a[2], a[3] + t | 0, e, a[5], a[6]]; } for (i = 0; i < 8; i++) H[i] = H[i] + a[i] | 0; }
    return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  },
  print: function (s) { s = 'apex-rush:' + this.clean(s); for (var i = 0; i < this.N; i++) s = this.sha(s); return s; },
  ok: function (s) { return this.clean(s).length > 7 && this.KEYS.indexOf(this.print(s)) >= 0; },
  /* 領代碼：把車（或獎金）放進獎勵箱，回傳那一份 */
  gift: function (p) { var id = this.CAR, have = p.own && p.own[id] || Box.find(p, 'car', id); p.code = 1; return Box.put(p, have ? { k: 'ms', v: 'code', n: 'Code accepted', cr: CARS[id].price } : { k: 'car', v: id }); },
  /* 舊版的全部打開。每次開遊戲都補一次，以後新增的車和零件也會有 */
  fill: function (p) {
    var id; p.vip = 1; this.on = true; p.own = p.own || {}; p.parts = p.parts || {}; p.look = p.look || {}; p.maps = p.maps || {}; MAPS.list.forEach(function (k) { p.maps[k] = 1; });
    var LV = { paint: PAINTS, rim: RIMS, liv: LIVN.map(function (x) { return x[0]; }) };
    for (id in CARS) { p.own[id] = 1; var a = p.parts[id] = p.parts[id] || {}, L = p.look[id] = p.look[id] || {}; PARTS.forEach(function (q) { for (var l = 1; l <= 3; l++) a[q.k + l] = 1; }); LOOKP.forEach(function (q) { (LV[q.k] || q.c || q.L.map(function (x) { return x[0]; })).forEach(function (v) { if (v) L[q.k + ':' + v] = 1; }); }); }
    p.box = Box.list(p).filter(function (o) { return !o || o.k !== 'car'; });
  }
};
/* 規則函式：全部打開的存檔一律放行 */
(function () {
  var h = Prog.has, t = Prog.titles, o = Career.open, c = Career.can;
  Prog.has = function (p, k) { return Pass.on || h.call(this, p, k); };
  Prog.titles = function (p) { return Pass.on ? ['Rookie Driver'].concat(LEVELS.filter(function (r) { return r && r.k === 'title'; }).map(function (r) { return r.v; })) : t.call(this, p); };
  Career.open = function (S, i) { return Pass.on || o.call(this, S, i); }; Career.can = function (S, i, e) { return Pass.on || c.call(this, S, i, e); };
})();
