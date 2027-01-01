/* 空力套件：先量出每一台車車殼的真實輪廓（保險桿、門檻、後保桿、車尾上緣），
   前下巴、側裙、擴散器、尾翼再順著輪廓長出來，不管是超跑還是貨卡都貼著車身。
   座標跟車模一樣：x 左右、y 高度（0 = 地面）、z 前後（車頭為正）。 */
var Aero = (function () {
  var FZ = 1.3668, RZ = -1.2089, RA = .4, NT = 24, ZC = FZ + RA + .02, NZ = 14, ZA = FZ - RA - .05, ZB = RZ + RA + .05, NX = 14, WD = .56, cache = {};
  /* 量車殼：車頭做成一張深度圖（正面看過去，每一公分一格，記下最前面的 z）；門檻和車尾取表面上的點，
     每四個數一點：x、y、z、是不是玻璃。大塊的三角形中間也要有點，平的門板才量得到；很小的三角形取一個角就夠了 */
  var CW = 110, CH = 100, CQ = .01, CY = .03;
  function* scan(list) {
    var Z = { F: new Float32Array(CW * CH).fill(-9), lo: 9, M: [], W: [], H: 0 }, q = [0, 0, 0, 0, 0, 0, 0, 0, 0], F = Z.F, put = function (x, y, z, g) {
      x = Math.abs(x); if (x < .5 && y > Z.H) Z.H = y; if (z < ZA + .05 && z > ZB - .05 && x > .5) Z.M.push(x, y, z, g); if (z < -.8) Z.W.push(x, y, z, g);
    }, face = function () {
      var ax = Math.abs(q[0]) / CQ, ay = (q[1] - CY) / CQ, bx = Math.abs(q[3]) / CQ, by = (q[4] - CY) / CQ, cx = Math.abs(q[6]) / CQ, cy = (q[7] - CY) / CQ, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), x, y, k; for (k = 0; k < 9; k += 3) if (q[k + 2] > ZC && q[k + 1] > .04 && Math.abs(q[k]) < .9 && q[k + 1] < Z.lo) Z.lo = q[k + 1]; if (Math.abs(D) < 1e-5) return;
      for (y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)); y <= Math.min(CH - 1, Math.floor(Math.max(ay, by, cy) + .5)); y++) for (x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)); x <= Math.min(CW - 1, Math.floor(Math.max(ax, bx, cx) + .5)); x++) {
        var u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (u < -.12 || v < -.12 || u + v > 1.12) continue; u = clamp(u, 0, 1); v = clamp(v, 0, 1 - u); k = y * CW + x; var z = q[2] + (q[5] - q[2]) * u + (q[8] - q[2]) * v; if (z > F[k]) F[k] = z;
      }
    };
    for (const e of list) { one(e); yield; } return Z; function one(e) {
      if (/mirror|wheel|steer|wing/.test(e.part) || !(e.mat === 'glass' || (e.kit ? /^(paint|carbon)$/ : /^(paint|carbon|panel|trim)$/).test(e.mat))) return;
      var A = e.g.attributes.position.array, ix = e.g.index ? e.g.index.array : null, n = ix ? ix.length : A.length / 3, gl = e.mat === 'glass' ? 1 : 0, i, k, a, b;
      for (i = 0; i < n; i += 3) {
        for (k = 0; k < 3; k++) { var v = (ix ? ix[i + k] : i + k) * 3; q[k * 3] = A[v]; q[k * 3 + 1] = A[v + 1]; q[k * 3 + 2] = A[v + 2]; }
        if (q[2] > ZC - .15 || q[5] > ZC - .15 || q[8] > ZC - .15) { if (!gl) face(); if (Math.min(q[2], q[5], q[8]) > ZA + .05) continue; }
        var L = Math.max(Math.hypot(q[0] - q[3], q[1] - q[4], q[2] - q[5]), Math.hypot(q[3] - q[6], q[4] - q[7], q[5] - q[8]), Math.hypot(q[0] - q[6], q[1] - q[7], q[2] - q[8])), N = Math.min(40, Math.ceil(L / .035)) || 1;
        if (N === 1) { k = i / 3 % 3 * 3; put(q[k], q[k + 1], q[k + 2], gl); continue; }
        for (a = 0; a <= N; a++) for (b = 0; a + b <= N; b++) { var s = a / N, t = b / N, r = 1 - s - t; put(q[0] * r + q[3] * s + q[6] * t, q[1] * r + q[4] * s + q[7] * t, q[2] * r + q[5] * s + q[8] * t, gl); }
      }
    }
  }
  function all(g) { var r; while (!(r = g.next()).done); return r.value; } // 一口氣跑完
  /* 從前輪拱前緣的中心往 a 方向走，車頭表面在高度 y 的地方離中心多遠（沒有車殼就是 null） */
  function radius(F, a, y) {
    var j = clamp((y - CY) / CQ, 0, CH - 2), j0 = Math.floor(j), fj = j - j0, sn = Math.sin(a), cs = Math.cos(a), r, last = 0, at = function (x) {
      var u = x / CQ, i = Math.floor(u), fu = u - i, s = 0, w = 0; if (i > CW - 2) return -9; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { var z = F[(j0 + c[1]) * CW + i + c[0]], g = (c[0] ? fu : 1 - fu) * (c[1] ? fj : 1 - fj); if (z > -8 && g > 0) { s += z * g; w += g; } }); return w > .3 ? s / w : -9;
    };
    for (r = 1.16; r > 0; r -= .01) { var d = at(r * sn) - ZC - r * cs; if (d >= 0) return last > -.5 && last < 0 ? r + .01 * d / (d - last) : r; last = d; } return null;
  }
  function fill(A) { var n = A.length, i, a, b; for (i = 0; i < n; i++) if (A[i] === null) { for (a = i; a >= 0 && A[a] === null;) a--; for (b = i; b < n && A[b] === null;) b++; A[i] = a < 0 ? b < n ? A[b] : 0 : b >= n ? A[a] : A[a] + (A[b] - A[a]) * (i - a) / (b - a); } return A; }
  function med(A) { return A.map(function (v, i) { var L = [A[Math.max(0, i - 1)], v, A[Math.min(A.length - 1, i + 1)]].sort(function (a, b) { return a - b; }); return L[1]; }); }
  function soft(A) { return A.map(function (v, i) { return (A[Math.max(0, i - 1)] + v * 2 + A[Math.min(A.length - 1, i + 1)]) / 4; }); }
  function nul(n) { var A = []; while (n--) A.push(null); return A; }
  function up(A, i, v) { if (A[i] === null || v > A[i]) A[i] = v; } function dn(A, i, v) { if (A[i] === null || v < A[i]) A[i] = v; }

  // list：正在蓋的車殼（bodies.js、carshape.js 把原廠下巴併進車殼時用）；之後改裝直接拿記下來的結果
  function fit(id, list, Z0) {
    if (cache[id] && !list) return cache[id]; var Z = Z0 || all(scan(list || CarAssets.shape(id))), P = Z.F, n, a, i, k, E = cache[id] = { flat: !BODY.has(id) };
    // 車頭：以前輪拱前緣的中心為圓心，每個方向量出保險桿在每個高度的位置、最外緣、下緣
    var lo = E.lo = clamp(Z.lo, .1, .6), A = [], Y = [], T = []; E.R = [];
    for (k = 0; k <= NT; k++) { a = k / NT * Math.PI / 2; var L = [], C = []; for (i = 0; i < 57; i++) L.push(radius(P, a, lo + i * .01)); var r = 0; for (i = 0; i <= 20; i++) if (L[i] > r) r = L[i]; for (i = 0; i < 20 && !(L[i] > r - .07);) i++; Y.push(lo + i * .01); E.R.push(r); L = fill(L); for (i = 0; i < 16; i++) C.push(lerpA(L, 1.75 + i * 3.5)); T.push(C); }
    E.R = soft(E.R); E.Y = soft(med(Y)); for (i = 0; i < 16; i++) { C = soft(T.map(function (t) { return t[i]; })); C.forEach(function (v, k) { T[k][i] = v; }); } E.T = T;
    // 側面：兩個輪拱之間的門檻
    P = Z.M; n = P.length; var S = nul(NZ + 1), B = nul(NZ + 1), X = nul(NZ + 1), zi = function (z) { return Math.round((ZA - z) / (ZA - ZB) * NZ); };
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i + 1] < .62 && P[i + 2] < ZA + .05 && P[i + 2] > ZB - .05) up(S, clamp(zi(P[i + 2]), 0, NZ), P[i]); fill(S);
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i + 2] < ZA + .05 && P[i + 2] > ZB - .05) { k = clamp(zi(P[i + 2]), 0, NZ); if (P[i] > S[k] - .1) dn(B, k, P[i + 1]); } fill(B);
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i + 2] < ZA + .05 && P[i + 2] > ZB - .05) { k = clamp(zi(P[i + 2]), 0, NZ); if (P[i + 1] < B[k] + .1) up(X, k, P[i]); }
    E.X = soft(med(fill(X))); E.B = soft(med(B));
    // 車尾：後保桿的最後緣與下緣
    P = Z.W; n = P.length; var Q = nul(NX + 1), D = nul(NX + 1), xi = function (x) { return Math.round(x / WD * NX); }, rl = 9; E.rear = 0;
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i + 1] > .3 && P[i + 2] < E.rear) E.rear = P[i + 2];
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i + 2] < E.rear + .16 && P[i] < .5 && P[i + 1] > .06) rl = Math.min(rl, P[i + 1]);
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i] < WD + .03 && P[i + 2] < RZ && P[i + 1] < rl + .2) dn(Q, Math.min(NX, xi(P[i])), P[i + 2]); fill(Q);
    for (i = 0; i < n; i += 4) if (!P[i + 3] && P[i] < WD + .03 && P[i + 2] < RZ) { k = Math.min(NX, xi(P[i])); if (P[i + 2] < Q[k] + .08) dn(D, k, P[i + 1]); }
    E.Q = soft(med(Q)); E.D = soft(med(fill(D))); E.yd = E.D.slice(0, 11).sort(function (a, b) { return a - b; })[5];
    // 車尾上緣：尾翼的支架站在哪裡。掀背、休旅站在車頂後緣，其他站在行李廂蓋上
    var top = function (x0, z0) { var m = 0; for (var i = 0; i < n; i += 4) if (P[i + 1] > m && Math.abs(P[i] - x0) < .06 && Math.abs(P[i + 2] - z0) < .035) m = P[i + 1]; return m; }, H = Z.H;
    var za = E.rear + .13; if (top(.42, E.rear + .25) > H - .24) for (za = E.rear + .06; za < E.rear + .6 && top(.42, za) < H - .1;) za += .03;
    else { var hi = 0, zb; for (zb = E.rear + .04; zb < E.rear + .3; zb += .04) hi = Math.max(hi, top(.42, zb)); if (top(.42, za) < hi - .25) for (za = E.rear + .06; za < E.rear + .3 && top(.42, za) < hi - .06;) za += .02; } // 車尾有凸出的保險桿：往前找到尾門
    E.px = .42; if (top(.42, za + .16) < top(.42, za) - .2) { E.px = .8; za += .1; } // 貨斗是空的：支架改站在兩側的圍欄上
    E.za = za; E.deck = top(E.px, za) || .9;
    var U = nul(NX + 1), V = nul(NX + 1); for (k = 0; k <= NX; k++) U[k] = top(k / NX * .66, za) || E.deck; for (i = 0; i < n; i += 4) if (P[i] < .69) { k = Math.min(NX, Math.round(P[i] / .66 * NX)); if (P[i + 1] > U[k] - .05) dn(V, k, P[i + 2]); } E.U = soft(med(U)); E.V = soft(med(fill(V)));
    return E;
  }

  /* 沿著路徑掃出一條有截面的零件。at(i, j) 給第 i 站、截面第 j 點；hard[j] 是稜角 */
  function sweep(n, m, at, hard, cap) {
    var P = [], I = [], In = [], Out = [], i, j, k = 0; for (j = 0; j < m; j++) { In[j] = k++; Out[j] = hard[j] ? k++ : In[j]; }
    for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var p = at(i, j); P.push(p[0], p[1], p[2]); if (hard[j]) P.push(p[0], p[1], p[2]); }
    for (i = 0; i < n - 1; i++) for (j = 0; j < m; j++) { var a = i * k + Out[j], b = i * k + In[(j + 1) % m], c = a + k, d = b + k; I.push(a, b, c, b, d, c); }
    if (cap) [0, n - 1].forEach(function (i) { var f = cap(i), o = P.length / 3; for (j = 0; j < m; j++) { var p = at(i, j); P.push(p[0], p[1], p[2]); } THREE.ShapeUtils.triangulateShape(f.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), []).forEach(function (t) { I.push(o + t[0], o + t[1], o + t[2]); }); });
    return geo(P, I);
  }
  function plateX(pts, th) { var s = new THREE.Shape(); pts.forEach(function (p, i) { i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); }); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: .0015, bevelSize: .002, bevelSegments: 1 }).translate(0, 0, -th / 2).rotateY(-Math.PI / 2); } // pts：(z, y)，厚度往 x
  function lerpA(A, f) { f = clamp(f, 0, A.length - 1); var i = Math.floor(f), t = f - i; return A[i] + (A[Math.min(i + 1, A.length - 1)] - A[i]) * t; }

  /* 原廠空力件：[前下巴, 側裙, 擴散器] 的材質；併進車殼一起畫，不會多花時間。改裝件比原廠件大一圈，會直接蓋過去 */
  var STOCK = { fr: ['carbon', 'trim', 'carbon'], ff: ['trim', 'trim', 'trim'], muscle: ['trim', 'trim', 0], rally: [0, 'trim', 0], gt: ['carbon', 'carbon', 'carbon'], lite: ['trim', 'trim', 0], t86: ['trim', 'trim', 0], r9: ['carbon', 'carbon', 'carbon'], ev: ['carbon', 'trim', 'carbon'], sky: ['carbon', 'carbon', 'carbon'], vapor: ['carbon', 'carbon', 'carbon'], kei: ['accentp', 'accentp', 0], drift: ['carbon', 'carbon', 'carbon'] };
  ['awd', 'proto', 'f2', 'v12', 'hyper', 'wasp'].forEach(function (k) { STOCK[k] = ['carbon', 'carbon', 'carbon']; });
  function* stock(id, list, push) { var m = STOCK[id]; if (!m) return; const Z = yield* scan(list), E = fit(id, list, Z); yield; for (let i = 0; i < 3; i++) if (m[i]) { [lip, skirt, diffuser][i](E, 0, function (g) { push(m[i], g); }); yield; } }

  // 前下巴：0 原廠、1 街道下巴、2 賽道分流板、3 GT 分流板（端板、拉桿、兩片擾流小翼）
  function lip(E, lv, add) {
    var out = [.018, .032, .07, .11][lv], in0 = lv ? 0 : .002, N = NT * 2 + 1, yT = Math.max(E.lo - .001, .094), pt = [], i;
    for (i = 0; i < N; i++) { var a = (i - NT) / NT * Math.PI / 2, r = E.R[Math.abs(i - NT)] + .002 - in0; pt.push([Math.sin(a) * r, ZC + Math.cos(a) * r]); }
    var nr = pt.map(function (p, i) { var a = pt[Math.max(0, i - 1)], b = pt[Math.min(N - 1, i + 1)], x = b[1] - a[1], z = -(b[0] - a[0]), l = Math.hypot(x, z) || 1; return [-x / l, -z / l]; });
    // 上緣貼著保險桿在那個高度的真正表面，再往外斜到板子
    var H = E.Y.map(function (y) { return clamp(y - yT + .02, .046, .068); }), top = [], ds = function (i) { return E.R[i] * Math.PI / 2 / NT * .05; }; for (i = 0; i < 3; i++) H = soft(H); for (i = 1; i <= NT; i++) H[i] = Math.max(H[i], H[i - 1] - ds(i)); for (i = NT; i--;) H[i] = Math.max(H[i], H[i + 1] - ds(i)); for (i = 0; i <= NT; i++) top.push(Math.min(0, lerpA(E.T[i], (yT + H[i] - E.lo) / .035 - .5) - E.R[i])); top = soft(soft(top));
    // 六台超跑的保險桿下緣本來就有飾板和導風口：只在底下墊一片平板，不另外做一圈牆
    var sec = function (i) { var q = Math.abs(i - NT), o = out * (1 - .6 * smooth(NT * .72, NT, q)), h = H[q] - in0 * 2, t = top[q]; return [].concat(E.flat ? [[0, .02, -.1], [0, .013, -.03], [0, .007]] : [[-.014, h, t], [.005, h - .003, t], [.009, Math.min(.016, h * .4), t * .3]], [ [.02 + o * .16, .003], [o, -.001], [o + .003, -.008], [o - .006, -.017 + in0], [0, -.017 + in0, lv > 1 ? -.24 : -.12]]); };
    // d：沿外緣的法線往外；t：往圓心退多少（表面本來就是這樣量的）
    var at = function (i, d, y, t) { var p = pt[i], n = nr[i], rx = p[0], rz = p[1] - ZC, l = Math.hypot(rx, rz) || 1; t = Math.max(t || 0, -l * .8); return [p[0] + n[0] * d + rx / l * t, yT + y, p[1] + n[1] * d + rz / l * t]; };
    var ss = []; for (i = 0; i < N; i++) ss.push(sec(i)); add(sweep(N, 8, function (i, j) { var q = ss[i][j]; return at(i, q[0], q[1], q[2]); }, [1, 1, 0, 0, 1, 1, 1, 1], function (i) { return ss[i].map(function (q) { return [q[0] + (q[2] || 0), q[1]]; }); }));
    if (lv < 2) return;
    [1, -1].forEach(function (s) {
      var i0 = NT + s * Math.round(NT * .7), M = NT - Math.round(NT * .7) + 1, k = function (i) { return i0 + s * i; }, o = function (i) { return ss[k(i)][4][0] - .003; }, h = function (i) { return .004 + (lv > 2 ? .062 : .034) * smooth(0, .8, i / (M - 1)); };
      add(sweep(M, 4, function (i, j) { return at(k(i), o(i) + (j === 1 || j === 2 ? .006 : 0), j < 2 ? -.012 : h(i)); }, [1, 1, 1, 1], function () { return [[0, 0], [1, 0], [1, 1], [0, 1]]; }));
      // 擾流小翼：貼著保險桿側面往後上方掃
      for (var c = 0; c < lv - 1; c++) {
        var K = 9, y0 = .15 + c * .1, rr = function (t, y) { return lerpA(E.T[Math.round(NT * (.5 + .4 * t))], y / .035 - .5); }, ok = true, f; for (f = 0; f < K; f++) if (rr(f / (K - 1), y0) < E.R[Math.round(NT * (.5 + .4 * f / (K - 1)))] - .16) ok = false; if (!ok) continue;
        var ca = []; for (f = 0; f < K; f++) { var t = f / (K - 1), an = (.5 + .4 * t) * Math.PI / 2, yy = y0 + .012 + .05 * t * t, rq = rr(t, yy); ca.push([an, yy + yT, rq, .012 + (.058 - c * .008) * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .72)), .8)]); }
        add(sweep(K, 4, function (i, j) { var q = ca[i], r = q[2] + (j === 1 || j === 2 ? q[3] : -.03), y = q[1] + (j < 2 ? 0 : .007) + (j === 1 || j === 2 ? .008 : 0); return [Math.sin(q[0]) * r * s, y, ZC + Math.cos(q[0]) * r]; }, [1, 1, 1, 1], function () { return [[0, 0], [1, 0], [1, 1], [0, 1]]; }));
      }
      if (lv > 2) { var iA = NT + s * 5, A = at(iA, ss[iA][4][0] * .62, 0), ra = lerpA(E.T[5], .15 / .035 - .5) - .012, an2 = 5 / NT * Math.PI / 2, C = [Math.sin(an2) * ra * s, yT + .15, ZC + Math.cos(an2) * ra]; if (Math.hypot(A[0], A[2] - ZC) > ra - .005) rod(add, A, C, .005); }
    });
  }
  function rod(add, a, b, r) { var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A); add(new THREE.CylinderGeometry(r, r, d.length(), 8).applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)))); }

  // 側裙：沿著門檻，兩端收進輪拱
  function skirt(E, lv, add) {
    var in0 = lv ? 0 : .002, N = NZ + 1, o = .012 + .013 * lv, dp = .016 + .007 * lv, sec = function (i) { var e = Math.min(i, N - 1 - i), k = .3 + .7 * smooth(0, 2, e), kick = lv > 2 ? .045 * smooth(N - 4, N - 1, i) : 0; return [[-.02, .036], [.003, .034], [.004 + o * .35 * k, .006], [o * k, -.004 + kick], [o * k + .002, -.012 + kick], [o * k - .006, -dp * k], [-.09, -dp * k]]; };
    var ss = []; for (var i = 0; i < N; i++) ss.push(sec(i)); [1, -1].forEach(function (s) { add(sweep(N, 7, function (i, j) { var q = ss[i][j]; return [s * (E.X[i] + q[0] - in0), E.B[i] + q[1] - (j < 2 ? in0 : 0), ZA + (ZB - ZA) * i / (N - 1)]; }, [1, 1, 0, 1, 1, 1, 1], function (i) { return ss[i]; })); });
  }

  // 擴散器：從車底往後上方掀起的斜板，加上直立的導流片
  function diffuser(E, lv, add) {
    var L = lv ? .3 + .07 * lv : .55, N = NX * 2 + 1, W = lv ? WD : WD - .008, yb = E.yd, tail = lv ? .004 + .01 * lv : -.012, zr = function (x) { return lerpA(E.Q, Math.abs(x) / WD * NX); }, ye = function (x) { return clamp(lerpA(E.D, Math.abs(x) / WD * NX), yb - .03, yb + .05) + .008; }, x = function (i) { return (i / (N - 1) * 2 - 1) * W; };
    var S = [[-1, 0], [0, -1], [1, -1], [1, -.8], [0, -.8], [-1, .2]], dr = lv ? .058 : .02, pt = function (X, q) { var z = zr(X); return q === -1 ? [X, yb + .03, z + L + .14] : q === 0 ? [X, yb - dr, z + L] : [X, ye(X), z - tail]; }; // dr：最低的地方比保險桿低多少
    add(sweep(N, 6, function (i, j) { var p = pt(x(i), S[j][0]); return [p[0], p[1] - (j > 2 ? .012 : 0), p[2]]; }, [1, 1, 1, 1, 1, 1], function () { return [[0, 1], [1, 0], [2, 1], [2, .8], [1, -.2], [0, .8]]; }));
    var n = lv ? 1 + lv * 2 : 4, i; for (i = 0; i < n; i++) { var X = (i / (n - 1) * 2 - 1) * (W - .008), a = pt(X, 0), b = pt(X, 1), dy = b[1] - a[1], y1 = yb - (lv ? .062 + .006 * lv : .03); add(plateX([[a[2] - .05, a[1] - .008 + dy * .05 / (L + tail)], [b[2] + .012, b[1] - .008], [b[2] + .03, y1 + .012], [b[2] + .05, y1], [a[2] - .1, y1 + .004]], .008).translate(X, 0, 0)); }
  }

  // 尾翼：1 鴨尾、2 賽道尾翼、3 GT 雙層尾翼
  function wing(E, lv, ang, add) {
    if (lv === 1) { var N = NX * 2 + 1, sc = [[.075, -.006], [.035, .008], [.0, .034], [-.03, .056], [-.036, .052], [-.018, .02], [-.002, -.02]]; add(sweep(N, 7, function (i, j) { var u = i / (N - 1) * 2 - 1, k = Math.abs(u) * NX, e = 1 - .75 * smooth(.82, 1, Math.abs(u)); return [u * .66, lerpA(E.U, k) + sc[j][1] * e - (1 - e) * .012, lerpA(E.V, k) + .03 + sc[j][0]]; }, [1, 0, 0, 1, 1, 0, 1], function () { return sc; })); return; }
    var foil = function (span, ch, th, y, z, a) { var sh = new THREE.Shape(), n = 14, i, u; sh.moveTo(ch / 2, 0); for (i = 0; i <= n; i++) { u = i / n; sh.lineTo(ch / 2 - ch * u, th * .5 * Math.sin(Math.PI * Math.pow(u, 1.5))); } for (i = n; i >= 0; i--) { u = i / n; sh.lineTo(ch / 2 - ch * u, -th * 1.5 * Math.sin(Math.PI * Math.pow(u, 1.4))); } add(new THREE.ExtrudeGeometry(sh, { depth: span, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -span / 2).rotateY(Math.PI / 2).rotateX(Math.PI - a).translate(0, y, z)); };
    var hi = lv === 2 ? .2 : .32, sp = lv === 2 ? 1.5 : 1.76, ch = lv === 2 ? .26 : .32, y0 = E.deck, z0 = E.za, zw = z0 - .06; foil(sp, ch, .046, y0 + hi, zw, ang); if (lv === 3) foil(sp, .13, .026, y0 + hi + .075, zw - .16, ang + .36);
    [1, -1].forEach(function (s) {
      add(plateX([[z0 + .09, y0 - .03], [z0 - .06, y0 - .03], [zw - .055, y0 + hi - .022], [zw + .045, y0 + hi - .03]], .014).translate(s * E.px, 0, 0)); add(plateX([[z0 + .11, y0 - .012], [z0 - .08, y0 - .012], [z0 - .08, y0 + .006], [z0 + .11, y0 + .006]], .05).translate(s * E.px, 0, 0)); // 支架、底座
      var h = lv === 3 ? .1 : .068, c = ch / 2 + .05, zb = lv === 3 ? .09 : .02; add(plateX([[zw + c - .03, y0 + hi - h], [zw - c + .02, y0 + hi - h], [zw - c - zb, y0 + hi - h * .2], [zw - c - zb, y0 + hi + h * 1.05], [zw - c - zb + .025, y0 + hi + h * 1.2], [zw + c - .06, y0 + hi + h * .62], [zw + c, y0 + hi + h * .1]], .01).translate(s * (sp / 2 + .004), 0, 0)); // 端板
    });
  }
  return { fit: fit, stock: stock, lip: lip, skirt: skirt, diffuser: diffuser, wing: wing, rod: rod, sweep: sweep, plate: plateX };
})();
