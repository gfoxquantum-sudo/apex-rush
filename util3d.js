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
// 地形專用的法線：一律朝上。急彎內側的網格會折疊，一般算法在那裡正負抵消，看起來像破了一塊黑洞
function upNormals(g) {
  var P = g.attributes.position.array, I = g.index.array, N = new Float32Array(P.length), i, j; for (i = 0; i < I.length; i += 3) { var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, s = y < 0 ? -1 : 1; for (j = 0; j < 3; j++) { var k = I[i + j] * 3; N[k] += x * s; N[k + 1] += y * s; N[k + 2] += z * s; } }
  for (i = 0; i < N.length; i += 3) { var l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] = l === 1 && !N[i + 1] ? 1 : N[i + 1] / l; N[i + 2] /= l; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
function merge(list) { // [{g, c(color), m(matrix)}] → 單一幾何
  var N = 0, t = 0, V = new THREE.Vector3(), Q = new THREE.Matrix3(), p, n, c; list.forEach(function (e) { N += e.g.index ? e.g.index.count : e.g.attributes.position.count; }); p = new Float32Array(N * 3); n = new Float32Array(N * 3); c = new Float32Array(N * 3); // 先算好總數、一次配好，比一個一個往後接快好幾倍
  list.forEach(function (e) {
    var a = e.g.attributes, ix = e.g.index, M = ix ? ix.count : a.position.count, col = new THREE.Color(e.c || 0xffffff), K = e.k && a.color, m = e.m; if (m) Q.getNormalMatrix(m); // k：保留原本的頂點色，再乘上 c
    for (var j = 0; j < M; j++, t += 3) {
      var i = ix ? ix.getX(j) : j, k = e.v ? 1 - e.v * rnd() : 1; V.fromBufferAttribute(a.position, i); if (m) V.applyMatrix4(m); p[t] = V.x; p[t + 1] = V.y; p[t + 2] = V.z; V.fromBufferAttribute(a.normal, i); if (m) V.applyNormalMatrix(Q); n[t] = V.x; n[t + 1] = V.y; n[t + 2] = V.z;
      if (K) { var kr = K.getX(i), kg = K.getY(i), kb = K.getZ(i), W = Math.min(kr, kg, kb) > .98; c[t] = W ? col.r : kr; c[t + 1] = W ? col.g : kg; c[t + 2] = W ? col.b : kb; } else { c[t] = col.r * k; c[t + 1] = col.g * k; c[t + 2] = col.b * k; }
    }
  });
  var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o;
}
/* 只併位置和法線，保留共用的頂點（merge 會把每個三角形拆開，頂點變成兩三倍） */
function join(L) {
  var n = 0, m = 0, o = 0, t = 0, P, N, I; L.forEach(function (g) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }); P = new Float32Array(n * 3); N = new Float32Array(n * 3); I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  L.forEach(function (g) {
    var p = g.attributes.position, q = g.attributes.normal, c = p.count, x = g.index, i; [[p, P], [q, N]].forEach(function (a) { if (a[0].array instanceof Float32Array && !a[0].isInterleavedBufferAttribute) a[1].set(c * 3 === a[0].array.length ? a[0].array : a[0].array.subarray(0, c * 3), o * 3); else for (i = 0; i < c; i++) { a[1][(o + i) * 3] = a[0].getX(i); a[1][(o + i) * 3 + 1] = a[0].getY(i); a[1][(o + i) * 3 + 2] = a[0].getZ(i); } });
    if (x) for (i = 0; i < x.count; i++) I[t++] = x.array[i] + o; else for (i = 0; i < c; i++) I[t++] = o + i; o += c;
  });
  var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
}
function mat4(x, y, z, sx, sy, sz, ry, rx, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); }


/* 車內淨空：玩家的車佔住的那個盒子裡，不畫草、花、噴口底座這些貼地的小東西，底盤調到最低也不會長進車裡。
   草叢靠近車子會被壓倒；粒子只在車內視角時避開駕駛艙 */
var Hull = {
  M: { value: new THREE.Matrix4() }, H: { value: new THREE.Vector3() }, ck: { value: 0 }, B: {},
  size: function (id) { // 外殼尺寸（車身座標，y=0 是地面），不含後照鏡和尾翼
    if (this.B[id]) return this.B[id]; var b = new THREE.Box3(); CarAssets.shape(id).forEach(function (e) { if (e.part !== 'body' && e.part !== 'hood' || !/paint|panel/.test(e.mat)) return; if (!e.g.boundingBox) e.g.computeBoundingBox(); b.union(e.g.boundingBox); }); return this.B[id] = b; },
  off: function () { this.H.value.set(0, 0, 0); this.ck.value = 0; },
  set: function (m, ck) { // m＝玩家的車模；ck＝車內視角
    var b = this.size(m.id), B = m.body, y0 = .05, y1 = Math.max(b.max.y, 1); if (b.isEmpty() || !m.root.visible) return this.off(); B.updateWorldMatrix(true, false);
    this.H.value.set(Math.min(b.max.x, 1.05) - .03, (y1 - y0) / 2, (b.max.z - b.min.z) / 2 - .05); this.ck.value = ck ? 1 : 0;
    this.M.value.makeTranslation(0, (y1 + y0) / 2, (b.max.z + b.min.z) / 2).premultiply(B.matrixWorld).invert(); },
  /* 讓材質避開車內。grass＝草叢：靠近車身的整叢往下壓 */
  out: function (m, grass) {
    if (m.userData.hull) return m; m.userData.hull = 1; var f = m.onBeforeCompile, k = m.customProgramCacheKey.call(m), s = this; m.customProgramCacheKey = function () { return k + 'hull' + (grass ? 1 : 0); };
    m.onBeforeCompile = function (sh, r) { f.call(m, sh, r); sh.uniforms.huM = s.M; sh.uniforms.huH = s.H;
      sh.vertexShader = 'uniform mat4 huM;uniform vec3 huH;varying vec3 vHu;\n' + sh.vertexShader.replace('#include <project_vertex>', (grass ? '#ifdef USE_INSTANCING\n{vec3 hb=(huM*(modelMatrix*instanceMatrix[3])).xyz;float hp=huH.x>0.?(1.-smoothstep(.02,.7,length(max(abs(hb.xz)-huH.xz,0.))))*(1.-smoothstep(.2,.6,-huH.y-hb.y)):0.;transformed.y*=1.-.74*hp;transformed.xz*=1.+.35*hp;}\n#endif\n' : '') +
        '{vec4 hw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhw=instanceMatrix*hw;\n#endif\nvHu=(huM*(modelMatrix*hw)).xyz;}\n#include <project_vertex>');
      sh.fragmentShader = 'uniform vec3 huH;varying vec3 vHu;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif(all(lessThan(abs(vHu),huH)))discard;'); };
    return m; }
};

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
function splitMesh(x, max, soup) { // soup：合併出來、沒有共用頂點的網格也切
  var g = x.geometry, ix = g.index ? g.index.array : soup ? Uint32Array.from({ length: g.attributes.position.count }, function (_, i) { return i; }) : null, P = g.attributes.position; if (!ix || ix.length / 3 < max * 1.5) return; var N = ix.length / 3, all = new Uint32Array(N), i, out = []; for (i = 0; i < N; i++) all[i] = i;
  (function cut(L) {
    if (L.length <= max) { out.push(L); return; } var lo = [1e9, 1e9], hi = [-1e9, -1e9], i, v; for (i = 0; i < L.length; i++) { v = ix[L[i] * 3]; var a = P.getX(v), b = P.getZ(v); lo[0] = Math.min(lo[0], a); hi[0] = Math.max(hi[0], a); lo[1] = Math.min(lo[1], b); hi[1] = Math.max(hi[1], b); }
    var ax = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1, K = new Float32Array(L.length); for (i = 0; i < L.length; i++) { v = ix[L[i] * 3]; K[i] = ax ? P.getZ(v) : P.getX(v); } var md = K.slice().sort()[K.length >> 1], A = [], B = []; for (i = 0; i < L.length; i++) (K[i] < md ? A : B).push(L[i]); if (!A.length || !B.length) { out.push(L); return; } cut(A); cut(B);
  })(Array.prototype.slice.call(all));
  out.forEach(function (L, k) {
    var id = new Uint32Array(L.length * 3), h = new THREE.BufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3(), i, j; for (i = 0; i < L.length; i++) for (j = 0; j < 3; j++) { var q = id[i * 3 + j] = ix[L[i] * 3 + j]; bb.expandByPoint(v.set(P.getX(q), P.getY(q), P.getZ(q))); }
    for (var n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(new THREE.BufferAttribute(id, 1)); h.boundingBox = bb; h.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); if (!k) { x.geometry = h; return; } var m = new THREE.Mesh(h, x.material); m.castShadow = x.castShadow; m.receiveShadow = x.receiveShadow; m.renderOrder = x.renderOrder; x.add(m);
  });
}
