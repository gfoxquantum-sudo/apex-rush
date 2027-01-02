/* 車體：讀取高精度車模，變形在 GPU 上依 physics.js 的潰縮點計算。
   車模 Car Concept © 2024 Eric Chadwick / Khronos Group，CC BY 4.0（已修改） */
var MODEL_FZ = 1.3668, MODEL_RZ = -1.2089, HUB_Y = 0.353;
var SKINS = {
  fr: { paint: '#a80f12', stripe: '#e8e6e0', stripeW: 0.13, rim: 0x6d7176, rim2: 0xb8bcc0, accent: 0x5a0604, cal: 0xb01208, wing: '', top: 9, num: '30' },
  ff: { paint: '#0f3f8c', stripe: '#0b0c0e', stripeW: 0, rim: 0xc9ccd0, rim2: 0x2a2c30, accent: 0x1b2f52, cal: 0xd8b400, wing: '', top: 1.12, num: '20' },
  awd: { paint: '#d99a00', stripe: '#0b0c0e', stripeW: 0, rim: 0x34363a, rim2: 0x8d6a1e, accent: 0x26272a, cal: 0x101010, wing: 'gt', top: 9, num: '10' },
  muscle: { paint: '#c84a0a', stripe: '#0b0c0e', stripeW: 0.24, rim: 0x202225, rim2: 0x9da1a5, accent: 0x1d1a18, cal: 0xc8c8c8, wing: '', top: 9, num: '50' },
  rally: { paint: '#e9e9e6', stripe: '#1551a8', stripeW: 0.16, rim: 0xe6e4dc, rim2: 0xe6e4dc, accent: 0x14283f, cal: 0xc02018, wing: '', top: 9, num: '04' },
  gt: { paint: '#5b6268', stripe: '#0b0c0e', stripeW: 0, rim: 0x9a7a3a, rim2: 0xb9974e, accent: 0x2a2b2e, cal: 0xd8a010, wing: '', top: 9, num: '44' },
  suv: { paint: '#0d5a3c', stripe: '#0b0c0e', stripeW: 0, rim: 0x2c2e31, rim2: 0xc3c6c9, accent: 0x5a3a20, cal: 0x9c1410, wing: '', top: 9, num: '08' },
  proto: { paint: '#4a1d6e', stripe: '#ffb020', stripeW: 0.1, rim: 0x18191b, rim2: 0x3a3c40, accent: 0x1a1a1c, cal: 0xd8b400, wing: 'gt', wy: -.02, wz: -.2, top: 9, num: '01' },
  lite: { paint: '#b3121a', stripe: '#0b0c0e', stripeW: 0, rim: 0x3d4044, rim2: 0x8b8f94, accent: 0x5b2a1c, cal: 0x2a2c30, wing: '', top: .94, num: '05' },
  t86: { paint: '#d2d2ce', stripe: '#0b0c0e', stripeW: 0, two: .54, rim: 0x141517, rim2: 0xc9ccd0, accent: 0x301414, cal: 0x2a2c30, wing: '', top: 9, num: '86' },
  r9: { paint: '#c4c9c9', stripe: '#1c8a3c', stripeW: 0, rim: 0x1c8a3c, rim2: 0x26a24a, accent: 0x1a1b1d, cal: 0xd8b400, wing: '', top: 9, num: '09' },
  f2: { paint: '#c8150f', stripe: '#0b0c0e', stripeW: 0, rim: 0x55585c, rim2: 0xc3a24a, accent: 0x6a3a20, cal: 0xd8b400, wing: '', top: 9, num: '29' },
  v12: { paint: '#6aa522', stripe: '#0b0c0e', stripeW: 0, rim: 0x17181a, rim2: 0x44474b, accent: 0x20351a, cal: 0x6aa522, wing: '', top: 9, num: '12' },
  ev: { paint: '#2b6f9e', stripe: '#0b0c0e', stripeW: 0, rim: 0x2a2c2f, rim2: 0xd4d7da, accent: 0xd8d2c4, cal: 0xb8c21a, wing: '', top: 9, num: '07' },
  kei: { paint: '#e8b81c', stripe: '#0b0c0e', stripeW: 0, rim: 0xe6e4dc, rim2: 0xe6e4dc, accent: 0x20242a, cal: 0xc02018, wing: '', top: 1.2, num: '66' },
  drift: { paint: '#d9dde0', stripe: '#0b0c0e', stripeW: 0, rim: 0xc48a2c, rim2: 0xe0b45c, accent: 0x501418, cal: 0xc02018, wing: '', top: 9, num: '15' },
  hyper: { paint: '#123a86', stripe: '#0b0c0e', stripeW: 0, rim: 0x9ba0a6, rim2: 0xd4d7da, accent: 0x6a3f22, cal: 0x7fb4ff, wing: '', top: 9, num: '16' },
  vapor: { paint: '#8e0f1c', stripe: '#0a0a0c', stripeW: 0, rim: 0x1b1d21, rim2: 0x9aa1a8, accent: 0x2b1113, cal: 0xd8dde2, wing: '', top: 9, num: '22' },
  sky: { paint: '#e4ebef', stripe: '#0a0d11', stripeW: 0, rim: 0x15181c, rim2: 0x1c2126, accent: 0x11161b, cal: 0x12c6ea, wing: '', top: 9, num: '04' },
  wasp: { paint: '#f0c400', stripe: '#0b0c0e', stripeW: .16, rim: 0x141517, rim2: 0x3a3c40, accent: 0x1a1a1c, cal: 0xf0c400, wing: 'gt', wy: -.02, wz: -.05, top: 9, num: '62' },
  truck: { paint: '#7a8a5c', stripe: '#0b0c0e', stripeW: 0, rim: 0x1b1c1e, rim2: 0xb08a4a, accent: 0x3a2a1c, cal: 0xc84a0a, wing: '', top: 9, num: '08' },
  retro: { paint: '#1d4a3a', stripe: '#e8dcc0', stripeW: 0, rim: 0xd4d7da, rim2: 0xf0f0ee, accent: 0x7a3f1c, cal: 0x55585c, wing: '', top: 9, num: '63' }
};
/* 塗裝：k 是圖案、a/b 是兩個配色、f 是側看時泛出的變色漆光澤；直接在車漆著色器裡畫，撞壞、弄髒時會跟著板金一起變形 */
var LIVERY = { none: 0, dip: 1, slash: 2, hex: 3, dart: 4, retro: 5, bands: 6, fade: 7 };
var LIVN = [['', 'Signature'], ['none', 'Plain'], ['slash', 'Slash'], ['hex', 'Hex fade'], ['dart', 'Dart line'], ['retro', 'Retro stripes'], ['bands', 'Rally bands'], ['fade', 'Colour fade'], ['dip', 'Dipped sill']];
var LIV = {
  fr: { k: 'dip', a: '#0d0e10', b: '#e8e6e0', f: '#ff5a2a' }, ff: { k: 'hex', a: '#07090d', b: '#ffc21a', f: '#30a0ff' }, awd: { k: 'slash', a: '#0b0c0e', b: '#f4f2ea', f: '#ff6a00' }, muscle: { k: 'dart', a: '#0b0c0e', b: '#f0eee6', f: '#ffb020' },
  rally: { k: 'bands', a: '#1551a8', b: '#d8261c', f: '#cfe0ff' }, gt: { k: 'slash', a: '#0c0d10', b: '#d8a010', f: '#8fb0d0' }, suv: { k: 'dip', a: '#0c0d0e', b: '#c07a3a', f: '#3fd090' }, proto: { k: 'bands', a: '#ffb020', b: '#ff3d1a', f: '#d040ff' },
  lite: { k: 'dart', a: '#f0eee8', b: '#101114', f: '#ff6a3a' }, t86: { k: 'retro', a: '#c8201c', b: '#f0921c', f: '#ffffff' }, r9: { k: 'slash', a: '#1c8a3c', b: '#0d0e10', f: '#ffffff' }, f2: { k: 'dip', a: '#0b0c0e', b: '#e8c040', f: '#ff7a30' },
  v12: { k: 'hex', a: '#07090a', b: '#e8ff3a', f: '#f0ff40' }, vapor: { k: 'fade', a: '#5a0a14', b: '#d5dbe0', f: '#cfe8ff' }, sky: { k: 'fade', a: '#3d6480', b: '#17c8ff', f: '#40e0ff' }, ev: { k: 'fade', a: '#3a18a8', b: '#18e0d0', f: '#30ffe0' },
  kei: { k: 'dip', a: '#f2f1ec', b: '#0b0c0e', f: '#ffe860' }, drift: { k: 'slash', a: '#c81838', b: '#14181d', f: '#ff80c0' }, hyper: { k: 'fade', a: '#05070c', b: '#7fb4ff', f: '#40a0ff' }, wasp: { k: 'dart', a: '#0b0c0e', b: '#ffffff', f: '#ffff60' }, truck: { k: 'bands', a: '#0c0d0e', b: '#e0782a', f: '#d0e0a0' }, retro: { k: 'dart', a: '#e8dcc0', b: '#b08a4a', f: '#60d0a0' }
};
var PAINTS = ['#a80f12', '#0f3f8c', '#d99a00', '#e9e9e6', '#0c0d0f', '#5b6268', '#0d5a3c', '#c84a0a', '#4a1d6e', '#7fa9c4', '#e0c7a0', '#d3578a', '#1fa39a', '#6f1a2a'];
var CarAssets = {
  /* 蓋好的車留著重複用。平板記憶體小，只留最近用過的 12 台（一場比賽最多 11 種車），更早的放掉，下次再蓋 */
  shapes: {}, fused: {}, recent: [], keep: matchMedia('(pointer:coarse)').matches ? 12 : 99, used: function (id) {
    var L = this.recent, i = L.indexOf(id), old; if (i >= 0) L.splice(i, 1); L.push(id); while (L.length > this.keep) { old = L.shift(); delete this.shapes[old]; delete this.fused[old]; }
  }, shape: function (id) { // 馬上要用：沒蓋過就一口氣蓋完
    if (!this.shapes[id]) { var g = buildShape(id, this.geos, this.pts, this.skin), r; while (!(r = g.next()).done); this.shapes[id] = r.value; } this.used(id); return this.shapes[id];
  }, grow: function* (id) { // 提早慢慢蓋：給載入畫面和車庫用，蓋到一半別人先蓋好了就用別人的
    if (!this.shapes[id]) { const L = yield* buildShape(id, this.geos, this.pts, this.skin); if (!this.shapes[id]) this.shapes[id] = L; } this.used(id);
  },
  /* 車模的頂點資料存的是「跟前一個的差」，同一類的位元組放在一起，網路傳輸才壓得小。這裡排回原本的樣子，內容一個位元都不差 */
  unpack: function (b, L) {
    var V = 0, X = 0, end = 0; L.forEach(function (m) { V += m.v; X += m.o[4][1]; end = Math.max(end, m.o[4][0] + m.o[4][1] * 2); });
    var out = new ArrayBuffer(end), p = [0, V, 2 * V], h = 3 * V, n = [6 * V, 7 * V, 8 * V], u = [9 * V, 13 * V], w = [11 * V, 15 * V], x = 17 * V, y = x + X;
    L.forEach(function (m) {
      var v = m.v, o = m.o, P = new Int16Array(out, o[0][0], v * 3), N = new Int8Array(out, o[1][0], v * 3), I = new Uint16Array(out, o[4][0], o[4][1]), c, i, k, d, a, j, U;
      for (c = 0; c < 3; c++) { j = p[c]; for (a = 0, i = c, k = 0; k < v; k++, i += 3) { d = b[j++] | b[h++] << 8; P[i] = a += d >>> 1 ^ -(d & 1); } p[c] = j; }
      for (c = 0; c < 3; c++) { j = n[c]; for (a = 0, i = c, k = 0; k < v; k++, i += 3) { d = b[j++]; N[i] = a += d >>> 1 ^ -(d & 1); } n[c] = j; }
      for (c = 0; c < 4; c++) { j = c >> 1; if (!(c & 1)) U = new Uint16Array(out, o[2 + j][0], v * 2); for (a = 0, i = c & 1, k = 0; k < v; k++, i += 2) { d = b[u[j]++] | b[w[j]++] << 8; U[i] = a += d >>> 1 ^ -(d & 1); } }
      for (a = 0, k = 0; k < I.length; k++) { d = I[k] = a - (b[x++] | b[y++] << 8); if (d >= a) a = d + 1; }
    });
    return out;
  },
  load: function (done) {
    if (this.geos) return done(); var self = this, M = CAR_MODEL, bin = atob(M.bin), buf = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); buf = this.unpack(buf, M.meshes); M.bin = '';
    // 潰縮點（車模座標）
    var probe = { a: MODEL_FZ, b: -MODEL_RZ, s: { hcg: 0 }, box: [] }; Car.prototype.initBox.call(probe); var pts = probe.box; this.pts = pts;
    this.geos = M.meshes.map(function (m) {
      var g = new THREE.BufferGeometry(), v = m.v, q = new Int16Array(buf, m.o[0][0], v * 3), pos = new Float32Array(v * 3), uv = new Float32Array(v * 2), qu = new Uint16Array(buf, m.o[2][0], v * 2), k;
      for (k = 0; k < v * 3; k++) pos[k] = q[k] / 32767 * 3; for (k = 0; k < v * 2; k++) uv[k] = m.um[k % 2] + qu[k] / 65535 * m.ux[k % 2];
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, m.o[1][0], v * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(new Uint16Array(buf, m.o[3][0], v * 2), 2, true));
      g.setIndex(new THREE.BufferAttribute(v > 65535 ? new Uint32Array(buf, m.o[4][0], m.o[4][1]) : new Uint16Array(buf, m.o[4][0], m.o[4][1]), 1)); if (/^door[LR]$/.test(m.part) && /^(int1|accent|hard)$/.test(m.mat) && typeof Cabin !== 'undefined') Cabin.fine(g, .08); g.computeBoundingSphere(); g.boundingSphere.radius += 0.8;
      if (m.part.slice(0, 5) !== 'wheel') self.skin(g, pts); return { g: g, part: m.part, mat: m.mat, box: m.box };
    });
    var T = this.tex = {}, names = Object.keys(M.tex), left = names.length; names.forEach(function (n) { var im = new Image(); im.onload = im.onerror = function () { var t = T[n] = new THREE.Texture(im); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 8; if (n === 'dashE') t.colorSpace = THREE.SRGBColorSpace; if (n === 'ao' && window.WebGL2RenderingContext) t.format = THREE.RedFormat; /* 灰階圖只存一個色版，少佔 16 MB 顯示記憶體 */ t.needsUpdate = true; if (!--left) done(); }; im.src = M.tex[n]; });
    T.crack = canvasTex(512, 512, function (g, w) { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; [[150, 180], [380, 320], [300, 90]].forEach(function (c) { for (var a = 0; a < 26; a++) { var an = a / 26 * 6.283 + rnd() * .15, x = c[0], y = c[1], len = 60 + rnd() * 170; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (var s = 0; s < 9; s++) { an += (rnd() - .5) * .35; x += Math.cos(an) * len / 9; y += Math.sin(an) * len / 9; g.lineTo(x, y); } g.stroke(); } for (var r = 8; r < 90; r *= 1.45) { g.lineWidth = .9; g.beginPath(); for (a = 0; a <= 26; a++) { an = a / 26 * 6.283; var rr = r * (.8 + rnd() * .4); g.lineTo(c[0] + Math.cos(an) * rr, c[1] + Math.sin(an) * rr); } g.stroke(); } g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(c[0], c[1], 6, 0, 7); g.fill(); }); }, true, false);
    T.shadow = canvasTex(128, 256, function (g, w, h) { var im = g.createImageData(w, h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var u = Math.abs(x / w * 2 - 1), v = Math.abs(y / h * 2 - 1), d = Math.pow(Math.pow(u, 3.2) + Math.pow(v, 4.5), 1 / 3.6); im.data[(y * w + x) * 4 + 3] = 250 * (1 - smooth(.56, 1, d)); } g.putImageData(im, 0, 0); }, false, false);
  },
  skin: function (g, pts) { // 每個頂點記住受哪些潰縮點影響：車頭車尾像手風琴沿縱向壓縮，側面往內壓
    var K = pts.K || (pts.K = ['front', 'rear', 'side', 'roof'].map(function (k) { var L = []; pts.forEach(function (q, j) { if (q.k === k) L.push(q.r0[0], q.r0[1], q.r0[2], j); }); return new Float64Array(L); }));
    var p = g.attributes.position, n = p.count, I0 = new Uint8Array(n * 4), I1 = new Uint8Array(n * 4), W0 = new Uint16Array(n * 4), W1 = new Uint16Array(n * 4), D = new Float64Array(4), J = new Uint8Array(4), i, m, t, a, b, d;
    // 從近到遠只留 c 個點（同樣近時先來的優先），再換成加起來不超過 1 的權重
    function put(d, j, c) { if (m === c) { if (d >= D[c - 1]) return; a = c - 1; } else a = m++; while (a > 0 && D[a - 1] > d) { D[a] = D[a - 1]; J[a] = J[a - 1]; a--; } D[a] = d; J[a] = j; }
    function out(I, W, o, k) { var s = 0; for (a = 0; a < m; a++) { D[a] = Math.exp(-D[a]); s += D[a]; } s = Math.max(s, .35); for (a = 0; a < m; a++) { I[o + a] = J[a]; W[o + a] = Math.round(D[a] / s * k * 65535); } }
    for (i = 0; i < n; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), fr = z > 0, ax = fr ? 1 - (2.22 - z) / 1.35 : 1 - (z + 1.79) / 0.95, sx = Math.max(0, 1 - (1.02 - Math.abs(x)) / 0.62), ry = smooth(0.62, 1.0, y) * smooth(1.6, 0.9, Math.abs(z + 0.3)); ax = clamp(ax, 0, 1); ax = Math.pow(ax, 1.1);
      if (ax > 0) { t = K[fr ? 0 : 1]; for (b = m = 0; b < t.length; b += 4) { d = t[b] - x; var dy = t[b + 1] - y; put((d * d + dy * dy * 0.6) / 0.085, t[b + 3], 4); } out(I0, W0, i * 4, ax); }
      if (sx > 0) { t = K[2]; for (b = m = 0; b < t.length; b += 4) { if (t[b] * x < 0) continue; d = t[b + 2] - z; dy = t[b + 1] - y; put((d * d + dy * dy) / 0.11, t[b + 3], 3); } out(I1, W1, i * 4, Math.min(sx, 1)); }
      if (ry > 0) { t = K[3]; for (b = m = 0; b < t.length; b += 4) { d = t[b] - x; dy = t[b + 2] - z; put((d * d + dy * dy) / 0.3, t[b + 3], 1); } out(I1, W1, i * 4 + 3, ry); }
    }
    g.setAttribute('dI0', new THREE.BufferAttribute(I0, 4)); g.setAttribute('dI1', new THREE.BufferAttribute(I1, 4)); g.setAttribute('dW0', new THREE.BufferAttribute(W0, 4, true)); g.setAttribute('dW1', new THREE.BufferAttribute(W1, 4, true));
  }
};
var GLN = 'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
var LVG = 'uniform int uLv;uniform vec3 uA,uB,uF;uniform float uTop0;float ed(float d){float w=max(fwidth(d),.0012);return smoothstep(w,-w,d);}float bd(float d,float a,float b){return ed(a-d)*ed(d-b);}' +
  'vec4 hx(vec2 p){vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);return vec4(p-g,.5-max(dot(q,normalize(r)),q.x),0.);}' +
  'vec3 livery(vec3 c){float z=vP.z,y=vP.y,x=abs(vP.x),s=smoothstep(.62,.66,x);if(uLv==1){float h=.37+uTop0*.5+.2*smoothstep(1.3,-1.5,z);c=mix(c,uA,ed(y-h));c=mix(c,uB,bd(y-h,.012,.024));}' +
  'else if(uLv==2){float d=z+(y-.55)*1.05;c=mix(c,uA,ed(d+.62));c=mix(c,uB,bd(d,-.585,-.53));c=mix(c,uA,bd(d,-.495,-.47));float e=z-(y-.5)*.7-x*.35;c=mix(c,uB,s*bd(e,1.28,1.34));c=mix(c,uA,s*bd(e,1.38,1.41));}' +
  'else if(uLv==3){vec2 p=vec2(z,y*1.05-x*.95)*13.;vec4 h=hx(p);float n=fract(sin(dot(h.xy,vec2(12.98,78.23)))*43758.5),t=smoothstep(.75,-1.55,h.x/13.+(h.y/13.)*.35),on=step(n,t*1.12),w=max(fwidth(h.z),.004),g=smoothstep(.02,.02+w,h.z);if(length(fwidth(p))>.9)g=.92;float hi=step(.9,fract(n*17.3))*step(.12,t)*step(t,.92);c=mix(c,mix(uA,uB,hi),on*g);}' +
  'else if(uLv==4){float w=mix(.004,.085,smoothstep(1.75,-1.5,z))*mix(1.,smoothstep(.6,.88,x),smoothstep(-1.2,-1.7,z)),d=y-(.655+uTop0+.05*smoothstep(.6,-1.5,z));c=mix(c,uA,s*ed(abs(d)-w));c=mix(c,uB,s*bd(d,-w-.024,-w-.012));}' +
  'else if(uLv==5){float d=(y-(.56+uTop0*.8))-.95*smoothstep(-.5,-1.25,z)*smoothstep(-.45,-1.5,z)*.7;c=mix(c,uB,s*bd(d,.05,.088));c=mix(c,mix(uA,uB,.5),s*bd(d,.0,.038));c=mix(c,uA,s*bd(d,-.05,-.012));}' +
  'else if(uLv==6){float d=z-(y-.5)*.75;c=mix(c,uA,bd(d,-1.02,-.62));c=mix(c,uB,bd(d,-.58,-.44));c=mix(c,uA,bd(d,-.40,-.35));float e=z+x*.55;c=mix(c,uA,bd(e,1.95,2.07));c=mix(c,uB,bd(e,2.1,2.15));}' +
  'else if(uLv==7){float t=smoothstep(.95,-1.5,z+(y-.6)*.7+(n3(vP*5.)-.5)*.12);c=mix(c,uA,t);c=mix(c,uB,s*bd(y-(.44-.07*z),-.006,.006)*.9);}return c;}\n';
function Car3D(id, o) {
  o = o || {}; var spec = CARS[id], sk = SKINS[id], self = this, lod = o.lod || 0, T = CarAssets.tex; this.id = id; this.spec = spec; this.lod = lod;
  var a = spec.wb * (1 - spec.front), root = this.root = new THREE.Group(), B = this.body = new THREE.Group(); B.position.set(0, -spec.hcg, a - MODEL_FZ); root.add(B);
  var U = this.U = { uC: { value: CarAssets.pts.map(function () { return new THREE.Vector3(); }) }, uDirt: { value: 0 }, uStripe: { value: new THREE.Color(sk.stripe) }, uSW: { value: sk.stripeW }, uLv: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uF: { value: new THREE.Color(LIV[id].f) }, uCrack: { value: 0 }, uIn: { value: 0 }, uTop0: { value: { suv: .12, ff: .07, rally: .08, t86: .06, muscle: .06, ev: .05, proto: -.08, v12: -.04, f2: -.02, kei: .1, truck: .2, wasp: -.05 }[id] || 0 }, uCrT: { value: T.crack }, uTop: { value: sk.top }, uTwo: { value: sk.two || -9 }, uNum: { value: 0 }, uNT: { value: null } }, NP = CarAssets.pts.length, FN = FIN[id], PF = PAINTF[FN[0]], RF = RIMF[FN[1]], DF = DISCF[FN[2]], TF = TIPF[FN[3]], SF = SEATF[FN[4]]; U.uFz = { value: PF.z };
  function patch(m, kind, sf, su) { // sf：表面種類（surf.js），遠處的對手只留碳纖維和車漆
    if (lod && sf !== 'cf' && sf !== 'pa') sf = null; var sv = Surf.uni(su); m.userData.surf = sv;
    m.onBeforeCompile = function (s) {
      for (var k in U) s.uniforms[k] = U[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dI0,dI1,dW0,dW1;uniform vec3 uC[' + NP + '];uniform float uIn;varying float vDm;varying vec3 vP;\n' + GLN)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 dv=uC[int(dI0.x)]*dW0.x+uC[int(dI0.y)]*dW0.y+uC[int(dI0.z)]*dW0.z+uC[int(dI0.w)]*dW0.w+uC[int(dI1.x)]*dW1.x+uC[int(dI1.y)]*dW1.y+uC[int(dI1.z)]*dW1.z+uC[int(dI1.w)]*dW1.w;vDm=length(dv);vP=position;' +
          'if(vDm>.004){float k=min(vDm,.42);vec3 w=vec3(n3(position*7.),n3(position*7.+9.),n3(position*7.+21.))-.5,w2=vec3(n3(position*19.+3.),n3(position*19.+31.),n3(position*19.+57.))-.5;transformed+=dv+(w*.4+w2*.07)*k;float fo=sin(position.z*21.+w.x*7.+position.x*3.)*k;transformed.y+=fo*.13*step(.3,position.y);transformed.x+=sign(position.x)*fo*.07;' +
          /* 車內視角：駕駛艙是不會塌的安全籠，外板不能擠進來擋住視線 */ 'if(uIn>.5){transformed.y=clamp(transformed.y,position.y-.05,position.y+.05);if(abs(position.x)>.55&&position.z<uIn+.15)transformed.x=sign(position.x)*max(abs(transformed.x),abs(position.x)-.05);if(position.z>.75)transformed.z=max(transformed.z,min(position.z,uIn));}}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDm;varying vec3 vP;uniform float uDirt,uSW,uCrack,uFz;uniform vec3 uStripe;uniform sampler2D uCrT,uNT;uniform float uTop,uNum,uTwo,uIn;float gS;\n' + GLN + (kind === 'paint' ? LVG : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (kind === 'paint' ? 'diffuseColor.rgb=livery(diffuseColor.rgb);if(uSW>0.){float e=abs(abs(vP.x)-uSW*.5-.05);float st=1.-smoothstep(uSW*.5-.003,uSW*.5+.003,e);st*=step(.45,vP.y)+step(1.9,abs(vP.z));diffuseColor.rgb=mix(diffuseColor.rgb,uStripe,clamp(st,0.,1.));}if(vP.y<uTwo)diffuseColor.rgb=vec3(.014);if(vP.y>uTop)diffuseColor.rgb=vec3(.012);if(uNum>.5&&abs(vP.x)>.8){vec2 q=vec2((vP.z-.08)*-sign(vP.x)/.86+.5,(vP.y-.33)/.43);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 nt=texture2D(uNT,q);diffuseColor.rgb=mix(diffuseColor.rgb,nt.rgb,nt.a);}}' : '') +
          (kind === 'glass' ? 'float cr=texture2D(uCrT,vP.xz*.62+.2).r*uCrack*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),cr);diffuseColor.a=clamp(diffuseColor.a+cr*.9+uCrack*.12,0.,1.);if(uIn>.5)diffuseColor.a*=smoothstep(.1,.45,vViewPosition.z);gS=cr;' /* 坐在車裡：離眼睛太近的玻璃會被鏡頭切掉，先淡出才不會在天空留下一條線 */ :
            'float sc=smoothstep(.57,.63,n3(vP*vec3(7.,95.,10.))*.6+n3(vP*vec3(60.,150.,60.))*.4),chip=smoothstep(.66,.7,n3(vP*34.)*.7+n3(vP*140.)*.3);gS=smoothstep(.02,.3,vDm)*max(sc*.75,chip);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*smoothstep(.1,.4,vDm)),mix(vec3(.05),vec3(.3),chip),gS*.9);float dt=clamp(uDirt*(1.25-vP.y*1.1)*(.35+n3(vP*5.)*.9+n3(vP*40.)*.35),0.,.88);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.082,.055),dt);gS=max(gS,dt);') +
          /* 坐在車裡看到的車漆「內側」（窗框、接縫）當成黑色密封條，不要露出一條車身顏色 */ (kind === 'paint' ? 'if(uIn>.5&&dot(normalize(vNormal),normalize(vViewPosition))<-.08){diffuseColor.rgb=vec3(.012);gS=1.;}' : ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.78,gS);' + (kind === 'paint' ? 'float fz=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);diffuseColor.rgb=mix(diffuseColor.rgb,uF*(.25+.75*dot(diffuseColor.rgb,vec3(.5))),min(fz*.42*uFz,.85)*(1.-gS)*(1.-exp(-dot(diffuseColor.rgb,vec3(14.)))));' : ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (kind === 'paint' ? /* 腰線：在肩線與下門板各壓一道摺線，光影在這裡斷開，車身看起來更俐落 */ 'if(abs(vP.x)>.7){vec3 uw=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float c1=(vP.y-(.735+uTop0-.035*vP.z))/.03,c2=(vP.y-(.44-.07*vP.z))/.026,md=smoothstep(1.25,.9,abs(vP.z+.15))*smoothstep(.7,.8,abs(vP.x));normal=normalize(normal+uw*md*(.85*c1*exp(-c1*c1)-.7*c2*exp(-c2*c2)));}' : '') + 'float dk=smoothstep(.015,.14,vDm);if(dk>0.){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fN,dk*.8));}')
        .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,dk));\n#endif');
      if (kind === 'paint') s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-gS;\n#endif');
      if (sf) Surf.inject(s, sf, sv);
    }; m.customProgramCacheKey = function () { return 'car' + kind + (sf || ''); }; return m;
  }
  function rep(t, x, y) { var c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; }
  var S = THREE.MeshStandardMaterial, D2 = THREE.DoubleSide, ao = T.ao;
  function std(c, r, m, x) { return Object.assign(new S({ color: c, roughness: r, metalness: m || 0, aoMap: ao, aoMapIntensity: .85 }), x || {}); }
  function sfx(m, k, a) { return k && !lod ? Surf.apply(m, k, a) : m; }
  var M = this.M = {
    paint: patch(new THREE.MeshPhysicalMaterial({ color: o.paint || sk.paint, metalness: PF.m, roughness: PF.r, clearcoat: PF.cc, clearcoatRoughness: PF.cr, side: D2, envMapIntensity: 1.1 }), 'paint', 'pa', [PF.f, 820]),
    carbon: patch(new THREE.MeshPhysicalMaterial({ color: 0x1d1f22, metalness: .35, roughness: .42, clearcoat: .6, clearcoatRoughness: .08, side: D2 }), 'std', 'cf', [0, 120]),
    glass: patch(new THREE.MeshPhysicalMaterial({ color: 0x07090a, roughness: .02, metalness: 0, transparent: true, opacity: lod ? .66 : .42, envMapIntensity: 1.7, specularIntensity: 1, side: D2, depthWrite: false }), 'glass'),
    panel: patch(std(0x0b0b0c, .62, .1, { side: D2 }), 'std', 'pl'), int1: patch(std(0x0e0e0f, .75), 'std', 'pl'), int2: patch(std(0x18181a, .7), 'std', 'le'), mat: patch(std(0x0c0c0c, .95), 'std', 'mt'), accent: patch(std(CABIN[id].s === 'jet' ? sk.accent : new THREE.Color(CABIN[id].a).multiplyScalar(.34) /* 座椅和坐進車裡看到的同一個顏色 */, SF.r, 0, { side: D2 }), 'std', FN[4], FN[4] === 'cl' ? new THREE.Color(LIV[id].b).multiplyScalar(.8).toArray() : 0), hard: patch(std(0x777a7e, .4, .9), 'std', 'me'),
    dash: patch(new S({ color: 0x020202, roughness: .4, emissive: 0xff5a14, emissiveMap: T.dashE, emissiveIntensity: 2.2 }), 'std'), mech: patch(std(0x3a3b3d, .55, .7, { normalMap: T.mechN }), 'std'), mirror: patch(new S({ color: 0xffffff, roughness: 0, metalness: 1 }), 'std'),
    signal: patch(new S({ color: 0x120800, roughness: .3, emissive: 0xff7a00, emissiveIntensity: .35 }), 'std'), brakelight: patch(new S({ color: 0x180101, roughness: .3, emissive: new THREE.Color(1, .012, .045), emissiveIntensity: .6 }), 'std', 'bl', [0, id === 'kei' || id === 't86' || id === 'retro' || id === 'muscle' ? 45 : 105]), headlight: patch(new S({ color: 0x10141a, roughness: .2, emissive: 0xcfe2ff, emissiveIntensity: 2 }), 'std', 'hl'),
    trim: patch(new S({ color: 0x08090a, roughness: .55, side: D2 }), 'std', 'pl'), trim2: patch(new S({ color: 0x2b2e31, roughness: .4, side: D2 }), 'std'), bezel: patch(new S({ color: 0x040506, roughness: .42, side: D2 }), 'std'), grille: patch(new S({ color: 0x24272b, roughness: .4, metalness: .35, side: D2 }), 'std', 'gr', [0, 46]), lens: patch(new S({ color: 0x000000, roughness: .04, envMapIntensity: .4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 'std'), steel: patch(new S({ color: 0xb9bdc1, roughness: .2, metalness: 1, side: D2 }), 'std', 'ex', [TF.x]), accentp: patch(new S({ color: 0xc8a800, roughness: .4 }), 'std'),
    caliper: std(sk.cal, .22, .15), side: sfx(std(0x101011, .82, 0, { normalMap: T.sideN }), 'ru', [1]), tread: sfx(std(0x0c0c0d, .9, 0, { normalMap: rep(T.treadN, 1, 4) }), 'ru', [.6]), rim1: sfx(std(sk.rim, RF.r, RF.m), RF.k, [0, 130]), rim2: sfx(std(sk.rim2, RF.r * .7, Math.max(RF.m, .3)), RF.k, [0, 130]), accentk: patch(new S({ color: LIV[id].b, roughness: .35, metalness: .3 }), 'std'), rimlip: new S({ color: LIV[id].b, roughness: .3, metalness: .5 }), black: new S({ color: 0x090a0b, roughness: .7 }), chrome: new S({ color: 0xcfd2d5, roughness: .15, metalness: 1, side: D2 })
  };
  ['int1', 'int2', 'mat', 'accent'].forEach(function (k) { M[k].envMapIntensity = 2.6; M[k].aoMapIntensity = .22; });
  var P = this.parts = {}; ['body', 'hood', 'doorL', 'doorR', 'mirrorL', 'mirrorR', 'glassF', 'glassB', 'glassS', 'glassL', 'glassR', 'wing'].forEach(function (k) { P[k] = new THREE.Group(); B.add(P[k]); });
  P.doorL.add(P.glassL, P.mirrorL); P.doorR.add(P.glassR, P.mirrorR); var steer = this.steer = new THREE.Group(), W = []; this.wheels = []; this.discs = [];
  var inside = { int1: 1, int2: 1, mat: 1, accent: 1, hard: 1, dash: 1 };
  for (var i = 0; i < 4; i++) { var G = new THREE.Group(), cam = new THREE.Group(), sp = new THREE.Group(); G.add(cam); cam.add(sp); root.add(G); W.push({ g: G, c: cam, s: sp }); this.discs.push(sfx(new S(Object.assign({ color: DF.c, roughness: DF.r, metalness: DF.m, emissive: 0xff3205, emissiveIntensity: 0, side: D2 }, FN[2] === 'iron' ? {} : { normalMap: rep(T.dotN, 20, 10) })), 'di', [DF.x])); }
  this.wheels = W;
    CarAssets.shape(id).forEach(function (e) {
    if (lod && (inside[e.mat] || e.mat === 'lens')) return;
    if (e.part === 'wheel' || e.part === 'wheelFix') { for (var i = 0; i < 4; i++) { var m = new THREE.Mesh(e.g, e.mat === 'disc' ? self.discs[i] : M[e.mat]); m.castShadow = e.mat === 'side' || !lod && e.mat === 'rim1'; m.receiveShadow = !lod; if (i % 2) m.rotation.y = Math.PI; (e.part === 'wheel' ? W[i].s : W[i].c).add(m); } return; }
    var q = new THREE.Mesh((id === 'sky' || id === 'vapor') && e.part === 'body' && { accent: 1, int1: 1, int2: 1 }[e.mat] ? soloCut(e) : e.g, M[e.mat]); q.castShadow = !e.kit && e.mat === 'paint' || (e.mat === 'carbon' && e.part !== 'mirrorL' && e.part !== 'mirrorR') || (!lod && e.mat === 'panel'); q.receiveShadow = !lod; if (e.mat === 'glass') q.renderOrder = 3; if (e.mat === 'lens') q.renderOrder = 2; (e.part === 'steer' ? steer : P[e.part]).add(q);
  });
  if (!lod && (id === 'sky' || id === 'vapor')) this.solo(id);
  // 胎壁色圈：一眼看出配方
  var band = M.band = new S({ color: 0xffd21a, roughness: .7 }), bg0 = CarAssets.band || (CarAssets.band = new THREE.RingGeometry(.292, .306, 40).rotateY(Math.PI / 2).translate(.128, 0, 0)); for (i = 0; i < 4; i++) { var bm0 = new THREE.Mesh(bg0, band); if (i % 2) bm0.rotation.y = Math.PI; W[i].s.add(bm0); }
  // 方向盤繞自己的軸轉
  var piv = new THREE.Group(), tilt = new THREE.Group(), c0 = new THREE.Vector3(), sb = new THREE.Box3(); steer.children.forEach(function (m) { m.geometry.computeBoundingBox(); sb.union(m.geometry.boundingBox); }); sb.getCenter(c0); tilt.position.copy(c0); tilt.position.x = Cabin.side(id); /* 左駕；單人座坐正中間 */ tilt.rotation.x = .38; piv.add(steer); steer.position.set(0, 0, 0); var inv = new THREE.Group(); inv.rotation.x = -.38; inv.add(steer); steer.position.copy(c0).multiplyScalar(-1); piv.add(inv); tilt.add(piv); this.steerPiv = piv; P.body.add(tilt);
  if (!lod) steer.traverse(function (m) { if (m.isMesh) m.castShadow = false; });
  function bx(w, h, d, m, x, y, z, par, rx) { var q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); if (rx) q.rotation.x = rx; q.castShadow = true; (par || P.body).add(q); return q; }
  // 尾翼、車牌、車頭機件（引擎蓋飛走後看得到）
  function foil(span, chord, th, x, y, z, ang, m) { var s = new THREE.Shape(), n = 14, k; s.moveTo(chord / 2, 0); for (k = 0; k <= n; k++) { var t = k / n; s.lineTo(chord / 2 - chord * t, th * Math.sin(Math.PI * Math.pow(t, 1.5)) * .5); } for (k = n; k >= 0; k--) { t = k / n; s.lineTo(chord / 2 - chord * t, -th * 1.5 * Math.sin(Math.PI * Math.pow(t, 1.4))); } var g = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -span / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); var q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.x = ang; q.castShadow = true; P.wing.add(q); return q; } var flap = null;
  var wm = sfx(new THREE.MeshPhysicalMaterial({ color: 0x1b1d20, roughness: .38, metalness: .35, clearcoat: 1, clearcoatRoughness: .05, side: D2 }), 'cf', [0, 120]);
  var sil = SHAPES.sil(id), sr = sil.r || 0; if (sk.wing === 'gt') { /* 競技尾翼：天鵝頸支架從翼片上方吊住，底座鎖在車尾上 */
    var wy = 1.24 + (sk.wy || 0) + (sil.k || 0), wz = -1.74 + (sk.wz || 0) - sr * .45, yd = sil.deck || .9, zb = sil.zb || wz + .13; foil(1.86, .32, .05, 0, wy, wz, Math.PI - .16, wm); flap = foil(1.86, .12, .025, 0, wy + .07, wz - .16, Math.PI - .5, wm);
    [1, -1].forEach(function (s) { [[Aero.plate([[zb + .12, yd - .03], [wz + .225, wy + .02], [wz + .18, wy + .072], [wz + .1, wy + .09], [wz - .01, wy + .072], [wz - .03, wy + .012], [wz + .08, wy + .032], [wz + .145, wy + .036], [wz + .17, wy], [zb, yd - .03]], .014), .45], [Aero.plate([[zb + .15, yd - .02], [zb - .03, yd - .02], [zb - .02, yd + .008], [zb + .14, yd + .008]], .05), .45], [Aero.plate([[wz + .18, wy - .1], [wz - .19, wy - .1], [wz - .27, wy - .02], [wz - .27, wy + .11], [wz - .245, wy + .125], [wz + .14, wy + .062], [wz + .21, wy + .01]], .01), .934]].forEach(function (c) { var m = new THREE.Mesh(c[0], wm); m.position.x = s * c[1]; m.castShadow = true; P.wing.add(m); }); }); }
  // 車牌和車名字樣畫在同一張貼圖、同一個網格，不增加繪製次數
  var plg = function () { var y = sil.pl ? sil.pl[0] : .285, z = sil.pl ? sil.pl[1] : -1.775 - sr, zt = sil.pl ? sil.pl[2] : z, p = [.18, y - .05, z, -.18, y - .05, z, .18, y + .05, zt, -.18, y + .05, zt], u = [0, .5, 1, .5, 0, 1, 1, 1], ix = [0, 1, 2, 2, 1, 3], B0 = sil.bd; if (B0) B0.forEach(function (q, i) { var n = B0.length - 1, k = 4 + i * 2; p.push(q[0], q[1], q[2], q[0], q[3], q[4]); u.push(1 - i / n, 0, 1 - i / n, .5); if (i < n) ix.push(k + 2, k, k + 3, k + 3, k, k + 1); }); var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  var pl = new THREE.Mesh(plg(), new S({ roughness: .42, metalness: .1, transparent: true, map: canvasTex(720, 400, function (g) {
    g.fillStyle = '#eceae3'; g.beginPath(); g.roundRect(4, 4, 712, 192, 22); g.fill(); g.strokeStyle = '#23262a'; g.lineWidth = 7; g.beginPath(); g.roundRect(15, 15, 690, 170, 16); g.stroke(); g.fillStyle = '#1d4fa3'; g.beginPath(); g.roundRect(26, 26, 62, 148, 8); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px "Barlow Condensed",sans-serif'; g.fillText('RUSH', 57, 104, 52);
    g.fillStyle = '#15171a'; g.font = '700 140px "Barlow Condensed",sans-serif'; g.fillText('APX·0' + sk.num, 396, 108); [[118, 40], [690, 40], [118, 160], [690, 160]].forEach(function (c) { g.fillStyle = '#8b8f93'; g.beginPath(); g.arc(c[0], c[1], 7, 0, 7); g.fill(); });
    var n = spec.name.toUpperCase(), G = g.createLinearGradient(0, 220, 0, 385); var dk = id === 'rally' || id === 't86' || id === 'kei' || id === 'truck'; /* 淺色車用深色字 */ G.addColorStop(0, dk ? '#3a3f45' : '#ffffff'); G.addColorStop(.5, dk ? '#1b1e22' : '#c4c9ce'); G.addColorStop(.52, dk ? '#0b0d0f' : '#878d94'); G.addColorStop(1, dk ? '#2a2e33' : '#e8ebee'); g.font = 'italic 700 118px "Barlow Condensed",sans-serif'; g.lineJoin = 'round'; g.strokeStyle = dk ? 'rgba(255,255,255,.55)' : '#0b0c0e'; g.lineWidth = dk ? 6 : 12; g.strokeText(n, 360, 304, 690); g.fillStyle = G; g.fillText(n, 360, 304, 690);
  }) })); P.body.add(pl);
  if (!lod) { var bay = this.bay = new THREE.Group(); bay.visible = false; P.body.add(bay); bx(1.0, .3, .5, M.black, 0, .42, 1.55, bay); bx(.95, .3, .06, M.black, 0, .42, 1.84, bay); bx(.4, .16, .3, M.chrome, .15, .62, 1.52, bay); [-.32, -.42].forEach(function (x) { var c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .2, 14), M.chrome); c.position.set(x, .62, 1.5); bay.add(c); }); }
  this.flap = flap;
  // 車底接觸陰影
  var sh = this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, color: 0, opacity: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); sh.position.set(0, .025, .2); sh.renderOrder = 1; B.add(sh);
  if (!o.ghost) { // 夜間車燈光束與路面光斑
    var bm = M.beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, /* 不改透明度：那是路面「有多濕」的標記，蓋掉就沒有倒影 */ uniforms: { k: { value: .022 } }, vertexShader: 'varying float d;varying vec3 n,e;void main(){d=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float k;varying float d;varying vec3 n,e;void main(){float f=1.-d/11.;float r=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(.86,.93,1.)*k*f*f*r*r*smoothstep(0.,.5,d),1.);}' }), beams = this.beams = new THREE.Group(), cg = new THREE.CylinderGeometry(1.5, .07, 11, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 5.5); [1, -1].forEach(function (s) { var c = new THREE.Mesh(cg, bm); c.position.set(s * .68, .58 - (sil.n || 0), 2.02 + (sil.f || 0) * .6); c.rotation.set(.06, s * .03, 0); c.renderOrder = 4; beams.add(c); });
    if (lod) { var pm = M.pool = new THREE.MeshBasicMaterial({ map: CarAssets.poolT || (CarAssets.poolT = canvasTex(128, 256, function (g, w, h) { var im = g.createImageData(w, h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var v = 1 - y / h, u = (x / w * 2 - 1) / (.25 + v * .75), a = Math.exp(-u * u * 3.2) * Math.pow(1 - v, 1.4) * smooth(0, .1, v) * smooth(1, .8, Math.abs(x / w * 2 - 1)); im.data[(y * w + x) * 4] = im.data[(y * w + x) * 4 + 1] = im.data[(y * w + x) * 4 + 2] = 255 * a; im.data[(y * w + x) * 4 + 3] = 255; } g.putImageData(im, 0, 0); })), color: 0x23272d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), pp = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 22), pm); pp.rotation.set(-Math.PI / 2, 0, Math.PI); pp.position.set(0, .05, 13.2); pp.renderOrder = 2; beams.add(pp); }
    beams.visible = false; B.add(beams);
  }
  root.traverse(function (m) { if (m.isMesh) m.userData.keep = true; });
  if (spec.cold) this.gas(); else if (spec.fly) this.fans(root, a);
  this.sw = c0.clone(); this.sw.x = Cabin.side(id); this.eye = new THREE.Vector3(0, Cabin.EYE[id], c0.z - .46); if (o.num) { this.setNum(o.num); } if (!lod) { var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; this.dg = cv.getContext('2d'); this.dt = new THREE.CanvasTexture(cv); this.dt.flipY = false; this.dt.colorSpace = THREE.SRGBColorSpace; M.dash.emissiveMap = this.dt; M.dash.emissive.set(0xffffff); M.dash.emissiveIntensity = 1.3; this.dn = 0; }
  if (!o.ghost && typeof Pilot !== 'undefined') this.pilot = new Pilot(this, this.sw, LIV[id].b, o.num);
  this.setLivery(o.liv); this.gone = {}; this.loose = 0; this.dirt = 0; this.home = {}; for (var k in P) this.home[k] = P[k].parent;
  if (o.ghost) root.traverse(function (m) { if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.material = o.ghost; } }), sh.visible = false;
}
var C3 = Car3D.prototype; C3.tintK = .42;
/* 單人座：拿掉原本前後兩排座椅和中控台，正中間放一張飛行座椅 */
function soloCut(e) { if (e.solo) return e.solo; var g = e.g, x = g.index, p = g.attributes.position, out = []; for (var i = 0; i < x.count; i += 3) { var c = 0; for (var k = 0; k < 3; k++) { var v = x.getX(i + k); if (Math.abs(p.getX(v)) < .7 && p.getY(v) > .27 && p.getZ(v) < .62) c++; } if (c < 3) out.push(x.getX(i), x.getX(i + 1), x.getX(i + 2)); } var n = new THREE.BufferGeometry(); for (var a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(out); n.boundingSphere = g.boundingSphere; return e.solo = n; }
C3.solo = function (id) {
  var sk = id === 'sky', a = sk ? 0xc9d2da : 0x17181b, b = sk ? 0x2b323b : 0x5e1118, c = sk ? 0x8fe4ff : 0xff4a3c, L = [], add = function (w, h, d, r, x, y, z, rx, ry, rz, col) { L.push({ g: rbox(w, h, d, r), c: col, m: mat4(x, y, z, 1, 1, 1, ry || 0, rx || 0, rz || 0) }); }, glow = [];
  add(.44, .13, .5, .05, 0, .37, .0, -.1, 0, 0, a); add(.34, .06, .44, .03, 0, .44, .0, -.1, 0, 0, b); add(.46, .62, .13, .06, 0, .72, -.36, -.3, 0, 0, a); add(.32, .54, .06, .03, 0, .74, -.29, -.3, 0, 0, b); add(.24, .16, .1, .045, 0, 1.0, -.44, -.22, 0, 0, a);
  [1, -1].forEach(function (s) { add(.09, .5, .22, .04, s * .235, .68, -.29, -.3, 0, 0, a); add(.08, .16, .46, .04, s * .23, .43, .02, -.1, 0, 0, a); add(.2, .2, 1.15, .06, s * .55, .4, .02, 0, 0, 0, sk ? 0x4a525c : 0x121215); glow.push({ g: rbox(.012, .008, 1.05, .003), c: c, m: mat4(s * .465, .5, .02) }, { g: rbox(.008, .34, .008, .003), c: c, m: mat4(s * .2, .74, -.24, 1, 1, 1, 0, -.3, 0) }); }); add(1.2, .5, .1, .05, 0, .55, -.62, -.2, 0, 0, sk ? 0x4a525c : 0x121215);
  var m = new THREE.Mesh(merge(L), this.M.solo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, envMapIntensity: 1.6 })), q = new THREE.Mesh(merge(glow), this.M.solo2 = new THREE.MeshBasicMaterial({ vertexColors: true })); this.seat = [m, q]; m.receiveShadow = true; this.parts.body.add(m, q);
};
C3.setNum = function (n, name) { // 車門號碼與贊助貼紙
  var c = new THREE.Color(this.M.paint.color), dark = c.r * .3 + c.g * .6 + c.b * .1 < .25, ink = dark ? '#f2f1ec' : '#101214'; if (this.U.uNT.value) this.U.uNT.value.dispose();
  this.U.uNT.value = canvasTex(512, 256, function (g) { g.fillStyle = '#f5f4ef'; g.beginPath(); g.arc(256, 128, 104, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#101214'; g.beginPath(); g.arc(256, 128, 94, 0, 7); g.stroke(); g.fillStyle = '#101214'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 142px "Barlow Condensed",sans-serif'; g.fillText(n, 256, 138); g.fillStyle = ink; g.font = '700 34px "Barlow Condensed",sans-serif'; g.fillText('APEX', 78, 96); g.fillText('RUSH', 78, 140); g.fillText('GT', 436, 96); g.fillText('TEAM', 436, 140); }); this.U.uNum.value = 1;
};
C3.setTyre = function (k) { this.M.band.color.set(TYRES[k].color); };
C3.setRim = function (c) { this.M.rim1.color.set(c || SKINS[this.id].rim); if (c) this.M.rim2.color.set(c).lerp(new THREE.Color('#fff'), .25); else this.M.rim2.color.set(SKINS[this.id].rim2); };
/* 改裝外觀：空力套件（前下巴、側裙、分流器、尾翼）與碳纖維引擎蓋條紋；車高由物理的重心位置決定 */
C3.setTune = function (t, s) {
  var self = this, M = this.M, sk = SKINS[this.id], bd = this.spec.body, lv = t.aer || 0, sp0 = t.spl || 0, sk0 = t.skt || 0, df = t.dif || 0, cg = this.id === 'wasp' || this.id === 'proto' ? 0 : t.cge || 0, tw = lv > 1 ? t.wing : 0, drop = this.spec.hcg - s.hcg; this.shadow.position.y = .025 + Math.max(drop, 0); this.wheels.forEach(function (w) { w.s.scale.x = 1 + .035 * (t.wid || 0); });
  /* 碳纖維引擎蓋（第 2 級）、連後照鏡和尾翼（第 3 級） */ ['hood', 'mirrorL', 'mirrorR'].forEach(function (k, i) { var on = t.crb > (i ? 2 : 1); self.parts[k].children.forEach(function (m) { if (m.material === M.paint && on) { m.userData.pm = 1; m.material = M.carbon; } else if (!on && m.userData.pm) { m.userData.pm = 0; m.material = M.paint; } }); });
  var key = [lv, tw, sp0, sk0, df, cg].join(); if (key === this.kitK) return; this.kitK = key;
  (this.kit || []).forEach(function (m) { m.parent.remove(m); m.geometry.dispose(); }); this.kit = []; this.wing0 = this.wing0 || this.parts.wing.children.slice(); this.wing0.forEach(function (m) { m.visible = true; }); if (!lv && !sp0 && !sk0 && !df && cg < 2) return;
  /* 零件都順著車身的實際輪廓長出來（aero.js）；併成車身、尾翼、防滾籠各一塊，撞擊時跟車殼一起變形 */
  var E = Aero.fit(this.id), G = { body: [], wing: [], cage: [] }, to = function (k) { return function (g) { G[k].push({ g: g }); }; };
  if (sp0) Aero.lip(E, sp0, to('body')); if (sk0) Aero.skirt(E, sk0, to('body')); if (df) Aero.diffuser(E, df, to('body'));
  if (cg > 1) [1, -1].forEach(function (q) { var ht = .9 + bd.roof, st = function (a, b) { Aero.rod(to('cage'), [a[0] * q, a[1], a[2]], [b[0] * q, b[1], b[2]], .02); }; st([.52, .35, -.5], [.4, ht, -.42]); st([0, ht, -.42], [.4, ht, -.42]); st([.4, ht, -.42], [.46, .5, -1.05]); if (cg > 2) { st([0, .62, -.47], [.47, .62, -.47]); st([0, .62, -.47], [.4, ht, -.42]); } });
  if (lv && (sk.wing !== 'gt' || lv === 3) && !(lv === 1 && sk.wing)) { if (lv > 1) this.wing0.forEach(function (m) { m.visible = false; }); Aero.wing(E, lv, .12 + tw * .035, to('wing')); }
  [['body', 'body', M.carbon], ['wing', 'wing', M.carbon], ['cage', 'body', M.trim2]].forEach(function (k) {
    if (!G[k[0]].length) return; var g = merge(G[k[0]]), n = g.attributes.position.count; g.deleteAttribute('color'); ['uv', 'uv1'].forEach(function (u) { g.setAttribute(u, new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }); g.computeBoundingSphere(); g.boundingSphere.radius += .8; CarAssets.skin(g, CarAssets.pts);
    var m = new THREE.Mesh(g, k[2]); m.castShadow = !self.lod && k[0] !== 'cage'; m.receiveShadow = !self.lod; m.userData.keep = true; self.parts[k[1]].add(m); self.kit.push(m);
  });
};
/* 精簡網格：同一小格、朝向相近的頂點併成一個，壓扁的三角形丟掉。頂點資料照抄（變形也照樣有效），
   是獨立的一份，釋放顯示記憶體時不會牽連原本的模型。做過的記在原模型上，同款車共用。 */
Car3D.thin = function (g, cell) {
  var K = g.slim || (g.slim = {}); if (K[cell]) return K[cell]; var P = g.attributes.position, N = g.attributes.normal, ix = g.index, n = ix ? ix.count : P.count, rep = new Int32Array(P.count).fill(-1), used = [], out, no = 0, i, v, k, t = [0, 0, 0], q = 1 / cell;
  if (n < 7500) return K[cell] = g;
  var cap = 1024, hk, hv, m; while (cap < P.count * 2) cap *= 2; m = cap - 1; hk = new Float64Array(cap); hv = new Int32Array(cap).fill(-1); out = new Uint32Array(n); // 自己排的雜湊表：鑰匙超過 32 位元，用 Map 會慢好幾倍
  for (i = 0; i < n; i++) {
    v = ix ? ix.getX(i) : i; if (rep[v] < 0) {
      var x = Math.round(P.getX(v) * q) + 512, y = Math.round(P.getY(v) * q) + 512, z0 = Math.round(P.getZ(v) * q) + 512, w = N ? (Math.round(N.getX(v)) + 1) * 9 + (Math.round(N.getY(v)) + 1) * 3 + Math.round(N.getZ(v)) + 1 : 0; k = ((x * 1024 + y) * 1024 + z0) * 27 + w; var h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z0, 83492791) ^ Math.imul(w, 2654435)) & m;
      while (hv[h] >= 0 && hk[h] !== k) h = (h + 1) & m; if (hv[h] < 0) { hv[h] = used.length; hk[h] = k; used.push(v); } rep[v] = hv[h];
    }
    t[i % 3] = rep[v]; if (i % 3 === 2 && t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) { out[no++] = t[0]; out[no++] = t[1]; out[no++] = t[2]; }
  }
  var o = new THREE.BufferGeometry(); for (var a in g.attributes) { var A = g.attributes[a], z = A.itemSize, F = new A.array.constructor(used.length * z), c = 0; for (i = 0; i < used.length; i++) for (k = 0; k < z; k++) F[c++] = A.array[used[i] * z + k]; o.setAttribute(a, new THREE.BufferAttribute(F, z, A.normalized)); } o.setIndex(new THREE.BufferAttribute(used.length > 65535 ? out.slice(0, no) : new Uint16Array(out.subarray(0, no)), 1)); return K[cell] = o;
};
/* 遠車專用：同材質的車殼併成一塊（保留變形用的頂點資料），輪子換成單一低面數版本 */
C3.fuse = function () {
  var self = this, M = this.M, P = this.parts, ks = ['paint', 'carbon', 'glass', 'headlight', 'brakelight'], C = CarAssets.fused[this.id] || (CarAssets.fused[this.id] = {}), src = {}; this.fusedOff = []; this.fusedOn = []; ks.forEach(function (k) { src[k] = []; });
  ['body', 'hood', 'doorL', 'doorR', 'mirrorL', 'mirrorR', 'wing', 'glassF', 'glassB', 'glassS', 'glassL', 'glassR'].forEach(function (n) { P[n].children.forEach(function (m) { if (!m.isMesh || !m.visible || !m.geometry.attributes.dI0) return; ks.forEach(function (k) { if (M[k] === m.material) { src[k].push(m); self.fusedOff.push(m); } }); }); });
  ks.forEach(function (k) {
    if (!src[k].length) return; var id = k + src[k].length, g = C[id]; if (!g) { g = C[id] = new THREE.BufferGeometry(); var N = 0, A = {}, ic = 0, ii = 0, ix; src[k].forEach(function (m) { var q = m.geometry; ic += q.index ? q.index.count : q.attributes.position.count; }); ix = new Uint32Array(ic); src[k].forEach(function (m) { var q = m.geometry, n = q.attributes.position.count, i; for (var a in q.attributes) (A[a] = A[a] || []).push(q.attributes[a]); if (q.index) for (var I = q.index.array, c = q.index.count, i = 0; i < c; i++) ix[ii++] = I[i] + N; else for (i = 0; i < n; i++) ix[ii++] = i + N; N += n; }); for (var a in A) if (A[a].length === src[k].length) { var z = A[a][0].itemSize, C0 = A[a][0].array.constructor, nm = A[a][0].normalized, same = A[a].every(function (t) { return t.array.constructor === C0 && t.normalized === nm; }), F = new (same ? C0 : Float32Array)(N * z), o = 0; A[a].forEach(function (t) { if (same) { F.set(t.array.subarray(0, t.count * z), o); o += t.count * z; } else for (var i = 0; i < t.count; i++) for (var j = 0; j < z; j++) F[o++] = t.getComponent(i, j); }); g.setAttribute(a, new THREE.BufferAttribute(F, z, same && nm)); } g.setIndex(new THREE.BufferAttribute(N >= 65535 ? ix : new Uint16Array(ix), 1)); }
    var m = new THREE.Mesh(g, M[k]); if (k === 'glass') m.renderOrder = 3; m.visible = false; self.fusedOn.push(m); P.body.add(m);
  });
};
C3.whole = function () { if (this.loose > 0 || !this.parts.glassL.visible || !this.parts.glassR.visible || !this.parts.glassB.visible) return false; for (var k in this.gone) return false; for (k in this.fitting) return false; return true; };
/* 外觀改裝：烤漆質感、隔熱紙、卡鉗、頭燈顏色、車底燈。空的就是原廠 */
var TINT = { clear: .14, smoke: .6, dark: .78, limo: .93 };
C3.setLook = function (L) {
  L = L || {}; var M = this.M, sk = SKINS[this.id], F = PAINTF[L.fin] || PAINTF[FIN[this.id][0]], cc = M.paint.clearcoat > 0; if (this.finK !== F) { this.finK = F; M.paint.metalness = F.m; M.paint.roughness = F.r; M.paint.clearcoat = F.cc; M.paint.clearcoatRoughness = F.cr; this.U.uFz.value = F.z; if (M.paint.userData.surf) M.paint.userData.surf.value.x = F.f; if (cc !== F.cc > 0) M.paint.needsUpdate = true; }
  var g = TINT[L.tint] || (this.lod ? .66 : .42); if (M.glass.opacity === this.tintK) M.glass.opacity = g; this.tintK = g; M.caliper.color.set(L.cal || sk.cal); this.lampC = L.lamp || 0xcfe2ff; if (!this.lampOut) M.headlight.emissive.set(this.lampC);
  if (L.glow && !this.glow) { var tx = Car3D.glowT || (Car3D.glowT = canvasTex(128, 256, function (c, w, h) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.filter = 'none'; for (var i = 0; i < 26; i++) { var k = i / 26; c.fillStyle = 'rgba(255,255,255,' + (.012 + k * .05) + ')'; c.beginPath(); c.roundRect(w * .5 * k * .62, h * .5 * k * .36, w - w * k * .62, h - h * k * .36, 30); c.fill(); } })); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.glow.renderOrder = 2; this.shadow.parent.add(this.glow); }
  this.glowC = L.glow || ''; if (this.glow) { this.glow.visible = !!L.glow; if (L.glow) this.glow.material.color.set(L.glow); this.glow.position.set(this.shadow.position.x, this.shadow.position.y + .012, this.shadow.position.z); }
};
C3.glowK = function (k) { if (this.glow) this.glow.material.opacity = k; };
C3.setPaint = function (c) { this.M.paint.color.set(c); };
C3.setLivery = function (k) { var L = LIV[this.id], U = this.U; U.uLv.value = LIVERY[k || L.k] || 0; U.uSW.value = k ? 0 : SKINS[this.id].stripeW; U.uA.value.set(L.a); U.uB.value.set(L.b); };
C3.pose = function (c, night, dt) {
  this.root.position.set(c.p[0], c.p[1], c.p[2]); this.root.quaternion.set(c.q[0], c.q[1], c.q[2], c.q[3]); this.poseWheels(c);
  this.steerPiv.rotation.z = -c.rack * 5; var fl = Car3D.flat; /* 紅燈太亮會被色調映射變成米黃：顏色帶一點藍、亮度也收著；低畫質沒有光暈，再調暗一些 */
  this.M.brakelight.emissiveIntensity = c.in.brake > .03 ? fl ? 1.05 : 3.4 : night ? fl ? .42 : 1.7 : fl ? .22 : .6; this.M.headlight.emissiveIntensity = night ? 9 : 2.5;
  if (this.beams) this.beams.visible = !!night && !this.lampOut; this.under(c, night, dt || .016);
  if (this.dg && !this.noDash && this.dn++ % 6 === 0) this.drawDash(c);
  if (c.dirty) this.deform(c);
  if ((this.loose || this.parts.hood.rotation.x < -.002) && !this.gone.hood) { var v = Math.max(c.speed(), 0), h = this.parts.hood, t = !this.loose ? 0 : clamp((this.loose - .35) * .75 + v * v * .00016, .05, .95) + Math.sin(c.time * 23) * Math.min(v / 500, .03); if (this.noDash) t = Math.min(t, .07); h.rotation.x += (-t - h.rotation.x) * Math.min(1, (dt || .016) * 10); h.position.set(0, 0, 0); var y = .8, z = 1.12, s = Math.sin(h.rotation.x), q = Math.cos(h.rotation.x); h.position.y = y - (y * q - z * s); h.position.z = z - (y * s + z * q); }
};
/* 車底的影子和底盤燈：貼著四個輪子踩到的地面。車身點頭、側傾、開過坡頂時才不會一半埋進路裡；離地時淡出，不會跟著車飛起來 */
C3.under = function (c, night, dt) {
  var w = c.wheels, b = this.body.position, on = c.R[4] > .9 && w.some(function (q) { return q.Fz > 50; }), k = this.shK = this.shK === undefined ? +on : clamp(this.shK + (on ? dt : -dt) * 8, 0, 1), sh = this.shadow, gl = this.glow; sh.visible = k > .02; sh.material.opacity = .94 * k; if (gl) { gl.visible = !!this.glowC && sh.visible; this.glowK((night ? 1 : .55) * k); } if (!sh.visible) return;
  var y = function (i) { return w[i].y + w[i].q - c.s.R0 + Math.max(w[i].pen || 0, 0) - b.y; }, y0 = y(0), y1 = y(1), y2 = y(2), y3 = y(3), zf = w[0].z, zr = w[2].z, kf = (y0 - y1) / (w[0].x - w[1].x), kr = (y2 - y3) / (w[2].x - w[3].x);
  [[sh, .025], gl && gl.visible && [gl, .037]].forEach(function (m) { if (!m) return; var p = m[0].position, P = m[0].geometry.attributes.position, i, x, u; for (i = 0; i < P.count; i++) { x = P.getX(i); u = (P.getZ(i) + p.z + b.z - zr) / (zf - zr); P.setY(i, lerp((y2 + y3) / 2, (y0 + y1) / 2, u) + x * lerp(kr, kf, u) + m[1] - p.y); } P.needsUpdate = true; });
};
/* 會動的空力件：彗星的尾翼煞車時立起來、貓頭鷹的襟翼在直線打開、鯊魚左右兩片輪流加壓 */
C3.poseAero = function (c) {
  if (this.gone && this.gone.wing) return; var a = c.wingA || 0; if (this.wa === undefined) this.wa = 0; this.wa += (a - this.wa) * .35; a = this.wa;
  if (this.id === 'proto' && this.flap) this.flap.rotation.x = Math.PI - .5 - a * .5;
  if (this.id === 'hyper') { var w = this.parts.wing, y = SHAPES.sil('hyper').wy, z = SHAPES.sil('hyper').wz, r = -Math.max(a, 0) * .62 + Math.min(a, 0) * -.05, s = Math.sin(r), q = Math.cos(r); w.rotation.x = r; w.position.set(0, y - (y * q - z * s) + Math.max(a, 0) * .07, z - (y * s + z * q)); }
  if (this.id === 'v12') this.parts.wing.rotation.z = a * .035;
};
/* 會飛的車：輪子翻平變成風扇、扇葉殘影、風扇與車底噴口的光、車尾推進器的火焰 */
C3.fans = function (root, a) {
  var self = this, add = function (o) { return new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }, o)); }, tex = CarAssets.fanTex || (CarAssets.fanTex = (function () {
    var mk = function (f) { var c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); var t = new THREE.CanvasTexture(c); return t; };
    return { ring: mk(function (g) { var q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(.35, 'rgba(255,255,255,.16)'); q.addColorStop(.72, 'rgba(255,255,255,.3)'); q.addColorStop(.86, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }),
      jet: mk(function (g) { var q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) };
  })()), G = this.fly = { g: add({ map: tex.ring, color: 0x35d8ff }), j: add({ map: tex.jet, color: 0x4fd0ff }), h: add({ map: tex.jet, color: 0xffffff }), jets: [], k: 0 };
  this.wheels.forEach(function (w, i) { var m = new THREE.Mesh(new THREE.CircleGeometry(.34, 40).rotateY(Math.PI / 2), G.g), n = i % 2 ? -1 : 1; m.position.x = -n * .15; w.c.add(m); });
  [.52, -.52].forEach(function (x) { [[G.j, .115, .02, 1.5], [G.h, .055, .012, .75]].forEach(function (q) { var m = new THREE.Mesh(new THREE.CylinderGeometry(q[1], q[2], 1, 20, 1, true).translate(0, -.5, 0).rotateX(Math.PI / 2), q[0]); m.position.set(x, .44, (SHAPES.sil(self.id).r ? -1.95 - SHAPES.sil(self.id).r : -2.1) - .06); m.userData.l = q[3]; self.body.add(m); G.jets.push(m); }); });
  [[.42, .55], [-.42, .55], [.42, -.6], [-.42, -.6]].forEach(function (q) { var m = new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 20, 1, true).translate(0, -.27, 0), G.b || (G.b = add({ map: tex.jet, color: 0x35c8ff }))); m.position.set(q[0], .12, q[1]); self.body.add(m); });
};
/* 冷氣推進器：噴出來的是冷空氣，水氣凝結成白霧，沒有火焰。每個噴嘴一團漸淡的錐形白霧 */
C3.gas = function () {
  var self = this, G = this.fly = { k: 0, d: [], r: [], f: [], s: [], cold: 1 }, tx = CarAssets.gasTex || (CarAssets.gasTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.12, 'rgba(240,248,255,.6)'); q.addColorStop(.5, 'rgba(230,242,255,.2)'); q.addColorStop(1, 'rgba(230,242,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'destination-out'; for (var i = 0; i < 26; i++) { var x = i * 5; g.fillStyle = 'rgba(0,0,0,' + (.1 + .3 * ((i * 7919) % 13) / 13) + ')'; g.fillRect(x, 0, 2 + i % 3, 128); } return new THREE.CanvasTexture(c); })());
  var put = function (L, x, y, z, r0, r1, len, rx, rz) { var M = new THREE.MeshBasicMaterial({ map: tx, color: 0xf2f8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 1, 22, 1, true).translate(0, -.5, 0), M); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.userData.l = len; m.visible = false; m.renderOrder = 3; self.body.add(m); L.push(m); };
  [1, -1].forEach(function (q) { put(G.d, q * .42, .13, .82, .05, .26, 1.5, 0, q * .1); put(G.d, q * .42, .13, -.72, .05, .26, 1.5, 0, q * .1); put(G.r, q * .3, .5, -2.02, .08, .34, 2.3, Math.PI / 2, 0); put(G.r, q * .55, .47, -1.99, .05, .22, 1.6, Math.PI / 2, 0); put(G.f, q * .3, .39, 2.2, .035, .22, 1.3, -Math.PI / 2, 0); put(G.s, q * .98, .6, -.7, .035, .2, 1.1, 0, q * Math.PI / 2); });
};
C3.poseGas = function (c) {
  var G = this.fly, g = this.fg || (this.fg = {}), t = c.time || 0, me = c.fanT && c.air !== undefined && !c.replayed, k, jet, br, st;
  if (me) { k = c.air && c.sg.e > 0 ? c.fan : 0; jet = k ? c.jet / (c.s.mass * G9) : 0; br = Math.max(0, -jet); jet = Math.max(0, jet); st = k ? c.o[1] : 0; }
  else { c.world.query(c.p[0], c.p[2], g); k = smooth(.5, 1.2, c.p[1] - c.s.hcg - g.h); jet = k * c.in.throttle * .7; br = k * c.in.brake * .5; st = 0; }
  G.k = k; G.jet = jet; G.br = br; var fl = function (i) { return .82 + .18 * Math.sin(t * 83 + i * 2.1) * Math.sin(t * 47 + i); }, set = function (L, a, n) { L.forEach(function (m, i) { m.visible = a > .02; if (m.visible) { var f = fl(i); m.material.opacity = Math.min(1, a * n) * f; m.scale.set(1, m.userData.l * (.35 + .65 * Math.min(1, a)) * f, 1); } }); };
  set(G.d, k, .75); set(G.r, jet * 1.4, .85); set(G.f, br * 1.6, .7); G.s.forEach(function (m, i) { var a = clamp((i ? 1 : -1) * st * .9, 0, 1); m.visible = a > .05; m.material.opacity = a * .6; m.scale.y = m.userData.l * (.4 + a * .6); });
};
var G9 = 9.81;
C3.poseFly = function (c) {
  if (this.fly.cold) return this.poseGas(c);
  var G = this.fly, g = this.fg || (this.fg = {}), t = c.time || 0, dt = clamp(t - (G.t === undefined ? t : G.t), 0, .1), f, k; G.t = t; if (c.fanT && c.air !== undefined && !c.replayed) f = c.fold || 0; else { c.world.query(c.p[0], c.p[2], g); f = smooth(.5, 1.5, c.p[1] - c.s.hcg - g.h); }
  G.k = f = this.lod && c.fold === undefined ? G.k + (f - G.k) * .25 : f; k = f * f * (3 - 2 * f); for (var i = 0; i < 4; i++) { var w = c.wheels[i], h = this.wheels[i], sd = i % 2 ? -1 : 1; if (k > 0) { h.g.position.x += sd * .33 * k; h.g.position.y += .13 * k + Math.sin(k * Math.PI) * .05; h.g.rotation.y *= 1 - k; h.c.rotation.z = lerp(h.c.rotation.z, sd * Math.PI / 2, k); } }
  var th = c.air || f > .3 ? clamp(c.jet !== undefined && c.air ? c.jet / 9000 : c.in.throttle, 0, 1) : 0, fl = .9 + .1 * Math.sin(t * 71) * Math.sin(t * 43); G.g.opacity = f * (.75 + .2 * th) * fl; G.j.opacity = f * (.25 + .75 * th) * fl; G.h.opacity = f * th * .9; G.b.opacity = Math.max(f * .5, c.fan && c.air ? .8 * c.fan * (1 - f * .5) : 0) * fl;
  G.jets.forEach(function (m) { m.visible = f > .02; m.scale.set(1, 1, m.userData.l * (.25 + .75 * th) * fl); });
};
C3.poseWheels = function (c) { if (c.s.sig === 'hyper' || c.s.sig === 'proto' || c.s.sig === 'v12') this.poseAero(c); for (var i = 0; i < 4; i++) { var w = c.wheels[i], g = this.wheels[i]; g.g.position.set(w.x, w.y + w.q, w.z - .0); g.g.rotation.y = w.steer; g.c.rotation.z = -w.side * (w.camber + (c.s.cbr || 0)); g.s.rotation.x = w.rot % (Math.PI * 2); g.g.scale.y = w.flat ? .95 : 1; this.discs[i].emissiveIntensity = 3 * smooth(400, 800, w.Tb); } if (this.fly) this.poseFly(c); };
/* 遠處的對手省掉看不見的小零件與陰影：d 是到鏡頭的距離 */
C3.detail = function (d) {
  var self = this;  d *= (Car3D.fine ? Car3D.nearF : Car3D.near) || 1; var e = this.dk === 0 ? 2 : 0, k = d < 24 + e ? 0 : d < 48 + e ? 1 : 2; var fu = this.whole(); if (k === 2 && !fu) k = 1.5; /* 車身完好就用併好的車殼（外觀一樣、少畫幾十次）；會動尾翼的車靠近時例外 */ if (k < 2 && (this.id === 'hyper' || this.id === 'v12')) fu = false; var lt = Car3D.lite, c0 = lt && !Car3D.fine ? Car3D.cell || 0 : 0; /* c0＝手機、平板近處的精簡格子（公尺），只用在細密零件上；電腦是 0，近處全用原本的 */ if (k === this.dk && fu === this.fu && c0 === this.c0) return; this.dk = k; this.fu = fu; this.c0 = c0; if (!this.fine) { var M = this.M, A = [M.panel, M.mech, M.mirror, M.caliper, M.steel, M.trim2, M.accentp, M.black, M.chrome, M.rimlip, M.accentk, M.lens], B = [M.rim1, M.rim2, M.trim, M.grille, M.signal, M.band], a = this.fine = [], b = this.fine2 = [], c = this.sha = [], ds = this.discs; this.root.traverse(function (m) { if (!m.isMesh) return; if (A.indexOf(m.material) >= 0 || ds.indexOf(m.material) >= 0) a.push(m); else if (B.indexOf(m.material) >= 0 || m.material === M.side || m.material === M.tread) b.push(m); if (m.castShadow) c.push(m); }); var far = this.far = [], dk = new THREE.Color(0x17181a), rc = M.rim1.color.clone().multiplyScalar(.8), fm = M.farW = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2 }); this.wheels.forEach(function (w) {
      var bb = new THREE.Box3(), L = []; w.s.children.forEach(function (m) { if (m.material !== M.side && m.material !== M.tread) return; m.updateMatrix(); m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); }); if (bb.isEmpty()) return; var R = bb.max.y, x0 = bb.min.x, x1 = bb.max.x, W = x1 - x0, cx = (x0 + x1) / 2;
      L.push({ g: new THREE.LatheGeometry([[R * .68, -W / 2], [R * .93, -W / 2], [R, -W * .36], [R, W * .36], [R * .93, W / 2], [R * .68, W / 2]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 18).rotateZ(-Math.PI / 2), c: dk }); L.push({ g: new THREE.CylinderGeometry(R * .68, R * .68, W * .6, 18).rotateZ(Math.PI / 2), c: 0x24272a }); for (var i = 0; i < 5; i++) L.push({ g: new THREE.BoxGeometry(W * .8, R * 1.3, R * .13), c: rc, m: mat4(0, 0, 0, 1, 1, 1, 0, i * Math.PI / 5) }); var q = new THREE.Mesh(merge(L), fm); q.position.x = cx; w.s.add(q); far.push(q); }); this.fuse(); this.slim = this.fusedOn.concat(this.fine2.filter(function (m) { return m.material === M.rim1 || m.material === M.trim || m.material === M.grille; })); this.slim.forEach(function (m) { m.g0 = m.geometry; }); this.fusedOn.forEach(function (m) { m.shell = true; }); }
  this.fine.forEach(function (m) { m.visible = k < 1; }); this.fine2.forEach(function (m) { m.visible = k < 2; }); this.far.forEach(function (m) { m.visible = k > 1.6; }); this.fusedOff.forEach(function (m) { m.visible = !fu; }); this.fusedOn.forEach(function (m) { m.visible = fu; m.castShadow = k < 2 && m.material === self.M.paint; }); this.sha.forEach(function (m) { m.castShadow = k < 2; }); this.slim.forEach(function (m) { m.geometry = k < 1 ? c0 && !m.shell ? Car3D.thin(m.g0, c0) : m.g0 : Car3D.thin(m.g0, k < 2 ? .024 : .08); });
  /* 手機、平板：其他面數多的細密零件（卡鉗、鋼件、飾板、內裝）也換精簡版。螢幕小，看不出差別 */
  if (lt) { if (!this.hv) { var S0 = this.slim, H = this.hv = []; this.root.traverse(function (m) { if (m.isMesh && S0.indexOf(m) < 0 && self.detailed(m)) { m.g0 = m.g0 || m.geometry; H.push(m); } }); } this.hv.forEach(function (m) { m.geometry = k < 1 ? c0 ? Car3D.thin(m.g0, c0) : m.g0 : Car3D.thin(m.g0, .024); }); }
};
/* 可以精簡的細密零件：面數多（2500 個三角形以上）的輪框、卡鉗、飾條、水箱罩、內裝、機件。
   車殼（烤漆、鈑件、碳纖、玻璃）和燈不在內——精簡會把鈑件接縫的細邊吃掉、露出裡面，燈殼的形狀也會走樣 */
C3.detailed = function (m) { var g = m.g0 || m.geometry, M = this.M; return !!g && !!g.attributes.position && (g.index ? g.index.count : g.attributes.position.count) >= 7500 && [M.rim1, M.caliper, M.trim, M.trim2, M.grille, M.int1, M.int2, M.steel, M.mech].indexOf(m.material) >= 0; };
/* 手機、平板專用：玩家的車離鏡頭幾公尺遠時，輪框、卡鉗、水箱罩這些細密零件換成精簡版（Car3D.thin：形狀和變形都一樣，三角形少四到六成）。
   cell＝精簡的格子大小（公尺），0＝換回原本的。只換幾何、不動顯示與否，所以不會跟拆零件、開車內視角打架 */
C3.trim = function (cell) {
  cell = cell || 0; if (this.trimK === cell) return; this.trimK = cell;
  var self = this; if (!this.hv0) { var H = this.hv0 = []; this.root.traverse(function (m) { if (m.isMesh && self.detailed(m)) { m.g0 = m.g0 || m.geometry; H.push(m); } }); }
  this.hv0.forEach(function (m) { m.geometry = cell ? Car3D.thin(m.g0, cell) : m.g0; });
};
C3.deform = function (c) { // 把物理潰縮量送進著色器，並決定哪些零件鬆脫；回傳要飛出去的零件
  c.dirty = false; var u = this.U.uC.value; c.box.forEach(function (p, i) { var k = p.d > .03 ? (p.d - .03) / p.d : 0; u[i].set(p.c[0] * k, p.c[1] * k, p.c[2] * k); });
  var D = c.dmg, off = []; this.U.uCrack.value = clamp(Math.max(D.front * 1.5 - .6, D.roof * 4, D.left * 2 - .6, D.right * 2 - .6), 0, 1); this.loose = D.front > .42 ? D.front : 0;
  if (this.lod === 0) { this.bay.visible = this.loose > 0 && !this.noDash; this.bay.position.z = -D.front * .3; } if (D.front > .8) off.push('hood'); if (D.left > .3) off.push('mirrorL'); if (D.right > .3) off.push('mirrorR'); if (D.left > .85) off.push('doorL'); if (D.right > .85) off.push('doorR'); if (D.rear > .5) off.push('wing');
  this.parts.glassL.visible = D.left <= .55; this.parts.glassR.visible = D.right <= .55; this.parts.glassB.visible = D.rear <= .75;
  this.pending = off.filter(function (k) { return !this.gone[k] && this.parts[k].children.length; }, this); this.lampOut = D.front > .55; if (this.lampOut) this.M.headlight.emissive.set(0x111111); else this.M.headlight.emissive.set(this.lampC || 0xcfe2ff);
};
C3.drawDash = function (c) { // 座艙裡的即時儀表
  var g = this.dg, s = c.s, r = clamp(c.rpm() / s.red, 0, 1), i, gr = c.gear || c.nextGear, F = '"Barlow Condensed",sans-serif'; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); g.textBaseline = 'middle';
  for (i = 0; i < 24; i++) { g.fillStyle = i / 24 < r ? (i > 20 ? '#ff2a1a' : i > 16 ? '#ffb020' : '#dfe9f2') : '#1c2228'; g.fillRect(150 + i * 30.4, 22, 25, 34); }
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 158px ' + F; g.fillText(Math.round(Math.abs(c.speed()) * 3.6), 640, 150); g.font = '600 40px ' + F; g.fillStyle = '#9fb0bd'; g.fillText('km/h', 640, 236); g.fillStyle = '#ffb020'; g.font = '700 158px ' + F; g.fillText(gr < 0 ? 'R' : gr, 400, 150);
  g.textAlign = 'left'; g.font = '600 44px ' + F; g.fillStyle = c.Tw > 115 ? '#ff2a1a' : '#dfe9f2'; g.fillText(c.Tw.toFixed(0) + '°C', 150, 120); g.fillStyle = '#dfe9f2'; g.fillText((s.ev ? Math.round(c.fuel / s.tank * 100) + '%' : c.fuel.toFixed(0) + ' L'), 130, 180); g.fillStyle = c.absOn ? '#ffb020' : '#2a3138'; g.fillText('ABS', 800, 120); g.fillStyle = c.tcOn || c.escOn ? '#ffb020' : '#2a3138'; g.fillText('TC', 800, 180); this.dt.needsUpdate = true;
};
/* 維修站：脫落的零件由工作人員抬回來裝上。H = 物理端的修復進度（每一區 0~1） */
C3.refit = function (H) {
  if (!H) return; var W = { hood: 'front', wing: 'rear', mirrorL: 'left', doorL: 'left', mirrorR: 'right', doorR: 'right' }, O = { hood: [0, .75, .5], wing: [0, .55, -.55], mirrorL: [.45, .15, 0], doorL: [.95, .05, 0], mirrorR: [-.45, .15, 0], doorR: [-.95, .05, 0] };
  this.fitting = this.fitting || {}; for (var k in W) {
    var t = H.prog[W[k]]; if (t === undefined) { t = 1; for (var z in H.prog) t = Math.min(t, H.prog[z]); } var g = this.parts[k];
    if (this.gone[k] && t > .5) { this.home[k].add(g); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true; delete this.gone[k]; this.fitting[k] = 1; }
    if (this.fitting[k]) { var e = 1 - smooth(.5, k[0] === 'm' ? .98 : .88, t); g.position.set(O[k][0] * e, O[k][1] * e, O[k][2] * e); if (k === 'hood') g.rotation.x = 0; if (e <= 0) { g.position.set(0, 0, 0); delete this.fitting[k]; } }
  }
};
C3.restore = function () { this.fitting = {};  for (var k in this.parts) { var g = this.parts[k]; if (this.gone[k] || g.parent !== this.home[k]) { this.home[k].add(g); } g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true; } this.gone = {}; this.loose = 0; this.pending = []; if (this.bay) this.bay.visible = false; };
