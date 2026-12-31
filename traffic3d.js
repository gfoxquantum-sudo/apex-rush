/* 公路車流的外觀：車型外殼與材質在 fleet3d.js，這裡負責擺位置、燈光與輪子。放樣車身是 fleet.js 載不到時的備用。 */
function loft(st, ring, cap) { // st = 各剖面參數；ring(s) 回傳一圈 [x, y, color]，z 取自 s.z
  var p = [], c = [], ix = [], n = 0, col = new THREE.Color();
  st.forEach(function (s) { var r = ring(s); n = r.length; r.forEach(function (q) { p.push(q[0], q[1], s.z + (q[3] || 0)); col.set(q[2]); c.push(col.r, col.g, col.b); }); });
  for (var i = 0; i < st.length - 1; i++) for (var j = 0; j < n; j++) { var a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  if (cap !== false) [0, st.length - 1].forEach(function (k) { var o = k * n; for (var j = 1; j < n - 1; j++) k ? ix.push(o, o + j, o + j + 1) : ix.push(o, o + j + 1, o + j); });
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g = g.toNonIndexed(); return crease(g);
}
function crease(g) { // 依角度平滑：相鄰面夾角小於 38 度才共用法線
  var P = g.attributes.position, n = P.count, N = [], M = {}, i, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), out = new Float32Array(n * 3);
  for (i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); var f = b.clone().cross(c); N.push(f, f, f); }
  for (i = 0; i < n; i++) { var k = Math.round(P.getX(i) * 500) + ',' + Math.round(P.getY(i) * 500) + ',' + Math.round(P.getZ(i) * 500); (M[k] || (M[k] = [])).push(i); N[i].k = N[i].k || N[i].clone().normalize(); }
  for (var q in M) M[q].forEach(function (i) { a.set(0, 0, 0); M[q].forEach(function (j) { if (N[i].k.dot(N[j].k) > .79) a.add(N[j]); }); a.normalize(); out[i * 3] = a.x; out[i * 3 + 1] = a.y; out[i * 3 + 2] = a.z; });
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
var LOFT = (function () {
  var W = 0xffffff, K = 0x0b0c0e, GL = 0x0a0f14, D = 0x24272a;
  // 乘用車：下半部車身 [z, 寬, 底, 腰線, 肩部內縮]，上半部座艙 [z, 底寬, 頂寬, 底高, 頂高]
  function carBody(b, cab, o) {
    var body = loft(b.map(function (q) { return { z: q[0], w: q[1], a: q[2], b: q[3], t: q[4] === undefined ? .1 : q[4] }; }), function (s) { var w = s.w, h = s.b - s.a; return [[-w * .9, s.a, K], [-w * .985, s.a + h * .16, K], [-w * .99, s.a + h * .2, W], [-w, s.a + h * .5, W], [-w * .985, s.a + h * .74, W], [-w * .95, s.a + h * .9, W], [-w * .95 + s.t, s.b, W], [-w * .4, s.b + .022, W], [w * .4, s.b + .022, W], [w * .95 - s.t, s.b, W], [w * .95, s.a + h * .9, W], [w * .985, s.a + h * .74, W], [w, s.a + h * .5, W], [w * .99, s.a + h * .2, W], [w * .985, s.a + h * .16, K], [w * .9, s.a, K]].reverse(); });
    var z0 = cab[0][0], z1 = cab[cab.length - 1][0], cs = []; cab.forEach(function (q, i) { var o = function (g, dz) { return { z: q[0] + dz, w: q[1], v: q[2], a: q[3], b: q[4], g: g }; }, n = cab.length; if (i === 0 || i === n - 1) cs.push(o(1, 0)); else if (i === 1) cs.push(o(1, 0), o(0, .03)); else if (i === n - 2) cs.push(o(0, -.03), o(1, 0)); else cs.push(o(0, 0)); }); var glass = loft(cs, function (s) { var g = GL, W = s.g ? GL : 0xffffff; return [[-s.w, s.a, g], [-lerp(s.w, s.v, .5) - .012, lerp(s.a, s.b, .5), g], [-s.v, s.b - .05, g], [-s.v + .06, s.b - .008, W], [-s.v * .5, s.b + .012, W], [s.v * .5, s.b + .012, W], [s.v - .06, s.b - .008, W], [s.v, s.b - .05, g], [lerp(s.w, s.v, .5) + .012, lerp(s.a, s.b, .5), g], [s.w, s.a, g]].reverse(); });
    var ex = [], box = function (w, h, d, x, y, z, c, rx) { ex.push({ g: rbox(w, h, d), c: c, m: mat4(x, y, z, 1, 1, 1, 0, rx || 0) }); };
    // 前後擋上緣與車頂骨架：把玻璃放樣的前後段頂面染成玻璃色
    var f = b[b.length - 1], r = b[0], n = f[1], y1 = f[2], y2 = f[3]; box(n * 1.25, (y2 - y1) * .26, .03, 0, y1 + (y2 - y1) * .3, f[0] + .012, K); box(n * .95, .05, .03, 0, y1 + (y2 - y1) * .72, f[0] + .012, K); box(r[1] * 1.5, .1, .03, 0, r[2] + .1, r[0] - .012, K); box(.36, .1, .02, 0, r[2] + (r[3] - r[2]) * .52, r[0] - .012, 0xe8e8e2);
    [1, -1].forEach(function (s) { [[0, 1], [cab.length - 1, cab.length - 2]].forEach(function (q) { var a = cab[q[0]], b = cab[q[1]], A = new THREE.Vector3(s * a[1], a[3], a[0]), D = new THREE.Vector3(s * b[2], b[4] - .02, b[0]), L = A.distanceTo(D), M4 = new THREE.Matrix4().lookAt(A, D, new THREE.Vector3(s, 0, 0)); M4.setPosition(A.clone().add(D).multiplyScalar(.5)); ex.push({ g: rbox(.05, .075, L), c: W, m: M4 }); }); var m = cab[cab.length - 2], x = lerp(m[1], m[1], .5); box(.2, .12, .1, s * (x + .16), m[3] + .13, m[0] + .1, W); box(.17, .09, .015, s * (x + .16), m[3] + .13, m[0] + .045, 0x9fb0bb); box(.14, .035, .06, s * (x + .04), m[3] + .075, m[0] + .1, K); box(.03, .02, (z1 - z0) * .74, s * (x + .012), m[3] + .004, (z0 + z1) / 2, D); [-.12, .1].forEach(function (k) { box(.035, .028, .15, s * (b[Math.floor(b.length / 2)][1] + .004), (o.belt || .82) - .06, (z0 + z1) / 2 + (z1 - z0) * k * 1.6, D); }); });
    (o.ex || []).forEach(function (e) { ex.push(e); }); return Fleet.join([body, glass, merge(ex)].map(Fleet.tinted));
  }
  var B = function (w, h, d, x, y, z, c) { return { g: rbox(w, h, d), c: c, m: mat4(x, y, z) }; };
  function sedan() { return carBody([[-2.33, .78, .42, .92, .05], [-2.26, .86, .28, 1.0], [-1.5, .92, .2, 1.02], [0, .92, .2, .98], [1.2, .92, .2, .95], [2.0, .88, .22, .82], [2.27, .78, .28, .72], [2.35, .66, .36, .64, .05]], [[-1.75, .66, .62, .98, 1.0], [-1.0, .8, .6, .98, 1.4], [-.2, .82, .62, .97, 1.45], [.45, .8, .6, .96, 1.4], [1.3, .7, .66, .93, .97]], {}); }
  var kinds = {
    sedan: { g: function () { return sedan(); }, wh: [[.8, 1.42], [.8, -1.4]], r: .33, hl: [.6, .62, 2.27], tl: [.62, .8, -2.31], tw: [.34, .11] },
    hatch: { g: function () { return carBody([[-2.0, .76, .4, .98, .05], [-1.94, .83, .26, 1.02], [-1.2, .88, .2, 1.0], [.2, .88, .2, .96], [1.1, .88, .2, .94], [1.75, .82, .24, .82], [2.02, .66, .34, .66, .05]], [[-1.93, .74, .64, 1.0, 1.06], [-1.6, .78, .62, 1.0, 1.44], [-.3, .8, .62, .98, 1.5], [.35, .78, .6, .96, 1.45], [1.25, .68, .64, .93, .96]], {}); }, wh: [[.77, 1.25], [.77, -1.25]], r: .31, hl: [.58, .66, 1.92], tl: [.68, .92, -1.97], tw: [.16, .28] },
    suv: { g: function () { return carBody([[-2.32, .82, .46, 1.12, .05], [-2.25, .9, .34, 1.16], [-1.4, .96, .27, 1.14], [.2, .96, .27, 1.1], [1.3, .96, .27, 1.08], [2.1, .9, .3, .98], [2.35, .76, .42, .82, .05]], [[-2.22, .8, .7, 1.14, 1.2], [-1.85, .84, .68, 1.14, 1.68], [-.4, .86, .7, 1.12, 1.74], [.35, .84, .68, 1.1, 1.68], [1.2, .74, .7, 1.07, 1.1]], { belt: .98, ex: [B(.04, .04, 1.9, .64, 1.76, -.8, D), B(.04, .04, 1.9, -.64, 1.76, -.8, D)] }); }, wh: [[.83, 1.42], [.83, -1.4]], r: .38, hl: [.66, .8, 2.28], tl: [.74, 1.02, -2.3], tw: [.17, .34] },
    van: { g: function () { return carBody([[-2.6, .94, .4, 1.2, .02], [-2.52, .99, .3, 1.22, .02], [0, 1, .28, 1.2, .02], [1.7, .99, .28, 1.16, .05], [2.35, .92, .3, 1.02], [2.6, .78, .42, .84, .05]], [[-2.59, .92, .84, 1.2, 2.06], [-2.3, .95, .86, 1.2, 2.12], [.9, .95, .85, 1.19, 2.15], [1.35, .92, .82, 1.17, 2.06], [2.25, .84, .8, 1.02, 1.06]], { belt: 1.1, ex: [B(.02, .74, 2.5, .925, 1.62, -1.1, W), B(.02, .74, 2.5, -.925, 1.62, -1.1, W)] }); }, wh: [[.86, 1.65], [.86, -1.6]], r: .35, hl: [.7, .78, 2.5], tl: [.86, 1.0, -2.6], tw: [.12, .42] },
  };
  var lamps = function (d) { var L = [], b = function (k, w, h, x, y, z) { [1, -1].forEach(function (s) { L.push({ g: rbox(w, h, .05), k: k, m: mat4(s * x, y, z) }); }); }; b('headlight', .3, .1, d.hl[0], d.hl[1], d.hl[2]); b('brakelight', d.tw[0], d.tw[1], d.tl[0], d.tl[1], d.tl[2]); b('sig', .13, .09, d.tl[0] + (d.tw[0] > .2 ? .1 : 0), d.tl[1] - d.tw[1] / 2 - .07, d.tl[2] - .02); b('sig', .13, .07, d.hl[0] + .12, d.hl[1] - .1, d.hl[2] + .02); return L; };
  // 乘用車的輪拱：黑色內襯貼在車側、外緣一圈與車身同色的輪眉，輪胎外移到與車側齊平
  [['sedan', .915, .2], ['hatch', .875, .2], ['suv', .955, .27], ['van', .995, .28]].forEach(function (a) {
    var d = kinds[a[0]], g0 = d.g, R = d.r * 1.17, th = Math.asin((a[2] - d.r) / R), n = 20; d.wh = d.wh.map(function (w) { return [a[1] - .31 * d.r + .03, w[1]]; });
    d.g = function () { var L = []; d.wh.forEach(function (w) { [1, -1].forEach(function (s) { var p = [], i, t; for (i = 0; i <= n; i++) { t = th + (Math.PI - 2 * th) * i / n; p.push([Math.cos(t) * R, Math.sin(t) * R]); } L.push({ g: prism(p, -.02, .008), c: 0x070809, m: mat4(s * a[1], d.r, w[1], 1, 1, 1, s * Math.PI / 2) }, { g: new THREE.TorusGeometry(R, .024, 6, 22, Math.PI - 2 * th), c: W, m: mat4(s * a[1], d.r, w[1], 1, 1, 1, s * Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(th)) }); }); }); return Fleet.join([g0(), Fleet.tinted(merge(L)), Fleet.fuse(lamps(d))]); };
  });
  return kinds;
})();
/* 一種車的外殼、輪子位置與輪徑。乘用車優先用 fleet.js 的細緻外殼 */
function VSHAPE(k) {
  if (k === 'truck') return { g: Fleet.truck(), cargo: Fleet.crate(1.17, .98, 3.28, -4.04, 1.66, k), wh: [[.985, 3.05], [.985, -2.2]], r: .47, big: 1 };
  if (k === 'semi') return { g: Fleet.semi(), cargo: Fleet.crate(1.23, 1.2, 3.92, -7.84, 3.74, k), wh: [[1.07, 6.6], [1.07, 3.4], [1.07, -4.9], [1.07, -6.1]], r: .51, big: 1 };
  if (k === 'bus') return { g: Fleet.bus(), wh: [[1.122, 3.7], [1.122, -3.2]], r: .48, big: 1 };
  var f = k === 'taxi' ? 'sedan' : k, g = Fleet.shell(f), d = g ? FLEET.m[f] : LOFT[f === 'mini' ? 'hatch' : f], r = g ? { sedan: .36, hatch: .35, mini: .345, suv: .39, van: .365 }[f] : d.r, x = g ? d.d[1] - .315 * r - .02 : 0; if (!g) g = d.g();
  return { g: k === 'taxi' ? Fleet.join([g, Fleet.sign()]) : g, wh: x ? [[x, d.z[0]], [x, d.z[1]]] : d.wh, r: r };
}
var VPAINT = [0xeeeeec, 0xeeeeec, 0xd2d5d7, 0x9fa4a8, 0x5c6166, 0x17191c, 0x17191c, 0x232b3a, 0x8f1c18, 0x1e3f73, 0x3f5145, 0xb8a78a];
function TrafficView(W, F) {
  var self = this, S = W.scene, nw = [0, 0], col = new THREE.Color(), by = {}, cm = null; this.W = W; this.F = F; this.G = new THREE.Group(); S.add(this.G); this.K = []; this.t = 0;
  F.L.forEach(function (v) { var k = v.kind === 'hatch' && v.col * 7 % 1 < .5 ? 'mini' : v.kind; (by[k] || (by[k] = [])).push(v); });
  var mat = this.mat = Fleet.mat(), inst = function (g, m, n, sh) { var q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = q.receiveShadow = !!sh; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); self.G.add(q); return q; };
  for (var k in by) {
    var L = by[k], n = L.length, d = VSHAPE(k), big = VEH[L[0].kind].big, e = { L: L, r: d.r, wh: d.wh, h: VEH[L[0].kind].tall * .36, big: d.big ? 1 : 0, body: inst(d.g, mat, n, true), lit: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), rgb: [] }; this.K.push(e); nw[e.big] += n * d.wh.length * 2; e.lit.setUsage(THREE.DynamicDrawUsage); d.g.setAttribute('aL', e.lit);
    L.forEach(function (v, i) { col.set(k === 'taxi' ? 0xf2b705 : k === 'bus' ? [0xeeeeec, 0xeeeeec, 0x2f6d8f, 0x3f7d5a][Math.floor(v.col * 4)] : big ? [0xeeeeec, 0xeeeeec, 0xcfd8dc, 0x2f5f9c, 0xa8332c, 0x2f6b4a][Math.floor(v.col * 6)] : k === 'van' ? [0xeeeeec, 0xeeeeec, 0xc9ccce, 0x4b5966][Math.floor(v.col * 4)] : VPAINT[Math.floor(v.col * VPAINT.length)]); e.body.setColorAt(i, col); e.rgb.push([col.r, col.g, col.b]); });
    if (d.cargo) { e.cargo = inst(d.cargo, cm || (cm = Fleet.mat(Fleet.atlas(matchMedia('(pointer:coarse)').matches))), n, true); d.cargo.setAttribute('aL', e.lit); e.co = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); d.cargo.setAttribute('aV', e.co); }
  }
  this.wh = nw.map(function (n, i) { return n ? inst(Fleet.wheel(i), mat, n, true) : null; }); this.wh.forEach(function (m, i) { if (m) m.geometry.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(nw[i] * 4), 4)); });
  var rad = function (a) { return canvasTex(64, 64, function (g) { var q = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.forEach(function (s) { q.addColorStop(s[0], s[1]); }); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); };
  this.blob = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rad([[0, 'rgba(0,0,0,.75)'], [.6, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), F.L.length);
  this.beam = inst(new THREE.PlaneGeometry(5, 15).rotateX(-Math.PI / 2).translate(0, 0, 8.5), new THREE.MeshBasicMaterial({ map: rad([[0, 'rgba(255,240,210,1)'], [.5, 'rgba(255,232,190,.35)'], [1, 'rgba(255,220,170,0)']]), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), F.L.length);
}
(function () {
  var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), W = new THREE.Matrix4(), L = new THREE.Matrix4(), C = new THREE.Color(), N = new THREE.Vector3(), I = new THREE.Vector3(), fl = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  var UP = new THREE.Vector3(), FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), FAR = 480 * 480;
  TrafficView.prototype.update = function (dt, cam) {
    this.t += dt; var T = this.F.T, self = this, dark = this.W.dark, bl = this.t % .72 < .38, nb = 0, nw = [0, 0], cp = cam && cam.position; this.beam.visible = dark;
    this.K.forEach(function (e) {
      var j = 0, wn = e.wh.length, h = e.h; e.L.forEach(function (v, i) {
        v.roll = (v.roll || 0) + (v.loose ? v.speed() : v.sp || 0) * dt / e.r; if (v.s === undefined || cp && (v.p[0] - cp.x) * (v.p[0] - cp.x) + (v.p[2] - cp.z) * (v.p[2] - cp.z) > FAR) return; // 太遠的只剩幾個像素，不畫
        var a = Math.floor(v.s / T.ds) % T.n, b = (a + 1) % T.n, f = v.face || 1; E.set(-Math.atan2(T.y[b] - T.y[a], T.ds) * f - clamp((v.acc || 0) * .004, -.03, .02), v.hd, -T.bank[a] * f); Q.setFromEuler(E); UP.set(0, 1, 0).applyQuaternion(Q); P.set(v.p[0], v.p[1], v.p[2]).addScaledVector(UP, -h); M.compose(P, Q, O);
        e.body.setMatrixAt(j, M); e.body.instanceColor.setXYZ(j, e.rgb[i][0], e.rgb[i][1], e.rgb[i][2]); e.lit.setXYZW(j, dark ? 9 : .85, v.brakeOn ? Car3D.flat ? 1 : 3.4 : dark ? Car3D.flat ? .4 : 1.4 : .32, bl && (v.loose || v.sig === 1) ? 1 : 0, (bl && (v.loose || v.sig === -1) ? 1 : 0) + 2 * Math.floor(v.col * 997)); if (e.cargo) { e.cargo.setMatrixAt(j, M); e.co.setX(j, Math.floor(v.col * 97) % 4); } j++;
        var W2 = self.wh[e.big]; for (var q = 0; q < wn; q++) for (var s = 0; s < 2; s++) { fl.setFromAxisAngle(X, v.roll); if (s) fl.multiply(FLIP); L.compose(N.set((s ? -1 : 1) * e.wh[q][0], e.r, e.wh[q][1]), fl, I.set(e.r, e.r, e.r)); W2.setMatrixAt(nw[e.big]++, W.multiplyMatrices(M, L)); }
        P.addScaledVector(UP, .025); self.blob.setMatrixAt(nb, W.compose(P, Q, I.set(v.wide * 2.7, 1, v.len * 2.35))); self.beam.setMatrixAt(nb++, L.makeTranslation(0, 0, v.len).premultiply(W.compose(P, Q, O)));
      });
      e.body.count = j; e.body.visible = j > 0; e.body.instanceMatrix.needsUpdate = e.body.instanceColor.needsUpdate = e.lit.needsUpdate = true; if (e.cargo) { e.cargo.count = j; e.cargo.visible = j > 0; e.cargo.instanceMatrix.needsUpdate = e.co.needsUpdate = true; }
    });
    this.wh.forEach(function (m, i) { if (m) { m.count = nw[i]; m.visible = nw[i] > 0; m.instanceMatrix.needsUpdate = true; } }); [this.blob, this.beam].forEach(function (m) { m.count = nb; m.instanceMatrix.needsUpdate = true; });
  };
  TrafficView.prototype.dispose = function () { this.W.scene.remove(this.G); this.G.children.forEach(function (m) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); m.dispose(); }); };
})();
