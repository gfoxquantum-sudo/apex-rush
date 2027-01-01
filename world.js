/* 全球榜：大家的最快單圈。遊戲沒有自己的伺服器，也不用註冊：成績放在免費的公開中繼站（Nostr，規格還是草案），每一筆都用玩家自己的金鑰簽名，別人改不了。
   只有玩家自己選了「看」或「也放上去」才會連線。這個檔案只管加密、連線和排名；畫面在 recboard.js，什麼時候送由 game.js 決定。
   收到的東西都當成陌生人寫的：大小、格式、範圍、時間合不合理全部檢查過才收（Rec.unpack）。
   做不到的事：沒有裁判（成績由玩家自己的裝置送出）、中繼站不保證永久保存、刪除請求也不保證每一台都照做。 */

// ── SHA-256 和 BIP-340 簽章（secp256k1）。瀏覽器內建的加密不支援這條曲線，所以自己算；test-world.js 用官方測試向量檢查
var Schnorr = (function () {
  var K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  var P = BigInt('0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F'), N = BigInt('0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141');
  var G = [BigInt('0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798'), BigInt('0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8'), 1n], O = [0n, 1n, 0n];
  function sha(B) {
    var n = B.length, L = (n + 72 >> 6) << 6, M = new Uint8Array(L), W = new Uint32Array(64), h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], i, o, k = n * 8; M.set(B); M[n] = 128; for (i = 1; i < 5; i++) { M[L - i] = k & 255; k = Math.floor(k / 256); }
    for (o = 0; o < L; o += 64) {
      for (i = 0; i < 16; i++) W[i] = M[o + i * 4] << 24 | M[o + i * 4 + 1] << 16 | M[o + i * 4 + 2] << 8 | M[o + i * 4 + 3];
      for (; i < 64; i++) { var x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10); }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], z = h[7];
      for (i = 0; i < 64; i++) { var p = z + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, q = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0; z = g; g = f; f = e; e = d + p | 0; d = c; c = b; b = a; a = p + q | 0; }
      h = [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0, h[4] + e | 0, h[5] + f | 0, h[6] + g | 0, h[7] + z | 0];
    }
    var R = new Uint8Array(32); for (i = 0; i < 32; i++) R[i] = h[i >> 2] >>> 24 - (i & 3) * 8 & 255; return R;
  }
  function utf(s) { s = unescape(encodeURIComponent(s)); var B = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) B[i] = s.charCodeAt(i); return B; }
  function hex(B) { var s = '', i; for (i = 0; i < B.length; i++) s += (B[i] < 16 ? '0' : '') + B[i].toString(16); return s; }
  function raw(s) { var B = new Uint8Array(s.length / 2), i; for (i = 0; i < B.length; i++) B[i] = parseInt(s.substr(i * 2, 2), 16); return B; }
  function int(s) { return BigInt('0x' + s); }
  function str(n) { return n.toString(16).padStart(64, '0'); }
  /* 有標籤的雜湊：後面接的都是十六進位文字 */
  function tag(t, s) { var h = hex(sha(utf(t))); return hex(sha(raw(h + h + s))); }
  function mod(a, m) { a %= m; return a < 0n ? a + m : a; }
  function pow(b, e) { var r = 1n; while (e > 0n) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; }
  function dbl(p) { if (!p[2]) return p; var A = p[0] * p[0] % P, B = p[1] * p[1] % P, C = B * B % P, t = p[0] + B, D = 2n * (t * t - A - C) % P, E = 3n * A % P, X = mod(E * E - 2n * D, P); return [X, mod(E * (D - X) - 8n * C, P), 2n * p[1] * p[2] % P]; }
  function add(p, q) {
    if (!p[2]) return q; if (!q[2]) return p; var a = p[2] * p[2] % P, b = q[2] * q[2] % P, u = p[0] * b % P, v = q[0] * a % P, s = p[1] * q[2] % P * b % P, t = q[1] * p[2] % P * a % P; if (u === v) return s === t ? dbl(p) : O;
    var h = v - u, r = t - s, H = h * h % P, J = h * H % P, V = u * H % P, X = mod(r * r - J - 2n * V, P); return [X, mod(r * (V - X) - s * J, P), mod(h * p[2] % P * q[2], P)];
  }
  /* a×p + b×q，兩個一起算比較省 */
  function mul(a, p, b, q) { var T = [O, p, q, q && add(p, q)], A = a.toString(2), B = b ? b.toString(2) : '', n = Math.max(A.length, B.length), R = O, i, k; A = A.padStart(n, '0'); B = B.padStart(n, '0'); for (i = 0; i < n; i++) { R = dbl(R); k = (A[i] === '1' ? 1 : 0) + (B[i] === '1' ? 2 : 0); if (k) R = add(R, T[k]); } return R; }
  function flat(p) { var z = pow(p[2], P - 2n), y = z * z % P; return [p[0] * y % P, p[1] * y % P * z % P]; }
  function lift(x) { if (x >= P) return null; var c = (x * x % P * x + 7n) % P, y = pow(c, (P + 1n) / 4n); if (y * y % P !== c) return null; return [x, y & 1n ? P - y : y, 1n]; }
  return {
    sha: function (s) { return hex(sha(utf(s))); }, hex: hex,
    ok: function (sk) { return /^[0-9a-f]{64}$/.test(sk) && int(sk) > 0n && int(sk) < N; },
    pub: function (sk) { return str(flat(mul(int(sk), G))[0]); },
    /* 全部是十六進位文字：m 要簽的 32 位元組、sk 私鑰、aux 32 個隨機位元組 */
    sign: function (m, sk, aux) {
      var d = int(sk), p = flat(mul(d, G)), x = str(p[0]), k, r, e; if (p[1] & 1n) d = N - d; k = int(tag('BIP0340/nonce', str(d ^ int(tag('BIP0340/aux', aux))) + x + m)) % N; if (!k) return '';
      r = flat(mul(k, G)); if (r[1] & 1n) k = N - k; e = int(tag('BIP0340/challenge', str(r[0]) + x + m)) % N; return str(r[0]) + str((k + e * d) % N);
    },
    check: function (m, pk, sig) {
      var p = lift(int(pk)), r = int(sig.slice(0, 64)), s = int(sig.slice(64)), e, R; if (!p || r >= P || s >= N) return false;
      e = int(tag('BIP0340/challenge', sig.slice(0, 64) + pk + m)) % N; R = mul(s, G, N - e, p); if (!R[2]) return false; R = flat(R); return !(R[1] & 1n) && R[0] === r;
    }
  };
})();

// ── 一台中繼站。要用才連、閒著就關；連不上 30 秒內不再試
function WLink(u) { this.u = u; this.q = []; this.S = Object.create(null); this.O = Object.create(null); this.w = null; this.up = 0; this.no = 0; }
WLink.prototype = {
  open: function () {
    var s = this, w; if (this.w) return true; if (Date.now() < this.no) return false; try { w = new WebSocket(this.u); } catch (e) { this.no = Date.now() + 3e4; return false; } this.w = w; this.up = 0; this.t = setTimeout(function () { if (!s.up) s.drop(1); }, World.WAIT);
    w.onopen = function () { s.up = 1; clearTimeout(s.t); s.q.splice(0).forEach(function (m) { w.send(m); }); }; w.onmessage = function (e) { if (typeof e.data === 'string' && e.data.length < 65536) s.got(e.data); }; w.onclose = w.onerror = function () { s.drop(1); }; return true;
  },
  drop: function (bad) { var w = this.w, S = this.S, O = this.O, k; if (!w) return; this.w = null; this.up = 0; this.q = []; this.S = Object.create(null); this.O = Object.create(null); clearTimeout(this.t); if (bad) this.no = Date.now() + 3e4; w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { } for (k in S) S[k].end(false); for (k in O) O[k](false, ''); },
  send: function (a) { var m = JSON.stringify(a); if (this.up) try { this.w.send(m); } catch (e) { this.drop(1); } else this.q.push(m); },
  /* 問：each 每收到一筆、end(有沒有問完) */
  ask: function (id, f, each, end) { if (!this.open()) return end(false); this.S[id] = { each: each, end: end }; this.send(['REQ', id, f]); },
  stop: function (id) { if (!this.S[id]) return; delete this.S[id]; this.send(['CLOSE', id]); },
  put: function (ev, end) { if (!this.open()) return end(false, ''); this.O[ev.id] = end; this.send(['EVENT', ev]); },
  got: function (t) {
    var a, k, s; try { a = JSON.parse(t); } catch (e) { return; } if (!Array.isArray(a) || typeof a[1] !== 'string') return; k = a[0];
    if (k === 'EVENT') { s = this.S[a[1]]; if (s) s.each(a[2]); } else if (k === 'EOSE' || k === 'CLOSED') { s = this.S[a[1]]; if (!s) return; delete this.S[a[1]]; if (k === 'EOSE') this.send(['CLOSE', a[1]]); s.end(k === 'EOSE'); }
    else if (k === 'OK') { s = this.O[a[1]]; if (!s) return; delete this.O[a[1]]; s(a[2] === true, typeof a[3] === 'string' ? a[3].slice(0, 80) : ''); }
  }
};

// ── 榜
var World = {
  URLS: ['wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.ditto.pub', 'wss://offchain.pub', 'wss://purplerelay.com'] /* 免費、不用帳號的公開中繼站，2027-01-01 每一台都實際存過、讀回、刪掉才列進來。多放幾台：有些網路連不到其中幾台，也沒有哪一台保證一直都在 */, KIND: 34722 /* 每人每張榜只留最新一筆的那一類 */, TAG: 'apexrush-',
  LIM: 500, PAGE: 4 /* 每台最多翻幾頁 */, WAIT: 8000, REST: 45000, FRESH: 180000, GAP: 3000 /* 補送的間隔 */, BACK: 40 /* 第一次最多補送幾筆 */, CAP: 3000,
  sk: '', pk: '', sent: {} /* 'm.x.c' → 已經放上去的毫秒 */, hide: [] /* 自己藏起來的人 */, used: {} /* 收過我成績的伺服器：刪除時這幾台都要刪到 */, re: {} /* 這次開遊戲已經補過的 */, go: {} /* 正在送的 */, on: null /* 送成功時叫 */, lost: 0, B: {}, Q: [], R: null, no: 0,
  /* s = 存檔 { sk, sent, hide, used }；save(s) 有變動時存起來；busy() 正在開車就先不補送 */
  init: function (s, save, busy) { s = s && typeof s === 'object' ? s : {}; var k; this.sk = typeof s.sk === 'string' && Schnorr.ok(s.sk) ? s.sk : ''; this.pk = this.sk ? Schnorr.pub(this.sk) : ''; this.sent = {}; for (k in s.sent || {}) if (/^[a-z]+\.(dry|wet|snow)\.[a-z0-9]+$/.test(k) && s.sent[k] > 0) this.sent[k] = +s.sent[k]; this.hide = Array.isArray(s.hide) ? s.hide.filter(function (h) { return /^[0-9a-f]{64}$/.test(h); }).slice(-200) : []; this.used = {}; for (k in s.used || {}) if (/^wss:\/\/[a-z0-9.-]{4,60}$/.test(k)) this.used[k] = 1; this.re = {}; this.go = {}; this.lost = 0; this.keep = save; this.busy = busy; return this; },
  save: function () { if (this.keep) this.keep({ sk: this.sk, sent: this.sent, hide: this.hide, used: this.used }); },
  rnd: function () { var B = new Uint8Array(32); crypto.getRandomValues(B); return Schnorr.hex(B); },
  /* 第一次要放成績時才產生金鑰。只存在這台裝置 */
  key: function () { while (!Schnorr.ok(this.sk)) { this.sk = this.rnd(); this.pk = ''; } if (!this.pk) { this.pk = Schnorr.pub(this.sk); this.save(); } return this.pk; },
  links: function () { if (!this.R) { var U = this.URLS.slice(), v; for (v in this.used) if (U.indexOf(v) < 0) U.push(v); this.R = U.map(function (u) { return new WLink(u); }); } clearTimeout(this.zz); var s = this; this.zz = setTimeout(function () { s.rest(); }, this.REST); return this.R; },
  rest: function () { clearTimeout(this.zz); (this.R || []).forEach(function (L) { L.drop(); }); },
  sign: function (kind, tags, text) { var e = { pubkey: this.key(), created_at: Math.floor(Date.now() / 1000), kind: kind, tags: tags, content: text }; e.id = this.id(e); e.sig = Schnorr.sign(e.id, this.sk, this.rnd()); return e; },
  id: function (e) { return Schnorr.sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); },
  /* 名字要給陌生人看：髒話、網址、帳號、電話號碼都換掉 */
  BAD: /f+u+c+k|sh[i1]t|b[i1]tch|cunt|n[i1]gg|f[a4]g+[o0]t|(^|[^a-z])r[a4]pe|p[o0]rn|penis|vagina|hitler|nazi|https?|www\.|\.(com|net|org|io|tw|cn|gg|me)\b|[@＠]|line[:：]|ig[:：]|\d[\d\s-]{6,}|幹你|操你|肏|幹妳|操妳|雞巴|鸡巴|屄|屌你|婊|賤人|贱人|強姦|强奸|色情|約炮|约炮|傻逼|煞筆|智障|白痴|去死|死全家/i,
  name: function (n) { n = NetSafe.name(n); return this.BAD.test(n) || this.BAD.test(n.replace(/[\s._*-]/g, '')) ? 'Driver' : n; },
  /* 收到的一筆：格式不對、榜對不上、時間不合理都不收。簽章等到要顯示時才算（中繼站收件時也會算一次） */
  read: function (e, m, x) {
    if (!e || typeof e !== 'object' || e.kind !== this.KIND || typeof e.content !== 'string' || e.content.length > 260 || !/^[0-9a-f]{64}$/.test(e.id) || !/^[0-9a-f]{64}$/.test(e.pubkey) || !/^[0-9a-f]{128}$/.test(e.sig) || !Number.isInteger(e.created_at) || e.created_at > Date.now() / 1000 + 86400 || !Array.isArray(e.tags) || e.tags.length > 12) return null;
    var o = Rec.unpack(e.content), d = e.tags.find(function (t) { return Array.isArray(t) && t[0] === 'd'; }); if (!o || o.m !== m || o.x !== x || !d || d[1] !== m + '.' + x + '.' + o.c) return null; o.n = this.name(o.n); o.w = 1; o.pk = e.pubkey; o.at = e.created_at; o.e = e; return o;
  },
  /* 顯示前驗一次簽章。結果記在那一筆上 */
  good: function (o) { if (o.ok === undefined) { var e = o.e; try { o.ok = this.id(e) === e.id && Schnorr.check(e.id, e.pubkey, e.sig); } catch (x) { o.ok = false; } o.e = null; } return o.ok; },
  get: function (m, x) { var k = m + '.' + x; return this.B[k] || (this.B[k] = { st: '', at: 0, n: 0, rows: Object.create(null), own: {} }); },
  /* 去問這張地圖、這種天氣的成績。三台一起問，有一台回答就先畫；f() 有新東西時叫 */
  look: function (m, x, f, force) {
    var s = this, b = this.get(m, x); b.f = f; if (b.st === 'wait' || !force && b.at && Date.now() - b.at < (b.st === 'ok' ? this.FRESH : 2e4)) return b; /* 連不上也先等 20 秒，不然畫面每重畫一次就重連一次 */ b.st = 'wait'; var R = this.links(), left = R.length, good = 0, fin = 0, soon = 0, last = 0, ids = []; b.own = {};
    function early() { if (Date.now() - last < 700) soon = setTimeout(early, 700); /* 還有一台正在一頁一頁送，等它送完 */ else end(); }
    function end() {
      if (fin) return; fin = 1; clearTimeout(t); clearTimeout(soon); ids.forEach(function (q) { q[0].stop(q[1]); }); b.st = good ? 'ok' : 'fail'; b.at = Date.now();
      if (good) for (var k in s.sent) { var p = k.split('.'); if (p[0] === m && p[1] === x && !s.re[k] && !(b.own[p[2]] <= s.sent[k])) { s.re[k] = 1; s.sent[k] = 1e9; s.lost = 1; } } /* 放上去過、現在哪裡都找不到（伺服器清掉了）：記下來，遊戲會再送一次 */ if (b.f) b.f();
    }
    function page(L, i, until) {
      var n = 0, old = until || 4e9, id = 'a' + (++s.no), q = { kinds: [s.KIND], '#t': [s.TAG + m + '-' + x], limit: s.LIM }; if (until) q.until = until; ids.push([L, id]);
      L.ask(id, q, function (e) { if (++n > s.LIM + 50) return; last = Date.now(); if (e && e.created_at < old) old = e.created_at; s.take(b, e, m, x); }, function (ok) { if (ok && n >= s.LIM && i + 1 < s.PAGE && old < (until || 4e9)) return page(L, i + 1, old - 1); if (fin) return; if (ok) good++; if (!--left) return end(); if (good > 1 && !soon) soon = setTimeout(early, 1500); /* 兩台回答了，剩下的最多再等 1.5 秒 */ if (ok && b.f) b.f(); });
    }
    var t = setTimeout(end, this.WAIT + 1500); R.forEach(function (L) { page(L, 0, 0); }); return b;
  },
  take: function (b, e, m, x) { var o = this.read(e, m, x), k, a; if (!o) return; if (o.pk === this.pk) { b.own[o.c] = Math.min(b.own[o.c] || 1e9, o.t); return; } k = o.pk + o.c; a = b.rows[k]; if (a && a.at >= o.at) return; if (!a && b.n++ >= this.CAP) return; b.rows[k] = o; },
  /* 排名。c 指定車種；不指定就是所有輪子車混在一起、每人取最快的一圈（飛天車分開排，不然誰都追不上）。me = 自己的成績 [{ c, t 秒, u }] */
  board: function (m, x, c, me) {
    var b = this.get(m, x), s = this, W = Object.create(null), L = [], k, o, ok = function (q) { return c ? q === c : !CARS[q].fly; }; for (k in b.rows) { o = b.rows[k]; if (o.ok === false || !ok(o.c) || s.hide.indexOf(o.pk) >= 0) continue; if (!W[o.pk] || o.t < W[o.pk].t) W[o.pk] = o; }
    for (k in W) { o = W[k]; L.push({ t: o.t / 1000, n: o.n, c: o.c, lv: o.u ? 4 : 0, w: o }); } o = null; (me || []).forEach(function (r) { if (ok(r.c) && (!o || r.t < o.t)) o = r; }); if (o) L.push({ t: o.t, c: o.c, lv: o.u ? 4 : 0, me: 1 });
    return L.sort(function (a, b) { return a.t - b.t || (b.me || 0) - (a.me || 0); });
  },
  /* 把要顯示的那幾列驗完簽章，一次只算一點，不讓畫面卡住。有不對的就拿掉再叫 f() */
  proof: function (L, f) { var s = this, i = 0, bad = 0; clearTimeout(this.pt); (function go() { var t0 = Date.now(); while (i < L.length && Date.now() - t0 < 10) { var w = L[i++].w; if (w && w.ok === undefined && !s.good(w)) bad++; } if (i < L.length) s.pt = setTimeout(go, 30); else if (bad && f) f(); })(); },
  /* 送出一筆到每一台。f(收下的那幾台, 原因)；fast：有一台收下之後，其他的最多再等 2.5 秒（有些網路就是連不到其中幾台） */
  post: function (ev, f, fast) { var R = this.links(), left = R.length, good = [], why = '', fin = 0, end = function () { if (fin) return; fin = 1; clearTimeout(t); f(good, why); }, t = setTimeout(end, this.WAIT + 1500); R.forEach(function (L) { L.put(ev, function (ok, w) { if (ok) { good.push(L.u); if (fast) { fast(L.u); if (good.length === 1 && !fin) { clearTimeout(t); t = setTimeout(end, 2500); } } } else why = why || w; if (!--left) end(); }); }); },
  /* 放上自己的一圈：o = { m, x, c, t 毫秒 }，code = Rec.pack 的文字 */
  put: function (o, code, f) { var s = this, d = o.m + '.' + o.x + '.' + o.c, a = this.TAG + o.m + '-' + o.x; this.go[d] = o.t; this.post(this.sign(this.KIND, [['d', d], ['t', a], ['t', a + '-' + o.c], ['alt', 'Apex Rush lap record']], code), function (G, why) { delete s.go[d]; if (G.length) { s.sent[d] = o.t; s.save(); } if (f) f(G.length, why); if (G.length && s.on) s.on(); }, function (u) { if (!s.used[u]) { s.used[u] = 1; s.save(); } }); },
  /* 補送：L = [{ o, code() }]，一筆一筆慢慢來，正在開車就等 */
  back: function (L) { var s = this; this.Q = L.slice(0, this.BACK); clearTimeout(this.bt); (function go() { if (!s.Q.length) return; if (s.busy && s.busy()) return s.bt = setTimeout(go, 5000); var q = s.Q.shift(), code = q.code(); if (!code) return go(); s.put(q.o, code, function (n) { if (!n) { s.Q = []; return; } s.bt = setTimeout(go, s.GAP); }); })(); },
  /* 刪掉自己放上去的全部：先用空白的蓋過去（每一台都會只留最新的），再送刪除請求。f(剩幾筆沒刪成) */
  wipe: function (f) {
    var s = this, D = Object.keys(this.sent), all = D.slice(), fail = 0; this.Q = []; clearTimeout(this.bt); if (!D.length || !this.sk) { this.forget(); return f(0); }
    (function go() { var d = D.shift(); if (!d) return s.post(s.sign(5, all.map(function (q) { return ['a', s.KIND + ':' + s.pk + ':' + q]; }).concat([['k', '' + s.KIND]]), ''), function () { if (!fail) s.forget(); else s.save(); f(fail); }); s.post(s.sign(s.KIND, [['d', d]], ''), function (G) { for (var u in s.used) if (G.indexOf(u) < 0) { fail++; return setTimeout(go, 150); } delete s.sent[d]; setTimeout(go, 150); }); })();
  },
  /* 全部刪乾淨之後，連金鑰一起丟掉：下次再加入就是新的一個人 */
  forget: function () { this.sk = this.pk = ''; this.sent = {}; this.used = {}; this.re = {}; this.B = {}; this.save(); }
};
