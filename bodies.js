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
    var pr = profile(B), P = pr.P, K = pr.K, N = P.length, W = interp(B.plan), belt = interp(B.belt), sill = B.sill || .15, F = P[K[1]][0], ra = B.ra || RA, i, j, k, q0;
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
    // 圓角半徑比車身轉角大的地方，往內縮的曲線會打結，網格就會往回折、變成一條條破縫：找出自己交叉的地方，把結收成一點
    for (i = 0; i < N - 3; i++) for (j = Math.min(N - 2, i + 90); j > i + 1; j--) { var p0 = C[i], p1 = C[i + 1], q1 = C[j], q2 = C[j + 1], ax = p1[0] - p0[0], ay = p1[1] - p0[1], bx = q2[0] - q1[0], by = q2[1] - q1[1], dd = ax * by - ay * bx; if (Math.abs(dd) < 1e-12) continue; var tt = ((q1[0] - p0[0]) * by - (q1[1] - p0[1]) * bx) / dd, uu = ((q1[0] - p0[0]) * ay - (q1[1] - p0[1]) * ax) / dd; if (tt < 0 || tt > 1 || uu < 0 || uu > 1) continue; for (k = i + 1; k <= j; k++) C[k] = [p0[0] + ax * tt, p0[1] + ay * tt]; i = j; break; }
    // 選出 u 取樣：節點、輪拱、車門、車窗一定落在格線上
    var zf0 = FZ + ra + .012, zr0 = RZ - ra - .012, must = {}, U = [], back = 0;
    // 側面上緣沿車長只能一直往後走，保桿側緣也不可以越過輪拱：這兩件事不成立，側面網格就會往回折
    for (i = K[1]; i >= 0; i--) C[i][0] = Math.max(C[i][0], zf0 + .014); for (i = K[1] + 1; i < N; i++) { C[i][0] = Math.min(C[i][0], back && i >= K[6] ? zr0 - .014 : C[i - 1][0]); if (C[i][0] <= zr0) back = 1; }
    var uz = function (z) { for (var q = K[1]; q < N; q++) if (C[q][0] <= z) return q; return K[6]; };
    K.forEach(function (q) { must[q] = 1; }); var D = B.door, cuts = []; D.forEach(function (z) { cuts.push(z + .004, z - .004); }); (B.pil || []).forEach(function (q) { cuts.push(q[0], q[1]); }); cuts.push(B.wr); cuts.forEach(function (z) { must[uz(z)] = 1; }); [K[1] + 1, K[2] - 5, K[2] + 3, K[4] + 3, K[5] - 3].forEach(function (q) { must[q] = 1; }); must[uz(zf0)] = must[uz(zr0)] = 1;
    // 下半部的防刮飾板：分界線也要落在格線上，邊緣才不會變成鋸齒
    var qf = -1, qr = N, JC = 9; if (B.clad) { for (q0 = 0; q0 < K[1] && P[q0][1] < B.clad; q0++); qf = q0; for (q0 = N - 1; q0 > K[6] && P[q0][1] < B.clad; q0--); qr = q0; must[qf] = must[qr] = 1; }
    [FZ, RZ].forEach(function (c) { for (var t = 0; t <= 14; t++) must[uz(c + Math.cos(t / 14 * Math.PI) * ra)] = 2; }); must[uz(RZ + ra) - 1] = must[uz(FZ - ra)] = 1; // 前輪拱後緣、後輪拱前緣外面都要有一條直線貼著，不然側裙到輪拱之間會缺一塊三角形
    var M = Object.keys(must).map(Number).sort(function (a, b) { return a - b; }), L = M.filter(function (q, i) { return must[q] === 1 || M.every(function (o) { return o === q || must[o] !== 1 || Math.abs(o - q) > 1; }); });
    for (i = 0; i < L.length; i++) { U.push(L[i]); if (i < L.length - 1) { var len = 0; for (j = L[i]; j < L[i + 1]; j++) len += Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); var n = Math.round(len / .055); for (j = 1; j < n; j++) { var q = Math.round(L[i] + (L[i + 1] - L[i]) * j / n); if (q > U[U.length - 1] && q < L[i + 1]) U.push(q); } } }
    var nU = U.length, vs = [0, .08, .18, .3, .42, .54, .66, .76, .85, .905, .914, .94, .97, 1], arcN = 4, low = 13, up = [0, 1, 2, 3, 4, 5, 6], rows = vs.length + arcN + low + up.length - 1, G = new Float32Array(nU * rows * 3), ZY = new Float32Array(nU * rows * 2), H = [], uf = U.indexOf(uz(zf0)), ur = U.indexOf(uz(zr0));
    // 前後保桿側緣在高度 y 的前後位置（用實際取樣的折線，網格才不會和它交叉）
    var rim = function (i0, i1) { var d = i1 > i0 ? 1 : -1; return function (y) { var q = i0; while (q !== i1 && C[U[q + d]][1] > y) q += d; if (q === i1) return C[U[i1]][0]; var a = C[U[q]], b = C[U[q + d]]; return lerp(a[0], b[0], a[1] > b[1] ? clamp((a[1] - y) / (a[1] - b[1]), 0, 1) : 0); }; }, rimF = rim(U.indexOf(K[1]), 0), rimR = rim(U.indexOf(K[6]), nU - 1);
    function bottom(z) { var y = sill; [FZ, RZ].forEach(function (c) { var d = z - c; if (Math.abs(d) < ra) y = Math.max(y, HY + Math.sqrt(ra * ra - d * d)); }); return y; }
    var La = 0, Lb = 0, acc = []; for (i = uf; i > 0; i--) { acc[i] = La; La += Math.hypot(C[U[i]][0] - C[U[i - 1]][0], C[U[i]][1] - C[U[i - 1]][1]); } acc[0] = La; for (i = ur; i < nU - 1; i++) { acc[i] = i === ur ? 0 : acc[i]; acc[i + 1] = Lb += Math.hypot(C[U[i]][0] - C[U[i + 1]][0], C[U[i]][1] - C[U[i + 1]][1]); }
    var yF = Math.max(sill + (B.toe || 0), Math.min(C[0][1] - .012, HY - .12)), yR = Math.max(sill, Math.min(C[N - 1][1] - .012, HY - .12)); // 保桿下緣到輪拱前保持水平，不會在輪拱邊垂下一個尖角
    // 保桿兩角的下緣：圓角會往上捲，捲起來的地方要補到和側面下緣一樣低，不然車角底下會缺一塊
    var eF = Math.min(C[0][1], Math.max(yF, C[0][1] + rad(0) * NN[0][1])), eR = Math.min(C[N - 1][1], Math.max(yR, C[N - 1][1] + rad(N - 1) * NN[N - 1][1]));
    var set = function (i, k, x, y, z) { var o = (i * rows + k) * 3; ZY[o / 3 * 2] = z; ZY[o / 3 * 2 + 1] = y; if (B.warp) { var w = B.warp(x, y, z); x = w[0]; y = w[1]; z = w[2]; } G[o] = x; G[o + 1] = y; G[o + 2] = z; };
    for (i = 0; i < nU; i++) {
      var q = U[i], c = C[q], e = E[q], r = rad(q), nn = NN[q], xe = X(c[0], c[1]) - r, kk = 0; vs.forEach(function (v) { set(i, kk++, v * xe, P[q][1] - crown(q) * Math.pow(v, pc) + hump[q] * v * v * v + (B.top ? B.top(v * xe, P[q][0], q, K) : 0), P[q][0] - bow(q) * Math.pow(v, pb)); });
      var end = i === 0 || i === nU - 1, yE = i ? eR : eF; for (j = 1; j <= arcN; j++) { var th = j / arcN * Math.PI / 2, ya = c[1] + r * Math.cos(th) * nn[1]; if (end) ya = Math.min(ya, lerp(c[1] + r * nn[1], yE, j / arcN)); set(i, kk++, xe + r * Math.sin(th) - (end ? (xe + r - X(c[0], yE)) * j / arcN : 0), ya, c[0] + r * Math.cos(th) * nn[0]); }
      var Bz, By, z0 = null, t, f0, rm; if (i < uf) { t = acc[i] / La; z0 = C[U[uf]][0]; rm = rimF; By = lerp(yF, eF, t * t); } else if (i > ur) { t = acc[i] / Lb; z0 = C[U[ur]][0]; rm = rimR; By = lerp(yR, eR, t * t); } else { Bz = c[0]; By = i === uf || Bz > FZ + ra ? yF : i === ur || Bz < RZ - ra ? yR : bottom(Bz); } if (z0 !== null) By = Math.min(By, c[1]); /* 車尾往下收的車，側面下緣不可以高過上緣 */
      var bl = belt(c[0]), hh = Math.max(0, c[1] - bl), my = Math.min(bl, c[1]), mz = c[0] + (B.shear ? B.shear(c[0]) * hh : 0); H.push(hh);
      // 車窗以上：由稜邊往下 = 窗框、玻璃三格、膠條；接著腰線以下到側裙
      var fr = Math.min(B.frame || .045, hh * .4), se = Math.min(.016, hh * .3), Y = [c[1] - fr, 0, 0, 0, bl + se, my]; Y[1] = lerp(Y[0], Y[4], .25); Y[2] = lerp(Y[0], Y[4], .5); Y[3] = lerp(Y[0], Y[4], .75); if (hh <= 0) Y = [my, my, my, my, my, my];
      Y.forEach(function (y) { var tt = hh > 0 ? (c[1] - y) / hh : 1, zz = lerp(c[0], mz, tt); if (end) y = Math.min(y, yE); set(i, kk++, X(zz, y), y, zz); });
      var sc = -1, ez = function (s) { return s * .75 + .25 * s * s * (3 - 2 * s); }; if (B.clad) { sc = q <= qf || q >= qr ? 0 : By >= B.clad ? 1 : clamp((my - B.clad) / Math.max(.001, my - By), 0, 1); }
      if (z0 !== null) { f0 = rm(my) - z0; f0 = Math.abs(f0) < 1e-4 ? 1 : clamp((mz - z0) / f0, 0, 1); } // 保桿側面：每一條直線在同一高度的比例都照順序排，所以不會互相交叉
      // 輪拱旁邊的橫線要沿著輪拱的高度走：前 9 排到輪拱邊為止，剩下 4 排才往下到側裙。不這樣的話，輪拱內外兩條直線的高度會突然差 20 公分，被拉斜的細長格子就是一條摺痕
      var zr = z0 === null ? c[0] : z0 + (rm(By) - z0) * t, da = Math.min(Math.abs(zr - FZ), Math.abs(zr - RZ)) - ra, su = z0 === null && da < 0 && i !== uf && i !== ur ? 1 : clamp((my - lerp(HY, lerp(my, By, ez(JC / low)), S(0, .3, da))) / Math.max(.001, my - By), .02, 1);
      for (j = 1; j <= low; j++) { var s = sc < 0 ? j <= JC ? su * ez(j / JC) : su + (1 - su) * (j - JC) / (low - JC) : j <= JC ? sc * j / JC : sc + (1 - sc) * (j - JC) / (low - JC), yy = end ? Math.min(my, By) : lerp(my, By, s), z2 = z0 === null ? lerp(mz, Bz, s) : z0 + (rm(yy) - z0) * lerp(f0, t, s); set(i, kk++, X(z2, yy), yy, z2); }
    }
    // 法線：整張網格一起算，所以零件之間的光影是連續的
    var ix = [], cell = [], tri = function (i, k) { return i * rows + k; }; for (i = 0; i < nU - 1; i++) for (k = 0; k < rows - 1; k++) cell.push([i, k]);
    // 彎角旁邊偶爾還有往回折的碎三角形，它的位置已經被旁邊的格子蓋住：不要畫，也不要讓它影響法線
    var FN = [], drop = {}, fn = function (a, b, c) { a *= 3; b *= 3; c *= 3; var ux = G[b] - G[a], uy = G[b + 1] - G[a + 1], uw = G[b + 2] - G[a + 2], vx = G[c] - G[a], vy = G[c + 1] - G[a + 1], vw = G[c + 2] - G[a + 2]; return [uy * vw - uw * vy, uw * vx - ux * vw, ux * vy - uy * vx]; }, k0 = vs.length - 1, side = 0;
    cell.forEach(function (c, q) { var a = tri(c[0], c[1]), d = a + rows; FN[q] = [fn(a, d, a + 1), fn(a + 1, d, d + 1)]; if (c[1] >= k0 + arcN) side += FN[q][0][0] + FN[q][1][0]; });
    cell.forEach(function (c, q) {
      var a = tri(c[0], c[1]), d = a + rows; FN[q].forEach(function (f, h) {
        if (c[1] >= k0 + arcN) { if (f[0] * side < 0) drop[q * 2 + h] = 1; } else if (c[1] >= k0) { var m = [0, 0, 0], l = Math.hypot(f[0], f[1], f[2]); for (var u = Math.max(0, c[0] - 2); u <= Math.min(nU - 2, c[0] + 2); u++) FN[u * (rows - 1) + c[1]].forEach(function (e) { m[0] += e[0]; m[1] += e[1]; m[2] += e[2]; }); if (l < 2e-4 && f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < -.3 * l * Math.hypot(m[0], m[1], m[2])) drop[q * 2 + h] = 1; }
      });
      if (!drop[q * 2]) ix.push(a, d, a + 1); if (!drop[q * 2 + 1]) ix.push(a + 1, d, d + 1);
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G, 3)); g.setIndex(ix); g.computeVertexNormals(); var NO = g.attributes.normal.array; for (i = 0; i < nU; i++) { NO[tri(i, 0) * 3] = 0; }
    // 收成一點的那幾條直線位置相同，法線也要相同，不然會多一條摺痕
    for (k = 0; k < rows; k++) for (i = 0; i < nU - 1; i = j) { var o1 = tri(i, k) * 3, sx = 0, sy = 0, sz = 0; for (j = i; j < nU; j++) { q0 = tri(j, k) * 3; if (Math.abs(G[q0] - G[o1]) + Math.abs(G[q0 + 1] - G[o1 + 1]) + Math.abs(G[q0 + 2] - G[o1 + 2]) > 1e-6) break; sx += NO[q0]; sy += NO[q0 + 1]; sz += NO[q0 + 2]; } if (j - i > 1) { var nl = Math.hypot(sx, sy, sz) || 1; for (q0 = i; q0 < j; q0++) { NO[tri(q0, k) * 3] = sx / nl; NO[tri(q0, k) * 3 + 1] = sy / nl; NO[tri(q0, k) * 3 + 2] = sz / nl; } } }
    var ori = 0; for (i = 0; i < nU; i++) if (U[i] > K[1] && U[i] < K[5]) ori += NO[tri(i, 0) * 3 + 1]; ori = ori < 0 ? -1 : 1; if (ori < 0) for (i = 0; i < NO.length; i++) NO[i] *= -1;
    // 腰線以下的車側，每一點都在曲面 X(z, y) 上：法線直接從曲面算（前後上下各取 5 公分，順便抹平），細長的格子就不會變成假的摺痕
    var at = function (z, y) { var x = X(z, y); return B.warp ? B.warp(x, y, z) : [x, y, z]; };
    for (i = 1; i < nU - 1; i++) for (k = vs.length + arcN + 6; k < rows; k++) { j = i * rows + k; var a1 = at(ZY[j * 2] + .05, ZY[j * 2 + 1]), a2 = at(ZY[j * 2] - .05, ZY[j * 2 + 1]), a3 = at(ZY[j * 2], ZY[j * 2 + 1] + .05), a4 = at(ZY[j * 2], ZY[j * 2 + 1] - .05), ux = a1[0] - a2[0], uy = a1[1] - a2[1], uw = a1[2] - a2[2], vx = a3[0] - a4[0], vy = a3[1] - a4[1], vw = a3[2] - a4[2], nx = vy * uw - vw * uy, ny = vw * ux - vx * uw, nz = vx * uy - vy * ux, nq = (nx < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1); NO[j * 3] = nx * nq; NO[j * 3 + 1] = ny * nq; NO[j * 3 + 2] = nz * nq; }
    // 每一格屬於哪個零件、什麼材質
    var bins = {}, nv = vs.length - 1, k1 = nv + arcN, k2 = k1 + 6; function add(part, mat, i, k, m, off) { var key = part + '|' + mat, b = bins[key] || (bins[key] = { p: [], n: [], ix: [], m: {} }); var id = [[i, k], [i, k + 1], [i + 1, k], [i + 1, k + 1]].map(function (c) { var s = tri(c[0], c[1]), h = s + (m < 0 ? '-' : '+') + (off || 0); if (b.m[h] === undefined) { b.m[h] = b.p.length / 3; var o = off || 0; b.p.push(m * (G[s * 3] - NO[s * 3] * o), G[s * 3 + 1] - NO[s * 3 + 1] * o, G[s * 3 + 2] - NO[s * 3 + 2] * o); b.n.push(m * NO[s * 3], NO[s * 3 + 1], NO[s * 3 + 2]); } return b.m[h]; }); var q = (i * (rows - 1) + k) * 2, w = m * ori > 0; if (!drop[q]) b.ix.push(id[0], id[w ? 2 : 1], id[w ? 1 : 2]); if (!drop[q + 1]) b.ix.push(id[1], id[w ? 2 : 3], id[w ? 3 : 2]); }
    var dA = D[0], dZ = D[D.length - 1], jam = {}; for (i = 0; i < nU - 1; i++) {
      for (var s = 0; s < 6 && U[i] >= K[s + 1]; s++); var zc = (C[U[i]][0] + C[U[i + 1]][0]) / 2, line = i > uf && i < ur && D.some(function (d) { return Math.abs(zc - d) < .0062; }), indoor = zc < dA && zc > dZ, hm = Math.min(H[i], H[i + 1]);
      for (k = 0; k < rows - 1; k++) {
        var part = 'body', mat = 'paint', inn = false;
        if (k < nv) { var v = vs[k]; if (s === 1) { if (U[i] >= K[2] - 5) mat = 'trim'; else if (v < .905 && U[i] > K[1]) part = 'hood'; else if (v === .905 && U[i] > K[1]) mat = 'trim'; if (mat === 'trim' && v > .94) mat = 'paint'; if (v < .905 && U[i] === K[1]) mat = 'trim'; } // 引擎蓋四周的縫：約 8 公釐
          else if (s === 2) { if (v < .94) { mat = U[i] < K[2] + 3 || v >= .905 ? 'trim' : 'glass'; if (mat === 'glass') part = 'glassF'; else if (v >= .905 && U[i] >= K[2] + 3) inn = true; /* 內襯包到玻璃邊的圓框底下，角落才不會露出黑洞 */ } else inn = true; }
          else if (s === 3) { mat = B.rm || 'paint'; if (mat === 'glass') { part = 'glassB'; if (v >= .905) { mat = 'trim'; part = 'body'; inn = true; /* 玻璃車頂的黑框底下也包內襯，從車裡看才不會露出鋼板 */ } } else inn = true; }
          else if (s === 4 && !B.noRG) { if (v < .905) { mat = U[i] < K[4] + 3 || U[i] >= K[5] - 3 || v >= .85 ? 'trim' : 'glass'; if (mat === 'glass') part = 'glassB'; } else inn = true; }
          else if (s === 5 && B.bed && v < B.bed) continue; }
        else if (k < k1) { if (s === 3 && B.rm && B.rm !== 'glass') mat = B.rm; inn = s > 1 && s < 5; }
        else if (k < k2) { if (hm <= 0 && Math.max(H[i], H[i + 1]) <= 0) continue; var row = k - k1, win = i > uf && zc > B.wr && !(B.pil || []).some(function (p) { return zc < p[0] && zc > p[1]; }); inn = true; if (row === 0) mat = B.fm || 'paint'; else if (hm < .07 || row === 5) mat = zc > B.wr - .02 ? 'trim' : 'paint'; else if (win) { mat = 'glass'; part = indoor ? 'doorL' : 'glassS'; } else mat = zc > B.wr ? 'trim' : 'paint'; if (mat === 'glass') { part = indoor ? 'glassL' : 'glassS'; inn = false; } else if (indoor) part = 'doorL'; if (B.bed && zc < B.wr) inn = false; }
        else { if (line) mat = 'trim'; else if (indoor) { part = 'doorL'; inn = true; } if (B.clad && !line && k - k2 >= JC) mat = 'panel'; }
        if (B.clad && (U[i + 1] <= qf || U[i] >= qr)) { mat = 'panel'; inn = false; }
        if (k >= k1 - 1 && k <= k2) jam[i * rows + k] = inn ? part : mat === 'glass' ? 1 : 0;
        [1, -1].forEach(function (m) { var pp = m < 0 ? part.replace(/L$/, 'R') : part; add(pp, mat, i, k, m, mat === 'glass' && k >= nv ? .006 : 0); if (inn && k !== undefined) add(pp, 'panel', i, k, m, .022); });
      }
    }
    // 窗框的厚度：外框和內襯差 2.2 公分，貼著玻璃的那一邊要封起來，斜斜看過去窗柱才是實心的
    for (i = 0; i < nU - 1; i++) for (k = k1; k < k2; k++) if (jam[i * rows + k] === 1) [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]].forEach(function (e) {
      var ni = i + e[0], nk = k + e[1], pt = jam[ni * rows + nk]; if (ni < 0 || typeof pt !== 'string' || drop[(ni * (rows - 1) + nk) * 2] && drop[(ni * (rows - 1) + nk) * 2 + 1]) return;
      var A = tri(i + e[2], k + e[3]) * 3, Z = tri(i + e[4], k + e[5]) * 3, u = [G[Z] - G[A], G[Z + 1] - G[A + 1], G[Z + 2] - G[A + 2]], w = [NO[A] + NO[Z], NO[A + 1] + NO[Z + 1], NO[A + 2] + NO[Z + 2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) return;
      var c0 = tri(i, k) * 3, c1 = tri(i + 1, k + 1) * 3, d = 0, q; for (q = 0; q < 3; q++) d += n[q] * (G[c0 + q] + G[c1 + q] - G[A + q] - G[Z + q]); d = (d < 0 ? -1 : 1) / l; /* 朝著玻璃那一側 */
      [1, -1].forEach(function (m) {
        var b = bins[(m < 0 ? pt.replace(/L$/, 'R') : pt) + '|panel'], v = b.p.length / 3; [[A, 0], [Z, 0], [A, .022], [Z, .022]].forEach(function (r) { b.p.push(m * (G[r[0]] - NO[r[0]] * r[1]), G[r[0] + 1] - NO[r[0] + 1] * r[1], G[r[0] + 2] - NO[r[0] + 2] * r[1]); b.n.push(m * n[0] * d, n[1] * d, n[2] * d); });
        // 四邊形 A→Z→內側：它的正面是 u × (−w)，也就是 −n
        if (m * d < 0) b.ix.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); else b.ix.push(v, v + 2, v + 1, v + 2, v + 3, v + 1);
      });
    });
    var out = []; for (var key in bins) { var b = bins[key], gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); gg.setIndex(b.ix); var q = key.split('|'); out.push({ part: q[0], mat: q[1], g: gg }); }
    // 輪拱內緣、內襯與車底
    var px = { paint: [[], []], panel: [[], []] }, strip = function (mat, A, Bb) { var o = px[mat], n0 = o[0].length / 3; for (var i = 0; i < A.length; i++) o[0].push(A[i][0], A[i][1], A[i][2], Bb[i][0], Bb[i][1], Bb[i][2]); for (i = 0; i < A.length - 1; i++) o[1].push(n0 + i * 2, n0 + i * 2 + 2, n0 + i * 2 + 1, n0 + i * 2 + 1, n0 + i * 2 + 2, n0 + i * 2 + 3); };
    /* 輪心以上是半圓；輪心以下跟著車殼的邊直直往下，兩張網格的邊才會重合，不會在保桿下緣多出一片尖角 */
    var zA = C[U[uf]][0], zB = C[U[ur]][0]; for (i = uf; i < ur; i++) { var zq = C[U[i]][0]; if (zq > FZ + ra) zA = zq; else if (zq < RZ - ra) { zB = zq; break; } }
    var lip = function (c) { var L = [], f = c === FZ, a = f ? [zA, yF] : [c + ra, sill], b = f ? [c - ra, sill] : [zB, yR], t; for (t = 0; t < 4; t++) L.push([lerp(a[0], c + ra, t / 4), lerp(a[1], HY, t / 4), 1]); for (t = 0; t <= 20; t++) L.push([c + Math.cos(t / 20 * Math.PI) * ra, HY + Math.sin(t / 20 * Math.PI) * ra, Math.cos(t / 20 * Math.PI)]); for (t = 3; t >= 0; t--) L.push([lerp(b[0], c - ra, t / 4), lerp(b[1], HY, t / 4), -1]); return L; };
    [1, -1].forEach(function (m) { [FZ, RZ].forEach(function (c) { var A = [], A2 = [], A3 = [], A4 = [], z, LP = lip(c); for (var t = 0; t < LP.length; t++) { var y = LP[t][1]; z = LP[t][0]; var x = X(z, y); A.push([m * x, y, z]); A2.push([m * (x - .055), y, z]); A3.push([m * .6, y, z]); A4.push([m * .6, sill + .006, c + LP[t][2] * .05]); } strip(B.clad ? 'panel' : 'paint', A, A2); strip('panel', A2, A3); strip('panel', A3, A4); });
      var s1 = [], s2 = []; for (var t = 0; t <= 20; t++) { var z = lerp(FZ - ra, RZ + ra, t / 20); s1.push([m * X(z, sill), sill, z]); s2.push([m * .3, sill - .03, z]); } strip('panel', s1, s2); });
    var fl = [], fr2 = [], sf = raster(G, ix); for (i = 0; i <= 12; i++) { var zz = lerp(P[0][0] - .02, P[N - 1][0] + .02, i / 12), ww = zz > FZ - ra && zz < FZ + ra || zz < RZ + ra && zz > RZ - ra ? .62 : Math.max(.3, X(zz, sill) - (zz > FZ ? bow(0) * .9 : zz < RZ ? -bow(N - 1) * .9 : .02)); var fy = sill + .012 + .09 * S(4, 6, Math.abs(i - 6)); if (i % 12 === 0) for (; ww > .2; ww -= .02) { var ze = i ? sf.rear(ww, fy) : sf.front(ww, fy); if (ze !== null && (i ? ze < zz - .015 : ze > zz + .015)) break; } /* 前後兩端不可以從保桿的轉角戳出來 */ fl.push([-ww, fy, zz]); fr2.push([ww, fy, zz]); } strip('panel', fl, fr2);
    for (key in px) if (px[key][0].length) { gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(px[key][0], 3)); gg.setIndex(px[key][1]); gg.computeVertexNormals(); out.push({ part: 'body', mat: key, g: gg, aux: true }); }
    return { list: out, s: sf, X: X, P: P, K: K, F: P[K[1]][0], sill: sill };
  }
  /* 四個方向的深度圖：外掛件（車燈、水箱罩、飾條）用它查出車殼表面，貼得比找最近頂點準 */
  function raster(G, ix) {
    var q = .0125, V = { front: [0, 1, 2, 1], rear: [0, 1, 2, -1], top: [0, 2, 1, 1], side: [1, 2, 0, 1] }, out = {};
    Object.keys(V).forEach(function (n) {
      var d = V[n], u0 = d[0] === 1 ? 0 : -.1, v0 = d[1] === 2 ? -2.8 : 0, nu = Math.ceil((d[0] === 1 ? 2.1 : 1.3) / q), nv = Math.ceil((d[1] === 2 ? 5.6 : 2.1) / q), M = null;
      function fill() { M = new Float32Array(nu * nv).fill(-99); // 第一次查這個方向時才算（有的只會用到俯視圖）
      var g = G instanceof Float64Array ? G : Float64Array.from(G), I = ix instanceof Uint32Array ? ix : Uint32Array.from(ix); // 連續的數字陣列算起來快；要用的時候才轉，蓋到一半還會再加東西進來
      var d0 = d[0], d1 = d[1], d2 = d[2], sg = d[3], off = d0 === 0 ? u0 - q * .51 : -1e9, nt = I.length;
      for (var t = 0; t < nt; t += 3) {
        var a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = g[a + d0], bx = g[b + d0], cx = g[c + d0]; if (ax < off && bx < off && cx < off) continue; /* 右半邊不在圖上（左右對稱） */
        ax = (ax - u0) / q; bx = (bx - u0) / q; cx = (cx - u0) / q; var ay = (g[a + d1] - v0) / q, by = (g[b + d1] - v0) / q, cy = (g[c + d1] - v0) / q, e1 = bx - ax, e2 = cy - ay, e3 = cx - ax, e4 = by - ay, D = e1 * e2 - e3 * e4; if (Math.abs(D) < 1e-6) continue; var az = g[a + d2] * sg, bz = g[b + d2] * sg - az, cz = g[c + d2] * sg - az;
        var y1 = Math.min(nv - 1, Math.floor(Math.max(ay, by, cy) + .5)), x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)), x1 = Math.min(nu - 1, Math.floor(Math.max(ax, bx, cx) + .5)), x, y, w1, w2, z, k;
        for (y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)); y <= y1; y++) for (x = x0; x <= x1; x++) { w1 = ((x - ax) * e2 - e3 * (y - ay)) / D; if (w1 < -.12) continue; w2 = (e1 * (y - ay) - (x - ax) * e4) / D; if (w2 < -.12 || w1 + w2 > 1.12) continue; w1 = w1 < 0 ? 0 : w1 > 1 ? 1 : w1; k = 1 - w1; w2 = w2 < 0 ? 0 : w2 > k ? k : w2; z = az + bz * w1 + cz * w2; k = y * nu + x; if (z > M[k]) M[k] = z; }
      } }
      out[n] = function (u, v) {
        if (!M) fill(); if (u < 0 && d[0] === 0) u = -u; u = (u - u0) / q; v = (v - v0) / q; var i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nu - 1 || j >= nv - 1) return null;
        var k = j * nu + i, a = M[k], b = M[k + 1], c = M[k + nu], e = M[k + nu + 1], best = Math.max(a, b, c, e), fu = u - i, fv = v - j, s = 0, w = 0, g, lim; if (best < -90) return null; lim = Math.max(-90, best - .12);
        if (a > lim) { g = (1 - fu) * (1 - fv); s += a * g; w += g; } if (b > lim) { g = fu * (1 - fv); s += b * g; w += g; } if (c > lim) { g = (1 - fu) * fv; s += c * g; w += g; } if (e > lim) { g = fu * fv; s += e * g; w += g; } return (w > .001 ? s / w : best) * d[3];
      };
    });
    return out;
  }
  /* 內裝沿用高精度車模：整組移到這台車的座艙位置，再收進車殼裡面 */
  function inside(e, B, R) {
    var g = e.g.clone(), p = g.attributes.position, st = e.part === 'steer', dr = /^door/.test(e.part), mir = /^mirror/.test(e.part), s = R.s; for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (mir) { var m = e.part === 'mirrorL' ? 1 : -1; p.setXYZ(i, x + m * (B.mir[0] - .86 - (B.mirX || 0)), y + B.mir[1] - .84, z + B.mir[2] - .4); continue; }
      y += B.up * (st ? 1 : S(-1.7, -1, z)); z += B.dz * (st ? 1 : S(-1.75, -.9, z)); if (st) { p.setXYZ(i, x, y, z); continue; }
      y = Math.max(y, z < RZ - RA ? .44 : R.sill + .05); /* 內裝不可以露到車底，也不可以切進輪子 */ var lim = 9; if (dr) [FZ, RZ].forEach(function (c) { lim = Math.min(lim, .57 + Math.max(0, Math.hypot(z - c, Math.max(0, y - HY)) - RA - .06) * 1.6); }); else if (y < HY + RA + .04) [FZ, RZ].forEach(function (c) { var m = .57 + Math.max(0, Math.abs(z - c) - RA - .06) * 1.6; if (Math.abs(x) > m) x = x > 0 ? m : -m; }); /* 靠近輪拱的地方慢慢往內收，跨過去的長三角形才不會戳進輪拱 */
      var t = s.top(Math.abs(x), z), ax = Math.abs(x); if (t !== null) y = Math.min(y, t - .045); var w = s.side(clamp(y, .3, 1), clamp(z, -1.7, 1.7)); if (dr) { if (w !== null) lim = Math.min(lim, w - .05); if (lim < .863) x = (x > 0 ? 1 : -1) * (lim - (.863 - ax) * Math.max((lim - .72) / .143, .3)); /* 門板內襯好幾層疊在一起：整組按比例壓薄，不可以全部切平到同一個平面，那樣後面的會穿出來 */ } else if (w !== null && ax > w - .05) x = (x > 0 ? 1 : -1) * (w - .05); if (y > .8 && ax > .6) y = Math.min(y, B.beltY || 9); p.setXYZ(i, x, y, z);
    } g.computeBoundingSphere(); g.boundingSphere.radius += .8; return g;
  }
  var KEEP = { int1: 1, int2: 1, mat: 1, accent: 1, hard: 1, dash: 1 };
  BODY.raster = raster;
  BODY.has = function (id) { return !!BODY.spec[id]; };
  BODY.make = function (id, base) {
    var B = BODY.spec[id], R = build(B), list = []; R.B = B; B.mirX = undefined; R.R = B.tail[B.tail.length - 1][0]; var gap = 9; base.forEach(function (e) { if (e.part !== 'mirrorL') return; var p = e.g.attributes.position; for (var i = 0; i < p.count; i++) { var w = R.s.side(p.getY(i) + B.mir[1] - .84, p.getZ(i) + B.mir[2] - .4); if (w !== null) gap = Math.min(gap, p.getX(i) + B.mir[0] - .86 - w); } }); B.mirX = gap < 9 ? gap + .012 : 0; /* 後照鏡的腳貼到車門上 */ base.forEach(function (e) { if (/^wheel/.test(e.part)) return; if (e.part === 'steer' || /^mirror/.test(e.part) || KEEP[e.mat] && (e.part === 'body' || /^door/.test(e.part))) { if (typeof Cabin !== 'undefined' && e.part === 'body') { if (e.mat === 'int2') return; if (e.mat === 'accent' || e.mat === 'int1' || e.mat === 'mat') { var c = { part: e.part, mat: e.mat, g: inside(e, B, R) }; c.g.setIndex(Cabin.clear(e, true)); list.push(c); return; } } list.push({ part: e.part, mat: e.mat, g: inside(e, B, R) }); } });
    R.list.forEach(function (e) { var n = e.g.attributes.position.count; ['uv', 'uv1'].forEach(function (k) { e.g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }); e.g.computeBoundingSphere(); e.g.boundingSphere.radius += .8; e.gen = true; list.push(e); }); R.out = list; return R;
  };
  BODY.spec = {}; BODY.kit = {}; BODY.sil = {}; BODY.FZ = FZ; BODY.RZ = RZ; BODY.RA = RA;
})();
