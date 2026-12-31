/* 實景照片素材（Poly Haven，CC0）：天空全景與地面、岩石、柏油。
   照片包成 .js，用到哪一張才載入；直接從檔案開啟也能用。載不到就退回程式畫的天空與地面。 */
var Photo = {
  data: {}, img: {}, wait: {}, cache: {},
  // 每張天空：u = 太陽在照片裡的水平位置，el = 太陽仰角（度），g = 亮度倍率
  SKY: {
    cumulus: { u: .6, el: 48, g: 1.3 }, clear: { u: .6, el: 43, g: 1.35 }, deep: { u: .596, el: 28.4, g: 1.2 }, fair: { u: .6, el: 43.8, g: 1.3 }, low: { u: .598, el: 18.8, g: 1.2 }, heavy: { u: .6, el: 51, g: 1.4 },
    dusk1: { u: .64, el: 8.4, g: 1.25 }, dusk2: { u: .604, el: 7, g: 1 }, dusk3: { u: .602, el: 5.6, g: 1.3 }, wet: { u: .59, el: 23, g: .95 }, snow: { u: .607, el: 24, g: 1.15 }, stars: { u: .62, el: 0, g: 1 }
  },
  DAY: { forest: 'cumulus', coast: 'clear', alpine: 'deep', city: 'cumulus', sakura: 'fair', desert: 'low', volcano: 'heavy', oval: 'cumulus' },
  DUSK: { forest: 'dusk3', coast: 'dusk1', alpine: 'dusk2', city: 'dusk3', sakura: 'dusk1', desert: 'dusk2', volcano: 'dusk1', oval: 'dusk2' },
  pick: function (th, wx, tod) { return tod === 'night' ? (wx === 'dry' ? 'stars' : '') : wx === 'dry' ? (tod === 'dusk' ? this.DUSK : this.DAY)[th] || '' : wx; },
  put: function (k, s) { this.data[k] = s; },
  file: function (f, ks) {
    var s = this; return this.wait[f] || (this.wait[f] = new Promise(function (ok) {
      var e = document.createElement('script'); e.src = f; e.onerror = function () { s.wait[f] = null; e.remove(); ok(); }; // 失敗的下次再試
      e.onload = function () { Promise.all(ks.map(function (k) { var i = new Image(); i.src = s.data[k] || ''; return i.decode().then(function () { s.img[k] = i; delete s.data[k]; }, function () {}); })).then(function () { ok(); }); };
      document.head.appendChild(e);
    }));
  },
  // 進場前先備好這一場要用的照片，最多等 6 秒
  need: function (th, wx, tod) {
    var k = this.pick(th, wx, tod), a = [this.file('ground.js', ['grass', 'grit', 'sand', 'rock', 'road']), this.file('mats.js', ['conc', 'gsnow', 'pave']) /* 雪地叫 gsnow：snow 是下雪天的天空，同名會互相蓋掉 */, this.file('fleet.js', []), this.file('flora.js', ['fl_broad', 'fl_bush', 'fl_pine', 'fl_cherry', 'fl_palm', 'fl_grass', 'bkB', 'bkP', 'bkM', 'bkS'])]; if (k) a.push(this.file('sky-' + k + '.js', [k])); if (th === 'city') a.push(this.file('town.js', ['fcA', 'fcB', 'fcC', 'fcG', 'fcH', 'fnA', 'fnB', 'fnC', 'fnG', 'fnH']));
    return Promise.race([Promise.all(a), new Promise(function (ok) { setTimeout(ok, 6000); })]);
  },
  sky: function (k) { var i = this.img[k]; if (!i) return null; var t = new THREE.Texture(i); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; },
  // 只留紋理：平均亮度調成中灰、對比拉開，用「覆蓋」混合疊在畫好的圖上
  grey: function (k) {
    if (this.cache['g_' + k]) return this.cache['g_' + k]; var i = this.img[k]; if (!i) return null; var c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), n = c.width = c.height = 512; g.drawImage(i, 0, 0, n, n); var m = g.getImageData(0, 0, n, n), d = m.data, a = 0, q; for (q = 0; q < d.length; q += 4) a += d[q] + d[q + 1] + d[q + 2]; a /= n * n * 3; var v = 0; for (q = 0; q < d.length; q += 4) v += Math.abs((d[q] + d[q + 1] + d[q + 2]) / 3 - a); v /= n * n;
    for (q = 0; q < d.length; q += 4) d[q] = d[q + 1] = d[q + 2] = 128 + ((d[q] + d[q + 1] + d[q + 2]) / 3 - a) * 13 / v; g.putImageData(m, 0, 0); return this.cache['g_' + k] = c;
  },
  // 直接重複鋪的照片：樹皮、外牆
  flat: function (k, srgb) { var i = this.img[k]; if (!i) return null; var t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; },
  /* 枝葉照片：左半是顏色、右半是透明度。縮小版自己一層一層算，並保持「有葉子的面積」不變，遠處的樹才不會變稀疏。
     mean、chroma：把平均亮度調到固定值、留多少原色，顏色交給每條賽道的草色決定 */
  leaf: function (k, mean, chroma) {
    var C = this.cache[k], i = this.img[k], q, x, y; if (!C) {
      if (!i) return null; var W = i.width / 2, H = i.height, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = i.width; c.height = H; g.drawImage(i, 0, 0); var S = g.getImageData(0, 0, W * 2, H).data, D = new Uint8Array(W * H * 4), a = [0, 0, 0], n = 0;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var s = ((H - 1 - y) * W * 2 + x) * 4, t = (y * W + x) * 4; D[t] = S[s]; D[t + 1] = S[s + 1]; D[t + 2] = S[s + 2]; D[t + 3] = S[s + W * 4]; if (D[t + 3] > 128) { a[0] += S[s]; a[1] += S[s + 1]; a[2] += S[s + 2]; n++; } }
      if (mean) { a = a.map(function (v) { return v / n; }); var L = (a[0] + a[1] + a[2]) / 3; for (q = 0; q < D.length; q += 4) { var l = (D[q] + D[q + 1] + D[q + 2]) / 3; for (x = 0; x < 3; x++) D[q + x] = Math.min(255, (l + (D[q + x] - l) * chroma) / L * mean); } }
      var M = [{ data: D, width: W, height: H }], base = 0, w = W, h = H; for (q = 3; q < D.length; q += 4) if (D[q] > 127) base++; base /= W * H;
      while (w > 1 || h > 1) { // 四格併一格，再把透明度放大到葉子面積和原圖一樣
        var P = M[M.length - 1].data, w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), E = new Uint8Array(w2 * h2 * 4), hs = new Uint32Array(256), fx = w > 1 ? 1 : 0, fy = h > 1 ? 1 : 0; for (y = 0; y < h2; y++) for (x = 0; x < w2; x++) { var o = (y * w2 + x) * 4, A = (y * (1 + fy) * w + x * (1 + fx)) * 4, B = A + fx * 4, F = A + fy * w * 4, G = F + fx * 4; for (q = 0; q < 4; q++) E[o + q] = (P[A + q] + P[B + q] + P[F + q] + P[G + q] + 2) >> 2; hs[E[o + 3]]++; }
        var cnt = 0, T = 255, goal = base * w2 * h2; while (T > 1 && cnt + hs[T] < goal) cnt += hs[T--]; if (T < 127) { var f = 128 / T; for (q = 3; q < E.length; q += 4) E[q] = Math.min(255, E[q] * f); } M.push({ data: E, width: w2, height: h2 }); w = w2; h = h2;
      }
      C = this.cache[k] = M; this.img[k] = null;
    }
    var X = new THREE.DataTexture(C[0].data, C[0].width, C[0].height); X.mipmaps = C; X.magFilter = THREE.LinearFilter; X.minFilter = THREE.LinearMipmapLinearFilter; X.colorSpace = THREE.SRGBColorSpace; X.anisotropy = 8; X.needsUpdate = true; return X;
  },
  // 地平線附近的平均顏色（線性），霧的顏色跟著它，遠山才會融進天空
  haze: function (k) {
    if (this.cache[k]) return this.cache[k]; var c = document.createElement('canvas'), g = c.getContext('2d'), i = this.img[k], r = [0, 0, 0]; c.width = 64; c.height = 1; g.drawImage(i, 0, i.height * .86, i.width, i.height * .07, 0, 0, 64, 1);
    var d = g.getImageData(0, 0, 64, 1).data; for (var q = 0; q < 256; q++) if (q % 4 < 3) r[q % 4] += Math.pow(d[q] / 255, 2.2) / 64; return this.cache[k] = r;
  },
  // 地面照片：把平均亮度調到固定值，顏色仍由每條賽道自己的配色決定
  tile: function (k, mean, chroma) {
    var i = this.img[k]; if (!i) return null; return canvasTex(i.width, i.height, function (g, w, h) {
      g.drawImage(i, 0, 0); var m = g.getImageData(0, 0, w, h), d = m.data, a = [0, 0, 0], q, n = d.length; for (q = 0; q < n; q += 4) { a[0] += d[q]; a[1] += d[q + 1]; a[2] += d[q + 2]; } a = a.map(function (v) { return v / (n / 4); });
      var L = (a[0] + a[1] + a[2]) / 3; for (q = 0; q < n; q += 4) { var l = (d[q] + d[q + 1] + d[q + 2]) / 3 / L * mean; for (var j = 0; j < 3; j++) d[q + j] = l + (d[q + j] / a[j] * mean - l) * chroma; } g.putImageData(m, 0, 0);
    }, true);
  }
};
