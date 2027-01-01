/* 車室：座艙視角往旁邊、往後看時看得到的內裝，還有駕駛自己的手臂和腿。
   門板、座椅、窗框、後艙都取自車模裡真實的零件（有弧度、接縫和烘焙好的陰影），換算到駕駛艙座標後
   和儀表台併成同一批網格，所以零件變多，繪製次數不變。純外觀，不影響物理。
   座標：車身 = +X 左、+Y 上、+Z 前；駕駛艙 = 眼睛為原點，+X 右、+Y 上、−Z 前。 */
var Cabin = (function () {
  var BASE = null, AO = null, V = THREE.Vector3;
  // 後座型式：4 = 有後座、3 = 單人座艙（座椅後面是艙壁）、2 = 兩人座（椅背後面是隔板）、1 = 引擎在背後的賽車（防火牆）、0 = 拆空的賽車車室
  var REAR = { sky: 3, vapor: 3, ff: 4, muscle: 4, suv: 4, t86: 4, ev: 4, kei: 4, fr: 2, lite: 2, f2: 2, v12: 2, hyper: 2, truck: 2, retro: 2, awd: 1, proto: 1, wasp: 1 };
  // 車頂內襯的顏色：街車用淺色布，跑車和賽車用深色麂皮
  var LINE = { ff: 0x737881, muscle: 0x857c6e, suv: 0x9a907f, t86: 0x80838a, ev: 0xb4b0a7, kei: 0x8d9096, fr: 0x6d5a55, lite: 0x6e645b, truck: 0x857d70, retro: 0xa89c84, sky: 0xaeb8c2 };

  /* 把一個網格拆成一塊一塊相連的零件（同位置的頂點視為相連），記下三角形和外框 */
  function split(g) {
    var P = g.attributes.position, ix = g.index, n = P.count, up = new Int32Array(n), key = new Map(), i, k, C = new Map();
    function root(x) { while (up[x] !== x) { up[x] = up[up[x]]; x = up[x]; } return x; }
    for (i = 0; i < n; i++) up[i] = i;
    for (i = 0; i < n; i++) { k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); if (key.has(k)) up[root(i)] = root(key.get(k)); else key.set(k, i); }
    for (i = 0; i < ix.count; i += 3) { var a = root(ix.getX(i)); up[root(ix.getX(i + 1))] = a; up[root(ix.getX(i + 2))] = root(a); }
    for (i = 0; i < ix.count; i += 3) {
      var r = root(ix.getX(i)), c = C.get(r); if (!c) C.set(r, c = { t: [], b: [9, -9, 9, -9, 9, -9] });
      for (k = 0; k < 3; k++) { var v = ix.getX(i + k), x = P.getX(v), y = P.getY(v), z = P.getZ(v), b = c.b; c.t.push(v); if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; if (y > b[3]) b[3] = y; if (z < b[4]) b[4] = z; if (z > b[5]) b[5] = z; }
    }
    return Array.from(C.values());
  }
  /* 依位置替每一塊取名字：前座 C、左後 L、右後 R、門 door、後艙 rear、窗框 frame…；用不到的不列 */
  function name(part, mat, c) {
    var b = c.b, n = c.t.length / 3, cx = (b[0] + b[1]) / 2, cz = (b[4] + b[5]) / 2, seat = Math.abs(cx) > .28 ? cx > 0 ? 'L' : 'R' : cz > .1 ? 'C' : 'M';
    if (part === 'doorL' || part === 'doorR') return 'door';
    if (part !== 'body') return '';
    if (mat === 'accent') return b[4] > .8 ? '' : seat;
    if (mat === 'int2') return seat;
    if (mat === 'int1') return n > 2000 ? 'rear' : '';
    if (mat === 'panel') return n === 2000 ? seat : n < 120 || b[4] > 1 || Math.abs(b[1]) < .13 || b[5] > 2 ? '' : 'frame';
    return '';
  }
  function base() {
    if (BASE) return BASE; BASE = [];
    CarAssets.geos.forEach(function (e) {
      if (!/^(int1|int2|accent|hard|panel)$/.test(e.mat) || !/^(body|doorL|doorR)$/.test(e.part)) return;
      split(e.g).forEach(function (c) { var k = name(e.part, e.mat, c); if (k) BASE.push({ k: k, part: e.part, mat: e.mat, t: c.t, b: c.b, g: e.g }); });
    });
    var im = CarAssets.tex.ao && CarAssets.tex.ao.image, N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; var q = cv.getContext('2d', { willReadFrequently: true });
    try { q.drawImage(im, 0, 0, N, N); AO = q.getImageData(0, 0, N, N).data; } catch (e) { AO = null; }
    return BASE;
  }
  /* ── 從車外看進去的車室 ──
     底模是「駕駛坐中間、後面三個人」的四人座。原本的四張椅子拿掉，改成和座艙視角同一種排法：
     駕駛在左、副駕在右，有後座的車再放一排；兩人座在椅背後面放隔板和置物平台。 */
  // 眼睛高度（公尺）；座椅、車手、座艙視角都用同一個值
  var EYE = { fr: 1.075, ff: 1.18, awd: .8, muscle: 1.145, rally: 1.19, gt: 1.12, suv: 1.47, proto: .77, lite: 1.035, t86: 1.09, r9: 1.06, f2: .86, v12: .83, ev: 1.1, sky: 1.1, vapor: 1.015, kei: 1.27, drift: 1.075, hyper: .87, wasp: .82, truck: 1.51, retro: 1.055 };
  var C0 = null, SEAT = {}; function side(id) { return CABIN[id].mid ? 0 : .29; }
  /* 拿掉椅子之後剩下的三角形；gen = 自己生成的車身，後艙內襯也不要（會被壓成碎片） */
  function clear(e, gen) {
    var key = gen ? 'noSeatG' : 'noSeat'; if (e[key]) return e[key]; var off = new Uint8Array(e.g.attributes.position.count), ix = e.g.index, out = [], i; base().forEach(function (c) { if (c.g === e.g && (/^[CLRM]$/.test(c.k) || gen && c.k === 'rear')) c.t.forEach(function (v) { off[v] = 1; }); });
    if (gen && (e.mat === 'int1' || e.mat === 'mat')) split(e.g).forEach(function (c) { if (e.mat === 'mat' ? c.b[5] < .2 : c.t.length < 90 && c.b[5] < 0) c.t.forEach(function (v) { off[v] = 1; }); });
    for (i = 0; i < ix.count; i += 3) if (!off[ix.getX(i)]) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); return e[key] = out;
  }
  function chair() { // 一張完整的原廠椅子：椅殼、椅面、側翼
    if (C0) return C0; C0 = {};
    base().forEach(function (c) {
      if (c.k !== 'C') return; var m = c.mat === 'panel' ? 'int1' : c.mat, o = C0[m] || (C0[m] = { p: [], n: [], u: [], v: [], ix: [] }), A = c.g.attributes, M = new Map(), B = A.uv1 || A.uv;
      c.t.forEach(function (j) { var k = M.get(j); if (k === undefined) { M.set(j, k = o.p.length / 3); o.p.push(A.position.getX(j), A.position.getY(j), A.position.getZ(j)); o.n.push(A.normal.getX(j), A.normal.getY(j), A.normal.getZ(j)); o.u.push(A.uv.getX(j), A.uv.getY(j)); o.v.push(B.getX(j), B.getY(j)); } o.ix.push(k); });
    });
    return C0;
  }
  function geo(P, N, U, V, I) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += .8; return g; }
  /* id 車種、S 車殼零件、H 車殼深度圖、add(材質, 網格) 收下新的零件 */
  function outer(id, S, H, add) {
    var kind = REAR[id] || 0, bb = new THREE.Box3(), L = []; if (kind === 3) return; // 單人座艙有自己的椅子（car3d.js solo）
    S.forEach(function (e) { if (e.part === 'steer') { e.g.computeBoundingBox(); bb.union(e.g.boundingBox); } });
    var ey = EYE[id], ez = (bb.min.z + bb.max.z) / 2 - .46, dx = side(id), sy = Math.min(1, (ey - .18) / .77), y0 = ey - .77 * sy, zb = ez - .4, low = belt(S), i, j, fl = 9;
    S.forEach(function (e) { if (e.part !== 'body' || e.mat !== 'panel') return; var p = e.g.attributes.position; for (i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .5 && p.getZ(i) > -.6 && p.getZ(i) < .7) fl = Math.min(fl, p.getY(i)); }); fl = fl > 1 ? .2 : Math.max(.2, fl + .05); // 車底板的高度：內裝不可以垂到車底外面
    (dx ? [dx, dx - .62] : [0]).forEach(function (x) { L.push([x, y0, ez - .4, sy]); });
    if (kind === 4) { // 後座：車頂不夠高就壓低一點，真的放不下才不放
      var zr = ez - 1.22, h = 9; [.12, .3].forEach(function (z) { [.2, .33, .46].forEach(function (x) { var t = H.top(x, zr + z); if (t !== null) h = Math.min(h, t); }); }); var s2 = Math.min(sy, (h - .07 - y0) / .86); if (s2 > .62) { L.push([.33, y0 + .01, zr, s2], [-.33, y0 + .01, zr, s2]); zb = zr - .01; }
    }
    SEAT[id] = L; var C = chair(); for (var m in C) {
      var o = C[m], n = o.p.length / 3, P = [], N = [], U = [], V2 = [], I = []; L.forEach(function (t, q) { for (i = 0; i < n; i++) { P.push(t[0] + o.p[i * 3], t[1] + (o.p[i * 3 + 1] - .1) * t[3], t[2] + o.p[i * 3 + 2]); N.push(o.n[i * 3], o.n[i * 3 + 1], o.n[i * 3 + 2]); U.push(o.u[i * 2], o.u[i * 2 + 1]); V2.push(o.v[i * 2], o.v[i * 2 + 1]); } for (i = 0; i < o.ix.length; i++) I.push(o.ix[i] + q * n); });
      add(m, geo(P, N, U, V2, I));
    }
    // 隔板和置物平台：椅背後面先往上到窗台，再往後接到後窗底下
    if (kind) {
      var ys = Math.min(low(zb) - .03, ey - .05), arch = zb < -.75, R = [[fl, zb + .05]].concat(arch && ys - .2 > .8 ? [[.79, zb + .02]] : [], [[ys - .2, zb + .015], [ys - .03, zb], [ys, zb - .03]]), P2 = [], I2 = [], nx = 12, z; if (id !== 'truck') for (z = zb - .14; z > -1.7; z -= .1) { var t = H.top(.3, z); if (t === null || t < ys + .05) break; R.push([ys, z]); }
      R.forEach(function (r) { var w = H.side(r[0], r[1]); w = Math.min(.8, (w === null ? .75 : w) - .07); if (arch && r[0] < .8) w = Math.min(w, .56); /* 後輪拱的內壁 */ for (i = 0; i <= nx; i++) { var x = lerp(-w, w, i / nx), top = H.top(Math.abs(x), r[1]); P2.push(x, top === null ? r[0] : Math.min(r[0], top - .05), r[1]); } });
      for (j = 0; j < R.length - 1; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i, b = a + nx + 1; I2.push(a, b, a + 1, a + 1, b, b + 1); } n = P2.length / 3; for (i = 0, j = I2.length; i < j; i += 3) I2.push(I2[i] + n, I2[i + 2] + n, I2[i + 1] + n);
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2.concat(P2), 3)); g.setIndex(I2); g.computeVertexNormals(); add('mat', geo(P2.concat(P2), Array.from(g.attributes.normal.array), new Float32Array(n * 4), new Float32Array(n * 4), I2)); g.dispose();
    }
    // 底盤高的車：椅子下面有座台，車門掉了也不會看到椅子飄在空中
    if (y0 > .4) { var box = []; L.forEach(function (t) { box.push({ g: rbox(.4, y0 - fl, .5, .03), c: 0, m: mat4(t[0], (y0 + fl) / 2 + .01, t[2] + .62) }); }); var q = merge(box), c = q.attributes.position.count; q.deleteAttribute('color'); add('int1', geo(q.attributes.position.array, q.attributes.normal.array, new Float32Array(c * 2), new Float32Array(c * 2), q.index ? Array.from(q.index.array) : Array.from({ length: c }, function (_, k) { return k; }))); }
  }
  function shade(u, v) { if (!AO) return 1; var x = Math.min(511, Math.max(0, u * 512 | 0)), y = Math.min(511, Math.max(0, v * 512 | 0)); return .5 + .5 * AO[(y * 512 + x) * 4] / 255; }

  /* 把一組三角形換到駕駛艙座標：f(x, y, z, o) 寫回新位置 */
  function bake(g, tri, f) {
    var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, A = g.attributes.uv1, n = tri.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), c = new Float32Array(n * 3), o = [0, 0, 0];
    for (var i = 0; i < n; i++) {
      var v = tri[i], s = A ? shade(A.getX(v), A.getY(v)) : 1; f(P.getX(v), P.getY(v), P.getZ(v), o);
      p[i * 3] = o[0]; p[i * 3 + 1] = o[1]; p[i * 3 + 2] = o[2]; q[i * 3] = -N.getX(v); q[i * 3 + 1] = N.getY(v); q[i * 3 + 2] = -N.getZ(v);
      if (U) { u[i * 2] = U.getX(v); u[i * 2 + 1] = U.getY(v); } c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = s;
    }
    var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2)); G.setAttribute('color', new THREE.BufferAttribute(c, 3)); return G;
  }
  /* 沿著 f(x, y, z) = 0 把三角形切成兩組（[正, 負]，各自是一個網格）：交界是一條平滑的線。用重心分組的話會變成鋸齒 */
  function cut(g, tri, f) {
    var A = g.attributes, K = [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2]].filter(function (k) { return A[k[0]]; }), O = [0, 1].map(function () { return K.map(function () { return []; }); }), W = [0, 0, 0], i, j, k;
    function read(v) { var r = []; K.forEach(function (q) { var a = A[q[0]]; r.push(a.getX(v), a.getY(v)); if (q[1] > 2) r.push(a.getZ(v)); }); r.d = f(r[0], r[1], r[2]); return r; }
    function mix(a, b) { var t = a.d / (a.d - b.d), r = a.map(function (v, n) { return v + (b[n] - v) * t; }); r.d = 0; return r; }
    function add(o, L) { for (var q = 1; q < L.length - 1; q++) [L[0], L[q], L[q + 1]].forEach(function (r) { var at = 0; K.forEach(function (c, n) { for (var m = 0; m < c[1]; m++) o[n].push(r[at + m]); at += c[1]; }); }); }
    for (i = 0; i < tri.length; i += 3) {
      for (j = 0; j < 3; j++) W[j] = read(tri[i + j]); var hi = [], lo = [];
      for (j = 0; j < 3; j++) { var a = W[j], b = W[(j + 1) % 3]; (a.d > 0 ? hi : lo).push(a); if (a.d > 0 !== b.d > 0) { k = mix(a, b); hi.push(k); lo.push(k); } }
      if (hi.length > 2) add(O[0], hi); if (lo.length > 2) add(O[1], lo);
    }
    return O.map(function (o) { if (!o[0].length) return null; var G = new THREE.BufferGeometry(); K.forEach(function (c, n) { G.setAttribute(c[0], new THREE.Float32BufferAttribute(o[n], c[1])); }); return G; });
  }
  function all(g) { return Array.from({ length: g.attributes.position.count }, function (_, i) { return i; }); }
  /* 頂篷內襯在 x 這個切面上的輪廓：回傳函式 (z) → 眼睛以上最低的一層（車身座標），那裡沒有內襯就是 null */
  function slab(G, x, ey) {
    var L = []; G.forEach(function (g) {
      var P = g.attributes.position.array, i, k; for (i = 0; i < P.length; i += 9) {
        var q = []; for (k = 0; k < 3; k++) { var a = i + k * 3, b = i + (k + 1) % 3 * 3, u = P[a] - x, v = P[b] - x; if (u < 0 === v < 0) continue; var t = u / (u - v); q.push(P[a + 2] + (P[b + 2] - P[a + 2]) * t, P[a + 1] + (P[b + 1] - P[a + 1]) * t); }
        if (q.length === 4 && Math.max(q[1], q[3]) > ey + .03) L.push(q);
      }
    });
    return function (z) { var m = null; L.forEach(function (q) { var a = q[0], b = q[2]; if (z < Math.min(a, b) || z > Math.max(a, b)) return; var y = Math.abs(b - a) < 1e-6 ? Math.min(q[1], q[3]) : q[1] + (q[3] - q[1]) * (z - a) / (b - a); if (y > ey + .03 && (m === null || y < m)) m = y; }); return m; };
  }
  /* 頭頂多高：(x, z) 附近比眼睛高的表面裡最低的一層（車身座標） */
  function roofer(S, ey) {
    var P = []; S.forEach(function (e) { if (e.kit || !/^(body|glass[FBS]|door[LR])$/.test(e.part) || !/^(panel|paint|carbon|glass)$/.test(e.mat)) return; var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > ey + .03 && Math.abs(p.getX(i)) < .8) P.push(p.getX(i), p.getY(i), p.getZ(i)); });
    return function (x, z, low) { for (var r = .09; r < .5; r *= 1.6) { var m = 9, s = 0, n = 0, i; for (i = 0; i < P.length; i += 3) if (Math.abs(P[i] - x) < r && Math.abs(P[i + 2] - z) < r && P[i + 1] < m) m = P[i + 1]; if (m > 8) continue; if (low) return m; for (i = 0; i < P.length; i += 3) if (Math.abs(P[i] - x) < r && Math.abs(P[i + 2] - z) < r && P[i + 1] < m + .05) { s += P[i + 1]; n++; } return s / n; } return ey + .17; };
  }
  /* 一組零件在每個前後位置的最低點（q = 1）或最高點（q = -1） */
  function rim(L, q) {
    var lo = new Float32Array(48).fill(9), i; L.forEach(function (e) { var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) { var k = Math.round((p.getZ(i) + 1.8) / .08); for (var j = -1; j <= 1; j++) if (k + j >= 0 && k + j < 48) lo[k + j] = Math.min(lo[k + j], p.getY(i) * q); } });
    for (i = 1; i < 48; i++) if (lo[i] > 8) lo[i] = lo[i - 1]; for (i = 46; i >= 0; i--) if (lo[i] > 8) lo[i] = lo[i + 1]; return function (z) { var f = clamp((z + 1.8) / .08, 0, 46.99), i = f | 0; return lerp(lo[i], lo[i + 1], f - i) * q; };
  }
  /* 門板內襯是好幾層疊起來的（黑皮、彩色內襯、拉帶），只差幾公釐。換到不同車身時是一點一點移動的，三角形太長就跟不上弧度，
     後面那層會從前面穿出來，所以載入時先把長邊切短。每條邊只看自己的長度決定切不切，相鄰兩片切法一致，中間不會裂開 */
  function fine(g, max) {
    var A = g.attributes, K = Object.keys(A), D = K.map(function (k) { return Array.from(A[k].array); }), p = D[K.indexOf('position')], T = Array.from(g.index.array), more = true, pass, i;
    function far(a, b) { return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
    for (pass = 0; more && pass < 6; pass++) {
      more = false; var M = new Map(), O = [], mid = function (a, b) {
        if (far(a, b) <= max) return -1; more = true; var k = Math.min(a, b) * 65536 + Math.max(a, b), m = M.get(k); if (m !== undefined) return m;
        m = p.length / 3; K.forEach(function (n, j) { var s = A[n].itemSize, d = D[j]; for (var q = 0; q < s; q++) d.push((d[a * s + q] + d[b * s + q]) / 2); }); M.set(k, m); return m;
      };
      for (i = 0; i < T.length; i += 3) {
        var a = T[i], b = T[i + 1], c = T[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a), t; if (x < 0 && y < 0 && z < 0) { O.push(a, b, c); continue; }
        while (x < 0) { t = a; a = b; b = c; c = t; t = x; x = y; y = z; z = t; } // 轉到第一條邊有切點
        if (y >= 0 && z >= 0) O.push(a, x, z, x, b, y, z, y, c, x, y, z);
        else if (y >= 0) { O.push(x, b, y); if (far(a, y) < far(x, c)) O.push(a, x, y, a, y, c); else O.push(a, x, c, x, y, c); }
        else if (z >= 0) { O.push(a, x, z); if (far(x, c) < far(b, z)) O.push(x, b, c, x, c, z); else O.push(x, b, z, b, c, z); }
        else O.push(a, x, c, x, b, c);
      }
      T = O;
    }
    K.forEach(function (n, j) { var C = A[n].array.constructor, f = C === Float32Array; g.setAttribute(n, new THREE.BufferAttribute(f ? new C(D[j]) : C.from(D[j], Math.round), A[n].itemSize, A[n].normalized)); }); g.setIndex(new THREE.BufferAttribute(new (p.length / 3 > 65535 ? Uint32Array : Uint16Array)(T), 1));
  }
  /* 側窗下緣在每個前後位置的高度：門板的零件不可以高過窗台 */
  function belt(S) { return rim(S.filter(function (e) { return /^glass[LRS]$/.test(e.part); }), 1); }
  /* 門板內襯的上緣跟著窗台走：窗台低的車，原廠門板會高出一截，隔著玻璃看像一塊布 */
  function trim(S, add) {
    var D = S.filter(function (e) { return !e.gen && !e.kit && /^door[LR]$/.test(e.part) && /^(int1|int2|accent|hard)$/.test(e.mat); }), low = belt(S), hi = rim(D, -1);
    D.forEach(function (e) { var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) { var z = p.getZ(i), y = p.getY(i), t = hi(z), b = low(z) - .004; if (t > b && y > .4) p.setY(i, .4 + (y - .4) * (b - .4) / (t - .4)); } });
    /* 內襯上緣到車窗底之間是空的，從車外往下看會看穿到另一邊的椅子：補一條黑色蓋板，從內襯最高點接到玻璃下緣 */
    ['L', 'R'].forEach(function (sd) {
      var A = D.filter(function (e) { return e.part === 'door' + sd && e.mat === 'int1'; }), B = S.filter(function (e) { return e.gen && e.part === 'glass' + sd; }), z0 = 9, z1 = -9, R = [], n = 16, P = [], I = [], i; if (!A.length || !B.length) return;
      [A, B].forEach(function (L) { var a = 9, b = -9; L.forEach(function (e) { e.g.computeBoundingBox(); a = Math.min(a, e.g.boundingBox.min.z); b = Math.max(b, e.g.boundingBox.max.z); }); z0 = L === A ? a : Math.max(z0, a); z1 = L === A ? b : Math.min(z1, b); });
      // 在 z 這個位置切一刀，找最高（up = 1）或最低（−1）的那一點
      function flat(L) { return L.map(function (e) { var p = e.g.attributes.position, n = p.count, P = new Float64Array(n * 3), i; for (i = 0; i < n; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); } return { P: P, I: e.g.index.array, n: e.g.index.count }; }); }
      function at(L, z, up) { var m = null; L.forEach(function (e) { var P = e.P, I = e.I; for (var i = 0; i < e.n; i += 3) for (var k = 0; k < 3; k++) { var a = I[i + k] * 3, b = I[k < 2 ? i + k + 1 : i] * 3, za = P[a + 2] - z, zb = P[b + 2] - z; if (za < 0 === zb < 0) continue; var t = za / (za - zb), y = lerp(P[a + 1], P[b + 1], t); if (!m || (y - m[1]) * up > 0) m = [lerp(P[a], P[b], t), y]; } }); return m; }
      A = flat(A); B = flat(B);
      for (i = 0; i <= n; i++) { var z = lerp(z0 + .012, z1 - .012, i / n), a = at(A, z, 1), b = at(B, z, -1); if (a && b && Math.abs(b[0]) > Math.abs(a[0]) + .01 && a[1] > b[1] - .09) R.push([a[0], a[1] - .003, b[0], b[1] - .003, z]); }
      if (R.length < 2) return; R.forEach(function (r, i) { P.push(r[0], r[1], r[4], r[2], r[3], r[4]); if (i) { var q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
      var g = new THREE.BufferGeometry(), m = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map(function (_, i) { return i % 3 === 1 ? 1 : 0; }), 3)); ['uv', 'uv1'].forEach(function (k) { g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(m * 2), 2)); }); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += .8; add('door' + sd, g);
    });
  }

  /* K = { put, loft, tube, box, ball, cyl, stitch, M, dx, ey, ez, dTop, fl, C, gen, jet }；座標換算和 cockpit.js 的 L() 相同 */
  function* build(ck, K) {
    var id = ck.model.id, dx = K.dx, ey = K.ey, ez = K.ez, S = CarAssets.shape(id), kind = REAR[id] || 0, by = {}, put = K.put, fl = K.fl, gen = S.some(function (e) { return e.gen; }), sill = belt(S), roof = roofer(S, ey), W = .84;
    function car(x, y, z, o) { o[0] = dx - x; o[1] = y - ey; o[2] = ez - z; }
    function door(x, y, z, o) { o[0] = dx - x; o[1] = (gen ? Math.min(y, sill(z) + .012) : y) - ey; o[2] = ez - z; }
    S.forEach(function (e) { if (!e.gen && !e.kit && !e.room) by[e.part + '/' + e.mat] = e.g; });
    /* 窗框：窗台以上是車頂內襯，以下是和儀表台同色的側板。柱子底部往下漸變成深色，接起來才沒有碎邊 */
    function belted(g, T, keep) {
      var q = cut(g, T, function (x, y, z) { return y - sill(z) - .01; }); if (q[1]) put(bake(q[1], all(q[1]), car), 'top');
      if (q[0]) cut(q[0], all(q[0]), function (x, y, z) { return y - sill(z) - .075; }).forEach(function (g, up) {
        if (!g) return; if (keep) keep.push(g); var h = bake(g, all(g), car), c = h.attributes.color, p = h.attributes.position;
        if (up && c) for (var i = 0; i < p.count; i++) { var t = lerp(.07, 1, smooth(.004, .066, p.getY(i) + ey - sill(ez - p.getZ(i)) - .01)); c.setXYZ(i, c.getX(i) * t, c.getY(i) * t, c.getZ(i) * t); } put(h, 'hdl');
      });
    }
    var MAT = { accent: 'acc', int1: 'lea', int2: 'lea', hard: 'met', panel: 'blk' }, C2 = K.C.mid ? 1 : 2;
    if (!K.jet) base().forEach(function (c) {
      var g = by[c.part + '/' + c.mat]; if (!g) return;
      if (c.k === 'door') put(bake(g, c.t, door), c.mat === 'panel' ? 'top' : MAT[c.mat]);
      else if (c.k === 'rear') { if (!gen) put(bake(g, c.t, door), 'lea'); }
      else if (c.k === 'frame') belted(g, c.t);
    });
    yield; // 後座和後窗底下的平台：和從車外看到的同一組
    if (kind === 4) { (SEAT[id] || []).slice(C2).forEach(function (t) { base().forEach(function (c) { if (c.k === 'C') put(bake(c.g, c.t, function (x, y, z, o) { o[0] = dx - t[0] - x; o[1] = t[1] + (y - .1) * t[3] - ey; o[2] = ez - t[2] - z; }), MAT[c.mat]); }); }); S.forEach(function (e) { if (e.room && e.mat === 'mat') put(bake(e.g, Array.from(e.g.index.array), car), 'top'); }); }
    yield; // 自己生成的車身：內襯在 panel 裡，窗台以上是車頂內襯和窗框，以下是側板
    var HI = []; for (var e of S) {
      if (!e.gen || e.mat !== 'panel' || !/^(body|doorL|doorR)$/.test(e.part)) continue; var ix = e.g.index, P = e.g.attributes.position, T = [];
      for (var i = 0; i < ix.count; i += 3) { var a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if ((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 <= ez + 1.1) T.push(a, b, c); }
      belted(e.g, T, HI); yield;
    }
    if (gen) header(ck, K, roof, HI, S.some(function (e) { return e.part === 'glassB' && (e.g.boundingBox || e.g.computeBoundingBox(), e.g.boundingBox.max.z > 0); }) ? ez - Math.max.apply(0, S.map(function (e) { return e.part === 'glassB' ? e.g.boundingBox.max.z : -9; })) : 9); pillars(ck, K);
    yield; // 前座：用原廠座椅，依眼睛的位置擺放；底盤低的車把椅子壓低
    var sy = Math.min(1, -(fl + .02) / .77), seat = function (x0) { return function (x, y, z, o) { o[0] = x0 - x; o[1] = (y - .87) * sy; o[2] = .4 - z; }; };
    (K.C.mid ? [0] : [0, .62]).forEach(function (x0) {
      base().forEach(function (c) { if (c.k === 'C') put(bake(c.g, c.t, seat(x0)), MAT[c.mat]); });
      if (fl < -.82) put(K.box(.4, -.74 - fl, .56, .03), 'rub', x0, (fl - .74) / 2, -.14);
    });
    yield; // 椅背後面：兩人座是包皮的隔板和置物平台，中置引擎的賽車是金屬防火牆
    if (kind && kind < 4) {
      var sm = kind === 3 ? 'soft' : kind === 2 ? 'lea' : 'dark', zb = kind === 3 ? .6 : .44, yt = Math.min(K.dTop - .02, .0), n = kind === 2 ? 96 : 12; S.forEach(function (e) { if (!e.gen || e.mat !== 'panel' || e.part !== 'body') return; var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - ey - yt) < .12 && p.getZ(i) < ez - zb && p.getZ(i) > ez - zb - 1.1) W = Math.max(W, Math.min(.96, Math.abs(p.getX(i)) - .004)); }); // 平台鋪到兩側的內襯
      var rows = [[fl, -.05], [-.42, 0], [yt - .03, .035], [yt - .004, .05], [yt, .08], [yt + .004, .55], [yt - .02, 1.1]].map(function (r, j) { var R = []; for (var i = 0; i <= n; i++) { var x = lerp(-W, W, i / n); R.push(new V(dx - x, r[0], zb + r[1] - (kind === 2 && j > 0 && j < 3 ? .012 * Math.abs(Math.sin(x * 26)) : 0))); } return R; });
      K.loft(rows.slice(0, 4), sm); K.loft(rows.slice(3), kind === 2 ? 'top' : sm); if (kind === 2) K.stitch([new V(dx - W + .04, yt + .001, zb + .05), new V(dx, yt + .001, zb + .05), new V(dx + W - .04, yt + .001, zb + .05)]);
    }
    if (id === 'truck') K.loft([1.2, 1.24, 1.283].map(function (y) { var R = []; for (var i = 0; i <= 24; i++) { var x = lerp(-.95, .95, i / 24); R.push(new V(dx - x, y - ey, ez + .6 - .016 * x * x)); } return R; }), 'top'); // 皮卡駕駛室的後牆：後窗下緣到平台
    if (K.C.cage) cage(K, roof, kind);
    legs(K, sy);
  }
  /* 擋風玻璃上緣的橫梁：順著玻璃彎。下緣在視線上方約 29 度，不擋前方。
     後緣塞到車頂內襯「上面」，看得到的接縫就是內襯自己乾淨的邊；壓在下面的話兩片斜斜相交，會變成鋸齒 */
  function header(ck, K, roof, HI, glz) { // glz：玻璃車頂從哪裡開始，橫梁的布不可以蓋到玻璃下面
    var dx = K.dx, ey = K.ey, ez = K.ez, zE = ez - K.edge[0][2], w = K.edge[0][0] - .012, yE = K.edge[0][1] - ey, zC = ez - ck.zMin, z0 = zC - .02, n = 64, X = [], Z = [], Y = [], i, z;
    for (z = -.52; z < z0; z += .01) if (ck.gy(dx, ez - z) - ey - .012 > -z * .555) { z0 = z; break; } var H = ck.gy(dx, ez - z0) - ey;
    for (i = 0; i <= n; i++) { var x = lerp(-w, w, i / n), u = Math.abs(x) / w, h = lerp(H, yE, u * u * u * u); for (z = z0 - .06; z < zC - .02; z += .01) if (ck.gy(x, ez - z) - ey >= h - .004) break; X.push(x); Y.push(h); Z.push(lerp(z, zE, smooth(.72, 1, u))); }
    for (var k = 0; k < 24; k++) Z = Z.map(function (v, j) { return j && j < n ? (Z[j - 1] + v * 2 + Z[j + 1]) / 4 : v; });
    var lip = [[.006, -.004], [.024, -.007], [.04, -.004], [.055, .002]], M = 6, C = [], P = [], N = [], I = [], tone = shadeOf(HI); // 每一欄：下緣四點、鋪到內襯前緣、再往後藏到內襯上面
    function column(x, y0, z0, ox, oy, oz) {
      var top = slab(HI, x + ox, ey), e = null, y, L = lip.map(function (q) { return [z0 + q[0] + oz, y0 - .01 + q[1] + oy]; }), a = L[3], m;
      for (z = a[0]; z < a[0] + .45; z += .004) if ((y = top(ez - z)) !== null) { e = z; y -= ey; break; } // 內襯從這裡開始
      if (e === null) { var u = smooth(.7, 1, Math.abs(x) / w); e = lerp(Math.max(z0 + .06, lerp(zC, zE, Math.pow(Math.abs(x) / w, 4)) + .05), zE + .06, u) + oz; y = lerp(Math.max(Math.min(roof(x, ez - e, 1) - ey, Math.max(H, yE) + .08) - .012, y0 + .004), y0 + .004, u) + oy; }
      e = Math.min(e, Math.max(glz + .02, a[0] + .02)); var bk = glz < 9 ? .25 : 1; for (m = 1; m <= M; m++) L.push([lerp(a[0], e, m / M), lerp(a[1], y + .003, m / M)]); L.push([e + .03 * bk, y + .014], [e + .07 * bk, y + .02]);
      return L.map(function (q, r) { var h = r < 2 ? null : top(ez - q[0]); return new V(dx - x - ox, h === null ? q[1] : Math.max(q[1], h - ey + .012), q[0]); }); // 前兩排永遠包在黑框裡
    }
    function ends(j, s, a, b) { for (var t = a; t !== b; t += b > a ? 1 : -1) C.push(column(X[j], Y[j], Z[j], s * .016 * t, .0016 * t * t, .009 * t)); } // 兩端往外插進內襯，角落不留縫
    var E = glz < 9 ? 3 : 6; ends(0, -1, E, 0); X.forEach(function (x, j) { C.push(column(x, Y[j], Z[j], 0, 0, 0)); }); ends(n, 1, 1, E + 1);
    if (glz < 9) for (k = 0; k < 40; k++) for (var r = 4; r < C[0].length; r++) C.map(function (L, j) { return j > E + 5 && j < E + n - 5 ? (C[j - 1][r].y + L[r].y * 2 + C[j + 1][r].y) / 4 : L[r].y; }).forEach(function (y, j) { C[j][r].y = y; }); // 玻璃車頂看得到這條邊：抹平
    var R = C[0].length, q = []; C.forEach(function (L, j) { L.forEach(function (v, r) { P.push(v.x, v.y, v.z); q.push(v.x, v.z); var t = lerp(.95, tone, Math.max(smooth(1, 7, r), smooth(.6, .95, Math.abs(dx - v.x) / w))); N.push(t, t, t); if (j && r) { var a = (j - 1) * R + r, b = j * R + r; I.push(a - 1, a, b - 1, a, b, b - 1); } }); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeVertexNormals(); // 法線改成順的：塞進內襯的地方點位高低不齊，照三角形算會像皺掉的布
    var A = g.attributes.normal, sg = A.getY((n / 2 + E) * R + 5) > 0 ? -1 : 1, vn = new V(); for (i = 0; i < A.count; i++) { var r = i % R, f = [.3, .62, .82, .9][Math.min(r, 3)]; vn.set(-.3 * (P[i * 3] - dx) / w, -f, Math.sqrt(1 - f * f)).normalize().multiplyScalar(sg); A.setXYZ(i, vn.x, vn.y, vn.z); }
    K.put(g, 'hdl');
    K.stitch(C.slice(E, E + n + 1).filter(function (v, j) { return j % 6 === 2 && j > 8 && j < n - 4; }).map(function (L) { return L[2].clone().add(new V(0, -.0015, .004)); }));
    ck.hd = { x: X, y: Y, z: Z, at: function (x, A) { var f = clamp((x + w) / (2 * w) * n, 0, n - .001), i = f | 0; return lerp(A[i], A[i + 1], f - i); } };
  }
  /* 內襯靠近擋風玻璃那一段的平均深淺：橫梁跟著它，接起來才是同一塊布 */
  function shadeOf(HI) { var t = 0, n = 0; HI.forEach(function (g) { var A = g.attributes.uv1, N = g.attributes.normal; for (var i = 0; A && i < A.count; i += 7) if (Math.abs(N.getY(i)) > .7) { t += shade(A.getX(i), A.getY(i)); n++; } }); return n ? t / n : 1; }
  /* A 柱飾條：沿著擋風玻璃的邊。左右兩支和橫梁接成一整圈（像真車的玻璃框），沒有斷頭。玻璃罩車的原廠柱子已經有飾板，不用再加 */
  function pillars(ck, K) {
    if (!ck.hd) return; var dx = K.dx, ey = K.ey, ez = K.ez, zf = K.zf + .1 - ez, ze = K.edge[0][2] - ez, S2 = [1, -1].map(function (s) {
      var P = [], n = 9, i; for (i = 0; i <= n; i++) { var k = lerp(zf, ze, i / n); P.push(new V(dx - s * (K.wide(ez + k) - .02), K.pil(ez + k) - ey - .025, -k)); }
      P.unshift(P[0].clone().add(new V(-s * .02, -.05, -.05))); K.stitch(P.slice(1).map(function (v) { return v.clone().add(new V(s * .014, -.008, .008)); })); return P;
    });
    var h = ck.hd, L = [], m = h.x.length - 1; for (var j = Math.round(m * .95); j >= m * .05; j -= m / 16) { var f = Math.round(j); L.push(new V(dx - h.x[f], h.y[f] - .014, h.z[f] + .008)); }
    S2.forEach(function (P, i) { var c = P.pop(), a = P[P.length - 1], b = L[i ? L.length - 1 : 0], t = function (q) { return c.clone().add(q.clone().sub(c).setLength(.022)); }; P.push(t(a), t(b)); }); // 轉角留一個小圓角
    K.put(K.tube(S2[0].concat(L, S2[1].slice().reverse()), .017, 300), 'alc');
  }
  /* 後照鏡的座：有車頂的車掛在橫梁上；玻璃罩車從頭頂後方伸出一支碳纖細臂，前方視野完全打開 */
  function mount(ck, K, mx, my, mz, ms) {
    var hd = ck.hd, a = new V(mx, my + .002 * ms, mz - .016 * ms), P; K.put(K.ball(.013 * ms, .013 * ms, .013 * ms).translate(a.x, a.y, a.z), 'blk');
    if (hd) { var x = mx * .45, z = hd.at(K.dx - x, hd.z) + .014, y; x = mx * z / mz; y = hd.at(K.dx - x, hd.y) - .022; K.put(K.ball(.024, .009, .017).translate(x, y, z), 'blk'); P = [new V(x, y, z), new V(lerp(x, mx, .55), my + .034, lerp(z, mz, .6)), new V(mx, my + .03 * ms, mz - .022 * ms), a]; K.put(K.tube(P, .0062, 18), 'blk'); return; }
    var R = [], n = 14, i, zr = .42, yr = Math.min(ck.gy(0, K.ez - zr) - K.ey, .24) - .02, C = new THREE.CatmullRomCurve3([a, new V(mx, my + .05 * ms, mz + .012), new V(lerp(mx, K.dx, .35), .262, -.26), new V(lerp(mx, K.dx, .8), .27, .05), new V(K.dx, Math.max(.2, yr), zr)]), sec = [[-1, .1], [-.75, -.8], [0, -1], [.75, -.8], [1, .1], [0, .7], [-1, .1]];
    for (i = 0; i <= n; i++) { var c = C.getPoint(i / n), h = lerp(.007, .03, smooth(.1, 1, i / n)), t = lerp(.007, .012, i / n); R.push(sec.map(function (q) { return new V(c.x + q[0] * h, c.y + q[1] * t, c.z); })); } K.loft(R, 'trim');
  }
  /* 防滾籠：主環在椅背後面，前腳順著 A 柱下到地板，車頂兩側縱梁，後面兩支斜撐 */
  function cage(K, roof, kind) {
    var dx = K.dx, ey = K.ey, ez = K.ez, fl = K.fl, r = .019, zm = .4, h = function (x, z) { return Math.min(roof(x, ez - z) - ey - .035, .22); }, hw = K.C.mid ? .42 : .5, t = h(hw, zm), k;
    var P = function (x, y, z) { return new V(dx - x, y, z); };
    put2([P(-.7, fl, zm + .02), P(-.7, -.3, zm), P(-hw - .06, t - .06, zm), P(-hw + .04, t, zm), P(0, h(0, zm), zm), P(hw - .04, t, zm), P(hw + .06, t - .06, zm), P(.7, -.3, zm), P(.7, fl, zm + .02)], 90);
    [1, -1].forEach(function (s) {
      var L = [P(s * .73, fl, -.74), P(s * .735, K.dTop - .05, -.6)]; for (k = .5; k > .12; k -= .1) { var w = K.wide(ez + k); if (w > .3) L.push(P(s * (w - .06), K.pil(ez + k) - ey - .05, -k)); } L.push(P(s * (hw + .02), h(hw, 0) - .01, 0), P(s * (hw + .01), h(hw, .2), .2), P(s * hw, t, zm)); put2(L, 70);
      put2([P(s * .69, -.36, zm), P(s * .72, -.4, 0), P(s * .73, -.44, -.55)], 20); put2([P(s * hw, t - .02, zm), P(s * .5, -.2, zm + .55), P(s * .5, fl + .12, zm + .95)], 24);
    });
    put2([P(.66, -.12, zm), P(0, -.4, zm + .004), P(-.69, fl + .06, zm)], 20); if (!kind) put2([P(-.66, -.12, zm + .002), P(0, -.4, zm + .03), P(.69, fl + .06, zm)], 20);
    function put2(L, n) { K.put(K.tube(L, r, n), K.C.cage === 2 ? 'wht' : 'dark'); }
  }
  /* 賽車服：一整條袖管或褲管，先做成直的，再用兩根骨頭彎。R = [[位置, 半徑]…]，J = 關節在哪裡，
     F = 皺摺 [位置, 角度, 高度, 寬, 角寬, 斜度]，a0 = 主色朝哪個角度（0 = 關節內側）、w0 = 主色往兩邊各到幾弧度、dy = 每圈間隔。背面是深色側片，中間滾一條亮邊 */
  function cloth(R, J, bw, F, a0, w0, dy) {
    var H = R[R.length - 1][0], r0 = R[0][1], A = { position: [], normal: [], color: [], uv: [], skinIndex: [], skinWeight: [] }, I = [], cols = [], i, j, k, e = 1e-3, PI2 = Math.PI * 2;
    function slope(q) { var a = R[Math.max(0, q - 1)], b = R[Math.min(R.length - 1, q + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }
    function core(y) { for (var q = 1; q < R.length - 1 && y > R[q][0]; q++); var a = R[q - 1], b = R[q], h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), u = t * t, v = u * t; return (2 * v - 3 * u + 1) * a[1] + (v - 2 * u + t) * h * slope(q - 1) + (3 * u - 2 * v) * b[1] + (v - u) * h * slope(q); }
    function fold(a, y) { var r = .0011 * Math.sin(3 * a + y * 23) + .0009 * Math.sin(2 * a - y * 41 + 1); for (var q = 0; q < F.length; q++) { var f = F[q], d = a - f[1]; d -= Math.round(d / PI2) * PI2; var u = (y - f[0] - d * f[5]) / f[3], v = d / f[4]; if (u * u < 9 && v * v < 6) r += f[2] * Math.exp(-u * u - v * v); } return r; }
    function rad(a, y) { return core(y) + fold(a, y); }
    [[-w0, w0, 18, 1], [w0, w0 + .07, 1, 2.1], [w0 + .07, PI2 - w0 - .07, 12, .15], [PI2 - w0 - .07, PI2 - w0, 1, 2.1]].forEach(function (g, q) { for (i = 0; i <= g[2]; i++) cols.push([a0 + lerp(g[0], g[1], i / g[2]), g[3], q]); });
    var rows = [], m = Math.round(H / dy), n = cols.length; for (i = 0; i < 6; i++) rows.push([0, i / 6 * Math.PI / 2]); for (i = 0; i <= m; i++) rows.push([H * i / m, 9]); rows.push([H + .001, 9, .82]); // 圓肩、管身、袖口往內收
    rows.forEach(function (q, j) {
      cols.forEach(function (c, i) {
        var a = c[0], s = Math.sin(a), o = Math.cos(a), cap = q[1] < 9, y = Math.min(q[0], H), r = rad(a, y) * (q[2] || 1), nx, ny, nz, f = fold(a, y);
        if (cap) { var t = q[1]; A.position.push(r * Math.sin(t) * s, -r0 * Math.cos(t), r * Math.sin(t) * o); nx = Math.sin(t) * s; ny = -Math.cos(t); nz = Math.sin(t) * o; } else { var ra = (rad(a + e, y) - rad(a - e, y)) / (2 * e), ry = (rad(a, Math.min(H, y + e)) - rad(a, Math.max(0, y - e))) / (Math.min(H, y + e) - Math.max(0, y - e)); A.position.push(r * s, q[0], r * o); nx = r * s - ra * o; ny = -r * ry; nz = r * o + ra * s; }
        var l = Math.hypot(nx, ny, nz) || 1, w = smooth(J - bw, J + bw, y), b = c[1] * (.93 + clamp(f * 42, -.12, .16)); A.normal.push(nx / l, ny / l, nz / l); A.color.push(b, b, b); A.uv.push(a / PI2, y / .26); A.skinIndex.push(0, 1, 0, 0); A.skinWeight.push(1 - w, w, 0, 0);
        if (j && i && cols[i - 1][2] === c[2]) { var p = j * n + i, d = p - n; I.push(d - 1, d, p - 1, d, p, p - 1); }
      });
    });
    var g = new THREE.BufferGeometry(); for (k in A) g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(A[k], 4) : new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : k === 'skinWeight' ? 4 : 3)); g.setIndex(I); return g;
  }
  /* 兩根骨頭的方向：Y 沿著骨頭、Z 朝關節內側；第二根從第一根直接彎過去，布才不會擰成麻花 */
  var D0 = new V(), D1 = new V(), X1 = new V(), Z1 = new V(), BM = new THREE.Matrix4();
  function joint(a, b, c, inn, q0, q1) { D0.copy(b).sub(a).normalize(); D1.copy(c).sub(b).normalize(); Z1.copy(inn).addScaledVector(D0, -inn.dot(D0)).normalize(); X1.crossVectors(D0, Z1); q0.setFromRotationMatrix(BM.makeBasis(X1, D0, Z1)); q1.setFromUnitVectors(D0, D1).multiply(q0); }
  /* 駕駛自己的腿：大腿放在椅面上，膝蓋在方向盤下面，小腿伸進踏板區 */
  function legs(K, sy) {
    var ys = -.545 * sy, J = .45; if (!LEG) LEG = cloth([[0, .084], [.12, .083], [.26, .074], [.38, .064], [J, .063], [.54, .058], [.7, .052], [.95, .044]], J, .07, [[.03, 3.1, .005, .012, 1.5, .012], [.062, 2.7, .0045, .012, 1.3, -.02], [.1, 3.5, .0035, .013, 1.1, .03], [.17, 2.4, .003, .016, .9, .05], [.24, 3.9, .0028, .016, .9, -.05], [.33, 2.6, .0026, .014, .9, .04], [J - .06, 3.4, .0028, .011, 1.2, -.02], [J, 3.14, .004, .05, 1.1, 0], [J + .07, 3, .003, .011, 1.2, .02], [.62, 3.6, .003, .014, 1.1, -.04], [.74, 2.7, .003, .014, 1.1, .04]], Math.PI, 1.3, .014);
    [1, -1].forEach(function (s) {
      var hip = new V(s * .095, ys + .045, .1), kn = new V(s * .145, Math.min(ys + .085, -.455), -.34) /* 底盤低的車是半躺著坐，膝蓋要在盤圈下面 */, an = new V(s * .15, Math.max(K.fl + .1, ys - .28), -.8), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), g = LEG.clone(), P = g.attributes.position, N = g.attributes.normal, W = g.attributes.skinWeight, l0 = kn.distanceTo(hip) / J, l1 = an.distanceTo(kn) / (.95 - J), p = new V(), q = new V(), i;
      joint(hip, kn, an, new V(0, -1, 0), q0, q1);
      for (i = 0; i < P.count; i++) { var w = W.getY(i); p.fromBufferAttribute(P, i); p.y *= p.y > 0 && p.y < J ? l0 : 1; q.fromBufferAttribute(P, i); q.y = (q.y - J) * l1; p.applyQuaternion(q0).add(hip); q.applyQuaternion(q1).add(kn); p.lerp(q, w); P.setXYZ(i, p.x, p.y, p.z); p.fromBufferAttribute(N, i); q.copy(p).applyQuaternion(q1); p.applyQuaternion(q0).lerp(q, w).normalize(); N.setXYZ(i, p.x, p.y, p.z); }
      g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); K.put(g, 'suit');
    });
  }

  /* 手臂：手掌跟著盤圈轉，上臂和前臂用兩節關節連到肩膀；圓盤轉太多時換手，兩隻手不會交叉在盤面上 */
  function arms(ck, K, SP, gt) {
    var put = K.put, ball = K.ball, tube = K.tube, root = K.root, e = UA + FA - .05; K.M.suit.vertexColors = true;
    if (!ARM) ARM = cloth([[0, .072], [.13, .0665], [.25, .058], [UA, .056], [.36, .054], [.44, .0468], [.5, .0392], [e, .0368]], UA, .055, [[UA - .062, .2, .0022, .0075, .95, .01], [UA - .04, -.2, .0034, .0075, .95, -.006], [UA - .02, .15, .0044, .0078, 1, .004], [UA, -.1, .005, .008, 1.05, -.003], [UA + .02, .1, .0044, .0078, 1, .007], [UA + .04, -.25, .0032, .0075, .95, -.01], [UA + .062, .3, .0022, .0075, .9, .008], [UA, Math.PI, .0055, .05, 1.2, 0], [e - .012, .4, .0017, .0065, 3, .002], [e - .03, -.8, .0026, .007, 2.6, -.004], [e - .052, .9, .0022, .0072, 2.4, .006], [e - .08, -.3, .0018, .008, 2, -.007], [.055, .8, .0032, .013, 1.3, .03], [.105, -.9, .0032, .013, 1.3, -.03], [.16, .5, .003, .013, 1.2, .035], [.21, -.4, .0026, .012, 1.1, -.028]], 0, 1.3, .0075);
    ck.arms = [-1, 1].map(function (s) {
      var H = new THREE.Group(), R = gt ? .157 : .16; H.userData.h = [s * R, .012, 0]; H.position.set(s * R, .012, 0); SP.add(H);
      put(ball(.0215, .04, .0165), 'glv', s * .024, -.003, .012, 0, s * .5, s * .06, H); put(ball(.019, .03, .015), 'pad', s * .029, .001, .0165, 0, s * .55, s * .06, H); // 手背
      [-.031, -.0115, .008, .0265].forEach(function (y, j) { put(new THREE.TorusGeometry(.0245, .0094 - Math.abs(j - 1.4) * .0007, 8, 18, 3.9), 'glv', 0, y, 0, Math.PI / 2, 0, s > 0 ? -.35 : Math.PI - 3.55, H); put(ball(.0098, .0098, .0098), 'pad', s * .0245, y, .007, 0, 0, 0, H); });
      put(tube([new V(s * .026, .012, .017), new V(s * .008, .036, .0225), new V(-s * .009, .053, .018)], .0098, 12), 'glv', undefined, 0, 0, 0, 0, 0, H); put(ball(.0098, .0098, .0098), 'glv', -s * .009, .053, .018, 0, 0, 0, H);
      var A = new THREE.Group(), F = new THREE.Group(); root.add(A); A.add(F);
      put(ball(.0275, .03, .026), 'glv', 0, 0, 0, 0, 0, 0, A); put(new THREE.CylinderGeometry(.0275, .034, .06, 20).translate(0, .03, 0), 'glv', 0, 0, 0, 0, 0, 0, A); put(new THREE.TorusGeometry(.0315, .004, 8, 24), 'pad', 0, .05, 0, Math.PI / 2, 0, 0, A);
      // 手套口
      var B0 = new THREE.Bone(), B2 = new THREE.Bone(), SK = new THREE.SkinnedMesh(ARM, K.M.suit); SK.frustumCulled = false; SK.receiveShadow = true; root.add(B0, B2, SK); SK.bind(new THREE.Skeleton([B0, B2], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -UA, 0)]), new THREE.Matrix4());
      if (s > 0) { put(ball(.03, .024, .036), 'glv', 0, -.022, 0, 0, 0, 0, F); [-.021, -.007, .007, .021].forEach(function (x) { put(ball(.0088, .0125, .021), 'glv', x, -.034, -.012, .5, 0, 0, F); put(ball(.0085, .0085, .0085), 'pad', x, -.022, -.026, 0, 0, 0, F); }); } // 握排檔桿時的拳頭
      F.visible = false; return { h: H, a: A, b0: B0, b1: B2, f: F, s: s, g: 0, t: -1, w: 0, from: 0 };
    });
  }
  var ARM = null, LEG = null, UA = .3, FA = .285, W1 = new V(), E1 = new V(), S1 = new V(), B1 = new V(), P1 = new V(), Y1 = new V(0, 1, 0);
  function hands(ck, c, dt) {
    var gt = ck.C.w === 'gt', raw = c.rack * 4.2, a = gt ? 1.4 * Math.tanh(raw / 1.4) : raw; ck.spin.rotation.z = a; // 賽車盤手不離握把：打到底約 75 度
    var sh = c.shiftT > 0 && ck.C.s === 'ana' ? 1 : 0; ck.reach += (sh - ck.reach) * Math.min(1, dt * (sh ? 16 : 7));
    ck.arms.forEach(function (q, i) {
      var o = ck.arms[1 - i], up = (a + q.g) * q.s, lift = 0; // up > 0：這隻手往十二點方向轉過去了多少
      if (q.t < 0 && !gt) { var need = up > 1.15 || up < -1.05, home = Math.abs(a) < .1 && Math.abs(q.g) > .12; if (need && (o.t < 0 || o.t > .55 || Math.abs(up) > 1.6) || home && o.t < 0) { q.t = 0; q.from = q.g; q.w = home && !need ? 0 : (up > 0 ? -.5 : .5) * q.s; } }
      if (q.t >= 0) { q.t += dt / .2; var k = smooth(0, 1, q.t); q.g = lerp(q.from, q.w - a, k); lift = Math.sin(Math.min(q.t, 1) * Math.PI); if (q.t >= 1) q.t = -1; }
      var R = q.h.userData.h, cs = Math.cos(q.g), sn = Math.sin(q.g), H = q.h, m = 1 + lift * .1; H.position.set((R[0] * cs - R[1] * sn) * m, (R[0] * sn + R[1] * cs) * m, lift * .03); H.rotation.z = q.g;
      var far = q.s > 0 && ck.reach > .25; H.visible = !far; q.f.visible = far;
      // 手腕：轉動時手腕比手掌少轉一些，前臂才不會從手背上面穿過去
      var th = (a + q.g) * .5, wx = q.s * .034, wy = -.034; W1.copy(H.position).applyAxisAngle(ZZ, a); W1.x += wx * Math.cos(th) - wy * Math.sin(th); W1.y += wx * Math.sin(th) + wy * Math.cos(th); W1.z += .026; W1.applyEuler(ck.wg.rotation).add(ck.wg.position);
      if (q.s > 0 && ck.reach > .02) { P1.copy(ck.shift.position); P1.y += .2; P1.z += .02; W1.lerp(P1, smooth(0, 1, ck.reach)); }
      S1.set(q.s * .19, -.27, .1); B1.copy(W1).sub(S1); var d = B1.length(), L = UA + FA - .006; B1.divideScalar(d); if (d > L) { S1.addScaledVector(B1, d - L); d = L; } // 手伸得比較遠時，肩膀跟著往前
      var h = (UA * UA - FA * FA + d * d) / (2 * d), e = Math.sqrt(Math.max(0, UA * UA - h * h)); P1.set(q.s * .62, -.78, .08); P1.addScaledVector(B1, -P1.dot(B1)).normalize(); E1.copy(S1).addScaledVector(B1, h).addScaledVector(P1, e);
      q.a.position.copy(W1); q.a.quaternion.setFromUnitVectors(Y1, B1.copy(E1).sub(W1).normalize()); q.b0.position.copy(S1); q.b1.position.copy(E1); joint(S1, E1, W1, B1.copy(P1).negate(), q.b0.quaternion, q.b1.quaternion);
    });
  }
  var ZZ = new V(0, 0, 1);
  /* 自己的四個輪子：坐在車裡本來就看不到，打到底時也不該伸進車室。只留影子 */
  function hid() { return own.m || (own.m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); }
  function own(model, on) {
    var G = hid(); if (!on) { (model.hidW || []).forEach(function (q) { q[0].material = q[1]; q[0].visible = q[2]; }); model.hidW = null; return; } if (model.hidW) return;
    var L = model.hidW = []; model.wheels.forEach(function (w) { w.g.traverse(function (m) { if (!m.isMesh) return; L.push([m, m.material, m.visible]); if (m.castShadow && m.visible) m.material = G; else m.visible = false; }); });
  }
  return { build: build, mount: mount, arms: arms, hands: hands, own: own, hid: hid, outer: outer, fine: fine, trim: trim, clear: clear, side: side, EYE: EYE, line: function (id) { return LINE[id] || 0x43464c; } };
})();
