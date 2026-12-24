/* 3D 共用小工具 */
var rnd = (function () { var s = 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
function canvasTex(w, h, draw, rep, srgb) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function speckle(g, w, h, n, f) { for (var i = 0; i < n; i++) { g.fillStyle = f(); var s = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, s, s); } }
function geo(pos, idx, uv, col) {
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (idx) g.setIndex(idx); g.computeVertexNormals(); return g;
}
function merge(list) { // [{g, c(color), m(matrix)}] → 單一幾何
  var p = [], n = [], c = [];
  list.forEach(function (e) {
    var g = e.g.index ? e.g.toNonIndexed() : e.g.clone(); if (e.m) g.applyMatrix4(e.m); var a = g.attributes, col = new THREE.Color(e.c || 0xffffff), K = e.k && a.color; // k：保留原本的頂點色，再乘上 c
    for (var i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); var k = e.v ? 1 - e.v * rnd() : 1; if (K) { var kr = K.getX(i), kg = K.getY(i), kb = K.getZ(i), W = Math.min(kr, kg, kb) > .98; c.push(W ? col.r : kr, W ? col.g : kg, W ? col.b : kb); } else c.push(col.r * k, col.g * k, col.b * k); }
  });
  var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o;
}
function mat4(x, y, z, sx, sy, sz, ry, rx, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); }


/* 打亂順序：之後只要調低 count，就會均勻變稀疏（低畫質用） */
function shuffled(L) { for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
/* 把散佈全場的實例依位置切成小塊，看不到的塊（包含陰影那一趟）就不必畫 */
function chunkInst(par, im, cell, list) { // 沿較長的軸對半切，直到一塊夠小或只剩十幾個；稀疏的地方不會切成一棵一塊
  var m = new THREE.Matrix4(), c = new THREE.Color(), all = [], P = [], i; for (i = 0; i < im.count; i++) { im.getMatrixAt(i, m); P.push([m.elements[12], m.elements[14]]); all.push(i); }
  (function cut(L) {
    var lo = [1e9, 1e9], hi = [-1e9, -1e9]; L.forEach(function (s) { for (var a = 0; a < 2; a++) { lo[a] = Math.min(lo[a], P[s][a]); hi[a] = Math.max(hi[a], P[s][a]); } }); var ax = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1;
    if (L.length > 18 && hi[ax] - lo[ax] > cell) { L.sort(function (a, b) { return P[a][ax] - P[b][ax]; }); var h = L.length >> 1; cut(L.slice(0, h)); cut(L.slice(h)); return; } if (!L.length) return; if (im.userData.thin) shuffled(L);
    var q = new THREE.InstancedMesh(im.geometry, im.material, L.length); q.userData.thin = im.userData.thin; L.forEach(function (s, j) { im.getMatrixAt(s, m); q.setMatrixAt(j, m); if (im.instanceColor) { im.getColorAt(s, c); q.setColorAt(j, c); } }); q.castShadow = im.castShadow; q.receiveShadow = im.receiveShadow; q.computeBoundingSphere(); par.add(q); if (list) list.push(q);
  })(all);
}

/* 大型地形／路面切塊：共用同一組頂點，只把三角形依位置分組，看不到的塊就不送去畫。原物件保留當第一塊的父層，外部開關照常有效 */
function splitMesh(x, max) {
  var g = x.geometry, ix = g.index && g.index.array, P = g.attributes.position; if (!ix || ix.length / 3 < max * 1.5) return; var N = ix.length / 3, all = new Uint32Array(N), i, out = []; for (i = 0; i < N; i++) all[i] = i;
  (function cut(L) {
    if (L.length <= max) { out.push(L); return; } var lo = [1e9, 1e9], hi = [-1e9, -1e9], i, v; for (i = 0; i < L.length; i++) { v = ix[L[i] * 3]; var a = P.getX(v), b = P.getZ(v); lo[0] = Math.min(lo[0], a); hi[0] = Math.max(hi[0], a); lo[1] = Math.min(lo[1], b); hi[1] = Math.max(hi[1], b); }
    var ax = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1, K = new Float32Array(L.length); for (i = 0; i < L.length; i++) { v = ix[L[i] * 3]; K[i] = ax ? P.getZ(v) : P.getX(v); } var md = K.slice().sort()[K.length >> 1], A = [], B = []; for (i = 0; i < L.length; i++) (K[i] < md ? A : B).push(L[i]); if (!A.length || !B.length) { out.push(L); return; } cut(A); cut(B);
  })(Array.prototype.slice.call(all));
  out.forEach(function (L, k) {
    var id = new Uint32Array(L.length * 3), h = new THREE.BufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3(), i, j; for (i = 0; i < L.length; i++) for (j = 0; j < 3; j++) { var q = id[i * 3 + j] = ix[L[i] * 3 + j]; bb.expandByPoint(v.set(P.getX(q), P.getY(q), P.getZ(q))); }
    for (var n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(new THREE.BufferAttribute(id, 1)); h.boundingBox = bb; h.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); if (!k) { x.geometry = h; return; } var m = new THREE.Mesh(h, x.material); m.castShadow = x.castShadow; m.receiveShadow = x.receiveShadow; m.renderOrder = x.renderOrder; x.add(m);
  });
}
