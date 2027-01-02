/* 樹木、灌木、草叢、岩石：枝葉是真實葉片的照片，樹冠由好幾團組成，樹幹包真實樹皮，岩石貼真實岩壁。
   照片沒載到時改用程式畫的葉子，形狀不變。 */
var Trees = (function () {
  var V = THREE.Vector3, GA = 2.39996;
  /* 程式畫的葉子（備用） */
  function drawn(kind) { return canvasTex(256, 256, function (g, w) {
    g.clearRect(0, 0, w, w); var i, a, r, x, y;
    if (kind === 'palm') { for (i = 0; i < 64; i++) { x = 6 + i * 3.8; var l = 95 * Math.sin(Math.PI * Math.pow(i / 64, .6)) + 8; [1, -1].forEach(function (s) { g.strokeStyle = 'hsl(' + (78 + rnd() * 16) + ',42%,' + (24 + rnd() * 20) + '%)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 22 + rnd() * 10, 128 + s * l); g.stroke(); }); } g.strokeStyle = '#6a6a35'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 128); g.lineTo(250, 128); g.stroke(); return; }
    if (kind === 'pine') { for (i = 0; i < 900; i++) { y = rnd() * 246; x = 128 + (rnd() - .5) * (30 + y * .75); g.strokeStyle = 'hsl(' + (100 + rnd() * 30) + ',30%,' + (13 + rnd() * 20) + '%)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 128) * .16 + (rnd() - .5) * 8, y + 13 + rnd() * 10); g.stroke(); } g.strokeStyle = '#3c3022'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 210); g.stroke(); return; }
    g.strokeStyle = '#4a3c2a'; for (i = 0; i < 9; i++) { a = rnd() * 6.28; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95); g.stroke(); }
    for (i = 0; i < 420; i++) { a = rnd() * 6.283; r = Math.pow(rnd(), .6) * 112 * (.78 + .22 * Math.sin(a * 5)); x = 128 + Math.cos(a) * r; y = 128 + Math.sin(a) * r; g.fillStyle = kind === 'cherry' ? 'hsl(' + (338 + rnd() * 14) + ',' + (45 + rnd() * 35) + '%,' + (66 + rnd() * 26) + '%)' : kind === 'bush' ? 'hsl(' + (48 + rnd() * 26) + ',' + (22 + rnd() * 16) + '%,' + (24 + rnd() * 24) + '%)' : 'hsl(' + (72 + rnd() * 34) + ',' + (32 + rnd() * 18) + '%,' + (17 + rnd() * 27) + '%)'; g.beginPath(); g.ellipse(x, y, 9, 4.6, rnd() * 6.28, 0, 7); g.fill(); }
  }, false); }
  function tex(kind) { return Photo.leaf('fl_' + kind) || drawn(kind); }

  /* 收集三角形：位置、朝外的法線、貼圖座標、越靠裡面越暗的頂點色 */
  function Bag() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  Bag.prototype.v = function (P, O, u, w, k) { this.p.push(P.x, P.y, P.z); var x = P.x - O.x, y = P.y - O.y, z = P.z - O.z, l = Math.hypot(x, y, z) || 1; this.n.push(x / l, y / l + .25, z / l); this.u.push(u, w); this.c.push(k, k, k); };
  // 一片葉簇：位置 P、正面朝 D、半徑 s、轉角 r；中間鼓起來，才不會看出是一張平的紙
  Bag.prototype.card = function (P, D, s, r, O, ao) {
    var b = this.p.length / 3, a = new V(0, 1, 0), x, y, q = new V(), self = this; if (Math.abs(D.y) > .95) a.set(1, 0, 0); x = new V().crossVectors(a, D).normalize(); y = new V().crossVectors(D, x); var c = Math.cos(r) * s, d = Math.sin(r) * s;
    [[-1, 1, 0, 1], [1, 1, 1, 1], [1, -1, 1, 0], [-1, -1, 0, 0]].forEach(function (e) { q.copy(P).addScaledVector(x, e[0] * c - e[1] * d).addScaledVector(y, e[0] * d + e[1] * c).addScaledVector(D, -.2 * s); self.v(q, O, e[2], e[3], ao(q)); }); q.copy(P).addScaledVector(D, .3 * s); this.v(q, O, .5, .5, ao(q)); for (var k = 0; k < 4; k++) this.i.push(b + k, b + 4, b + (k + 1) % 4);
  };
  // 一根枝條：沿 +z 長 L、半寬 w，兩側往下折 fold，越往外越垂 droop；ax 為貼圖沿枝條的方向
  Bag.prototype.bough = function (M, L, w, sg, fold, droop, tilt, O, ao, ax) {
    var b = this.p.length / 3, j, e, y = 0, z = 0, q = new V(); for (j = 0; j <= sg; j++) { var t = j / sg, th = tilt + droop * t; if (j) { y -= Math.sin(th) * L / sg; z += Math.cos(th) * L / sg; } for (e = -1; e < 2; e++) { q.set(e * w, y - Math.abs(e) * w * fold, z).applyMatrix4(M); this.v(q, O, ax ? t : (e + 1) / 2, ax ? (e + 1) / 2 : 1 - t, ao(q)); } }
    for (j = 0; j < sg; j++) for (e = 0; e < 2; e++) { var k = b + j * 3 + e; this.i.push(k, k + 1, k + 4, k, k + 4, k + 3); }
  };
  Bag.prototype.geo = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; };

  /* 樹幹：合併時保留貼圖座標，樹皮沿高度等比例鋪；sh = [從這個高度開始變暗, 到這個高度最暗, 剩多亮]，伸進樹冠的枝幹才不會白白一根 */
  function wood(L, sh) { var p = [], n = [], u = [], c = [], f; L.forEach(function (e) { var g = e.g.index ? e.g.toNonIndexed() : e.g, P = g.attributes.position, U = g.attributes.uv, v = [], i; for (i = 0; i < P.count; i++) v.push(U.getX(i) * (e.ru || 1), P.getY(i) * .62); if (e.m) g.applyMatrix4(e.m); var N = g.attributes.normal; for (i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.push(v[i * 2], v[i * 2 + 1]); f = sh ? 1 - (1 - sh[2]) * clamp((P.getY(i) - sh[0]) / (sh[1] - sh[0]), 0, 1) : 1; c.push(f, f, f); } });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
  // 從 a 到 b 逐漸變細的枝幹
  function limb(a, b, r0, r1, sg) { var A = new V(a[0], a[1], a[2]), D = new V(b[0], b[1], b[2]).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r1, r0, l, sg || 6, 1, true).translate(0, l / 2, 0), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), D.normalize()); return { g: g, m: new THREE.Matrix4().compose(A, q, new V(1, 1, 1)) }; }
  function unit() { var a = rnd() * 6.2832, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y); return new V(Math.cos(a) * r, y, Math.sin(a) * r); }

  function crown(kind) { // 闊葉樹與櫻花：九團枝葉，中間留出縫隙
    var ch = kind === 'cherry', B = new Bag(), C = new V(0, ch ? 4.55 : 4.9, 0), W = ch ? 3.1 : 2.7, H = ch ? 2.2 : 2.6, L = [[0, ch ? 5.7 : 6.45, 0, 1.4, 9]], T = [], i, a, r;
    for (i = 0; i < 5; i++) { a = i * 1.2566 + .3; r = (ch ? 1.95 : 1.6) + (i % 2) * .15; L.push([Math.cos(a) * r, (ch ? 4.75 : 5.3) + (i % 2) * .45, Math.sin(a) * r, 1.4 - (i % 3) * .1, 9]); }
    for (i = 0; i < 4; i++) { a = i * 1.5708 + 1; r = ch ? 2.2 : 1.65; L.push([Math.cos(a) * r, (ch ? 3.75 : 3.95) + (i % 2) * .3, Math.sin(a) * r, 1.05, 6]); }
    var ao = function (q) { var x = (q.x - C.x) / W, y = (q.y - C.y) / H, z = (q.z - C.z) / W; return clamp(.3 + .52 * Math.sqrt(x * x + y * y + z * z) + .2 * y, .34, 1.08); };
    L.forEach(function (l, k) { var c = new V(l[0], l[1], l[2]), out = c.clone().sub(C).normalize(), O = C.clone().lerp(c, .55), n = 0, j = 0; while (n < l[4] && j++ < 60) { var y = 1 - (j * .37 % 1) * 2, R = Math.sqrt(1 - y * y), d = new V(Math.cos(j * GA) * R, y, Math.sin(j * GA) * R); if (k && d.dot(out) < -.25) continue; n++; var P = c.clone().addScaledVector(d, l[3] * (.5 + rnd() * .38)), D = d.clone().multiplyScalar(.75).addScaledVector(unit(), .8).normalize(); B.card(P, D, l[3] * (.82 + rnd() * .3), rnd() * 6.28, O, ao); } });
    T.push({ g: lathe([[.66, -.5], [.46, -.12], [.32, .25], [.25, .9], [.225, 1.8], [.2, 2.7], [.13, 3.7], [.05, 5]], 10) }); L.forEach(function (l, k) { if (!k) return; var h = 2 + (k % 5) * .28; T.push(limb([0, h, 0], [l[0] * .92, l[1] - .1, l[2] * .92], .1, .03)); }); for (i = 0; i < 4; i++) { a = i * 1.6 + .3; T.push(limb([Math.cos(a) * .18, .38, Math.sin(a) * .18], [Math.cos(a) * .9, -.3, Math.sin(a) * .9], .1, .07, 5)); }
    return [B.geo(), wood(T, [2.3, 3.9, .34])];
  }
  function pine() { // 針葉樹：一層一層的枝條，下層下垂、上層上揚
    var B = new Bag(), N = 84, i, k, M = new THREE.Matrix4(), O = new V(); var ao = function (q) { var R = 2.5 * (1 - (q.y - .6) / 9.4) + .3; return clamp(.3 + .74 * Math.hypot(q.x, q.z) / R, .3, 1.08); };
    for (k = 0; k < N; k++) { var t = Math.pow(k / (N - 1), 1.12), h = 1.25 + t * 8.2, l = (2.55 * Math.pow(1 - t, .82) + .5) * (.8 + rnd() * .34); M.makeRotationY(k * GA + (rnd() - .5) * .3).setPosition(0, h, 0); O.set(0, h - 1.5, 0); B.bough(M, l, l * (.42 + .16 * t), 2, .85, .35 - t * .2, .5 - t * .95, O, ao, 0); }
    for (i = 0; i < 2; i++) B.bough(M.makeRotationY(i * 1.57).setPosition(0, 9, 0), 1.25, .36, 1, .1, 0, -1.5, O.set(0, 8, 0), function () { return 1; }, 0);
    return [B.geo(), wood([{ g: lathe([[.44, -.4], [.3, .05], [.22, .5], [.17, 3], [.1, 6.5], [.02, 9.6]], 8) }], [.5, 1.7, .5])];
  }
  function palm() { // 棕櫚：葉子彎成弧形，中間對折
    var B = new Bag(), M = new THREE.Matrix4(), i, O = new V(0, 5.4, 0), pt = [[.4, -.4], [.31, 0]], ao = function (q) { return clamp(.5 + .2 * Math.hypot(q.x, q.z), .5, 1.05); };
    for (i = 0; i < 24; i++) { var r = i % 3, l = 3.1 + rnd() * .5; M.makeRotationY(i * GA).multiply(new THREE.Matrix4().makeRotationZ((rnd() - .5) * .5)).setPosition(0, 7.25, 0); B.bough(M, l, .78, 4, .5, 1.25 + r * .2, -.75 + r * .52, O, ao, 1); }
    for (i = 0; i < 13; i++) pt.push([.24 - i * .008, .3 + i * .53], [.195 - i * .007, .34 + i * .53]); pt.push([.25, 7.05], [.2, 7.35], [0, 7.45]); return [B.geo(), wood([{ g: lathe(pt, 9) }], [6.2, 7.2, .5])];
  }
  function bush() { var B = new Bag(), i, O = new V(0, -.3, 0), ao = function (q) { return clamp(.42 + .5 * Math.hypot(q.x, q.y - .1, q.z), .42, 1.08); }; for (i = 0; i < 20; i++) { var a = i * GA, r = Math.sqrt(i / 20), P = new V(Math.cos(a) * r * .72, .3 + (1 - r) * .42, Math.sin(a) * r * .72), D = P.clone().addScaledVector(unit(), .7).normalize(); B.card(P, D, .46 + rnd() * .1, rnd() * 6.28, O, ao); } return [B.geo(), wood([{ g: new THREE.CylinderGeometry(.03, .05, .3, 5) }])]; }
  function cactus() { /* 仙人掌：有縱向的稜、手臂是彎上去的、稜線顏色比較淺 */
    var rib = function (P, r, nr, seg) { var cu = new THREE.CatmullRomCurve3(P.map(function (p) { return new V(p[0], p[1], p[2]); })), rs = nr * 4, g = new THREE.TubeGeometry(cu, seg, 1, rs), p = g.attributes.position, nn = g.attributes.normal, c = new Float32Array(p.count * 3), q = new V(); for (var j = 0; j <= seg; j++) { cu.getPointAt(j / seg, q); var e = (1 - j / seg) * cu.getLength() / r, tp = e < 1 ? Math.sqrt(Math.max(.0001, 1 - (1 - e) * (1 - e))) : 1; for (var k = 0; k <= rs; k++) { var o = j * (rs + 1) + k, w = Math.cos(k / rs * 6.2832 * nr), R = r * tp * (1 + .13 * w); p.setXYZ(o, q.x + nn.getX(o) * R, q.y + nn.getY(o) * R, q.z + nn.getZ(o) * R); var l = .66 + .34 * (w * .5 + .5); c[o * 3] = l * (w > .9 ? 1.25 : 1); c[o * 3 + 1] = l; c[o * 3 + 2] = l * .85; } } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return { g: g, k: 1 }; };
    return [merge([rib([[0, -.3, 0], [.02, 1.4, 0], [-.02, 2.8, .02], [0, 4.25, 0]], .27, 9, 20), rib([[.1, 1.8, 0], [.55, 1.82, 0], [.82, 2.05, 0], [.88, 2.6, 0], [.86, 3.4, 0]], .165, 7, 18), rib([[-.1, 1.4, 0], [-.48, 1.4, .03], [-.72, 1.6, .05], [-.76, 2.1, .05], [-.74, 2.8, .05]], .15, 7, 18)]), wood([{ g: new THREE.CylinderGeometry(.27, .3, .3, 9) }]), new THREE.MeshStandardMaterial({ color: 0x5c7a42, vertexColors: true, roughness: .85 })]; }
  function dead() { var br = [], i; for (i = 0; i < 11; i++) { var a = i * 2.4, bl = 1.7 - i * .1, by = 1.6 + i * .36; br.push({ g: new THREE.CylinderGeometry(.015, .06, bl, 5).translate(0, bl / 2, 0), m: mat4(0, by, 0, 1, 1, 1, a, .85 - i * .03) }); } return [merge(br), wood([{ g: new THREE.CylinderGeometry(.04, .2, 5.6, 7).translate(0, 2.6, 0) }]), new THREE.MeshStandardMaterial({ color: 0x1d1917, vertexColors: true, roughness: 1 })]; }

  /* 草叢：五片往外倒的真實草照片（左右半張是兩種草），高矮寬窄都不同，底部暗、葉尖亮。
     以前是三片等高的直立片交叉，從車後的鏡頭往下看就是一個個「米」字，像蓋章蓋出來的圖案 */
  function tuft() {
    var p = [], u = [], ix = [], n = [], c = [], S = [[.2, .33, .4, 0, 0, .17], [1.38, .27, .31, .07, -.05, .22], [2.55, .31, .45, -.06, .05, .14], [3.6, .24, .28, .04, .08, .24], [5.02, .29, .36, -.08, -.04, .19]], i; /* 角度、半寬、高、中心偏移 x、z、上緣往外倒多少 */
    for (i = 0; i < S.length; i++) (function (s, b, half, f) {
      var cx = Math.cos(s[0]), sz = Math.sin(s[0]), nx = -sz, nz = cx;
      [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (q) { var w = s[1] * (1 + q[1] * .18), L = q[1] ? s[5] : -.06, k = q[1] ? 1.05 : .6; p.push(s[3] + q[0] * cx * w + nx * L, q[1] * s[2] - .02, s[4] + q[0] * sz * w + nz * L); u.push(half + ((f ? -q[0] : q[0]) + 1) * .245 + .005, q[1] * .985); n.push(0, 1, 0); c.push(k, k, k); });
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    })(S[i], i * 4, i % 2 ? .5 : 0, i > 2);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
  }

  /* 岩面：法線只在夾角小的面之間平滑，稜線保持銳利；貼圖座標依每個面的朝向投影，照片不會拉長。k＝每公尺重複幾次 */
  function wrap(g, k) {
    if (g.index) g = g.toNonIndexed(); var P = g.attributes.position, N = P.count, F = [], K = {}, n = new Float32Array(N * 3), u = new Float32Array(N * 2), a = new V(), b = new V(), c = new V(), H = [], i, j;
    for (i = 0; i < N; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); F.push(new V().crossVectors(b, c)); }
    for (i = 0; i < N; i++) { H[i] = Math.round(P.getX(i) * 200) + '_' + Math.round(P.getY(i) * 200) + '_' + Math.round(P.getZ(i) * 200); (K[H[i]] = K[H[i]] || []).push(i / 3 | 0); }
    for (i = 0; i < N; i++) { var f = F[i / 3 | 0], l = f.length() || 1, S = K[H[i]], x = Math.abs(f.x), y = Math.abs(f.y), z = Math.abs(f.z); a.set(0, 0, 0); for (j = 0; j < S.length; j++) if (F[S[j]].dot(f) > .8 * l * F[S[j]].length()) a.add(F[S[j]]); a.normalize(); n[i * 3] = a.x; n[i * 3 + 1] = a.y; n[i * 3 + 2] = a.z; u[i * 2] = (x > y && x > z ? P.getZ(i) : P.getX(i)) * k; u[i * 2 + 1] = (y >= x && y >= z ? P.getZ(i) : P.getY(i)) * k; }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
  }
  /* 石頭：半徑 1 的球被十幾個平面削出稜角，再加一點起伏；det 越大面越多，sq＝壓扁 */
  function rock(seed, det, cuts, sq) {
    var g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, L = [], v = new V(), i, j, h = function (n) { return hash2(seed * 17 + n, n * 3 + 1); };
    for (i = 0; i < cuts; i++) { var a = i * GA + h(i) * 1.6, y = clamp(1 - 2 * (i + .5) / cuts + (h(i + 40) - .5) * .4, -1, 1), r = Math.sqrt(1 - y * y); L.push([new V(Math.cos(a) * r, y, Math.sin(a) * r), .7 + .24 * h(i + 80)]); }
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); var t = 1.05, c; for (j = 0; j < cuts; j++) { c = v.dot(L[j][0]); if (c > .05) t = Math.min(t, L[j][1] / c); } t *= 1 + .05 * noise2(v.x * 3.1 + seed * 5, v.z * 3.1 + v.y * 4.7) + .02 * noise2(v.x * 9 + 7, v.z * 9 + v.y * 11 + seed); P.setXYZ(i, v.x * t, v.y * t * (sq || 1), v.z * t); }
    return wrap(g, .55);
  }
  // 熔岩裂縫：發光的分岔細線，外圈一層暗紅的光暈；可以無縫重複
  function veins() { return canvasTex(512, 512, function (g, w) {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.lineCap = g.lineJoin = 'round'; var L = [], i, k; for (i = 0; i < 9; i++) { var x = rnd() * w, y = rnd() * w, a = rnd() * 6.28, P = [[x, y]]; for (k = 0; k < 11; k++) { a += (rnd() - .5) * 1.7; x += Math.cos(a) * 30; y += Math.sin(a) * 30; P.push([x, y]); if (rnd() < .28) L.push([[x, y], [x + Math.cos(a + 1.1) * 34, y + Math.sin(a + 1.1) * 34], [x + Math.cos(a + .7) * 66, y + Math.sin(a + .7) * 66]]); } L.push(P); }
    [['rgba(120,14,0,.35)', 26], ['rgba(230,60,4,.55)', 11], ['#ffb347', 4]].forEach(function (q) { g.strokeStyle = q[0]; L.forEach(function (P, n) { g.lineWidth = q[1] * (.6 + .4 * (n % 3)); [-w, 0, w].forEach(function (dx) { [-w, 0, w].forEach(function (dy) { g.beginPath(); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy); }); g.stroke(); }); }); }); });
  }, true); }
  // 岩石材質：t 是岩石照片（平均亮度固定），沒載到就用素面
  function stone(t, c, q) { var m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .95 }, q || {})); if (t) { m.map = t; m.color.multiplyScalar(2.7); m.bumpMap = t; m.bumpScale = 1.6; } return m; }

  return {
    tex: tex, tuft: tuft,
    make: function (kind) { return kind === 'cactus' ? cactus() : kind === 'dead' ? dead() : kind === 'bush' ? bush() : kind === 'pine' ? pine() : kind === 'palm' ? palm() : crown(kind); },
    /* 樹皮材質；照片沒載到就用單色 */
    wrap: wrap, rock: rock, stone: stone, veins: veins,
    bark: function (kind, plain) { var k = { pine: 'bkP', palm: 'bkM', cherry: 'bkS' }[kind] || 'bkB', t = Photo.flat(k), M = plain ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, m = new M(t ? { map: t, color: kind === 'dead' ? 0x5a514b : 0xffffff, vertexColors: true } : { color: 0x4b3d30, vertexColors: true }); if (!plain) m.roughness = 1; return m; },
    /* 風：樹冠越高擺得越多，草只擺葉尖 */
    sway: function (sh, time, grass) { sh.uniforms.uWt = time; sh.vertexShader = 'uniform float uWt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float wp=uWt*' + (grass ? '2.3' : '1.25') + '+instanceMatrix[3].x*.23+instanceMatrix[3].z*.19,wk=' + (grass ? 'uv.y*.045' : 'position.y*position.y*.0011') + ';transformed.x+=(sin(wp)+.45*sin(wp*2.63+position.x*1.7))*wk;transformed.z+=(cos(wp*.81)+.45*sin(wp*2.1+position.z*1.9))*wk;}\n#endif'); }
  };
})();
