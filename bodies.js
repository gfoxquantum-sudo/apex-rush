/* 車身產生器：依「側面輪廓＋俯視寬度＋斷面」直接算出整張車殼，不再是同一台車拉出來的。
   一個 (u,k) 網格包住半台車：u 沿著中線輪廓從前保桿底一路走過引擎蓋、擋風玻璃、車頂到後保桿底，
   k 從車身中線往外、繞過稜邊圓角、再往下到側裙或輪拱。車門、車窗、引擎蓋都切在格線上，所以能各自掉落、碎裂、變形。
   座標與車模相同：+X 左、+Y 上、+Z 前，y=0 是地面，輪心在 MODEL_FZ / MODEL_RZ。 */
var BODY = {};
(function () {
  var S = smooth, FZ = 1.3668, RZ = -1.2089, HY = .353, RA = .398;
  function interp(P) { return function (z) { if (z <= P[0][0]) return P[0][1]; for (var i = 1; i < P.length; i++) if (z < P[i][0]) { var t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); t = t * t * (3 - 2 * t) * .5 + t * .5; return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; } return P[P.length - 1][1]; }; }
  /* 中線輪廓：七段（前保桿、引擎蓋、擋風玻璃、車頂、後玻璃、尾箱、車尾），每段是平滑曲線，段與段之間是真正的折線，再用小半徑修圓 */
  function profile(B) {
    var segs = [B.fas, [B.fas[B.fas.length - 1]].concat(B.hood || [], [B.cowl]), [B.cowl].concat(B.scrm || [], [B.scr]), [B.scr].concat(B.roof || [], [B.rgt]), [B.rgt].concat(B.rgm || [], [B.rgb]), [B.rgb].concat(B.deck || [], [B.tail[0]]), B.tail], P = [], K = [0];
    segs.forEach(function (Q, s) { var c = Q.length > 2 ? new THREE.CatmullRomCurve3(Q.map(function (p) { return new THREE.Vector3(p[0], p[1], 0); }), false, 'centripetal') : null, L = 0, i; for (i = 1; i < Q.length; i++) L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); var n = Math.max(6, Math.round(L / .008)); for (i = s ? 1 : 0; i <= n; i++) { var t = i / n, v = c ? c.getPoint(t) : { x: lerp(Q[0][0], Q[1][0], t), y: lerp(Q[0][1], Q[1][1], t) }; P.push([v.x, v.y]); } K.push(P.length - 1); });
    var w = Math.round((B.soft === undefined ? .02 : B.soft) / .008), n = P.length; for (var it = 0; it < 2 && w > 0; it++) { var A = P.map(function (p) { return p.slice(); }); for (var i = 1; i < n - 1; i++) { var a = 0, b = 0, m = Math.min(w, i, n - 1 - i); for (var j = -m; j <= m; j++) { a += A[i + j][0]; b += A[i + j][1]; } P[i] = [a / (2 * m + 1), b / (2 * m + 1)]; } }
    return { P: P, K: K };
  }
  function build(B) {
    var pr = profile(B), P = pr.P, K = pr.K, N = P.length, W = interp(B.plan), belt = interp(B.belt), sill = B.sill || .15, F = P[K[1]][0], ra = B.ra || RA, i, j, k;
    // 沿輪廓變化的量：bow 端面往後彎的深度、crown 橫向拱起、rad 稜邊圓角（各在七段的八個節點給值）
    function nodes(A) { return function (i) { for (var s = 0; s < 6 && i > K[s + 1]; s++); var t = (i - K[s]) / (K[s + 1] - K[s]); t = t * t * (3 - 2 * t); return A[s] + (A[s + 1] - A[s]) * t; }; }
    var B0 = B.bow.slice(), mf = P[K[1]][0] - (FZ + ra) - .05, mr = -(P[K[6]][0] - (RZ - ra)) - .05 - Math.max(0, B.rad[6] - .07) * 1.3; mf -= Math.max(0, B.rad[1] - .07) * .8; [0, 1].forEach(function (q) { B0[q] = Math.min(B0[q], mf); }); [6, 7].forEach(function (q) { B0[q] = -Math.min(-B0[q], mr); });
    var bow = nodes(B0), crown = nodes(B.crown), rad = nodes(B.rad), pb = B.pb || 3, pc = B.pc || 2.2;
    var X = function (z, y) {
      var b = belt(z), x = W(z), h = y - b; x -= (B.tuck || .05) * (1 - S(sill, sill + .3, y)) * (1 - S(B.mid || .5, .2, Math.abs(z - .08) / 1.3) * 0);
      x -= (B.sh || .04) * S(b - .28, b, y); if (h > 0) { x -= (typeof B.ins === 'function' ? B.ins(z) : B.ins) * S(0, .05, h); x -= B.tum * h; }
      [FZ, RZ].forEach(function (c, q) { var d = Math.hypot(z - c, y - HY), f = q ? B.fl[1] : B.fl[0], g = B.fw || .2; x += f * S(ra + g, ra + g * .25, d) * (1 - S(b - .05, b + .06, y) * (B.flTop ? 0 : 1)); });
      (B.crease || []).forEach(function (c) { var q = (y - c[0] - c[1] * z) / c[3]; x += c[2] * (q > 0 ? Math.exp(-q * q * 4) : Math.exp(-q * q * .8)) * S(c[4] || -1.9, (c[4] || -1.9) + .3, z) * S(c[5] || 2, (c[5] || 2) - .3, z); });
      if (B.hol) x -= B.hol * Math.exp(-Math.pow((y - (B.hy || .48)) / .14, 2)) * S(.98, .6, z) * S(-.86, -.5, z);
      return x;
    };
    // 稜邊曲線 E（車頂面的外緣）與往內縮一個圓角半徑後的 C（側面的上緣）
    var E = [], C = [], NN = []; for (i = 0; i < N; i++) E.push([P[i][0] - bow(i), P[i][1] - crown(i)]);
    for (i = 0; i < N; i++) { var a = E[Math.max(0, i - 3)], b = E[Math.min(N - 1, i + 3)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1; NN.push([dy / l, -dz / l]); C.push([E[i][0] - rad(i) * dy / l, E[i][1] + rad(i) * dz / l]); }
    // 引擎蓋兩側如果比輪拱還低，葉子板要自己隆起來，不然曲面會翻過來蓋住輪胎
    var need = C.map(function (c, i) { var y = 0; if (i < K[1] || i > K[3]) return 0; [FZ].forEach(function (w) { var d = Math.abs(c[0] - w); if (d < ra) y = Math.max(y, HY + Math.sqrt(ra * ra - d * d)); }); return y ? Math.max(0, y + .05 - c[1]) : 0; }), hump = C.map(function (c) { var m = 0; for (var q = 0; q < N; q++) if (need[q] > m) { var f = need[q] * S(.42, .04, Math.hypot(C[q][0] - c[0], C[q][1] - c[1])); if (f > m) m = f; } return m; }); C.forEach(function (c, i) { c[1] += hump[i]; });
    // 選出 u 取樣：節點、輪拱、車門、車窗一定落在格線上
    var zf0 = FZ + ra + .012, zr0 = RZ - ra - .012, must = {}, U = [], uz = function (z) { for (var q = K[1]; q < N; q++) if (C[q][0] <= z) return q; return K[6]; };
    K.forEach(function (q) { must[q] = 1; }); var D = B.door, cuts = []; D.forEach(function (z) { cuts.push(z + .004, z - .004); }); (B.pil || []).forEach(function (q) { cuts.push(q[0], q[1]); }); cuts.push(B.wr); cuts.forEach(function (z) { must[uz(z)] = 1; }); [K[1] + 3, K[2] - 5, K[2] + 3, K[4] + 3, K[5] - 3].forEach(function (q) { must[q] = 1; }); must[uz(zf0)] = must[uz(zr0)] = 1;
    [FZ, RZ].forEach(function (c) { for (var t = 0; t <= 14; t++) must[uz(c + Math.cos(t / 14 * Math.PI) * ra)] = 2; });
    var M = Object.keys(must).map(Number).sort(function (a, b) { return a - b; }), L = M.filter(function (q, i) { return must[q] === 1 || M.every(function (o) { return o === q || must[o] !== 1 || Math.abs(o - q) > 1; }); });
    for (i = 0; i < L.length; i++) { U.push(L[i]); if (i < L.length - 1) { var len = 0; for (j = L[i]; j < L[i + 1]; j++) len += Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); var n = Math.round(len / .055); for (j = 1; j < n; j++) { var q = Math.round(L[i] + (L[i + 1] - L[i]) * j / n); if (q > U[U.length - 1] && q < L[i + 1]) U.push(q); } } }
    var nU = U.length, vs = [0, .08, .18, .3, .42, .54, .66, .76, .85, .905, .94, .97, 1], arcN = 4, low = 13, up = [0, 1, 2, 3, 4, 5, 6], rows = vs.length + arcN + low + up.length - 1, G = new Float32Array(nU * rows * 3), H = [], uf = U.indexOf(uz(zf0)), ur = U.indexOf(uz(zr0));
    function bottom(z) { var y = sill; [FZ, RZ].forEach(function (c) { var d = z - c; if (Math.abs(d) < ra) y = Math.max(y, HY + Math.sqrt(ra * ra - d * d)); }); return y; }
    var La = 0, Lb = 0, acc = []; for (i = uf; i > 0; i--) { acc[i] = La; La += Math.hypot(C[U[i]][0] - C[U[i - 1]][0], C[U[i]][1] - C[U[i - 1]][1]); } acc[0] = La; for (i = ur; i < nU - 1; i++) { acc[i] = i === ur ? 0 : acc[i]; acc[i + 1] = Lb += Math.hypot(C[U[i]][0] - C[U[i + 1]][0], C[U[i]][1] - C[U[i + 1]][1]); }
    var set = function (i, k, x, y, z) { var o = (i * rows + k) * 3; if (B.warp) { var w = B.warp(x, y, z); x = w[0]; y = w[1]; z = w[2]; } G[o] = x; G[o + 1] = y; G[o + 2] = z; };
    for (i = 0; i < nU; i++) {
      var q = U[i], c = C[q], e = E[q], r = rad(q), nn = NN[q], xe = X(c[0], c[1]) - r, kk = 0; vs.forEach(function (v) { set(i, kk++, v * xe, P[q][1] - crown(q) * Math.pow(v, pc) + hump[q] * v * v * v + (B.top ? B.top(v * xe, P[q][0], q, K) : 0), P[q][0] - bow(q) * Math.pow(v, pb)); });
      for (j = 1; j <= arcN; j++) { var th = j / arcN * Math.PI / 2; set(i, kk++, xe + r * Math.sin(th), c[1] + r * Math.cos(th) * nn[1], c[0] + r * Math.cos(th) * nn[0]); }
      var Bz, By; if (i < uf) { var t = acc[i] / La; Bz = lerp(C[U[uf]][0], C[0][0], t); By = lerp(sill + (B.toe || 0), C[0][1], t * t); } else if (i > ur) { t = acc[i] / Lb; Bz = lerp(C[U[ur]][0], C[N - 1][0], t); By = lerp(sill, C[N - 1][1], t * t); } else { Bz = c[0]; By = i === uf ? sill + (B.toe || 0) : i === ur ? sill : bottom(Bz); }
      var bl = belt(c[0]), hh = Math.max(0, c[1] - bl), my = Math.min(bl, c[1]), mz = c[0] + (B.shear ? B.shear(c[0]) * hh : 0); H.push(hh);
      // 車窗以上：由稜邊往下 = 窗框、玻璃三格、膠條；接著腰線以下到側裙
      var fr = Math.min(B.frame || .045, hh * .4), se = Math.min(.016, hh * .3), Y = [c[1] - fr, 0, 0, 0, bl + se, my]; Y[1] = lerp(Y[0], Y[4], .25); Y[2] = lerp(Y[0], Y[4], .5); Y[3] = lerp(Y[0], Y[4], .75); if (hh <= 0) Y = [my, my, my, my, my, my];
      Y.forEach(function (y) { var tt = hh > 0 ? (c[1] - y) / hh : 1, zz = lerp(c[0], mz, tt); set(i, kk++, X(zz, y), y, zz); });
      for (j = 1; j <= low; j++) { var s = j / low; s = s * .75 + .25 * s * s * (3 - 2 * s); var yy = lerp(my, By, s), z2 = lerp(mz, Bz, s); set(i, kk++, X(z2, yy), yy, z2); }
    }
    // 法線：整張網格一起算，所以零件之間的光影是連續的
    var ix = [], cell = [], tri = function (i, k) { return i * rows + k; }; for (i = 0; i < nU - 1; i++) for (k = 0; k < rows - 1; k++) cell.push([i, k]);
    cell.forEach(function (c) { var a = tri(c[0], c[1]), b = tri(c[0], c[1] + 1), d = tri(c[0] + 1, c[1]), e = tri(c[0] + 1, c[1] + 1); ix.push(a, d, b, b, d, e); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G, 3)); g.setIndex(ix); g.computeVertexNormals(); var NO = g.attributes.normal.array; for (i = 0; i < nU; i++) { NO[tri(i, 0) * 3] = 0; }
    var ori = 0; for (i = 0; i < nU; i++) if (U[i] > K[1] && U[i] < K[5]) ori += NO[tri(i, 0) * 3 + 1]; ori = ori < 0 ? -1 : 1; if (ori < 0) for (i = 0; i < NO.length; i++) NO[i] *= -1;
    // 每一格屬於哪個零件、什麼材質
    var bins = {}, nv = vs.length - 1, k1 = nv + arcN, k2 = k1 + 6; function add(part, mat, i, k, m, off) { var key = part + '|' + mat, b = bins[key] || (bins[key] = { p: [], n: [], ix: [], m: {} }); var id = [[i, k], [i, k + 1], [i + 1, k], [i + 1, k + 1]].map(function (c) { var s = tri(c[0], c[1]), h = s + (m < 0 ? '-' : '+') + (off || 0); if (b.m[h] === undefined) { b.m[h] = b.p.length / 3; var o = off || 0; b.p.push(m * (G[s * 3] - NO[s * 3] * o), G[s * 3 + 1] - NO[s * 3 + 1] * o, G[s * 3 + 2] - NO[s * 3 + 2] * o); b.n.push(m * NO[s * 3], NO[s * 3 + 1], NO[s * 3 + 2]); } return b.m[h]; }); if (m * ori > 0) b.ix.push(id[0], id[2], id[1], id[1], id[2], id[3]); else b.ix.push(id[0], id[1], id[2], id[1], id[3], id[2]); }
    var dA = D[0], dZ = D[D.length - 1]; for (i = 0; i < nU - 1; i++) {
      for (var s = 0; s < 6 && U[i] >= K[s + 1]; s++); var zc = (C[U[i]][0] + C[U[i + 1]][0]) / 2, line = i > uf && i < ur && D.some(function (d) { return Math.abs(zc - d) < .0062; }), indoor = zc < dA && zc > dZ, hm = Math.min(H[i], H[i + 1]);
      for (k = 0; k < rows - 1; k++) {
        var part = 'body', mat = 'paint', inn = false;
        if (k < nv) { var v = vs[k]; if (s === 1) { if (U[i] >= K[2] - 5) mat = 'trim'; else if (v < .905 && U[i] >= K[1] + 3) part = 'hood'; else if (v === .905 && U[i] >= K[1] + 3) mat = 'trim'; if (mat === 'trim' && v > .94) mat = 'paint'; if (v < .905 && U[i] < K[1] + 3 && U[i] >= K[1]) mat = 'trim'; }
          else if (s === 2) { if (v < .94) { mat = U[i] < K[2] + 3 || v >= .905 ? 'trim' : 'glass'; if (mat === 'glass') part = 'glassF'; } else inn = true; }
          else if (s === 3) { mat = B.rm || 'paint'; if (mat === 'glass') { part = 'glassB'; if (v >= .905) { mat = 'trim'; part = 'body'; } } else inn = true; }
          else if (s === 4 && !B.noRG) { if (v < .905) { mat = U[i] < K[4] + 3 || U[i] >= K[5] - 3 || v >= .85 ? 'trim' : 'glass'; if (mat === 'glass') part = 'glassB'; } else inn = true; }
          else if (s === 5 && B.bed && v < B.bed) continue; }
        else if (k < k1) { if (s === 3 && B.rm && B.rm !== 'glass') mat = B.rm; inn = s > 1 && s < 5; }
        else if (k < k2) { if (hm <= 0 && Math.max(H[i], H[i + 1]) <= 0) continue; var row = k - k1, win = i > uf && zc > B.wr && !(B.pil || []).some(function (p) { return zc < p[0] && zc > p[1]; }); inn = true; if (row === 0) mat = B.fm || 'paint'; else if (hm < .07 || row === 5) mat = zc > B.wr - .02 ? 'trim' : 'paint'; else if (win) { mat = 'glass'; part = indoor ? 'doorL' : 'glassS'; } else mat = zc > B.wr ? 'trim' : 'paint'; if (mat === 'glass') { part = indoor ? 'glassL' : 'glassS'; inn = false; } else if (indoor) part = 'doorL'; if (B.bed && zc < B.wr) inn = false; }
        else { if (line) mat = 'trim'; else if (indoor) { part = 'doorL'; inn = true; } if (B.clad && G[tri(i, k) * 3 + 1] < B.clad && !line) { mat = 'panel'; } }
        [1, -1].forEach(function (m) { var pp = m < 0 ? part.replace(/L$/, 'R') : part; add(pp, mat, i, k, m, mat === 'glass' && k >= nv ? .006 : 0); if (inn && k !== undefined) add(pp, 'panel', i, k, m, .022); });
      }
    }
    var out = []; for (var key in bins) { var b = bins[key], gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); gg.setIndex(b.ix); var q = key.split('|'); out.push({ part: q[0], mat: q[1], g: gg }); }
    // 輪拱內緣、內襯與車底
    var px = { paint: [[], []], panel: [[], []] }, strip = function (mat, A, Bb) { var o = px[mat], n0 = o[0].length / 3; for (var i = 0; i < A.length; i++) o[0].push(A[i][0], A[i][1], A[i][2], Bb[i][0], Bb[i][1], Bb[i][2]); for (i = 0; i < A.length - 1; i++) o[1].push(n0 + i * 2, n0 + i * 2 + 2, n0 + i * 2 + 1, n0 + i * 2 + 1, n0 + i * 2 + 2, n0 + i * 2 + 3); };
    [1, -1].forEach(function (m) { [FZ, RZ].forEach(function (c) { var A = [], A2 = [], A3 = [], A4 = [], z; for (var t = 0; t <= 24; t++) { var an = -.35 + t / 24 * (Math.PI + .7), y = Math.max(sill - .01, HY + Math.sin(an) * ra); z = c + Math.cos(an) * ra; var x = X(z, y); A.push([m * x, y, z]); A2.push([m * (x - .055), y, z]); A3.push([m * .6, y, z]); A4.push([m * .6, HY - .1, c + Math.cos(an) * .05]); } strip(B.clad ? 'panel' : 'paint', A, A2); strip('panel', A2, A3); strip('panel', A3, A4); });
      var s1 = [], s2 = []; for (var t = 0; t <= 20; t++) { var z = lerp(FZ - ra, RZ + ra, t / 20); s1.push([m * X(z, sill), sill, z]); s2.push([m * .3, sill - .03, z]); } strip('panel', s1, s2); });
    var fl = [], fr2 = []; for (i = 0; i <= 12; i++) { var zz = lerp(P[0][0] - .02, P[N - 1][0] + .02, i / 12), ww = zz > FZ - ra && zz < FZ + ra || zz < RZ + ra && zz > RZ - ra ? .62 : Math.max(.3, X(zz, sill) - (zz > FZ ? bow(0) * .9 : zz < RZ ? -bow(N - 1) * .9 : .02)); var fy = sill + .012 + .09 * S(4, 6, Math.abs(i - 6)); fl.push([-ww, fy, zz]); fr2.push([ww, fy, zz]); } strip('panel', fl, fr2);
    for (key in px) if (px[key][0].length) { gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(px[key][0], 3)); gg.setIndex(px[key][1]); gg.computeVertexNormals(); out.push({ part: 'body', mat: key, g: gg, aux: true }); }
    return { list: out, s: raster(G, ix), X: X, P: P, K: K, F: P[K[1]][0], sill: sill };
  }
  /* 四個方向的深度圖：外掛件（車燈、水箱罩、飾條）用它查出車殼表面，貼得比找最近頂點準 */
  function raster(G, ix) {
    var q = .0125, V = { front: [0, 1, 2, 1], rear: [0, 1, 2, -1], top: [0, 2, 1, 1], side: [1, 2, 0, 1] }, out = {};
    Object.keys(V).forEach(function (n) {
      var d = V[n], u0 = d[0] === 1 ? 0 : -.1, v0 = d[1] === 2 ? -2.8 : 0, nu = Math.ceil((d[0] === 1 ? 2.1 : 1.3) / q), nv = Math.ceil((d[1] === 2 ? 5.6 : 2.1) / q), M = new Float32Array(nu * nv).fill(-99);
      for (var t = 0; t < ix.length; t += 3) {
        var a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ax = (G[a + d[0]] - u0) / q, ay = (G[a + d[1]] - v0) / q, bx = (G[b + d[0]] - u0) / q, by = (G[b + d[1]] - v0) / q, cx = (G[c + d[0]] - u0) / q, cy = (G[c + d[1]] - v0) / q, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue; var az = G[a + d[2]] * d[3], bz = G[b + d[2]] * d[3], cz = G[c + d[2]] * d[3];
        for (var y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)); y <= Math.min(nv - 1, Math.floor(Math.max(ay, by, cy) + .5)); y++) for (var x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)); x <= Math.min(nu - 1, Math.floor(Math.max(ax, bx, cx) + .5)); x++) { var w1 = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, w2 = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (w1 < -.12 || w2 < -.12 || w1 + w2 > 1.12) continue; w1 = clamp(w1, 0, 1); w2 = clamp(w2, 0, 1 - w1); var z = az + (bz - az) * w1 + (cz - az) * w2, k = y * nu + x; if (z > M[k]) M[k] = z; }
      }
      out[n] = function (u, v) { u = (Math.abs(u) === u || d[0] === 1 ? u : -u); u = (u - u0) / q; v = (v - v0) / q; var i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nu - 1 || j >= nv - 1) return null; var fu = u - i, fv = v - j, s = 0, w = 0, best = -99; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (e) { var z = M[(j + e[1]) * nu + i + e[0]]; if (z > best) best = z; }); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (e) { var z = M[(j + e[1]) * nu + i + e[0]], g = (e[0] ? fu : 1 - fu) * (e[1] ? fv : 1 - fv); if (z > -90 && best - z < .12) { s += z * g; w += g; } }); return w > .001 ? s / w * d[3] : best > -90 ? best * d[3] : null; };
    });
    return out;
  }
  /* 內裝沿用高精度車模：整組移到這台車的座艙位置，再收進車殼裡面 */
  function inside(e, B, R) {
    var g = e.g.clone(), p = g.attributes.position, st = e.part === 'steer', mir = /^mirror/.test(e.part), s = R.s; for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (mir) { var m = e.part === 'mirrorL' ? 1 : -1; p.setXYZ(i, x + m * (B.mir[0] - .86 - (B.mirX || 0)), y + B.mir[1] - .84, z + B.mir[2] - .4); continue; }
      y += B.up * (st ? 1 : S(-1.7, -1, z)); z += B.dz * (st ? 1 : S(-1.75, -.9, z)); if (st) { p.setXYZ(i, x, y, z); continue; }
      y = Math.max(y, z < RZ - RA ? .44 : R.sill + .05); /* 內裝不可以露到車底，也不可以切進輪子 */ if (Math.abs(x) > .57 && [FZ, RZ].some(function (c) { return Math.hypot(y - HY, z - c) < RA + .03; })) x = x > 0 ? .57 : -.57;
      var t = s.top(Math.abs(x), z), ax = Math.abs(x); if (t !== null) y = Math.min(y, t - .045); var w = s.side(clamp(y, .3, 1), clamp(z, -1.7, 1.7)); if (w !== null && ax > w - .05) x = (x > 0 ? 1 : -1) * (w - .05); if (y > .8 && ax > .6) y = Math.min(y, B.beltY || 9); p.setXYZ(i, x, y, z);
    } g.computeBoundingSphere(); g.boundingSphere.radius += .8; return g;
  }
  var KEEP = { int1: 1, int2: 1, mat: 1, accent: 1, hard: 1, dash: 1 };
  BODY.has = function (id) { return !!BODY.spec[id]; };
  BODY.make = function (id, base) {
    var B = BODY.spec[id], R = build(B), list = []; R.B = B; B.mirX = undefined; R.R = B.tail[B.tail.length - 1][0]; var gap = 9; base.forEach(function (e) { if (e.part !== 'mirrorL') return; var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) { var w = R.s.side(p.getY(i) + B.mir[1] - .84, p.getZ(i) + B.mir[2] - .4); if (w !== null) gap = Math.min(gap, p.getX(i) + B.mir[0] - .86 - w); } }); B.mirX = gap < 9 ? gap + .012 : 0; /* 後照鏡的腳貼到車門上 */ base.forEach(function (e) { if (/^wheel/.test(e.part)) return; if (e.part === 'steer' || /^mirror/.test(e.part) || KEEP[e.mat] && (e.part === 'body' || /^door/.test(e.part))) list.push({ part: e.part, mat: e.mat, g: inside(e, B, R) }); });
    R.list.forEach(function (e) { var n = e.g.attributes.position.count; ['uv', 'uv1'].forEach(function (k) { e.g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }); e.g.computeBoundingSphere(); e.g.boundingSphere.radius += .8; e.gen = true; list.push(e); }); R.out = list; return R;
  };
  BODY.spec = {}; BODY.kit = {}; BODY.sil = {}; BODY.FZ = FZ; BODY.RZ = RZ; BODY.RA = RA;
})();
