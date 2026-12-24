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
    var k = this.pick(th, wx, tod), a = [this.file('ground.js', ['grass', 'grit', 'sand', 'rock', 'road'])]; if (k) a.push(this.file('sky-' + k + '.js', [k]));
    return Promise.race([Promise.all(a), new Promise(function (ok) { setTimeout(ok, 6000); })]);
  },
  sky: function (k) { var i = this.img[k]; if (!i) return null; var t = new THREE.Texture(i); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; },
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
