/* 六台中置引擎車（隼、梟、鷹、鯊、彗、蜂）的車身：以高精度車模為底，用連續的空間變形改出不同比例，再加上各自的外掛件。
   變形只動輪拱以外的區域，輪子位置與物理一致；法線由變形的雅可比矩陣換算，光影不會破掉。
   其他車由 bodies.js 直接算出整張車殼；兩種做法共用這裡的外掛件工具。 */
var SHAPES = {};
(function () {
  var S = smooth;
  function curve(P) { return function (z) { var i = 0; if (z <= P[0][0]) return P[0][1]; while (i < P.length - 1 && P[i + 1][0] < z) i++; if (i >= P.length - 1) return P[P.length - 1][1]; var a = P[Math.max(i - 1, 0)][1], b = P[i][1], c = P[i + 1][1], d = P[Math.min(i + 2, P.length - 1)][1], t = (z - P[i][0]) / (P[i + 1][0] - P[i][0]); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }; }
  // 把座艙沿車長方向移動 d；rigid=整塊平移（方向盤、座椅）
  function cabin(x, y, z, d, rigid) {
    var xw = 1 - S(.7, .84, Math.abs(x)), s = rigid ? 1 : Math.max(S(.5, .72, y) * xw, S(.72, .85, y));
    var f = d < 0 ? S(2.05, 1.45, z) * S(-1.72, -.35, z) : S(2.0, 1.1, z) * S(-1.72, -.9, z); return z + d * s * f;
  }
  // 原始車模的中線高度
  var T0 = curve([[-1.79, .85], [-1.65, .9], [-1.4, .955], [-1, 1.01], [-.5, 1.05], [0, 1.055], [.3, 1.035], [.6, .985], [.9, .915], [1.2, .84], [1.5, .78], [1.8, .74]]);
  // 隼 V10：低矮、座艙前移、寬輪拱、長尾的中置超跑
  SHAPES.awd = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), z2 = cabin(x, y, z, .16, rigid), wide = S(.72, 1.0, ax) * (S(-.55, -.95, z) * S(-1.85, -1.5, z) * .06 + S(.8, 1.1, z) * S(2.0, 1.6, z) * .035);
    var low = -.055 * S(.78, 1.03, y) * S(1.4, .7, z) - .045 * S(.45, .75, y) * S(1.65, 2.15, z);
    o[0] = x + (x > 0 ? wide : -wide); o[1] = y + (rigid ? -.02 : low) + .03 * S(.6, .85, y) * S(.6, .9, ax) * S(-.6, -1.1, z) * S(-1.8, -1.55, z);
    o[2] = z2 + .1 * S(1.85, 2.2, z) * (1 - S(.35, .75, ax)) - .12 * S(-1.5, -1.79, z);
  };
  // 依「中線高度曲線」抬高或壓低車身上半部；inner = 座艙內裝整體升高量
  function lift(T1, inner, lo) { return function (x, y, z, rigid) { if (rigid) return inner * S(-1.7, -1, z); var t = T0(z), e = Math.max(S(.58, .8, Math.abs(x)), 1 - S(.55, .95, z)); return (T1(z) - t) * S(lo + (.7 - lo) * e, Math.max(t - .01 - .1 * (1 - e), .74 - .06 * (1 - e)), y); }; } // 引擎蓋中央從較低處開始抬，凹槽才不會皺起來
  // 梟 P1：低車鼻、泡型座艙、長尾的耐力原型車
  var LP = lift(curve([[-1.79, .78], [-1.65, .8], [-1.4, .835], [-1, .89], [-.6, .95], [-.2, .995], [.15, .99], [.45, .93], [.75, .83], [1.05, .74], [1.4, .69], [1.8, .63]]), -.03, .12);
  SHAPES.proto = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), z2 = cabin(x, y, z, .2, rigid), top = S(.72, .9, y), nar = rigid ? 0 : top * S(-1.75, -.9, z) * S(1.5, .8, z);
    var fend = S(.55, .8, ax) * S(.55, .75, y) * (S(.8, 1.2, z) * S(1.95, 1.6, z) * .1 + S(-.8, -1.1, z) * S(-1.79, -1.5, z) * .08), w = S(.72, 1, ax) * .045;
    o[0] = x * (1 - .2 * nar) + (x > 0 ? w : -w) * (rigid ? 0 : 1); o[1] = y + LP(x, y, z2, rigid) * (rigid ? 1 : 1 - .75 * S(.6, .85, ax)) - .11 * S(.05, .72, y) * S(1.6, 2.15, z) + fend; o[2] = z2 + .16 * nose * (1 - S(.4, .9, ax)) - .22 * S(-1.35, -1.79, z);
  };
  // 鷹 F2：低鼻、座艙前移、圓潤的後肩
  var LH = lift(curve([[-1.79, .9], [-1.65, .915], [-1.4, .93], [-1.05, .965], [-.7, 1.03], [-.35, 1.085], [0, 1.095], [.3, 1.06], [.6, .965], [.9, .85], [1.2, .76], [1.5, .7], [1.8, .655]]), .01, .42);
  SHAPES.f2 = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.7, 2.2, z), z2 = cabin(x, y, z, .14, rigid), w = S(.66, 1, ax) * (S(-.45, -.95, z) * S(-1.86, -1.45, z) * .075 + S(.8, 1.1, z) * S(2, 1.6, z) * .04), waist = .035 * S(.7, 1, ax) * S(-.75, -.35, z) * S(.75, .3, z);
    o[0] = x * (1 - .04 * nose) + (x > 0 ? w - waist : waist - w); o[1] = y + LH(x, y, z2, rigid) * (rigid ? 1 : 1 - .5 * S(.55, .85, ax) * S(.9, 1.4, z)) + .1 * S(.55, .8, y) * S(.5, .8, ax) * S(-.35, -.95, z) * S(-1.79, -1.45, z) + .055 * S(.52, .74, y) * S(.55, .8, ax) * S(.8, 1.25, z) * S(2.05, 1.65, z); o[2] = z2 + .06 * nose * (1 - S(.3, .8, ax));
  };
  // 鯊 V12：從車鼻到車頂一條斜線的楔形，長尾、鋒利車肩
  var LV = lift(curve([[-1.79, .88], [-1.65, .895], [-1.4, .92], [-1.05, .955], [-.7, .99], [-.35, 1.02], [0, 1.03], [.3, 1.005], [.6, .935], [.9, .85], [1.2, .765], [1.5, .69], [1.8, .615]]), -.015, .4);
  SHAPES.v12 = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.65, 2.2, z), z2 = cabin(x, y, z, .24, rigid), w = S(.68, .92, ax) * (S(-.4, -.8, z) * S(-1.9, -1.6, z) * .085 + S(.75, 1.0, z) * S(2.05, 1.75, z) * .05);
    o[0] = x * (1 + .07 * nose) + (x > 0 ? w : -w); o[1] = y + LV(x, y, z2, rigid) * (rigid ? 1 : 1 - .4 * S(.55, .85, ax) * S(.9, 1.4, z)) - .05 * S(.4, .7, y) * nose + .06 * S(.6, .8, y) * S(.55, .75, ax) * S(-.4, -.8, z) * S(-1.79, -1.5, z); o[2] = z2 + .16 * nose * (1 - .75 * S(.1, .85, ax)) - .12 * S(-1.45, -1.79, z);
  };
  // 彗 W16：圓潤厚實的極速車，前低後高、車尾像水滴收起
  var LW = lift(curve([[-1.79, .86], [-1.65, .92], [-1.4, .985], [-1.05, 1.055], [-.7, 1.115], [-.3, 1.15], [.05, 1.145], [.35, 1.09], [.62, .985], [.9, .88], [1.2, .8], [1.5, .745], [1.8, .695]]), .015, .46);
  SHAPES.hyper = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.7, 2.2, z), z2 = cabin(x, y, z, .12, rigid), w = S(.66, 1, ax) * (S(-.4, -.92, z) * S(-1.88, -1.5, z) * .1 + S(.78, 1.08, z) * S(2.02, 1.65, z) * .055), waist = .045 * S(.7, 1, ax) * S(-.7, -.3, z) * S(.6, .2, z);
    o[0] = x * (1 + .05 * nose) + (x > 0 ? w - waist : waist - w); o[1] = y + LW(x, y, z2, rigid) * (rigid ? 1 : 1 - .45 * S(.55, .85, ax) * S(.9, 1.4, z)) + .085 * S(.52, .74, y) * S(.52, .78, ax) * S(.8, 1.25, z) * S(2.1, 1.68, z) + .07 * S(.58, .82, y) * S(.5, .82, ax) * S(-.4, -1, z) * S(-1.79, -1.5, z); o[2] = z2 + .05 * nose * (1 - S(.2, .8, ax)) - .07 * S(-1.5, -1.79, z);
  };
  // 蜂 620：低矮小巧、輪拱鼓起、水滴座艙的賽道玩具
  var LQ = lift(curve([[-1.79, .8], [-1.65, .845], [-1.4, .88], [-1.05, .93], [-.7, .995], [-.35, 1.055], [0, 1.065], [.3, 1.025], [.6, .915], [.9, .79], [1.2, .72], [1.5, .68], [1.8, .62]]), -.005, .3);
  SHAPES.wasp = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.65, 2.2, z), z2 = cabin(x, y, z, .06, rigid), w = S(.7, 1, ax) * (S(-.7, -1, z) * S(-1.85, -1.55, z) + S(.88, 1.1, z) * S(1.98, 1.72, z)) * .05, waist = .11 * S(.66, 1, ax) * S(-.78, -.45, z) * S(.85, .5, z) * S(.75, .5, y), nar = rigid ? 0 : .09 * S(.72, .92, y) * S(-1.6, -.8, z) * S(1.4, .8, z);
    o[0] = x * (1 - .05 * nose - nar) + (x > 0 ? w - waist : waist - w); o[1] = y + LQ(x, y, z2, rigid) * (rigid ? 1 : 1 - .6 * S(.55, .85, ax)) + .075 * S(.5, .74, y) * S(.55, .8, ax) * (S(.85, 1.25, z) * S(2.05, 1.65, z) + S(-.75, -1.1, z) * S(-1.79, -1.5, z)); o[2] = (z2 > 1.75 ? 1.75 + (z2 - 1.75) * .82 : z2) + .08 * nose * (1 - S(.25, .8, ax)) + .08 * S(-1.4, -1.79, z);
  };
  var RIGID = { int1: 1, int2: 1, mat: 1, accent: 1, hard: 1, dash: 1 };
  function isRigid(e, x) { return e.part === 'steer' || e.part === 'mirrorL' || e.part === 'mirrorR' || (RIGID[e.mat] && e.part === 'body' && Math.abs(x) < .7); }

  function warpGeo(e, fn) {
    var g = e.g, p = g.attributes.position, n = g.attributes.normal, N = p.count, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], h = .002, i;
    var mir = e.part === 'mirrorL' ? 1 : e.part === 'mirrorR' ? -1 : 0, off = null; if (mir) { fn(mir * .86, .84, .4, o, false); off = [o[0] - mir * .86, o[1] - .84, o[2] - .4]; }
    // 座艙前移的車型，儀表台不能戳出引擎蓋：以變形後的中線高度當上限
    var top = null; if (e.part === 'body' && RIGID[e.mat]) { top = []; for (i = 0; i < 320; i++) { var z0 = .2 + i * .006; fn(0, T0(z0), z0, o, false); top.push([o[2], o[1]]); } }
    function ceil(z) { for (var i = 1; i < top.length; i++) if (top[i][0] >= z) return top[i][1]; return 9; }
    for (i = 0; i < N; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      if (off) { P[i * 3] = x + off[0]; P[i * 3 + 1] = y + off[1]; P[i * 3 + 2] = z + off[2]; Q[i * 3] = nx; Q[i * 3 + 1] = ny; Q[i * 3 + 2] = nz; continue; }
      var r = isRigid(e, x); fn(x, y, z, o, r); fn(x + h, y, z, a, r); fn(x, y + h, z, b, r); fn(x, y, z + h, c, r);
      for (var k = 0; k < 3; k++) { a[k] = (a[k] - o[k]) / h; b[k] = (b[k] - o[k]) / h; c[k] = (c[k] - o[k]) / h; P[i * 3 + k] = o[k]; }
      if (r && top && P[i * 3 + 2] > .45) P[i * 3 + 1] = Math.min(P[i * 3 + 1], ceil(P[i * 3 + 2]) - .04 - .1 * x * x);
      if (r && Math.abs(x) > .42) { var ya = Math.max(0, P[i * 3 + 1] - HUB_Y), za = MODEL_FZ - Math.sqrt(Math.max(0, .185 - ya * ya)) - .015; P[i * 3 + 2] -= Math.max(0, P[i * 3 + 2] - za) * S(.42, .54, Math.abs(x)); } // 腳踏區的側板不可以戳進前輪拱
      // 法線 = 餘因子矩陣 × 原法線
      var mx = (b[1] * c[2] - b[2] * c[1]) * nx + (c[1] * a[2] - c[2] * a[1]) * ny + (a[1] * b[2] - a[2] * b[1]) * nz, my = (b[2] * c[0] - b[0] * c[2]) * nx + (c[2] * a[0] - c[0] * a[2]) * ny + (a[2] * b[0] - a[0] * b[2]) * nz, mz = (b[0] * c[1] - b[1] * c[0]) * nx + (c[0] * a[1] - c[1] * a[0]) * ny + (a[0] * b[1] - a[1] * b[0]) * nz, l = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
      Q[i * 3] = mx / l; Q[i * 3 + 1] = my / l; Q[i * 3 + 2] = mz / l;
    }
    var G2 = new THREE.BufferGeometry(); for (k in g.attributes) if (k !== 'position' && k !== 'normal') G2.setAttribute(k, g.attributes[k]); G2.setIndex(g.index); G2.setAttribute('position', new THREE.BufferAttribute(P, 3)); G2.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G2.computeBoundingSphere(); G2.boundingSphere.radius += .8; return G2;
  }
  // 輪圈造型：依半徑扭轉輻條（渦輪）或往內凹
  function rim(g, id) {
    if (id === 'fr' || id === 'rally') return g; var K = { muscle: [-.35, .07], gt: [-.75, .045], suv: [.95, 0], proto: [1.6, -.02], lite: [.42, .012], t86: [0, .085], r9: [-.18, .02], f2: [-.6, .035], v12: [.8, .055], ev: [1.35, -.01], kei: [0, .02], drift: [-.42, .095], hyper: [1.15, .03], wasp: [.3, .035], truck: [.7, .015], retro: [0, -.015] }[id], q = g.clone(), p = q.attributes.position, i; 
    for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.sqrt(y * y + z * z), a, c, s; if (K) { a = K[0] * S(.05, .26, r); c = Math.cos(a); s = Math.sin(a); p.setXYZ(i, x - (x > .02 ? K[1] * (1 - S(.05, .25, r)) : 0), y * c - z * s, y * s + z * c); } else if (id === 'ff') { a = 1.05 * S(.06, .25, r); c = Math.cos(a); s = Math.sin(a); p.setXYZ(i, x, y * c - z * s, y * s + z * c); } else { a = .5 * Math.sin(S(.05, .26, r) * 3.14); c = Math.cos(a); s = Math.sin(a); p.setXYZ(i, x - (x > .02 ? .05 * (1 - S(.05, .25, r)) : 0), y * c - z * s, y * s + z * c); } }
    q.deleteAttribute('normal'); q.computeVertexNormals(); return q;
  }

  /* ── 外掛件：把車殼畫成前、後、上、側四張深度圖，零件貼在真正的曲面上走 ── */
  // 把挑出來的網格接成一份頂點和三角形清單
  function gather(L) { var n = 0, m = 0, o = 0, t = 0, P, I; L.forEach(function (e) { var c = e.g.attributes.position.count; n += c; m += e.g.index ? e.g.index.count : c; }); P = new Float64Array(n * 3); I = new Uint32Array(m); L.forEach(function (e) { var A = e.g.attributes.position, ix = e.g.index, c = A.count, i; if (A.array instanceof Float32Array && A.array.length === c * 3) P.set(A.array, o * 3); else for (i = 0; i < c; i++) { P[(o + i) * 3] = A.getX(i); P[(o + i) * 3 + 1] = A.getY(i); P[(o + i) * 3 + 2] = A.getZ(i); } if (ix) for (i = 0; i < ix.count; i++) I[t++] = ix.getX(i) + o; else for (i = 0; i < c; i++) I[t++] = i + o; o += c; }); return [P, I]; }
  function sampler(list, glass) {
    var DX = [0, 0, 1, -1, 1.5, -1.5, 0, 0], DY = [1, -1, 0, 0, 0, 0, 1.5, -1.5];
    var G = gather(list.filter(function (e) { return (e.part === 'body' || e.part === 'hood' || /^glass/.test(e.part)) && (glass ? /paint|carbon|panel|glass/ : /paint|carbon|panel/).test(e.mat); })), raw = BODY.raster(G[0], G[1]), s = { raw: raw }; ['front', 'rear', 'top', 'side'].forEach(function (k) { s[k] = function (u, v) { var h = raw[k](u, v); for (var i = 0; h === null && i < 8; i++) h = raw[k](u + DX[i] * .03, v + DY[i] * .03); return h; }; }); if (!glass) { var lid = null; s.lid = function (x, z) { lid = lid || sampler(list, true); return lid.top(x, z); }; } return s; // 剛好落在鈑金縫裡就看旁邊；lid 是連玻璃一起算的上表面
  }
  /* 圓角方塊：每條稜邊倒一個小圓角，光線在邊上會亮一條線，不像一塊積木 */
  function rbox(w, h, d) {
    var H = [w / 2, h / 2, d / 2], m = Math.min(w, h, d), r = Math.min(.007, m * .22), P = [], N = [], I = [], cut = H.map(function (a, i) { var n = i === 1 ? 1 : Math.max(1, Math.round(a / .08)), L = [-a], k; for (k = 0; k <= n; k++) L.push(-(a - r) + 2 * (a - r) * k / n); L.push(a); return L; });
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (x) { [1, -1].forEach(function (sg) { var A = cut[x[0]], B = cut[x[1]], o = P.length / 3, i, j, k; for (j = 0; j < B.length; j++) for (i = 0; i < A.length; i++) { var p = [0, 0, 0], q = [0, 0, 0], l = 0; p[x[0]] = A[i]; p[x[1]] = B[j]; p[x[2]] = sg * H[x[2]]; for (k = 0; k < 3; k++) { var c = clamp(p[k], -(H[k] - r), H[k] - r); q[k] = p[k] - c; l += q[k] * q[k]; p[k] = c; } l = Math.sqrt(l) || 1; for (k = 0; k < 3; k++) { q[k] /= l; P.push(p[k] + q[k] * r); N.push(q[k]); } }
      for (j = 0; j < B.length - 1; j++) for (i = 0; i < A.length - 1; i++) { k = o + j * A.length + i; if (sg > 0) I.push(k, k + 1, k + A.length, k + 1, k + A.length + 1, k + A.length); else I.push(k, k + A.length, k + 1, k + 1, k + A.length, k + A.length + 1); } }); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  // 曲面在這一點有多斜：斜的地方要多抬一點，零件才不會有一半埋進車殼
  function rise(f, u, v) { var e = .012, a = f(u + e, v), b = f(u - e, v), c = f(u, v + e), d = f(u, v - e), x = a !== null && b !== null ? (a - b) / (2 * e) : 0, y = c !== null && d !== null ? (c - d) / (2 * e) : 0; return Math.min(2.2, Math.sqrt(1 + x * x + y * y)); }
  function* kit(id, s, GEN) {
    var raw = s.raw || s, out = [], V = THREE.Vector3; SIL[id].ex = [];
    function push(mat, g, part) { out.push({ mat: mat, part: part || 'body', g: g }); }
    function box(mat, w, h, d, x, y, z, rx, ry, rz, part) { var g = Math.min(w, h, d) < .009 ? new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / .16)), 1, Math.max(1, Math.round(d / .16))) : rbox(w, h, d); g.applyMatrix4(mat4(x, y, z, 1, 1, 1, ry, rx, rz)); push(mat, g, part); }
    function both(f) { f(1); f(-1); }
    /* 投影面上的一條線（pts）→ 貼在車殼上的 3D 點。每 3.5 公分取一次表面；超出車身輪廓、或轉到側面去的兩端會剪掉。
       closed＝頭尾相接，sharp＝折線（不修成曲線） */
    function path(kind, pts, off, closed, sharp) {
      var f = raw[kind], n = pts.length, P = [], D, L = [], i, j, m, a, b; if (n < 2) return L;
      if (sharp) { for (i = 0; i < (closed ? n : n - 1); i++) { a = pts[i]; b = pts[(i + 1) % n]; m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .035)); for (j = 0; j < m; j++) P.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); } if (!closed) P.push(pts[n - 1]); }
      else { var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V(p[0], p[1], 0); }), !!closed), len = 0; for (i = 1; i < n; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); m = clamp(Math.ceil(len / .035), closed ? 18 : Math.max(n - 1, 4), 90); for (i = 0; i < (closed ? m : m + 1); i++) { a = c.getPoint(i / m); P.push([a.x, a.y]); } }
      D = P.map(function (p) { return f(p[0], p[1]); });
      if (!closed) { a = 0; b = D.length - 1; while (a <= b && D[a] === null) a++; while (b >= a && D[b] === null) b--; P = P.slice(a, b + 1); D = D.slice(a, b + 1); }
      n = P.length; if (n < 2 || D.every(function (h) { return h === null; })) return L;
      D = D.map(function (h, i) { for (var k = 1; h === null && k < n; k++) { h = D[closed ? (i + k) % n : Math.min(n - 1, i + k)]; if (h === null) h = D[closed ? (i - k + n) % n : Math.max(0, i - k)]; } return h; });
      if (!closed) { var steep = function (i, j) { return Math.abs(D[i] - D[j]) > 2.4 * Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); }; while (P.length > 3 && steep(0, 1)) { P.shift(); D.shift(); } while (P.length > 3 && steep(P.length - 1, P.length - 2)) { P.pop(); D.pop(); } n = P.length; }
      var X = D, sg = kind === 'rear' ? -1 : 1; for (j = 0; j < 2; j++) D = D.map(function (h, i) { return !closed && (i === 0 || i === n - 1) ? h : (D[(i - 1 + n) % n] + 2 * h + D[(i + 1) % n]) / 4; }); D = D.map(function (h, i) { return Math.max(h * sg, X[i] * sg) * sg; }); // 凹的地方搭橋過去，凸的地方不可以埋進車殼
      P.forEach(function (p, i) { var o = off * rise(f, p[0], p[1]), h = D[i]; L.push(kind === 'front' ? new V(p[0], p[1], h + o) : kind === 'rear' ? new V(p[0], p[1], h - o) : kind === 'top' ? new V(p[0], h + o, p[1]) : new V(h + o, p[0], p[1])); }); return L;
    }
    function hose(mat, L, r, closed, part) { if (L.length < (closed ? 4 : 2)) return; push(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, !!closed), closed ? L.length + 6 : Math.max(6, L.length), r, r < .006 ? 5 : 7, !!closed), part); if (!closed && r > .007) [L[0], L[L.length - 1]].forEach(function (p) { push(mat, new THREE.SphereGeometry(r * .98, 7, 5).translate(p.x, p.y, p.z), part); }); } // 兩端收圓，不會看到空心管
    function tube(mat, kind, pts, r, off, closed, sharp, part) { hose(mat, path(kind, pts, off === undefined ? .004 : off, closed, sharp), r, closed, part); }
    function line(a, b, n) { var L = []; for (var i = 0; i <= n; i++) L.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return L; }
    function ring(cx, cy, rx, ry, n) { var L = []; for (var i = 0; i < n; i++) L.push([cx + Math.cos(i / n * 6.2832) * rx, cy + Math.sin(i / n * 6.2832) * ry]); return L; }
    function exh(x, y, z) { SIL[id].ex.push([x, y, z]); } // 排氣口的位置：遊戲裡的煙和回火從這裡出來
    function pipe(x, y, z, r, l) { var w = r * .8, e = z - l / 2; exh(x, y, e); push('steel', new THREE.CylinderGeometry(r, r, l, 22, 1, true).rotateX(Math.PI / 2).translate(x, y, z)); push('steel', new THREE.RingGeometry(w, r, 26).rotateY(Math.PI).translate(x, y, e - .001)); push('steel', new THREE.TorusGeometry(r * .97, r * .1 + .003, 8, 26).translate(x, y, e)); push('trim2', new THREE.CylinderGeometry(w, w, l * .62, 22, 1, true).rotateX(Math.PI / 2).translate(x, y, e + l * .31)); push('trim', new THREE.CircleGeometry(w, 22).rotateY(Math.PI).translate(x, y, e + l * .6)); } /* 有管壁厚度和捲邊，裡面是黑的 */
    var zt = s.rear(0, .5) || -1.8; if (!GEN) while (zt < -1.2 && !((raw.top(0, zt) || 0) > (raw.top(0, zt + .16) || .9) - .05)) zt += .01; // 尾蓋後緣在哪裡
    var B = GEN ? GEN.B : { sill: .12, tail: [[zt, raw.top(0, zt)]] }, api = { holes: GEN ? null : out.holes = [], exh: exh,  push: push, box: box, both: both, path: path, tube: tube, hose: hose, line: line, ring: ring, pipe: pipe, s: s, rise: rise, B: B, F: GEN ? GEN.F : s.front(0, .35), R: GEN ? GEN.R : s.rear(0, .5), FZ: MODEL_FZ, RZ: MODEL_RZ };
    if (GEN) BODY.common(id, api); else api.T = BODY.tools(id, api); yield; BODY.kit[id](api); yield; BODY.rear(id, api); yield;
    push('rimlip', new THREE.TorusGeometry(.262, .0065, 8, 56).rotateY(Math.PI / 2).translate(.13, 0, 0), 'wheel'); push('rimlip', new THREE.CylinderGeometry(.026, .034, .05, 6).rotateZ(-Math.PI / 2).translate(.115, 0, 0), 'wheel');
    SIL[id].tail = B.tail[0][0]; if (B.wing) { SIL[id].wy = B.wing[0]; SIL[id].wz = B.wing[1]; } return out;
  }
  /* ── 側面輪廓：變形之後再整台拉開比例。輪子和軸距不動。
     f 車頭懸長、r 車尾懸長（公尺）；w 擋風玻璃頂端往前（正=直立、負=更斜）；g 後玻璃頂端往前（負=更直）；
     h 車頂高低比例；n 車鼻下壓；k 車尾上翹（負=往下收）。由 bodies.js 產生的車做好後也會登記在這裡 ── */
  var SIL = {
    awd: { f: .1, r: .06, w: -.1, n: .05, k: .05, h: -.06 }, proto: { f: .16, r: .38, n: .02, h: .1, k: -.02 }, f2: { f: .08, r: .02, w: -.08, n: .04, k: .02 },
    v12: { f: .22, r: .1, w: -.12, g: -.06, h: -.1, n: .05, k: .07 }, hyper: { f: .02, r: .2, g: -.05, h: .04, k: -.09 }, wasp: { f: -.06, r: -.1, h: .16, w: -.03, n: .03, k: .04 }
  };
  // 車尾這個高度往後移了多少（車牌、尾翼、排氣火焰用）；front=true 是車頭
  function reach(d, t) { t = clamp(t, 0, 1); return d * t * t * (2 - t); }
  SHAPES.sil = function (id) { return SIL[id] || {}; };
  function post(id) {
    var s = SIL[id] || {}, f = s.f || 0, r = s.r || 0, w = s.w || 0, g = s.g || 0, h = s.h || 0, n = s.n || 0, k = s.k || 0;
    return function (x, y, z, o, rigid) {
      var Y = y, Z = z; if (!rigid) {
        var up = S(.86, 1.16, y); Z += up * (w * S(.95, .45, z) * S(-.35, .15, z) + g * S(-1.45, -.95, z) * S(-.15, -.7, z)); if (y > .84) Y += h * (y - .84) * S(-1.6, -.9, z) * S(1.2, .7, z);
        Y += k * S(-1.0, -1.7, z) * S(.5, .85, y) - n * S(1.45, 2.15, z) * S(.35, .7, y);
      }
      if (z > 1.74) Z += reach(f, (z - 1.74) / .44); else if (z < -1.55) Z -= reach(r, (-1.55 - z) / .24); o[0] = x; o[1] = Y; o[2] = Z;
    };
  }
  function stretch(id, e) {
    if (/^wheel|steer|mirror/.test(e.part)) return; var fn = post(id), p = e.g.attributes.position, n = e.g.attributes.normal, N = p.count, o = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], H = .002;
    for (var i = 0; i < N; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), R = isRigid(e, x), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); fn(x, y, z, o, R); fn(x, y + H, z, b, R); fn(x, y, z + H, c, R); p.setXYZ(i, x, o[1], o[2]);
      var yy = (b[1] - o[1]) / H, zy = (b[2] - o[2]) / H, yz = (c[1] - o[1]) / H, zz = (c[2] - o[2]) / H, X = (yy * zz - zy * yz) * nx, Y = zz * ny - zy * nz, Z = yy * nz - yz * ny, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; n.setXYZ(i, X / l, Y / l, Z / l);
    }
    e.g.computeBoundingSphere(); e.g.boundingSphere.radius += .8;
  }
  // 由車身產生器做的車：車殼、外掛件都直接做在最終位置，不用再拉伸
  function* generated(id, base, pts, skin) {
    var R = BODY.make(id, base), list = R.out; SIL[id] = { f: R.F - 2.2 + .1, r: -1.79 - R.R }; yield; for (const e of list.slice()) if (!/^steer/.test(e.part) || !e.g.attributes.dI0) { skin(e.g, pts); yield; }
    for (const e of base) if (/^wheel/.test(e.part)) { list.push({ mat: e.mat, part: e.part, g: /rim/.test(e.mat) ? rim(e.g, id) : e.g }); if (/rim/.test(e.mat)) yield; } SIL[id].pl = BODY.plateFit(R.s, BODY.plate[id]); yield; room(id, list, R.s, pts, skin); yield;
    var W = []; list.forEach(function (e) { if (e.part === 'glassB') for (var p = e.g.attributes.position, i = 0; i < p.count; i++) W.push([p.getX(i), p.getY(i), p.getZ(i)]); }); R.s.win = function (x) { var b = null; W.forEach(function (q) { if (Math.abs(q[0] - x) < .04 && (!b || q[1] < b[0])) b = [q[1], q[2]]; }); return b; }; // 後窗下緣
    yield* fit(id, list, yield* kit(id, R.s, R), pts, skin); return list;
  }
  /* 底模的黑色內襯（鈑金縫後面那一層）和烤漆是兩張不同的網格，三角形粗細不同，車身一變形，內襯就會從烤漆裡戳出碎片。
     先在原始車模上記下哪些內襯本來就藏在鈑金底下；變形後逐片檢查，凸出來的往內壓回去 */
  var LAY = null, SKIN = /^(paint|carbon|glass)$/, COVER = /^(body|hood|door[LR]|glass[FBSLR])$/, AX = { front: [0, 1, 2, 1], rear: [0, 1, 2, -1], top: [0, 2, 1, 1], side: [1, 2, 0, 1] }, VN = ['top', 'side', 'front', 'rear'];
  function hull(list) { var G = gather(list.filter(function (e) { return COVER.test(e.part) && SKIN.test(e.mat); })); return BODY.raster(G[0], G[1]); }
  // 這一點比外皮凸出多少（只看外皮在那個方向上夠平的地方，陡的地方深度圖不準）；fn(方向, 凸出量)
  function over(H, q, lo, hi, fn) {
    for (var k = 0; k < 4; k++) { var d = AX[VN[k]], f = H[VN[k]], u = q[d[0]], v = q[d[1]], h, x, a, b; if (d[0] === 0) u = Math.abs(u); h = f(u, v); if (h === null || k === 2 && h < 0 || k === 3 && h > 0) continue; /* 從頭燈的洞可能一路看到車尾，那不是這一側的外皮 */ x = ((d[2] === 0 ? Math.abs(q[0]) : q[d[2]]) - h) * d[3]; if (x < lo || x > hi) continue; a = f(u + .014, v); b = f(u - .014, v); if (a === null || b === null || Math.abs(a - b) > .034) continue; a = f(u, v + .014); b = f(u, v - .014); if (a === null || b === null || Math.abs(a - b) > .034) continue; fn(k, x); }
  }
  var BY = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.334, .333, .333]];
  function layers(base) { // 只算一次：每個內襯零件有哪些三角形藏在鈑金底下，以及哪些頂點其實是同一點
    if (LAY) return LAY; LAY = new Map(); var H = hull(base), q = [0, 0, 0];
    base.forEach(function (e) {
      if (!/^(body|hood|door[LR])$/.test(e.part) || SKIN.test(e.mat) || /light$/.test(e.mat)) return; var p = e.g.attributes.position, ix = e.g.index, T = [], W = new Int32Array(p.count), M = new Map(), i, t;
      for (i = 0; i < p.count; i++) { t = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4); if (!M.has(t)) M.set(t, i); W[i] = M.get(t); }
      var near, out, A = [0, 0, 0], gum = function (j) { return Math.abs(p.getX(j)) < .73 && p.getZ(j) > .85 && p.getY(j) > .55; }, seen = function (k, x) { near = true; if (x > .0008) out = true; };
      for (i = 0; i < ix.count; i += 3) { A[0] = ix.getX(i); A[1] = ix.getX(i + 1); A[2] = ix.getX(i + 2); near = !!RIGID[e.mat]; out = !near && (gum(A[0]) || gum(A[1]) || gum(A[2])); /* 擋風玻璃下緣的膠條本來就該看得到，不要動 */ for (var y = 0; y < BY.length && !out; y++) { var b = BY[y]; q[0] = q[1] = q[2] = 0; for (t = 0; t < 3; t++) { q[0] += p.getX(A[t]) * b[t]; q[1] += p.getY(A[t]) * b[t]; q[2] += p.getZ(A[t]) * b[t]; } over(H, q, -.05, .07, seen); } if (near && !out) T.push(A[0], A[1], A[2]); }
      if (T.length) LAY.set(e, { t: T, w: W });
    });
    return LAY;
  }
  // 深度圖剛好落在鈑金縫裡（沒有值）：改拿附近最靠內的一點
  function edge(f, u, v, back) { var t = f(u, v), r, k, w; for (r = .03; t === null && r < .13; r += .03) for (k = 0; k < 8; k++) { w = f(u + r * Math.cos(k * .785), v + r * Math.sin(k * .785)); if (w !== null && (t === null || (back ? w > t : w < t))) t = w; } return t; }
  function* tuck(list) {
    var H = hull(list), H0 = H, q = [0, 0, 0]; yield; for (const k of VN) { H[k](0, 0); yield; } for (const e of list) { yield* tuck1(e, H, q); yield; } return H0;
  }
  function* tuck1(e, H, q) {
      var p = e.g.attributes.position; if (RIGID[e.mat] && e.part === 'body') for (var v = 0; v < p.count; v++) { if (v % 3000 === 2999) yield; // 內裝不會跟著車身縮小：不可以寬過車側、高過車頂和尾蓋，也不可以戳出保險桿
        var z = p.getZ(v), x0 = Math.abs(p.getX(v)), w0 = x0 > .3 ? edge(H.side, p.getY(v), z) : null; if (w0 !== null && w0 > .3 && x0 > w0 - .015) { x0 = w0 - .015; p.setX(v, p.getX(v) < 0 ? -x0 : x0); }
        var y0 = edge(H.top, x0, z); if (y0 !== null && y0 > .45 && p.getY(v) > y0 - .02) p.setY(v, y0 - .02);
        var h = Math.abs(z) > 1 ? edge(H[z < 0 ? 'rear' : 'front'], x0, p.getY(v), z < 0) : null; if (h !== null && h * z > 0 && Math.abs(z) > Math.abs(h) - .06 && Math.abs(z) - Math.abs(h) < .5) p.setZ(v, h - (z < 0 ? -1 : 1) * .06); // 同一側、差距不大才算（從後面看過去可能掃到車頭那一側的表面）
      }
      if (RIGID[e.mat] && e.part === 'body') { // 後輪拱裡面的內裝面：車內看不到，從外面卻會在輪拱邊緣露出一條皮革
        var ix = e.g.index, keep = [], w = function (j) { var x = Math.abs(p.getX(j)), y = p.getY(j), z = p.getZ(j); return x > .7 && y < .86 && Math.abs(z + 1.209) < .46 || x > .58 && y < .66 && z < -1.4; };
        for (v = 0; v < ix.count; v += 3) { var i0 = ix.getX(v), i1 = ix.getX(v + 1), i2 = ix.getX(v + 2); if (!(w(i0) && w(i1) && w(i2))) keep.push(i0, i1, i2); } if (keep.length < ix.count) e.g.setIndex(keep);
      }
      var L = LAY.get(e.src); if (!L) return; var T = L.t, W = L.w, i, t, pass, a, b, c, N, hit, hot = new Uint8Array(T.length / 3);
      function mark(n, x) { N = N || new Float32Array(p.count * 4); hit = true; if (!pass) hot[i / 3] = 1; x += .005; var j = W[a] * 4 + n; N[j] = Math.max(N[j], x); j = W[b] * 4 + n; N[j] = Math.max(N[j], x); j = W[c] * 4 + n; N[j] = Math.max(N[j], x); }
      for (pass = 0; pass < 3; pass++) {
        N = null; hit = false; for (i = 0; i < T.length; i += 3) {
          if (i % 6000 === 5997) yield; if (pass && !hot[i / 3]) continue; a = T[i]; b = T[i + 1]; c = T[i + 2]; var s = Math.max(Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)), Math.hypot(p.getX(c) - p.getX(b), p.getY(c) - p.getY(b), p.getZ(c) - p.getZ(b)), Math.hypot(p.getX(a) - p.getX(c), p.getY(a) - p.getY(c), p.getZ(a) - p.getZ(c))), m = clamp(Math.ceil(s / .025), 1, 7), r, k;
          for (r = 0; r <= m; r++) for (k = 0; k <= m - r; k++) { var u = r / m, v = k / m, w = 1 - u - v; q[0] = p.getX(a) * w + p.getX(b) * u + p.getX(c) * v; q[1] = p.getY(a) * w + p.getY(b) * u + p.getY(c) * v; q[2] = p.getZ(a) * w + p.getZ(b) * u + p.getZ(c) * v; over(H, q, -.002, .08, mark); }
        }
        if (!hit) break; for (i = 0; i < p.count; i++) { t = W[i] * 4; if (!(N[t] || N[t + 1] || N[t + 2] || N[t + 3])) continue; var x = p.getX(i); p.setXYZ(i, x - (x < 0 ? -1 : 1) * N[t + 1], p.getY(i) - N[t], p.getZ(i) - N[t + 2] + N[t + 3]); }
      }
  }
  /* 燈組、格柵底下的鈑金往內推 6 公釐：底模在這些地方有凹凸，不推會從外掛件的縫裡戳出來。
     跨過外框的三角形先切成 1 公分的小塊再推，框外的鈑金才不會跟著凹下去或破一個洞 */
  function* press(list, holes, pts, skin) {
    var q = [0, 0, 0], more = [];
    // 這一點和外掛件的關係：0 = 在外框外、1 = 在底下、2 = 會戳出來（q 是推進去之後的位置）
    function hit(x, y, z) {
      var r = 0; for (var k = 0; k < holes.length; k++) { var h = holes[k], sd = h.k === 'side', d = sd ? Math.abs(x) : h.k === 'rear' ? -z : z; if (d < (sd ? .5 : 1.4)) continue; var g = sd ? h.f(z, y) : h.f(h.one ? x : Math.abs(x), y); if (g === null || d > g + .12) continue; if (d < g - .0025) { r = r || 1; continue; } r = 2; d = g - .006; if (sd) x = x < 0 ? -d : d; else z = h.k === 'rear' ? -d : d; }
      q[0] = x; q[1] = y; q[2] = z; return r;
    }
    for (const e of list.slice()) { press1(e); yield; } function press1(e) {
      if (e.part !== 'body' && e.part !== 'hood' || !/paint|carbon|panel|mech|signal/.test(e.mat) || !e.g.index) return;
      var A = e.g.attributes, p = A.position, ix = e.g.index, F = new Uint8Array(p.count), Q = new Float32Array(p.count * 3), keep = [], cut = [], i, t; for (i = 0; i < p.count; i++) { F[i] = hit(p.getX(i), p.getY(i), p.getZ(i)); if (F[i] === 2) Q.set(q, i * 3); }
      var mix = function (at, a, b, c, u, v) { var w = 1 - u - v, o = [at.getX(a) * w + at.getX(b) * u + at.getX(c) * v, at.getY(a) * w + at.getY(b) * u + at.getY(c) * v]; if (at.itemSize > 2) o.push(at.getZ(a) * w + at.getZ(b) * u + at.getZ(c) * v); return o; }, far = function (a, b) { return Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)); };
      // 三角形整片都在每個外框的範圍外：不必細看
      var clip = function (a, b, c) { var xa = p.getX(a), xb = p.getX(b), xc = p.getX(c), x0 = Math.min(xa, xb, xc), x1 = Math.max(xa, xb, xc), lo = x0 <= 0 && x1 >= 0 ? 0 : Math.min(Math.abs(x0), Math.abs(x1)), hi = Math.max(Math.abs(x0), Math.abs(x1)), ya = p.getY(a), yb = p.getY(b), yc = p.getY(c), y0 = Math.min(ya, yb, yc), y1 = Math.max(ya, yb, yc), za = p.getZ(a), zb = p.getZ(b), zc = p.getZ(c), z0 = Math.min(za, zb, zc), z1 = Math.max(za, zb, zc); for (var k = 0; k < holes.length; k++) { var h = holes[k], B = h.f.b; if (y1 < B[2] || y0 >= B[3]) continue; if (h.k === 'side' ? z1 >= B[0] && z0 < B[1] && hi >= .5 : (h.one ? x1 >= B[0] && x0 < B[1] : hi >= B[0] && lo < B[1]) && (h.k === 'rear' ? -z0 : z1) >= 1.4) return true; } return false; };
      for (i = 0; i < ix.count; i += 3) { var a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!clip(a, b, c)) { keep.push(a, b, c); continue; } var n = 0, up = 0, f = [F[a], F[b], F[c]], L = Math.max(far(a, b), far(b, c), far(c, a)); [[.5, 0], [0, .5], [.5, .5], [.333, .333]].forEach(function (u) { var m = mix(p, a, b, c, u[0], u[1]); f.push(hit(m[0], m[1], m[2])); }); f.forEach(function (v) { if (v) n++; if (v === 2) up++; }); if (up && (n < 7 || L > .05)) cut.push([a, b, c, clamp(Math.ceil(L / .01), 2, 8)]); else keep.push(a, b, c); }
      if (cut.length) {
        var P = [], N = [], U = [], U1 = [], I = []; cut.forEach(function (T) {
          var m = T[3], o = P.length / 3, id = function (r, s) { return o + r * (m + 1) - r * (r - 1) / 2 + s; }, r, k, v; for (r = 0; r <= m; r++) for (k = 0; k <= m - r; k++) { v = mix(p, T[0], T[1], T[2], r / m, k / m); if (hit(v[0], v[1], v[2]) === 2) v = q; P.push(v[0], v[1], v[2]); v = mix(A.normal, T[0], T[1], T[2], r / m, k / m); t = Math.hypot(v[0], v[1], v[2]) || 1; N.push(v[0] / t, v[1] / t, v[2] / t); v = mix(A.uv, T[0], T[1], T[2], r / m, k / m); U.push(v[0], v[1]); v = mix(A.uv1, T[0], T[1], T[2], r / m, k / m); U1.push(v[0], v[1]); }
          for (r = 0; r < m; r++) for (k = 0; k < m - r; k++) { I.push(id(r, k), id(r + 1, k), id(r, k + 1)); if (k < m - r - 1) I.push(id(r + 1, k), id(r + 1, k + 1), id(r, k + 1)); }
        });
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += .8; skin(g, pts); more.push({ mat: e.mat, part: e.part, g: g }); e.g.setIndex(keep);
      }
      for (i = 0; i < p.count; i++) if (F[i] === 2) p.setXYZ(i, Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]);
    }
    more.forEach(function (e) { list.push(e); });
  }
  // 座椅、隔板：和座艙視角同一種排法；儀表和踏板跟著駕駛座移到左邊
  function room(id, list, H, pts, skin) {
    if (typeof Cabin === 'undefined') return; var dx = Cabin.side(id); list.forEach(function (e) { if (e.src && e.part === 'body' && /^(accent|int2|panel)$/.test(e.mat)) e.g.setIndex(Cabin.clear(e.src)); if (dx && e.part === 'body' && (e.mat === 'dash' || e.mat === 'hard')) e.g.translate(dx, 0, 0); });
    Cabin.trim(list, function (part, g) { skin(g, pts); list.push({ mat: 'panel', part: part, g: g, room: true }); }); Cabin.outer(id, list, H, function (mat, g) { skin(g, pts); list.push({ mat: mat, part: 'body', g: g, room: true }); });
  }
  // 外掛件照「零件＋材質」合併，登記車牌和車名的位置
  function* fit(id, list, parts, pts, skin) {
    yield* Aero.stock(id, list.concat(parts.map(function (e) { return { mat: e.mat, part: e.part, g: e.g, kit: true }; })), function (mat, g) { parts.push({ mat: mat, part: 'body', g: g }); }); yield; // 原廠下巴、側裙、擴散器
    var by = {}; parts.forEach(function (e) { var k = e.part + '|' + e.mat; (by[k] = by[k] || []).push(e.g); }); SIL[id].bd = BODY.badge[id];
    for (var k in by) { var g = join(by[k]), n = g.attributes.position.count, a = k.split('|'); ['uv', 'uv1'].forEach(function (u) { g.setAttribute(u, new THREE.BufferAttribute(new Uint16Array(n * 2), 2, true)); }); g.computeBoundingSphere(); g.boundingSphere.radius += .8; skin(g, pts); list.push({ g: g, part: a[0], mat: a[1], kit: true }); yield; }
  }
  /* 蓋一台車。每做完一小步就 yield 一次：載入畫面和車庫可以分很多格慢慢蓋，畫面不會停住；要馬上用就一口氣跑完（CarAssets.shape） */
  window.buildShape = function* (id, base, pts, skin) {
    if (typeof BODY !== 'undefined' && BODY.has(id)) return yield* generated(id, base, pts, skin);
    var fn = SHAPES[id], list = [], sk = SKINS[id]; for (const e of base) { if (e.mat === 'headlight') continue; /* 頭燈由外掛件重做，底模的細燈條不要 */ list.push({ src: e, mat: e.mat, part: e.part, g: e.part === 'wheel' || e.part === 'wheelFix' ? (/rim/.test(e.mat) ? rim(e.g, id) : e.g) : warpGeo(e, fn) }); yield; }
    for (const e of list) { stretch(id, e); yield; } layers(base); yield; const H = yield* tuck(list); room(id, list, H, pts, skin); yield; var s = sampler(list), y = BODY.plate[id]; SIL[id].pl = BODY.plateFit(s, y); yield; // 先拉到最後的比例，再把外掛件做在真正的車殼上
    var parts = yield* kit(id, s); yield* press(list, parts.holes, pts, skin); yield* fit(id, list, parts, pts, skin);
    if (sk.wing === 'gt') { var z = SIL[id].zb = Math.max(-1.61 + (sk.wz || 0) - SIL[id].r * .45, SIL[id].tail + .05); SIL[id].deck = s.top(.45, z + .06) || .9; } // 尾翼支架站在尾蓋上，不可以站到車尾外面
    return list;
  };
})();
