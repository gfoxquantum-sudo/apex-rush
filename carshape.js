/* 二十種車身：以同一份高精度車模為底，用連續的空間變形改出不同比例，再加上各自的外掛件。
   變形只動輪拱以外的區域，輪子位置與物理一致；法線由變形的雅可比矩陣換算，光影不會破掉。
   body = 物理碰撞外形的差異（公尺）：nose 車頭長度、tail 車尾長度、roof 車頂高度。 */
var SHAPES = {};
(function () {
  var S = smooth;
  function curve(P) { return function (z) { var i = 0; if (z <= P[0][0]) return P[0][1]; while (i < P.length - 1 && P[i + 1][0] < z) i++; if (i >= P.length - 1) return P[P.length - 1][1]; var a = P[Math.max(i - 1, 0)][1], b = P[i][1], c = P[i + 1][1], d = P[Math.min(i + 2, P.length - 1)][1], t = (z - P[i][0]) / (P[i + 1][0] - P[i][0]); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }; }
  // 把座艙沿車長方向移動 d；rigid=整塊平移（方向盤、座椅）
  function cabin(x, y, z, d, rigid) {
    var xw = 1 - S(.7, .84, Math.abs(x)), s = rigid ? 1 : Math.max(S(.5, .72, y) * xw, S(.72, .85, y));
    var f = d < 0 ? S(2.05, 1.45, z) * S(-1.72, -.35, z) : S(2.0, 1.1, z) * S(-1.72, -.9, z); return z + d * s * f;
  }
  // 颯 S30：長車頭、座艙後移的古典 GT
  SHAPES.fr = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), z2 = cabin(x, y, z, -.4, rigid);
    var bulge = .055 * S(.6, .76, y) * S(2.15, 1.7, z) * S(-.2, .9, z) * (1 - S(.3, .62, ax)), roof = .05 * S(.8, 1.02, y) * S(1.3, .5, z) * S(-1.6, -.7, z);
    var hip = .035 * S(.62, .82, y) * S(.55, .85, ax) * S(-.4, -1.0, z) * S(-1.79, -1.5, z);
    o[0] = x * (1 + .06 * S(1.85, 2.2, z)); o[1] = y + bulge + roof + hip; o[2] = z2;
  };
  // 燕 R20：高車頂、短車頭、直立尾門的掀背鋼砲
  var T0 = curve([[-1.79, .85], [-1.65, .9], [-1.4, .955], [-1, 1.01], [-.5, 1.05], [0, 1.055], [.3, 1.035], [.6, .985], [.9, .915], [1.2, .84], [1.5, .78], [1.8, .74]]);
  var T1 = curve([[-1.79, 1.06], [-1.65, 1.21], [-1.4, 1.28], [-1, 1.305], [-.5, 1.31], [0, 1.31], [.3, 1.285], [.6, 1.215], [.9, 1.1], [1.2, .965], [1.5, .845], [1.8, .775]]);
  SHAPES.ff = function (x, y, z, o, rigid) {
    var t = T0(z), up = (T1(z) - t) * S(.7, Math.max(t - .01, .74), y), nose = S(1.8, 2.2, z);
    if (rigid) up = .05 * S(-1.7, -1, z);
    o[0] = x * (1 + .2 * nose); o[1] = y + up + .06 * S(.45, .7, y) * S(1.7, 2.1, z);
    o[2] = (z > 1.8 ? 1.8 + (z - 1.8) * .7 : z) - .16 * S(.7, .98, y) * S(-.9, -1.6, z);
  };
  // 隼 V10：低矮、座艙前移、寬輪拱、長尾的中置超跑
  SHAPES.awd = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), z2 = cabin(x, y, z, .16, rigid), wide = S(.72, 1.0, ax) * (S(-.55, -.95, z) * S(-1.85, -1.5, z) * .06 + S(.8, 1.1, z) * S(2.0, 1.6, z) * .035);
    var low = -.055 * S(.78, 1.03, y) * S(1.4, .7, z) - .045 * S(.45, .75, y) * S(1.65, 2.15, z);
    o[0] = x + (x > 0 ? wide : -wide); o[1] = y + (rigid ? -.02 : low) + .03 * S(.6, .85, y) * S(.6, .9, ax) * S(-.6, -1.1, z) * S(-1.8, -1.55, z);
    o[2] = z2 + .1 * S(1.85, 2.2, z) * (1 - S(.35, .75, ax)) - .12 * S(-1.5, -1.79, z);
  };
  // 依「中線高度曲線」抬高或壓低車身上半部；inner = 座艙內裝整體升高量
  function lift(T1, inner, lo) { return function (x, y, z, rigid) { if (rigid) return inner * S(-1.7, -1, z); var t = T0(z), e = Math.max(S(.58, .8, Math.abs(x)), 1 - S(.55, .95, z)); return (T1(z) - t) * S(lo + (.7 - lo) * e, Math.max(t - .01 - .1 * (1 - e), .74 - .06 * (1 - e)), y); }; } // 引擎蓋中央從較低處開始抬，凹槽才不會皺起來
  // 虎 M50：方正車頭、長引擎蓋、短尾箱
  var LM = lift(curve([[-1.79, 1.0], [-1.65, 1.035], [-1.4, 1.06], [-1.05, 1.1], [-.75, 1.165], [-.4, 1.2], [0, 1.2], [.25, 1.17], [.5, 1.09], [.75, .995], [1.05, .935], [1.4, .91], [1.8, .885]]), .03, .56);
  SHAPES.muscle = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), z2 = cabin(x, y, z, -.22, rigid), up = LM(x, y, z2, rigid);
    o[0] = x * (1 + .17 * nose) + Math.sign(x) * .025 * S(.75, 1, ax) * S(-.6, -1, z) * S(-1.85, -1.5, z);
    o[1] = y + up + .11 * S(.4, .68, y) * S(1.6, 2.1, z) + .05 * S(.68, .8, y) * S(2.1, 1.7, z) * S(.6, 1, z) * (1 - S(.22, .3, ax)); o[2] = z2 + .07 * nose * S(.45, .7, y);
  };
  // 狐 R4：高車頂、短車頭的拉力掀背
  var LR = lift(curve([[-1.79, 1.1], [-1.65, 1.24], [-1.4, 1.315], [-1, 1.35], [-.5, 1.36], [0, 1.355], [.3, 1.33], [.6, 1.25], [.9, 1.12], [1.2, .975], [1.5, .87], [1.8, .8]]), .06, .56);
  SHAPES.rally = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.8, 2.2, z), w = S(.7, .98, ax) * (S(-.6, -.9, z) * S(-1.85, -1.55, z) + S(.75, 1.0, z) * S(1.95, 1.7, z)) * .05;
    o[0] = x * (1 + .22 * nose) + (x > 0 ? w : -w); o[1] = y + LR(x, y, z, rigid) + .09 * S(.45, .7, y) * S(1.65, 2.1, z); o[2] = (z > 1.8 ? 1.8 + (z - 1.8) * .74 : z) - .13 * S(.7, .98, y) * S(-.9, -1.6, z);
  };
  // 狼 GT4：寬輪拱、流線車頂、短尾
  var LG = lift(curve([[-1.79, .98], [-1.65, 1.01], [-1.4, 1.055], [-1, 1.13], [-.6, 1.195], [-.2, 1.22], [.15, 1.205], [.45, 1.13], [.75, 1.02], [1.05, .93], [1.4, .86], [1.8, .81]]), .04, .56);
  SHAPES.gt = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.8, 2.2, z), z2 = cabin(x, y, z, -.12, rigid), w = S(.7, 1.0, ax) * (S(-.5, -.95, z) * S(-1.85, -1.5, z) * .07 + S(.75, 1.05, z) * S(2.0, 1.65, z) * .045);
    o[0] = x * (1 + .12 * nose) + (x > 0 ? w : -w); o[1] = y + LG(x, y, z2, rigid) + .06 * S(.45, .7, y) * S(1.65, 2.1, z); o[2] = z2 + .04 * nose;
  };
  // 獒 X8：高底盤、高腰線的休旅
  var LS = lift(curve([[-1.79, 1.32], [-1.65, 1.46], [-1.4, 1.53], [-1, 1.565], [-.5, 1.58], [0, 1.57], [.3, 1.535], [.6, 1.43], [.85, 1.29], [1.1, 1.09], [1.35, .975], [1.6, .93], [1.8, .905]]), .24, .42);
  SHAPES.suv = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.8, 2.2, z);
    o[0] = x * (1 + .2 * nose); o[1] = y + LS(x, y, z, rigid) + .13 * S(.38, .72, y) * S(1.55, 2.05, z) + .1 * S(.42, .7, y) * S(-1.55, -1.79, z); o[2] = (z > 1.8 ? 1.8 + (z - 1.8) * .85 : z) - .18 * S(.7, 1, y) * S(-.8, -1.6, z);
  };
  // 梟 P1：低車鼻、泡型座艙、長尾的耐力原型車
  var LP = lift(curve([[-1.79, .78], [-1.65, .8], [-1.4, .835], [-1, .89], [-.6, .95], [-.2, .995], [.15, .99], [.45, .93], [.75, .83], [1.05, .74], [1.4, .69], [1.8, .63]]), -.03, .12);
  SHAPES.proto = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), z2 = cabin(x, y, z, .2, rigid), top = S(.72, .9, y), nar = rigid ? 0 : top * S(-1.75, -.9, z) * S(1.5, .8, z);
    var fend = S(.55, .8, ax) * S(.55, .75, y) * (S(.8, 1.2, z) * S(1.95, 1.6, z) * .1 + S(-.8, -1.1, z) * S(-1.79, -1.5, z) * .08), w = S(.72, 1, ax) * .045;
    o[0] = x * (1 - .2 * nar) + (x > 0 ? w : -w) * (rigid ? 0 : 1); o[1] = y + LP(x, y, z2, rigid) * (rigid ? 1 : 1 - .75 * S(.6, .85, ax)) - .11 * S(.05, .72, y) * S(1.6, 2.15, z) + fend; o[2] = z2 + .16 * nose * (1 - S(.4, .9, ax)) - .22 * S(-1.35, -1.79, z);
  };
  // 雀 M5：短車頭、圓潤小巧的軟篷雙座敞篷
  var LL = lift(curve([[-1.79, .9], [-1.65, .935], [-1.4, .955], [-1.15, .985], [-.85, 1.085], [-.55, 1.165], [-.2, 1.19], [.1, 1.175], [.4, 1.09], [.7, .985], [1.0, .905], [1.4, .85], [1.8, .775]]), .03, .56);
  SHAPES.lite = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.7, 2.2, z), z2 = cabin(x, y, z, -.18, rigid), hump = .04 * S(.58, .78, y) * S(.5, .8, ax) * (S(.8, 1.3, z) * S(2.0, 1.6, z) + S(-.7, -1.1, z) * S(-1.79, -1.5, z));
    o[0] = x * (1 - .015 + .08 * nose); o[1] = y + LL(x, y, z2, rigid) + hump + .05 * S(.45, .7, y) * nose; o[2] = (z2 > 1.75 ? 1.75 + (z2 - 1.75) * .74 : z2) - .05 * nose * S(.3, .8, ax);
  };
  // 鳶 T86：八〇年代的方正線條，直立車窗、平引擎蓋、斜背尾門
  var LT = lift(curve([[-1.79, 1.0], [-1.65, 1.07], [-1.4, 1.165], [-1.05, 1.25], [-.6, 1.295], [-.1, 1.29], [.2, 1.265], [.45, 1.18], [.72, 1.03], [1.0, .935], [1.4, .905], [1.8, .88]]), .05, .56);
  SHAPES.t86 = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.7, 2.2, z);
    o[0] = x * (1 - .02 + .2 * nose + .05 * S(-1.5, -1.79, z)); o[1] = y + LT(x, y, z, rigid) + .1 * S(.42, .7, y) * S(1.6, 2.1, z) + .03 * S(.6, .8, y) * S(.6, .85, ax) * S(.4, 1, z); o[2] = (z > 1.8 ? 1.8 + (z - 1.8) * .8 : z) + .03 * nose * S(.35, .7, y);
  };
  // 蟬 R9：引擎掛在車尾，車頂一路滑到尾端，前葉子板高起、後輪拱極寬
  var LN = lift(curve([[-1.79, .9], [-1.65, .945], [-1.4, 1.01], [-1.05, 1.1], [-.7, 1.18], [-.3, 1.235], [.05, 1.245], [.35, 1.205], [.6, 1.11], [.85, .985], [1.1, .87], [1.4, .79], [1.8, .71]]), .04, .5);
  SHAPES.r9 = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), z2 = cabin(x, y, z, .07, rigid), w = S(.7, 1, ax) * (S(-.45, -.95, z) * S(-1.86, -1.5, z) * .09 + S(.75, 1.05, z) * S(2.0, 1.65, z) * .055), fend = .1 * S(.52, .74, ax) * S(.5, .72, y) * S(.75, 1.25, z) * S(2.12, 1.75, z);
    o[0] = x * (1 + .06 * nose) + (x > 0 ? w : -w); o[1] = y + LN(x, y, z2, rigid) * (rigid ? 1 : 1 - .45 * S(.55, .85, ax) * S(.9, 1.4, z)) + fend + .04 * S(.6, .82, y) * S(.55, .85, ax) * S(-.5, -1.1, z) * S(-1.79, -1.5, z); o[2] = z2 - .06 * nose * S(.4, .9, ax);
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
  // 鰻 E7：四門長座艙、封閉車鼻、流線尾
  var LE = lift(curve([[-1.79, .99], [-1.65, 1.03], [-1.4, 1.11], [-1.05, 1.205], [-.6, 1.28], [-.1, 1.3], [.3, 1.275], [.6, 1.195], [.9, 1.06], [1.2, .94], [1.5, .865], [1.8, .79]]), .07, .5);
  SHAPES.ev = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), w = S(.7, 1, ax) * (S(-.5, -.95, z) * S(-1.85, -1.5, z) * .05 + S(.75, 1.05, z) * S(2.0, 1.65, z) * .03);
    o[0] = x * (1 + .1 * nose) + (x > 0 ? w : -w); o[1] = y + LE(x, y, z, rigid) + .05 * S(.45, .7, y) * nose + .05 * S(.55, .75, ax) * S(.5, .72, y) * S(.8, 1.25, z) * S(2.05, 1.7, z); o[2] = z - .06 * S(-1.3, -1.79, z);
  };
  // 豆 K6：短鼻、高車頂、直立車尾的迷你掀背
  var LK = lift(curve([[-1.79, 1.2], [-1.68, 1.33], [-1.4, 1.4], [-1, 1.425], [-.5, 1.43], [0, 1.425], [.35, 1.4], [.65, 1.31], [.92, 1.16], [1.2, .985], [1.5, .885], [1.8, .83]]), .1, .5);
  SHAPES.kei = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z);
    o[0] = x * (1 - .035 + .16 * nose); o[1] = y + LK(x, y, z, rigid) + .07 * S(.42, .7, y) * S(1.6, 2.1, z) + .04 * S(.52, .74, y) * S(.55, .8, ax) * S(.8, 1.25, z) * S(2.1, 1.7, z); o[2] = (z > 1.78 ? 1.78 + (z - 1.78) * .6 : z) - .17 * S(.7, 1, y) * S(-.9, -1.6, z);
  };
  // 鶴 D15：低車鼻、寬輪拱的雙門跑車，車尾收短上翹
  var LD = lift(curve([[-1.79, 1.0], [-1.65, 1.03], [-1.4, 1.055], [-1.05, 1.1], [-.7, 1.175], [-.3, 1.22], [.05, 1.215], [.35, 1.155], [.62, 1.04], [.9, .92], [1.2, .845], [1.5, .8], [1.8, .74]]), .035, .54);
  SHAPES.drift = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.75, 2.2, z), z2 = cabin(x, y, z, -.2, rigid), w = S(.68, .98, ax) * (S(-.5, -.92, z) * S(-1.87, -1.55, z) * .085 + S(.75, 1.02, z) * S(2.02, 1.7, z) * .07);
    o[0] = x * (1 + .14 * nose) + (x > 0 ? w : -w); o[1] = y + LD(x, y, z2, rigid) + .045 * S(.55, .78, y) * S(2.0, 1.6, z) * S(.5, 1, z) * (1 - S(.2, .42, ax)) + .035 * S(.6, .8, y) * S(.6, .85, ax) * S(-.6, -1, z); o[2] = z2 + .05 * nose * (1 - S(.4, .9, ax));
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
  // 牛 T8：駕駛艙後面直接切下去接貨斗的皮卡；後擋玻璃往前壓成直立
  var TT = curve([[-1.79, 1.06], [-1.2, 1.07], [-.86, 1.08], [-.72, 1.16], [-.62, 1.5], [-.52, 1.63], [-.35, 1.665], [0, 1.665], [.3, 1.63], [.55, 1.53], [.8, 1.36], [1.02, 1.2], [1.25, 1.12], [1.5, 1.085], [1.8, 1.05]]);
  SHAPES.truck = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.8, 2.2, z), t = T0(z), z2 = z, up, k = S(.74, .88, y);
    if (!rigid && z < -.35) { var c = z > -1.32 ? -.35 + (z + .35) * .36 : -.699 + (z + 1.32) * 2.32; z2 = z + (c - z) * k; }
    if (rigid) up = .3 * S(-1.7, -1, z); else { var e = Math.max(S(.58, .8, ax), 1 - S(.55, .95, z)); up = (TT(z2) - t) * S(.44 + .26 * e, Math.max(t - .01 - .1 * (1 - e), .74 - .06 * (1 - e)), y); }
    o[0] = x * (1 + .2 * nose + .05 * S(-1.4, -1.79, z)); o[1] = y + up + .17 * S(.36, .7, y) * S(1.5, 2.05, z) + .1 * S(.42, .7, y) * S(-1.5, -1.79, z) * (rigid ? 0 : 1); o[2] = (z2 > 1.8 ? 1.8 + (z2 - 1.8) * .9 : z2) - (rigid ? 0 : .1 * S(-1.6, -1.79, z));
  };
  // 鷺 63：六〇年代長鼻 GT，座艙很後面、尾巴一路斜下去
  var LC = lift(curve([[-1.79, .84], [-1.65, .9], [-1.4, .98], [-1.05, 1.085], [-.7, 1.165], [-.35, 1.19], [0, 1.165], [.25, 1.09], [.5, .985], [.8, .925], [1.2, .9], [1.5, .87], [1.8, .8]]), .03, .54);
  SHAPES.retro = function (x, y, z, o, rigid) {
    var ax = Math.abs(x), nose = S(1.65, 2.2, z), z2 = cabin(x, y, z, -.38, rigid), hump = .055 * S(.58, .78, y) * S(.45, .78, ax) * (S(.75, 1.25, z) * S(2.12, 1.65, z) + S(-.6, -1.05, z) * S(-1.79, -1.45, z));
    o[0] = x * (1 - .02 - .06 * nose - .05 * S(-1.35, -1.79, z)); o[1] = y + LC(x, y, z2, rigid) + hump + .05 * S(.6, .78, y) * S(2.1, 1.7, z) * S(.4, .9, z) * (1 - S(.14, .3, ax)) + .05 * S(.4, .66, y) * nose; o[2] = z2 + .07 * nose * (1 - S(.3, .85, ax)) - .06 * S(-1.4, -1.79, z);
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

  /* ── 外掛件：用取樣到的車身表面定位，貼著曲面走 ── */
  function sampler(list) {
    var P = []; list.forEach(function (e) { if ((e.part === 'body' || e.part === 'hood') && /paint|carbon|panel/.test(e.mat)) P.push(e.g.attributes.position.array); });
    // 先把頂點依投影位置分格，查詢時只看附近幾格（車身件變多之後，逐點全掃會拖慢載入）
    var C = .05, GR = {}; function grid(au, av) { var k = au + '' + av, g = GR[k]; if (g) return g; g = GR[k] = {}; P.forEach(function (A) { for (var i = 0; i < A.length; i += 3) { var q = Math.floor(A[i + au] / C) * 1000 + Math.floor(A[i + av] / C); (g[q] = g[q] || []).push(A[i], A[i + 1], A[i + 2]); } }); return g; }
    function ext(u, v, au, av, aw, sg, ru, rv) { var b = -9, g = grid(au, av), a0 = Math.floor((u - ru) / C), a1 = Math.floor((u + ru) / C), b0 = Math.floor((v - rv) / C), b1 = Math.floor((v + rv) / C); for (var a = a0; a <= a1; a++) for (var d = b0; d <= b1; d++) { var A = g[a * 1000 + d]; if (A) for (var i = 0; i < A.length; i += 3) if (Math.abs(A[i + au] - u) < ru && Math.abs(A[i + av] - v) < rv && A[i + aw] * sg > b) b = A[i + aw] * sg; } return b === -9 ? null : b * sg; }
    return { front: function (x, y) { return ext(x, y, 0, 1, 2, 1, .05, .035); }, rear: function (x, y) { return ext(x, y, 0, 1, 2, -1, .05, .035); }, top: function (x, z) { return ext(x, z, 0, 2, 1, 1, .045, .045); }, side: function (y, z) { return ext(y, z, 1, 2, 0, 1, .035, .05); } };
  }
  function kit(id, list, GEN) {
    var s = GEN ? GEN.s : sampler(list), out = [], V = THREE.Vector3;
    function push(mat, g, part, only) { out.push({ mat: mat, part: part || 'body', g: g, only: only }); }
    function box(mat, w, h, d, x, y, z, rx, ry, rz, part) { var g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / .16)), 1, Math.max(1, Math.round(d / .16))); g.applyMatrix4(mat4(x, y, z, 1, 1, 1, ry, rx, rz)); push(mat, g, part); }
    function both(f) { f(1); f(-1); }
    function path(kind, pts, off) { var L = [], last = null; pts.forEach(function (p) { var v = s[kind](Math.abs(p[0]) < 1e-4 ? 0 : p[0], p[1]); if (v === null) v = last; if (v === null) return; last = v; L.push(kind === 'front' ? new V(p[0], p[1], v + off) : kind === 'rear' ? new V(p[0], p[1], v - off) : kind === 'top' ? new V(p[0], v + off, p[1]) : new V(v + off, p[0], p[1])); }); for (var k = 0; k < 2; k++) for (var i = 1; i < L.length - 1; i++) L[i].lerp(L[i - 1].clone().add(L[i + 1]).multiplyScalar(.5), .5); return L; }
    function tube(mat, kind, pts, r, off, closed) { var L = path(kind, pts, off === undefined ? .004 : off); if (L.length < 2) return; push(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, !!closed), Math.max(8, L.length * 4), r, 6, !!closed)); }
    function line(a, b, n) { var L = []; for (var i = 0; i <= n; i++) L.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return L; }
    function ring(cx, cy, rx, ry, n) { var L = []; for (var i = 0; i < n; i++) L.push([cx + Math.cos(i / n * 6.2832) * rx, cy + Math.sin(i / n * 6.2832) * ry]); return L; }
    // 貼著車頭或車尾的格柵面
    function patch(mat, kind, x0, x1, y0, y1, off, shape) { var nx = 14, ny = 6, p = [], ix = [], i, j; for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { var t = i / nx * 2 - 1, u = j / ny, w = shape ? shape(u) : 1, x = (x0 + x1) / 2 + (x1 - x0) / 2 * t * w, y = y0 + (y1 - y0) * u, v = s[kind](x, y); if (v === null) v = kind === 'front' ? 2.1 : -1.79; p.push(x, y, kind === 'front' ? v + off : v - off); } for (var q = 0; q < 2; q++) for (j = 0; j <= ny; j++) for (i = 1; i < nx; i++) { var k = (j * (nx + 1) + i) * 3 + 2; p[k] = (p[k - 3] + p[k] * 2 + p[k + 3]) / 4; } for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i; if (kind === 'front') ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); else ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } push(mat, geo(p, ix)); return p; }
    function flare(mat, z, r, tube, xo, w) { both(function (q) { var g = new THREE.TorusGeometry(r, tube, 7, 30, Math.PI * 1.02).rotateY(Math.PI / 2); g.applyMatrix4(mat4(q * xo, .345, z, w, 1, 1)); push(mat, g); }); }
    function pipe(x, y, z, r, l) { var w = r * .8, e = z - l / 2; push('steel', new THREE.CylinderGeometry(r, r, l, 22, 1, true).rotateX(Math.PI / 2).translate(x, y, z)); push('steel', new THREE.RingGeometry(w, r, 26).rotateY(Math.PI).translate(x, y, e - .001)); push('steel', new THREE.TorusGeometry(r * .97, r * .1 + .003, 8, 26).translate(x, y, e)); push('trim2', new THREE.CylinderGeometry(w, w, l * .62, 22, 1, true).rotateX(Math.PI / 2).translate(x, y, e + l * .31)); push('trim', new THREE.CircleGeometry(w, 22).rotateY(Math.PI).translate(x, y, e + l * .6)); } /* 有管壁厚度和捲邊，裡面是黑的 */
    var FZ = MODEL_FZ, RZ = MODEL_RZ, i;
    if (GEN) { var api = { push: push, box: box, both: both, path: path, tube: tube, line: line, ring: ring, patch: patch, flare: flare, pipe: pipe, panel: panel, s: s, V: V, G: GEN, B: GEN.B, F: GEN.F, R: GEN.R, FZ: FZ, RZ: RZ }; BODY.common(id, api); if (BODY.kit[id]) BODY.kit[id](api); BODY.rear(id, api); nuts(); return out; }
    if (id === 'fr') {
      var gw = function (u) { return .82 + .18 * Math.sin(u * 3.14); }; patch('trim', 'front', -.4, .4, .2, .43, .008, gw); tube('steel', 'front', line([-.4, .435], [.4, .435], 10), .008, .012); tube('steel', 'front', line([-.36, .2], [.36, .2], 10), .006, .012); for (i = -9; i <= 9; i++) tube('steel', 'front', line([i * .038, .215], [i * .041, .42], 4), .0042, .012);
      both(function (q) { tube('headlight', 'front', ring(q * .62, .59, .062, .04, 14), .0075, .006, true); tube('headlight', 'front', ring(q * .76, .585, .045, .035, 12), .0065, .006, true); for (var r = 0; r < 2; r++) tube('brakelight', 'rear', ring(q * (.42 + r * .24), .66, .075, .07, 16), .013, .006, true); pipe(q * .52, .23, -1.8, .045, .16); pipe(q * .64, .23, -1.8, .045, .16);
        for (var k = 0; k < 4; k++) tube('trim', 'top', line([q * .2, 1.62 - k * .07], [q * .42, 1.58 - k * .07], 4), .011, .004); for (k = 0; k < 3; k++) { var L = path('side', line([.5 - k * .055, .86], [.5 - k * .055, .7], 3), .002); if (q < 0) L.forEach(function (v) { v.x *= -1; }); push('trim', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 8, .01, 5)); } box('carbon', .05, .06, 1.35, q * .985, .15, .1); });
      box('carbon', 1.25, .025, .16, 0, .115, 2.1); box('trim', 1.1, .09, .1, 0, .165, -1.76);
    }
    if (id === 'ff') {
      var iw = function (u) { return .92 + .08 * u; }; patch('trim', 'front', -.58, .58, .17, .4, .008, iw); for (i = 0; i < 4; i++) tube('trim2', 'front', line([-.55, .2 + i * .055], [.55, .2 + i * .055], 12), .006, .014); tube('accentp', 'front', line([-.62, .42], [.62, .42], 14), .01, .01);
      tube('headlight', 'front', line([-.5, .615], [.5, .615], 14), .006, .006); both(function (q) { tube('headlight', 'front', [[q * .5, .615], [q * .66, .625], [q * .8, .62], [q * .82, .57], [q * .72, .54], [q * .58, .55]], .0085, .006); tube('headlight', 'front', ring(q * .7, .3, .036, .036, 12), .007, .01, true); tube('brakelight', 'rear', [[q * .6, .93], [q * .78, .93], [q * .86, .86], [q * .87, .74], [q * .86, .62]], .016, .006); pipe(q * .07, .25, -1.8, .052, .16); box('trim', .07, .1, 1.5, q * .99, .15, .1); box('accentp', .012, .018, 1.3, q * 1.03, .19, .1); });
      flare('trim', FZ, .405, .04, .985, 1.1); flare('trim', RZ, .405, .04, .985, 1.1);
      box('trim', 1.5, .03, .16, 0, .12, 1.98); box('trim', 1.5, .16, .09, 0, .21, -1.77); for (i = -3; i <= 3; i++) box('trim', .014, .12, .16, i * .16, .16, -1.76);
      var hs = s.top(0, 1.45) || .85; box('paint', .44, .055, .3, 0, hs + .012, 1.42, .09, 0, 0, 'hood'); box('trim', .38, .036, .03, 0, hs + .012, 1.57, .09, 0, 0, 'hood');
      var rs = s.top(0, -1.5) || 1.25; box('paint', 1.16, .028, .36, 0, rs + .012, -1.66, .05); both(function (q) { box('trim', .02, .12, .3, q * .585, rs - .03, -1.66, .05); }); box('brakelight', .4, .012, .012, 0, rs + .002, -1.842);
    }
    if (id === 'awd') {
      both(function (q) { patch('trim', 'front', q * .3 - (q < 0 ? .3 : 0), q * .3 + (q > 0 ? .3 : 0), .2, .36, .008); tube('headlight', 'front', [[q * .5, .58], [q * .6, .555], [q * .74, .56]], .008, .006); tube('headlight', 'front', [[q * .6, .555], [q * .58, .5], [q * .5, .45]], .008, .006); tube('headlight', 'front', [[q * .6, .555], [q * .7, .51], [q * .78, .47]], .006, .006);
        box('carbon', .2, .012, .22, q * .86, .36, 1.94, -.2, q * .45, q * .12); box('carbon', .16, .012, .18, q * .88, .47, 1.88, -.24, q * .4, q * .1); box('carbon', .09, .035, 1.6, q * 1.0, .12, .08); box('carbon', .015, .13, .5, q * 1.045, .17, -.45);
        push('trim', new THREE.SphereGeometry(1, 20, 14).applyMatrix4(mat4(q * .995, .62, -.6, .035, .095, .17, 0, .35))); push('carbon', new THREE.TorusGeometry(1, .07, 6, 28).rotateY(Math.PI / 2).applyMatrix4(mat4(q * 1.01, .62, -.6, .25, .1, .18, 0, .35))); pipe(q * .1, .5, -1.86, .058, .16); });
      flare('paint', RZ, .4, .03, 1.02, 1.2);
      tube('brakelight', 'rear', line([-.82, .7], [.82, .7], 22), .011, .01); tube('trim', 'rear', line([-.86, .74], [.86, .74], 22), .014, .004);
      box('carbon', 1.72, .022, .34, 0, .095, 2.02); box('carbon', 1.5, .02, .5, 0, .16, -1.78, .22); for (i = -4; i <= 4; i++) box('carbon', .012, .17, .46, i * .16, .17, -1.8, .14);
      for (i = 0; i < 6; i++) { var zz = -.72 - i * .12, yy = s.top(0, zz) || .95; box('trim', .86 - i * .05, .014, .1, 0, yy + .02, zz, .28); }
      var rt = s.top(0, -.15) || 1; push('carbon', new THREE.SphereGeometry(1, 22, 12).applyMatrix4(mat4(0, rt, -.28, .15, .075, .34))); push('trim', new THREE.SphereGeometry(1, 16, 10).applyMatrix4(mat4(0, rt + .025, -.02, .105, .035, .09))); push('carbon', (function () { var sh = new THREE.Shape(); sh.moveTo(0, -.04); sh.lineTo(.8, -.16); sh.lineTo(.8, .03); sh.quadraticCurveTo(.72, .06, .6, .05); sh.lineTo(0, .03); var g = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-.006, rt + .02, -.4); return g; })());
    }
    if (id === 'muscle') {
      patch('trim', 'front', -.78, .78, .5, .72, .008); patch('trim', 'front', -.6, .6, .18, .34, .008); for (i = 0; i < 5; i++) tube('trim2', 'front', line([-.46, .53 + i * .04], [.46, .53 + i * .04], 10), .005, .016); tube('steel', 'front', line([-.8, .735], [.8, .735], 16), .008, .012); tube('accentp', 'front', line([-.05, .6], [.05, .6], 3), .02, .02);
      both(function (q) { [.56, .71].forEach(function (x) { tube('headlight', 'front', ring(q * x, .61, .052, .05, 14), .009, .014, true); }); for (var k = 0; k < 3; k++) tube('brakelight', 'rear', line([q * (.5 + k * .12), .84], [q * (.5 + k * .12), .66], 4), .022, .006); pipe(q * .6, .24, -1.84, .055, .16); pipe(q * .73, .24, -1.84, .055, .16); box('trim', .05, .08, 1.45, q * 1.0, .15, .1); });
      tube('trim', 'rear', line([-.84, .75], [.84, .75], 20), .05, -.03); box('carbon', 1.25, .03, .2, 0, .12, 2.06); box('trim', 1.2, .12, .1, 0, .19, -1.77);
      var mh = s.top(0, 1.3) || .95; box('paint', .5, .075, .62, 0, mh + .02, 1.32, .04, 0, 0, 'hood'); box('trim', .42, .045, .02, 0, mh + .02, 1.635, .04, 0, 0, 'hood'); both(function (q) { box('trim', .05, .012, .3, q * .13, mh + .062, 1.32, .04, 0, 0, 'hood'); });
      var md = s.top(0, -1.7) || 1.03; box('paint', 1.5, .05, .16, 0, md + .035, -1.76, -.12);
    }
    if (id === 'rally') {
      patch('trim', 'front', -.6, .6, .2, .44, .008); tube('accentp', 'front', line([-.62, .46], [.62, .46], 14), .009, .012); box('trim2', 1.35, .1, .05, 0, .2, 2.0); box('steel', 1.2, .02, .4, 0, .15, 1.85, -.18);
      [-.45, -.16, .16, .45].forEach(function (x) { var z = (s.front(Math.abs(x), .56) || 2) + .09; push('trim', new THREE.CylinderGeometry(.115, .09, .1, 22).rotateX(Math.PI / 2).translate(x, .6, z)); push('headlight', new THREE.CircleGeometry(.1, 22).translate(x, .6, z + .052)); push('steel', new THREE.TorusGeometry(.105, .008, 6, 22).translate(x, .6, z + .052)); }); box('trim', 1.2, .03, .05, 0, .47, 2.03);
      both(function (q) { tube('headlight', 'front', ring(q * .76, .6, .05, .045, 12), .008, .008, true); tube('brakelight', 'rear', [[q * .72, 1.02], [q * .84, .96], [q * .87, .8], [q * .84, .68]], .02, .006); box('trim', .06, .1, 1.45, q * 1.0, .15, .1);
        [FZ, RZ].forEach(function (z) { box('accentp', .24, .3, .012, q * .92, .2, z - .47, .08); }); box('steel', .02, .02, 1.1, q * .52, (s.top(.5, -.4) || 1.33) + .05, -.45); });
      flare('paint', FZ, .41, .05, 1.0, 1.2); flare('paint', RZ, .41, .05, 1.0, 1.2); pipe(.55, .25, -1.8, .06, .16);
      var rr = s.top(0, -.3) || 1.35; box('paint', .36, .09, .4, 0, rr + .04, -.2, .08); box('trim', .3, .06, .02, 0, rr + .045, .005, .08); var rh = s.top(0, 1.4) || .9; both(function (q) { for (var k = 0; k < 4; k++) box('trim', .26, .014, .05, q * .3, rh + .012, 1.5 - k * .09, .35, 0, 0, 'hood'); });
      var rl = s.top(0, -1.5) || 1.28; box('paint', 1.24, .03, .3, 0, rl + .17, -1.72, .1); box('trim', 1.24, .03, .16, 0, rl + .06, -1.7, .1); both(function (q) { box('paint', .025, .26, .32, q * .62, rl + .06, -1.7, .05); });
    }
    if (id === 'gt') {
      patch('trim', 'front', -.72, .72, .17, .42, .008, function (u) { return 1 - .12 * u; }); for (i = 0; i < 3; i++) tube('trim2', 'front', line([-.6, .23 + i * .07], [.6, .23 + i * .07], 12), .006, .014); patch('trim', 'front', -.34, .34, .47, .57, .008); box('carbon', 1.36, .022, .3, 0, .09, 2.03);
      both(function (q) { tube('headlight', 'front', [[q * .52, .6], [q * .66, .62], [q * .8, .64]], .01, .008); tube('headlight', 'front', [[q * .8, .64], [q * .78, .57], [q * .66, .55]], .007, .008); [.46, .7].forEach(function (x) { tube('brakelight', 'rear', ring(q * x, .74, .078, .078, 18), .018, .006, true); }); pipe(q * .56, .23, -1.86, .06, .16); pipe(q * .71, .23, -1.86, .06, .16);
        box('carbon', .1, .035, 1.55, q * 1.02, .12, .08); box('carbon', .18, .012, .2, q * .9, .3, 2.0, -.2, q * .4, q * .1); for (var k = 0; k < 4; k++) { var L = path('side', line([.62 - k * .045, .84], [.62 - k * .045, .7], 3), .004); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 1) push('trim', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 8, .011, 5)); } });
      flare('paint', FZ, .4, .034, 1.0, 1.25); flare('paint', RZ, .4, .038, 1.02, 1.3); box('carbon', 1.5, .02, .44, 0, .16, -1.8, .2); for (i = -4; i <= 4; i++) box('carbon', .012, .15, .4, i * .16, .17, -1.82, .14);
      var gh = s.top(0, 1.3) || .88; both(function (q) { box('trim', .24, .02, .26, q * .28, gh + .006, 1.28, .1, 0, 0, 'hood'); for (var k = 0; k < 3; k++) box('carbon', .24, .012, .05, q * .28, gh + .018, 1.36 - k * .08, .4, 0, 0, 'hood'); });
    }
    if (id === 'suv') {
      patch('trim', 'front', -.55, .55, .42, .7, .014); for (i = -6; i <= 6; i++) tube('steel', 'front', line([i * .078, .45], [i * .078, .675], 4), .009, .022); tube('steel', 'front', line([-.55, .7], [.55, .7], 12), .01, .02); patch('trim', 'front', -.75, .75, .17, .32, .008); box('steel', 1.0, .03, .12, 0, .16, 2.02, -.3);
      both(function (q) { tube('headlight', 'front', line([q * .62, .72], [q * .86, .73], 6), .013, .006); tube('headlight', 'front', line([q * .62, .65], [q * .84, .655], 6), .007, .006); pipe(q * .62, .27, -1.84, .062, .16); box('trim', .12, .06, 1.5, q * 1.03, .22, .08); box('steel', .12, .012, 1.4, q * 1.04, .255, .08);
        tube('steel', 'top', line([q * .56, .15], [q * .56, -1.35], 10), .016, .05); box('trim', .03, .06, .05, q * .56, (s.top(.55, .1) || 1.52) + .025, .12); box('trim', .03, .06, .05, q * .56, (s.top(.55, -1.3) || 1.5) + .025, -1.3); });
      flare('trim', FZ, .41, .055, .99, 1.25); flare('trim', RZ, .41, .055, .99, 1.25); tube('brakelight', 'rear', line([-.46, .985], [.46, .985], 24), .012, .03); box('trim', 1.6, .2, .1, 0, .24, -1.8); box('steel', .9, .03, .1, 0, .16, -1.84, .2);
      var su = s.top(0, -1.45) || 1.5; box('paint', 1.12, .03, .34, 0, su + .02, -1.7, .08); box('brakelight', .4, .012, .012, 0, su + .012, -1.872);
    }
    if (id === 'proto') {
      box('carbon', 1.8, .022, .44, 0, .085, 2.04); box('carbon', 1.5, .02, .44, 0, .17, -1.72, .24); for (i = -4; i <= 4; i++) box('carbon', .012, .18, .4, i * .17, .19, -1.74, .16); patch('trim', 'front', -.45, .45, .16, .3, .008);
      both(function (q) { box('carbon', .02, .13, .44, q * .9, .15, 2.02); box('carbon', .13, .03, 1.6, q * 1.02, .11, .08); [0, 1, 2].forEach(function (k) { tube('headlight', 'front', line([q * .66, .54 - k * .045], [q * .86, .53 - k * .045], 5), .008, .012); }); tube('brakelight', 'rear', line([q * .8, .72], [q * .8, .46], 5), .016, .01); pipe(q * .09, .5, -1.98, .055, .16);
        for (var k = 0; k < 6; k++) { [[FZ, .72], [RZ, .74]].forEach(function (w) { var zz = w[0] + .16 - k * .065, yy = s.top(.74, zz); if (yy) box('trim', .26, .012, .035, q * .76, yy + .008, zz, .4); }); } box('trim', .02, .2, .5, q * .94, .52, -.45, 0, q * .12); });
      tube('brakelight', 'rear', line([-.5, .66], [.5, .66], 12), .008, .01); var pt = s.top(0, -.2) || .98; push('carbon', new THREE.SphereGeometry(1, 20, 12).applyMatrix4(mat4(0, pt + .01, -.35, .13, .09, .36))); push('trim', new THREE.SphereGeometry(1, 14, 10).applyMatrix4(mat4(0, pt + .045, -.05, .09, .04, .08)));
      push('paint', (function () { var sh = new THREE.Shape(); sh.moveTo(0, -.05); sh.lineTo(1.5, -.26); sh.lineTo(1.5, .2); sh.lineTo(1.18, .2); sh.quadraticCurveTo(.7, .1, 0, .04); var g = new THREE.ExtrudeGeometry(sh, { depth: .014, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-.007, pt + .02, -.45); return g; })());
    }
    // ── 參考真實車款比例的新車 ──
    function cut(pts, rr) { both(function (q) { var L = path('side', pts, .001); if (L.length < 2) return; if (q < 0) L.forEach(function (v) { v.x *= -1; }); push('trim', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), L.length * 4, rr || .006, 5)); }); }
    function disc(mat, x, y, z, rr, ry) { push(mat, new THREE.CircleGeometry(rr, 26).rotateY(ry || 0).translate(x, y, z)); }
    if (id === 'lite') {
      patch('trim', 'front', -.44, .44, .2, .42, .008, function (u) { return .72 + .28 * Math.sin(u * 3.14); }); for (i = 0; i < 3; i++) tube('trim2', 'front', line([-.33, .25 + i * .06], [.33, .25 + i * .06], 8), .005, .012);
      both(function (q) { tube('headlight', 'front', [[q * .5, .56], [q * .6, .585], [q * .72, .6]], .013, .006); tube('headlight', 'front', ring(q * .62, .55, .03, .024, 10), .007, .008, true); tube('headlight', 'front', line([q * .66, .3], [q * .66, .4], 3), .007, .008); tube('brakelight', 'rear', ring(q * .62, .71, .062, .058, 16), .015, .006, true); tube('brakelight', 'rear', line([q * .68, .72], [q * .82, .74], 4), .012, .006); box('trim', .05, .06, 1.35, q * .97, .15, .1); });
      pipe(.5, .23, -1.8, .045, .16); pipe(.61, .23, -1.8, .045, .16); box('trim', 1.1, .09, .1, 0, .165, -1.76); box('trim', 1.25, .025, .14, 0, .115, 1.9);
      both(function (q) { push('steel', new THREE.TorusGeometry(.15, .018, 8, 22, Math.PI).applyMatrix4(mat4(q * .33, (s.top(.33, -.98) || .98) + .0, -1.0, 1, .9, 1))); }); for (i = -1; i <= 1; i++) tube('trim', 'top', line([-.5, -.18 - i * .2], [.5, -.18 - i * .2], 10), .008, .001);
    }
    if (id === 't86') {
      patch('trim', 'front', -.78, .78, .52, .67, .008); patch('trim', 'front', -.55, .55, .22, .36, .008); for (i = 0; i < 3; i++) tube('trim2', 'front', line([-.34, .55 + i * .042], [.34, .55 + i * .042], 8), .005, .014); tube('trim2', 'front', line([-.8, .46], [.8, .46], 16), .035, .012); tube('accentp', 'front', line([-.04, .6], [.04, .6], 3), .017, .018);
      both(function (q) { var zf = (s.front(.58, .595) || 2.05) + .02; box('headlight', .24, .105, .02, q * .56, .595, zf, 0, q * .1); box('trim', .015, .12, .03, q * .56, .595, zf + .008, 0, q * .1); box('signal', .1, .1, .02, q * .745, .595, (s.front(.72, .595) || 1.98) + .02, 0, q * .3); box('signal', .16, .05, .02, q * .62, .37, (s.front(.62, .37) || 2.05) + .02, 0, q * .12);
        var zr = (s.rear(.6, .72) || -1.75) - .012; box('brakelight', .26, .13, .02, q * .62, .73, zr); box('signal', .08, .13, .022, q * .8, .73, zr + .012, 0, -q * .2); box('trim', .05, .09, 1.45, q * .985, .16, .1); });
      patch('trim', 'rear', -.42, .42, .655, .8, .008); tube('trim2', 'rear', line([-.82, .47], [.82, .47], 16), .035, .012); pipe(.56, .23, -1.8, .055, .16); box('trim', 1.35, .03, .14, 0, .125, 1.98);
      cut(line([.55, .95], [.55, -1.0], 14), .009); var tr = s.top(0, -1.62) || 1.07; box('trim', 1.25, .03, .16, 0, tr + .05, -1.74, -.05); both(function (q) { box('trim', .03, .07, .1, q * .56, tr + .015, -1.72); });
    }
    if (id === 'r9') {
      patch('trim', 'front', -.7, .7, .16, .34, .008); for (i = 0; i < 2; i++) tube('trim2', 'front', line([-.62, .21 + i * .06], [.62, .21 + i * .06], 12), .005, .014); box('carbon', 1.62, .022, .34, 0, .09, 2.06);
      both(function (q) { var hz = 1.86, hy = .655; push('trim', new THREE.SphereGeometry(1, 22, 14).applyMatrix4(mat4(q * .67, hy, hz, .125, .125, .1, 0, -.35))); push('headlight', new THREE.TorusGeometry(.098, .011, 8, 28).applyMatrix4(mat4(q * .67, hy + .032, hz + .078, 1, 1, 1, q * .1, -.45))); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { push('headlight', new THREE.SphereGeometry(.022, 10, 8).translate(q * .67 + p[0] * .038, hy + .03 + p[1] * .036, hz + .085 - p[1] * .016)); });
        box('carbon', .2, .012, .2, q * .87, .3, 1.98, -.2, q * .4, q * .1); box('carbon', .1, .035, 1.5, q * 1.03, .12, .08); pipe(q * .09, .27, -1.86, .058, .16); push('trim', new THREE.SphereGeometry(1, 18, 12).applyMatrix4(mat4(q * 1.0, .66, -.72, .03, .07, .15, 0, .25)));
        for (var k = 0; k < 5; k++) { var yy = s.top(.72, 1.5 - k * .06); if (yy) box('trim', .22, .012, .03, q * .74, yy + .008, 1.5 - k * .06, .4); } for (k = 0; k < 3; k++) { var h2 = s.top(.26, 1.42 - k * .1) || .78; box('trim', .26, .014, .06, q * .26, h2 + .006, 1.42 - k * .1, .35, 0, 0, 'hood'); } });
      flare('paint', RZ, .405, .04, 1.03, 1.3); flare('paint', FZ, .4, .03, 1.0, 1.2); tube('brakelight', 'rear', line([-.86, .74], [.86, .74], 26), .014, .008); tube('trim', 'rear', line([-.86, .705], [.86, .705], 26), .014, .004); box('carbon', 1.5, .02, .42, 0, .15, -1.78, .22); for (i = -4; i <= 4; i++) box('carbon', .012, .16, .4, i * .16, .165, -1.8, .14);
      for (i = 0; i < 6; i++) { var ez = -1.2 - i * .075, ey = s.top(0, ez) || 1; box('trim', .82, .014, .05, 0, ey + .012, ez, .45); }
    }
    if (id === 'f2') {
      both(function (q) { patch('trim', 'front', q * .56 - .22, q * .56 + .22, .19, .33, .008); tube('headlight', 'front', [[q * .56, .555], [q * .66, .575], [q * .78, .585]], .012, .006); tube('trim', 'front', [[q * .54, .515], [q * .66, .53], [q * .78, .545]], .018, .004); pipeAt(q);
        push('trim', new THREE.SphereGeometry(1, 20, 14).applyMatrix4(mat4(q * 1.0, .68, -.66, .04, .11, .22, 0, .2))); box('carbon', .09, .03, 1.5, q * 1.0, .115, .08); tube('brakelight', 'rear', [[q * .5, .755], [q * .68, .765], [q * .84, .74]], .013, .008); });
      function pipeAt() { } patch('trim', 'front', -.3, .3, .17, .27, .008); pipe(0, .56, -1.84, .085, .18); patch('trim', 'rear', -.62, .62, .5, .68, .006); box('carbon', 1.56, .02, .28, 0, .09, 2.06); box('carbon', 1.45, .02, .48, 0, .155, -1.78, .24); for (i = -3; i <= 3; i++) box('carbon', .012, .17, .44, i * .19, .165, -1.8, .15);
      push('glass', (function () { var p = [], ix = [], a, b; for (a = 0; a <= 8; a++) for (b = 0; b <= 8; b++) { var x = (b / 8 - .5) * .72, z = -.75 - a * .075; p.push(x, (s.top(Math.abs(x), z) || .95) + .012, z); } for (a = 0; a < 8; a++) for (b = 0; b < 8; b++) { var k = a * 9 + b; ix.push(k, k + 1, k + 9, k + 1, k + 10, k + 9); } return geo(p, ix); })()); for (i = 0; i < 3; i++) { var fz = -.85 - i * .17; tube('accentp', 'top', line([-.3, fz], [.3, fz], 8), .01, .02); }
      flare('paint', RZ, .4, .032, 1.03, 1.2); var fd = s.top(0, -1.72) || .9; box('carbon', 1.1, .02, .14, 0, fd + .02, -1.75, -.2);
    }
    if (id === 'v12') {
      both(function (q) { patch('trim', 'front', q * .5 - .28, q * .5 + .28, .17, .35, .008); tube('headlight', 'front', [[q * .46, .5], [q * .62, .515], [q * .8, .54]], .011, .008); tube('headlight', 'front', [[q * .62, .515], [q * .58, .45], [q * .66, .39]], .008, .008); tube('trim', 'front', [[q * .5, .475], [q * .68, .485], [q * .82, .5]], .02, .002);
        [[.36, .66], [.62, .66], [.49, .59]].forEach(function (p) { var L = path('rear', ring(q * p[0], p[1], .068, .056, 6), .008); push('brakelight', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, true, 'catmullrom', .01), 36, .01, 5, true)); });
        push('steel', new THREE.CylinderGeometry(.082, .082, .2, 6, 1, true).rotateX(Math.PI / 2).translate(q * .14, .72, -1.9)); push('trim', new THREE.CircleGeometry(.078, 6, Math.PI / 6).rotateY(Math.PI).translate(q * .14, .72, -1.86));
        box('carbon', .11, .04, 1.65, q * 1.03, .12, .06); box('carbon', .02, .16, .55, q * 1.06, .19, -.5); push('trim', new THREE.ConeGeometry(.17, .42, 3, 1).rotateX(Math.PI / 2).applyMatrix4(mat4(q * 1.0, .6, -.66, .3, 1, 1))); box('carbon', .22, .012, .24, q * .9, .26, 2.08, -.18, q * .45, q * .12); });
      box('carbon', 1.7, .024, .42, 0, .085, 2.16); box('carbon', 1.6, .02, .56, 0, .17, -1.86, .26); for (i = -5; i <= 5; i++) box('carbon', .012, .2, .5, i * .145, .19, -1.88, .16);
      for (i = 0; i < 5; i++) { var vz = -.72 - i * .17, vy = s.top(0, vz) || .96; push('trim', (function () { var sh = new THREE.Shape(); sh.moveTo(-.42 + i * .035, 0); sh.lineTo(0, -.09); sh.lineTo(.42 - i * .035, 0); sh.lineTo(.42 - i * .035, .05); sh.lineTo(0, -.04); sh.lineTo(-.42 + i * .035, .05); return new THREE.ExtrudeGeometry(sh, { depth: .014, bevelEnabled: false }).rotateX(-Math.PI / 2 + .1).translate(0, vy + .014, vz); })()); }
      flare('paint', RZ, .405, .03, 1.04, 1.25);
    }
    if (id === 'ev') { // 電動車：沒有水箱罩和排氣管。貫穿式細燈條、藏在燈條下的主燈、隱藏把手、左右前葉子板各一個充電口、低風阻輪蓋
      tube('trim', 'front', line([-.8, .585], [.8, .585], 34), .016, -.004); tube('headlight', 'front', line([-.79, .592], [.79, .592], 34), .006, .011);
      both(function (q) { patch('trim', 'front', q * .55 - .13, q * .55 + .13, .475, .55, .004, function (u) { return .85 + .15 * u; }); tube('headlight', 'front', line([q * .46, .512], [q * .535, .513], 6), .012, .002); tube('headlight', 'front', line([q * .575, .513], [q * .65, .515], 6), .012, .002);
        [.08, -.72].forEach(function (z) { var L = path('side', line([.77, z + .08], [.77, z - .08], 5), .003); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 1) push('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 12, .0085, 6)); }); });
      patch('trim', 'front', -.5, .5, .2, .27, .004, function (u) { return .8 + .2 * u; }); tube('trim2', 'front', line([-.5, .275], [.5, .275], 18), .006, .008);
      both(function (q) { var x = s.side(.7, .84); if (!x) return; push('trim', new THREE.CylinderGeometry(.062, .062, .012, 28).rotateZ(Math.PI / 2).translate(q * (x + .002), .7, .84)); push('accentk', new THREE.TorusGeometry(.062, .006, 8, 36).rotateY(Math.PI / 2).translate(q * (x + .008), .7, .84)); });
      tube('brakelight', 'rear', line([-.86, .8], [.86, .8], 34), .013, .01); tube('trim', 'rear', line([-.86, .765], [.86, .765], 28), .016, .004); patch('trim', 'rear', -.7, .7, .2, .36, .004, function (u) { return .86 + .14 * u; }); tube('accentk', 'rear', line([-.6, .375], [.6, .375], 20), .005, .008);
      push('rim2', new THREE.RingGeometry(.205, .245, 60).rotateY(Math.PI / 2).translate(.122, 0, 0), 'wheel'); for (i = 0; i < 5; i++) { var bl = new THREE.RingGeometry(.075, .212, 14, 3, i * 1.25664, .82), bp = bl.attributes.position; for (var e = 0; e < bp.count; e++) { var rr = Math.hypot(bp.getX(e), bp.getY(e)), aa = Math.atan2(bp.getY(e), bp.getX(e)) + (rr - .075) * 1.9; bp.setXYZ(e, Math.cos(aa) * rr, Math.sin(aa) * rr, .014 * (1 - (rr - .075) / .137)); } bl.computeVertexNormals(); push(i % 5 ? 'rim2' : 'rim2', bl.rotateY(Math.PI / 2).translate(.122, 0, 0), 'wheel'); }
      cut([[.3, -.32], [.5, -.33], [.7, -.34], [.86, -.36]]); cut([[.52, -.92], [.66, -.98], [.8, -1.02], [.9, -1.04]]); cut(line([.3, -.32], [.32, -.8], 6)); box('carbon', 1.45, .02, .2, 0, .1, 2.04); var es = s.top(0, -1.7) || 1.02; box('carbon', 1.15, .022, .16, 0, es + .025, -1.76, -.14);
    }
    if (id === 'kei') {
      patch('trim', 'front', -.3, .3, .47, .54, .008); patch('trim', 'front', -.5, .5, .2, .38, .008); for (i = 0; i < 4; i++) tube('trim2', 'front', line([-.46, .23 + i * .042], [.46, .23 + i * .042], 10), .005, .014); tube('accentp', 'front', line([-.52, .4], [.52, .4], 12), .009, .012); tube('steel', 'front', ring(0, .505, .045, .028, 14), .006, .018, true);
      both(function (q) { var zf = (s.front(.62, .6) || 1.95); push('trim', new THREE.SphereGeometry(1, 22, 14).applyMatrix4(mat4(q * .62, .6, zf - .035, .12, .115, .075))); push('headlight', new THREE.TorusGeometry(.086, .011, 8, 28).translate(q * .62, .6, zf + .032)); push('headlight', new THREE.SphereGeometry(.036, 14, 10).translate(q * .62, .6, zf + .02)); tube('signal', 'front', ring(q * .7, .33, .034, .034, 12), .01, .008, true);
        tube('brakelight', 'rear', ring(q * .66, .84, .055, .055, 16), .016, .028, true); tube('brakelight', 'rear', ring(q * .66, .69, .055, .055, 16), .013, .028, true); box('trim', .06, .08, 1.4, q * .97, .15, .1); tube('steel', 'top', line([q * .52, .3], [q * .52, -1.3], 10), .01, .025); });
      flare('trim', FZ, .4, .036, .965, 1.15); flare('trim', RZ, .4, .036, .965, 1.15); pipe(.5, .24, -1.86, .05, .16); box('trim', 1.3, .14, .08, 0, .21, -1.79); var kh = s.top(0, 1.42) || .92; box('paint', .34, .05, .2, 0, kh + .012, 1.4, .1, 0, 0, 'hood'); box('trim', .28, .03, .02, 0, kh + .014, 1.505, .1, 0, 0, 'hood');
      patch('trim', 'rear', -.52, .52, .97, 1.2, .02); tube('steel', 'rear', line([-.4, .9], [.4, .9], 12), .008, .02); var kr = s.top(0, -1.5) || 1.38; box('paint', 1.02, .026, .3, 0, kr + .03, -1.72, .06); both(function (q) { box('paint', .02, .1, .26, q * .51, kr - .01, -1.72, .06); }); box('brakelight', .3, .012, .012, 0, kr + .012, -1.875);
    }
    if (id === 'drift') {
      patch('trim', 'front', -.62, .62, .18, .4, .008, function (u) { return 1 - .1 * u; }); patch('steel', 'front', -.42, .42, .22, .36, .002); for (i = 0; i < 5; i++) tube('trim2', 'front', line([-.42, .23 + i * .03], [.42, .23 + i * .03], 10), .0035, .012); patch('trim', 'front', -.3, .3, .5, .56, .008); box('carbon', 1.7, .02, .34, 0, .09, 2.1);
      both(function (q) { tube('headlight', 'front', [[q * .46, .56], [q * .62, .58], [q * .8, .6]], .012, .008); tube('headlight', 'front', ring(q * .56, .535, .03, .026, 12), .008, .01, true); tube('headlight', 'front', ring(q * .7, .545, .03, .026, 12), .008, .01, true); tube('accentp', 'front', line([q * .72, .2], [q * .72, .36], 3), .018, .012);
        [.42, .62, .8].forEach(function (x, k) { tube('brakelight', 'rear', ring(q * x, .73, k > 1 ? .045 : .06, .06, 16), .014, .008, true); }); box('carbon', .1, .03, 1.6, q * 1.06, .12, .06); box('carbon', .2, .012, .22, q * .93, .3, 2.0, -.24, q * .4, q * .12); box('carbon', .17, .012, .18, q * .95, .42, 1.93, -.28, q * .4, q * .12);
        [FZ, RZ].forEach(function (z) { for (var b = 0; b < 7; b++) { var a = .35 + b * .4; push('steel', new THREE.CylinderGeometry(.009, .009, .012, 6).rotateZ(Math.PI / 2).translate(q * (z === RZ ? 1.075 : 1.055), .345 + Math.sin(a) * .435, z + Math.cos(a) * .435)); } }); box('steel', .02, .02, .5, q * .3, .5, 2.02, 1.2); });
      flare('paint', FZ, .425, .062, 1.0, 1.3); flare('paint', RZ, .43, .07, 1.02, 1.35); pipe(.58, .26, -1.9, .075, .26); box('carbon', 1.5, .02, .46, 0, .16, -1.82, .24); for (i = -3; i <= 3; i++) box('carbon', .012, .18, .42, i * .2, .18, -1.84, .16); push('accentp', new THREE.TorusGeometry(.06, .012, 8, 20).translate(-.5, .3, 2.11));
      var dh = s.top(0, 1.25) || .88; for (var v7 = 0; v7 < 4; v7++) box('trim', .46 - v7 * .04, .014, .055, 0, (s.top(0, 1.45 - v7 * .1) || dh) + .012, 1.45 - v7 * .1, .38, 0, 0, 'hood'); both(function (q) { box('trim', .2, .014, .16, q * .42, (s.top(.42, 1.2) || dh) + .008, 1.2, .12, 0, 0, 'hood'); });
    }
    if (id === 'hyper') {
      patch('trim', 'front', -.26, .26, .2, .5, .01, function (u) { return .55 + .45 * Math.sin(u * 2.6 + .25); }); tube('steel', 'front', [[-.2, .2], [-.27, .3], [-.24, .42], [-.12, .5], [.12, .5], [.24, .42], [.27, .3], [.2, .2]], .011, .014); for (i = -3; i <= 3; i++) tube('trim2', 'front', line([i * .06, .22], [i * .058, .47], 5), .005, .016);
      both(function (q) { patch('trim', 'front', q * .6 - .2, q * .6 + .2, .19, .36, .008); [0, 1, 2, 3].forEach(function (k) { var x = q * (.5 + k * .092), y = .565 + k * .006, z = (s.front(Math.abs(x), y) || 2) + .01; box('headlight', .062, .04, .014, x, y, z, 0, q * (.12 + k * .13)); });
        var L = path('side', [[.98, -.62], [.93, -.8], [.8, -.9], [.6, -.9], [.4, -.78], [.28, -.5], [.24, -.1], [.24, .4]], .012); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 2) push('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 48, .014, 6)); push('trim', new THREE.SphereGeometry(1, 22, 14).applyMatrix4(mat4(q * .99, .58, -.7, .05, .17, .13, 0, .15)));
        box('carbon', .1, .035, 1.55, q * 1.0, .12, .08); box('carbon', .2, .012, .22, q * .9, .28, 2.02, -.2, q * .4, q * .1); });
      flare('paint', RZ, .41, .034, 1.05, 1.3); tube('brakelight', 'rear', line([-.88, .8], [.88, .8], 30), .015, .012); tube('trim', 'rear', line([-.86, .75], [.86, .75], 28), .02, .004); [-.12, -.04, .04, .12].forEach(function (x) { pipe(x, .4, -1.92, .036, .16); }); box('carbon', 1.65, .022, .36, 0, .09, 2.08); box('carbon', 1.6, .02, .52, 0, .165, -1.82, .24); for (i = -4; i <= 4; i++) if (i) box('carbon', .012, .2, .48, i * .17, .185, -1.84, .16);
      var hr = s.top(0, -.6) || 1.12; tube('steel', 'top', line([0, 1.6], [0, .85], 10), .01, .004); tube('trim', 'top', line([0, -.5], [0, -1.55], 14), .022, .008); both(function (q) { push('trim', new THREE.SphereGeometry(1, 18, 10).applyMatrix4(mat4(q * .3, (s.top(.3, -.62) || hr) - .01, -.66, .13, .05, .2))); for (var k = 0; k < 4; k++) { var hy = s.top(.3, -1.0 - k * .1) || 1; box('trim', .32, .014, .05, q * .3, hy + .01, -1.0 - k * .1, .4); } });
    }
    if (id === 'wasp') {
      patch('trim', 'front', -.34, .34, .18, .32, .008); box('carbon', 1.66, .02, .4, 0, .085, 1.98); box('carbon', 1.4, .02, .5, 0, .16, -1.72, .26); for (i = -3; i <= 3; i++) box('carbon', .012, .18, .44, i * .2, .18, -1.74, .16);
      both(function (q) { var zf = s.front(.62, .5) || 1.9; [0, 1].forEach(function (k) { push('headlight', new THREE.TorusGeometry(.05 - k * .012, .01, 8, 22).translate(q * (.56 + k * .15), .52, (s.front(.56 + k * .15, .52) || zf) + .008)); push('headlight', new THREE.SphereGeometry(.022, 10, 8).translate(q * (.56 + k * .15), .52, (s.front(.56 + k * .15, .52) || zf) + .004)); }); tube('brakelight', 'rear', ring(q * .56, .64, .05, .05, 16), .014, .008, true); tube('brakelight', 'rear', ring(q * .73, .64, .038, .038, 14), .012, .008, true);
        box('carbon', .3, .03, 1.2, q * .9, .12, .05); box('carbon', .02, .16, .5, q * .97, .2, -.4); push('trim', new THREE.SphereGeometry(1, 20, 14).applyMatrix4(mat4(q * .9, .58, -.58, .06, .12, .16, 0, .3))); box('carbon', .18, .012, .2, q * .88, .28, 1.9, -.24, q * .4, q * .1);
        for (var k = 0; k < 5; k++) { [[FZ, .76], [RZ, .78]].forEach(function (w) { var zz = w[0] + .13 - k * .065, yy = s.top(w[1], zz); if (yy) box('trim', .2, .012, .03, q * w[1], yy + .008, zz, .4); }); } tube('steel', 'top', line([q * .3, -.6], [q * .42, -1.5], 8), .012, .03); });
      pipe(0, .5, -1.8, .07, .2); var wt = s.top(0, -.2) || 1.05; push('carbon', new THREE.SphereGeometry(1, 20, 12).applyMatrix4(mat4(0, wt + .02, -.32, .13, .1, .3))); push('trim', new THREE.SphereGeometry(1, 16, 10).applyMatrix4(mat4(0, wt + .055, -.07, .095, .05, .08))); patch('trim', 'rear', -.42, .42, .48, .72, .006); for (i = 0; i < 5; i++) { var wz = -.8 - i * .13; box('trim', .6 - i * .03, .014, .08, 0, (s.top(0, wz) || .9) + .014, wz, .34); }
    }
    if (id === 'truck') {
      patch('trim', 'front', -.74, .74, .5, .82, .012); for (i = 0; i < 3; i++) tube('trim2', 'front', line([-.68, .57 + i * .085], [.68, .57 + i * .085], 14), .016, .02); tube('accentp', 'front', line([-.76, .84], [.76, .84], 14), .012, .016); box('steel', 1.5, .09, .1, 0, .33, 2.13); box('steel', .9, .025, .3, 0, .22, 2.04, -.45); both(function (q) { push('steel', new THREE.TorusGeometry(.045, .014, 8, 18).translate(q * .4, .3, 2.2)); });
      for (i = -1; i <= 1; i++) box('signal', .07, .02, .03, i * .16, .74, (s.front(0, .74) || 2.1) + .02);
      both(function (q) { var zf = (s.front(.8, .7) || 2) + .012; box('headlight', .2, .05, .02, q * .8, .75, zf, 0, q * .25); box('headlight', .03, .16, .02, q * .72, .68, zf + .02, 0, q * .2); box('trim', .16, .07, 1.35, q * 1.04, .23, .05); box('steel', .15, .012, 1.25, q * 1.05, .27, .05); push('trim', new THREE.CylinderGeometry(.09, .09, .06, 20).rotateX(Math.PI / 2).translate(q * .62, .36, 2.2)); push('headlight', new THREE.CircleGeometry(.078, 20).translate(q * .62, .36, 2.232)); push('steel', new THREE.TorusGeometry(.03, .01, 6, 14).rotateY(Math.PI / 2).translate(q * 1.03, .86, -.35));
        // 貨斗：左右欄板往下接到車身、內襯、斗緣護條、尾燈
        box('paint', .06, .4, 1.06, q * .8, 1.02, -1.3, 0, 0, q * .06); box('trim', .09, .03, 1.1, q * .79, 1.23, -1.3); box('trim', .02, .2, 1.0, q * .755, 1.1, -1.3); for (var k = 0; k < 4; k++) box('steel', .03, .03, .03, q * .74, 1.18, -.92 - k * .26); box('brakelight', .09, .3, .05, q * .79, 1.03, -1.835); box('steel', .028, .52, .028, q * .62, 1.42, -.86, -.32); });
      box('paint', 1.5, .4, .05, 0, 1.02, -1.815); box('trim', 1.66, .03, .08, 0, 1.235, -1.815); box('trim', .34, .06, .02, 0, 1.13, -1.845); box('accentp', .5, .018, .012, 0, 1.0, -1.845); box('trim', 1.5, .02, 1.0, 0, 1.075, -1.3); for (i = -5; i <= 5; i++) box('trim2', .05, .012, .98, i * .13, 1.09, -1.3); box('paint', 1.56, .24, .05, 0, 1.1, -.8);
      box('steel', 1.26, .035, .035, 0, 1.66, -.94); for (i = -2; i <= 2; i++) { push('trim', new THREE.CylinderGeometry(.062, .05, .06, 18).rotateX(Math.PI / 2).translate(i * .22, 1.725, -.93)); push('headlight', new THREE.CircleGeometry(.054, 18).translate(i * .22, 1.725, -.899)); }
      push('trim', new THREE.TorusGeometry(.26, .1, 12, 30).rotateX(Math.PI / 2 - .25).translate(0, 1.2, -1.45)); push('steel', new THREE.CylinderGeometry(.16, .16, .1, 20).rotateX(-.25).translate(0, 1.2, -1.45)); box('steel', 1.5, .1, .1, 0, .34, -1.93); pipe(.62, .3, -1.95, .06, .2); pipe(-.62, .3, -1.95, .06, .2); flare('trim', FZ, .43, .085, 1.0, 1.3); flare('trim', RZ, .43, .085, 1.0, 1.3);
      var th = s.top(0, 1.35) || 1.12; box('paint', .62, .07, .56, 0, th + .015, 1.4, .05, 0, 0, 'hood'); box('trim', .52, .04, .02, 0, th + .018, 1.685, .05, 0, 0, 'hood');
    }
    if (id === 'retro') {
      patch('trim', 'front', -.44, .44, .3, .46, .008, function (u) { return .7 + .3 * Math.sin(u * 3.14); }); tube('steel', 'front', ring(0, .38, .42, .085, 26), .013, .014, true); for (i = -5; i <= 5; i++) tube('steel', 'front', line([i * .07, .31], [i * .07, .45], 4), .004, .014); push('steel', new THREE.TorusGeometry(.035, .009, 8, 18).translate(0, .38, (s.front(0, .38) || 2.2) + .025));
      both(function (q) { var zf = s.front(.64, .6) || 1.98; push('steel', new THREE.TorusGeometry(.1, .016, 10, 30).translate(q * .64, .6, zf + .02)); push('trim', new THREE.SphereGeometry(1, 22, 12).applyMatrix4(mat4(q * .64, .6, zf - .02, .098, .098, .05))); push('headlight', new THREE.TorusGeometry(.07, .012, 8, 26).translate(q * .64, .6, zf + .03)); push('headlight', new THREE.SphereGeometry(.03, 12, 8).translate(q * .64, .6, zf + .026)); push('signal', new THREE.SphereGeometry(.028, 12, 8).translate(q * .66, .42, (s.front(.66, .42) || 1.98) + .004));
        tube('steel', 'front', [[q * .34, .27], [q * .5, .275], [q * .68, .29], [q * .82, .31]], .024, .03); tube('steel', 'rear', [[q * .3, .4], [q * .5, .4], [q * .7, .41], [q * .82, .43]], .024, .03); tube('brakelight', 'rear', ring(q * .56, .66, .05, .05, 16), .014, .008, true); tube('brakelight', 'rear', ring(q * .72, .65, .038, .038, 14), .012, .008, true); tube('steel', 'rear', ring(q * .56, .66, .068, .068, 18), .006, .01, true); pipe(q * .42, .24, -1.86, .036, .22); pipe(q * .52, .24, -1.86, .036, .22);
        for (var k = 0; k < 3; k++) { var L = path('side', line([.66 - k * .05, .84], [.66 - k * .05, .66], 3), .006); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 1) push('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 8, .008, 5)); } var B = path('side', line([.3, .92], [.3, -.72], 14), .008); if (q < 0) B.forEach(function (v) { v.x *= -1; }); if (B.length > 1) push('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(B), 40, .009, 6)); box('steel', .012, .02, .14, q * .985, .74, -.3); });
      tube('steel', 'top', line([0, 1.75], [0, .75], 14), .007, .004); push('steel', new THREE.CylinderGeometry(.055, .055, .016, 22).translate(.42, (s.top(.42, -1.25) || .98) + .006, -1.25)); both(function (q) { tube('trim', 'top', line([q * .11, 1.55], [q * .11, .8], 10), .006, .003); });
    }
    /* ── 造型強化：每台車都有的層次（尾部飾板、側面導流孔、肩線翼片、燈組黑框、鯊魚鰭通風口），尺寸與風格各車不同 ── */
    function panel(mat, kind, u0, u1, lo, hi, off, mir, part) { // 貼著曲面的四邊形飾板：u 是橫向（側面為車長方向），lo/hi 決定上下緣
      (mir ? [1, -1] : [1]).forEach(function (q) { var nx = 12, ny = 6, H = [], ix = [], p = [], a, b; for (b = 0; b <= ny; b++) for (a = 0; a <= nx; a++) { var t = a / nx, u = u0 + (u1 - u0) * t, v = lo(t) + (hi(t) - lo(t)) * b / ny, w = s[kind](kind === 'side' ? v : u, kind === 'side' ? u : v); H.push([u, v, w]); }
        for (a = 0; a < H.length; a++) if (H[a][2] === null) { var bb = 1e9, w2 = null; H.forEach(function (h) { if (h[2] === null) return; var d = (h[0] - H[a][0]) * (h[0] - H[a][0]) + (h[1] - H[a][1]) * (h[1] - H[a][1]); if (d < bb) { bb = d; w2 = h[2]; } }); if (w2 === null) return; H[a][3] = w2; } H.forEach(function (h) { if (h[2] === null) h[2] = h[3]; });
        for (var it = 0; it < 3; it++) { var C2 = H.map(function (h) { return h[2]; }); for (b = 0; b <= ny; b++) for (a = 0; a <= nx; a++) { var k = b * (nx + 1) + a, sm = C2[k] * 2, n = 2; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var A = a + e[0], B = b + e[1]; if (A < 0 || B < 0 || A > nx || B > ny) return; sm += C2[B * (nx + 1) + A]; n++; }); H[k][2] = sm / n; } }
        H.forEach(function (h) { if (kind === 'front') p.push(q * h[0], h[1], h[2] + off); else if (kind === 'rear') p.push(q * h[0], h[1], h[2] - off); else if (kind === 'top') p.push(q * h[0], h[2] + off, h[1]); else p.push(q * (h[2] + off), h[1], h[0]); });
        var flip = (kind === 'rear') !== (kind === 'side') ? 1 : 0; if (kind === 'top') flip = 1; if (q < 0) flip = 1 - flip; for (b = 0; b < ny; b++) for (a = 0; a < nx; a++) { k = b * (nx + 1) + a; if (flip) ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); else ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } push(mat, geo(p, ix), part); }); }
    var K = function (v) { return function () { return v; }; }, L1 = function (a, b) { return function (t) { return a + (b - a) * t; }; }, arc = function (y, d) { return function (t) { return y + d * Math.pow(Math.abs(t * 2 - 1), 3); }; };
    // st：尾飾板 [半寬, 下緣, 上緣, 兩端下彎]；bar：貫穿式尾燈高度；lo：下擾流飾板；gill：前葉子板後方導流孔；blade：後輪前的側刃材質；eye：燈框；wing：車頂/尾部小翼
    var ST = {
      fr: { st: [.8, .56, .765, -.03], lo: 1, gill: 0, eye: [.5, .85, .53, .65] }, ff: { st: [.86, .6, .8, 0], bar: .7, lo: 1, gill: 2, eye: [.46, .79, .52, .655] }, awd: { st: [.74, .42, .66, .06], lo: 0, gill: 3, blade: 'carbon', eye: [.46, .84, .52, .6] },
      muscle: { st: [.86, .62, .88, 0], lo: 1, gill: 2, eye: 0 }, rally: { st: [.86, .6, .78, 0], bar: .69, lo: 1, gill: 3, eye: [.6, .88, .53, .66] }, gt: { st: [.84, .63, .85, -.03], lo: 1, gill: 0, blade: 'carbon', eye: [.48, .86, .53, .66] },
      suv: { st: [.86, .73, .88, 0], bar: .81, lo: 0, gill: 2, eye: [.56, .9, .62, .755] }, proto: { st: [.84, .42, .74, 0], lo: 0, gill: 0, blade: 'carbon', eye: [.6, .88, .4, .57] }, lite: { st: [.8, .61, .81, -.05], lo: 1, gill: 2, eye: [.48, .78, .52, .62] },
      t86: { st: [.86, .64, .82, 0], lo: 1, gill: 2, eye: 0 }, r9: { st: [.86, .5, .7, 0], lo: 0, gill: 0, eye: 0 }, f2: { st: [.82, .47, .7, .06], bar: .735, lo: 0, gill: 3, eye: [.48, .84, .5, .61] },
      v12: { st: [.84, .51, .75, .05], bar: .775, lo: 0, gill: 3, blade: 'carbon', eye: [.42, .86, .44, .57] }, ev: { st: [.88, .71, .86, 0], lo: 0, gill: 0, eye: 0 },
      kei: { st: [.62, .6, .74, 0], lo: 1, gill: 0, eye: 0 }, drift: { st: [.88, .62, .84, -.02], lo: 0, gill: 3, blade: 'carbon', eye: [.42, .86, .49, .62] }, hyper: { st: [.86, .5, .74, .04], lo: 0, gill: 2, eye: [.44, .86, .52, .61] },
      wasp: { st: [.8, .44, .7, .05], lo: 0, gill: 0, eye: 0 }, truck: { st: [.8, .5, .78, 0], lo: 0, gill: 2, eye: [.62, .92, .58, .79] }, retro: { st: 0, lo: 0, gill: 0, eye: 0 }
    }[id];
    if (ST.st) { var q0 = ST.st, up1 = arc(q0[2], q0[3]), lo1 = arc(q0[1], q0[3] * .4 + .02); panel('trim', 'rear', -q0[0], q0[0], lo1, up1, id === 'rally' || id === 'suv' || id === 'ff' ? .022 : .01); if (ST.bar) { tube('brakelight', 'rear', line([-q0[0] * .97, ST.bar], [q0[0] * .97, ST.bar], 26), .012, .012); } tube('carbon', 'rear', line([-q0[0], q0[1] - .012], [q0[0], q0[1] - .012], 24), .009, .008); }
    if (ST.lo) { panel('trim', 'rear', .3, .8, L1(.33, .4), L1(.47, .5), .006, true); both(function (q) { for (var k = 0; k < 3; k++) tube('trim2', 'rear', line([q * .36, .37 + k * .035], [q * .74, .405 + k * .032], 6), .005, .014); }); }
    if (ST.gill) { var gy = id === 'suv' || id === 'truck' ? .08 : 0; panel('trim', 'side', .93, .66, L1(.36 + gy, .5 + gy), L1(.74 + gy, .68 + gy), .004, true); for (i = 0; i < ST.gill; i++) both(function (q) { var z0 = .87 - i * .062, L = path('side', line([.44 + gy + i * .025, z0 + .03], [.69 + gy - i * .012, z0 - .035], 6), .012); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 1) push(i === 0 ? 'accentk' : 'trim2', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 14, .008, 5)); }); }
    if (ST.blade) { panel(ST.blade, 'side', -.42, -.8, L1(.3, .42), L1(.41, .64), .014, true); }
    if (ST.eye) { var e1 = ST.eye; panel('trim', 'front', e1[0], e1[1], L1(e1[2] + .045, e1[2]), L1(e1[3] - .03, e1[3]), .002, true); }
    // 每台車自己的小東西：別台沒有
    var strap = function (x, z0, z1, m) { tube(m, 'top', line([x - .009, z0], [x - .009, z1], 10), .007, .004); tube(m, 'top', line([x + .009, z0], [x + .009, z1], 10), .007, .004); }, pin = function (x, z) { var y = s.top(x, z); if (y) { push('steel', new THREE.CylinderGeometry(.021, .023, .008, 20).translate(x, y + .006, z)); push('trim', new THREE.CylinderGeometry(.007, .007, .02, 10).translate(x, y + .012, z)); } }, loop = function (x, y, m) { var z = s.front(x, y); if (z) push(m, new THREE.TorusGeometry(.036, .009, 8, 24).rotateY(Math.PI / 2 - .25).translate(x, y, z + .022)); };
    if (id === 'suv') both(function (q) { tube('steel', 'top', line([q * .52, -.05], [q * .5, -1.05], 14), .013, .045); [-.08, -.55, -1.02].forEach(function (z) { var y = s.top(q * .51, z); if (y) push('trim', new THREE.CylinderGeometry(.011, .016, .05, 10).translate(q * .51, y + .022, z)); }); });
    if (id === 'ff') loop(.42, .27, 'accentk'); if (id === 'rally') loop(-.42, .25, 'brakelight'); if (id === 'gt') { loop(.46, .25, 'accentk'); both(function (q) { pin(q * .5, 1.75); }); }
    if (id === 'lite') both(function (q) { strap(q * .36, 1.85, 1.05, 'accentk'); }); if (id === 'muscle') both(function (q) { pin(q * .46, 1.72); }); if (id === 'drift') both(function (q) { pin(q * .44, 1.7); });
    if (id === 'fr') { var yc = s.top(-.42, -1.3); if (yc) { push('steel', new THREE.CylinderGeometry(.06, .064, .012, 28).translate(-.42, yc + .008, -1.3)); for (i = 0; i < 6; i++) push('trim', new THREE.CylinderGeometry(.005, .005, .006, 8).translate(-.42 + Math.cos(i * 1.047) * .047, yc + .016, -1.3 + Math.sin(i * 1.047) * .047)); } }
    if (id === 'f2') both(function (q) { var L = path('side', line([.5, -.3], [.62, -.62], 8), .01); if (q < 0) L.forEach(function (v) { v.x *= -1; }); if (L.length > 1) push('headlight', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 16, .005, 6)); });
    nuts(); function nuts() { push('rimlip', new THREE.TorusGeometry(.262, .0065, 8, 56).rotateY(Math.PI / 2).translate(.13, 0, 0), 'wheel'); push('rimlip', new THREE.CylinderGeometry(.026, .034, .05, 6).rotateZ(-Math.PI / 2).translate(.115, 0, 0), 'wheel'); }
    if (id === 'v12' || id === 'f2' || id === 'hyper') { var wy = s.top(0, -1.68) || .9, wv = id === 'v12' ? [1.62, .2, .115] : id === 'hyper' ? [1.5, .26, .1] : [1.4, .17, .085]; box('carbon', wv[0], .018, wv[1], 0, wy + wv[2], -1.74, -.12, 0, 0, 'wing'); both(function (q) { box('carbon', .014, wv[2] + .03, .12, q * .4, wy + wv[2] / 2, -1.7, .2, 0, 0, 'wing'); box('carbon', .012, .07, wv[1] + .04, q * wv[0] / 2, wy + wv[2] - .015, -1.74, -.12, 0, 0, 'wing'); }); }
    return out;
  }
  /* ── 側面輪廓：車身和外掛件都做好之後，再整台拉開比例。輪子和軸距不動。
     f 車頭懸長、r 車尾懸長（公尺）；w 擋風玻璃頂端往前（正=直立、負=更斜）；g 後玻璃頂端往前（正=掀背切短、負=直立尾門）；
     h 車頂高低比例；n 車鼻下壓；k 車尾上翹（負=往下收）；b 腰線以下的車身厚度 ── */
  var SIL = {
    fr: { f: .16, r: -.03, g: .1, w: .04, k: -.03 }, ff: { f: -.05, r: -.05, g: -.13, w: .14, h: .06 }, awd: { f: .1, r: .06, w: -.1, n: .05, k: .05, h: -.06 }, muscle: { f: .12, r: .26, g: .16, w: .13, n: -.05, k: .05 },
    rally: { f: -.03, r: -.07, g: -.16, w: .18, h: .04, k: .02 }, gt: { f: .14, r: -.03, h: -.05, w: -.03, n: .03 }, suv: { f: .02, r: .02, g: -.2, w: .2, h: .03, n: -.05 }, proto: { f: .16, r: .38, n: .02, h: .1, k: -.02 },
    lite: { f: -.05, r: -.04, g: .14, w: .06, h: .1, k: -.05 }, t86: { f: .02, r: .12, g: -.04, w: .2, h: .02, n: -.05, k: .03 }, r9: { f: -.05, r: .1, w: .1, h: .06, k: -.1, n: .03 }, f2: { f: .08, r: .02, w: -.08, n: .04, k: .02 },
    v12: { f: .22, r: .1, w: -.12, g: -.06, h: -.1, n: .05, k: .07 }, ev: { f: -.08, r: .24, w: -.04, g: -.1, h: .05, k: .05 }, kei: { f: -.06, r: -.08, g: -.2, w: .26, h: .08, n: -.04 }, drift: { f: .04, r: .1, g: .1, w: .07, k: .08, n: .03 },
    hyper: { f: .02, r: .2, g: -.05, h: .04, k: -.09 }, wasp: { f: -.06, r: -.1, h: .16, w: -.03, n: .03, k: .04 }, truck: { f: .03, r: .34, w: .16, n: -.04 }, retro: { f: .2, r: .16, g: .04, h: .03, n: .03, k: -.1 }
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
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), R = !e.kit && isRigid(e, x), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); fn(x, y, z, o, R); fn(x, y + H, z, b, R); fn(x, y, z + H, c, R); p.setXYZ(i, x, o[1], o[2]);
      var yy = (b[1] - o[1]) / H, zy = (b[2] - o[2]) / H, yz = (c[1] - o[1]) / H, zz = (c[2] - o[2]) / H, X = (yy * zz - zy * yz) * nx, Y = zz * ny - zy * nz, Z = yy * nz - yz * ny, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; n.setXYZ(i, X / l, Y / l, Z / l);
    }
    e.g.computeBoundingSphere(); e.g.boundingSphere.radius += .8;
  }
  // 由車身產生器做的車：車殼、外掛件都直接做在最終位置，不用再拉伸
  function generated(id, base, pts, skin) {
    var R = BODY.make(id, base), list = R.out, by = {}; SIL[id] = { f: R.F - 2.2 + .1, r: -1.79 - R.R, pl: [BODY.plate && BODY.plate[id] || .3] }; list.forEach(function (e) { if (!/^steer/.test(e.part) || !e.g.attributes.dI0) skin(e.g, pts); });
    base.forEach(function (e) { if (/^wheel/.test(e.part)) list.push({ mat: e.mat, part: e.part, g: /rim/.test(e.mat) ? rim(e.g, id) : e.g }); }); SIL[id].pl[1] = (R.s.rear(0, SIL[id].pl[0]) || R.R) - .012;
    kit(id, list, R).forEach(function (e) { var k = e.part + '|' + e.mat; (by[k] = by[k] || []).push({ g: e.g }); }); SIL[id].bd = BODY.badge[id];
    for (var k in by) { var g = merge(by[k]), n = g.attributes.position.count, a = k.split('|'); g.deleteAttribute('color'); ['uv', 'uv1'].forEach(function (u) { g.setAttribute(u, new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }); g.computeBoundingSphere(); g.boundingSphere.radius += .8; skin(g, pts); list.push({ g: g, part: a[0], mat: a[1], kit: true }); }
    return list;
  }
  window.buildShape = function (id, base, pts, skin) {
    if (typeof BODY !== 'undefined' && BODY.has(id)) return generated(id, base, pts, skin);
    var fn = SHAPES[id], list = base.map(function (e) { return { mat: e.mat, part: e.part, g: e.part === 'wheel' || e.part === 'wheelFix' ? (/rim/.test(e.mat) ? rim(e.g, id) : e.g) : warpGeo(e, fn) }; }), K = kit(id, list), by = {};
    list.forEach(function (e) { stretch(id, e); });
    K.forEach(function (e) { var k = e.part + '|' + e.mat; (by[k] = by[k] || []).push({ g: e.g }); });
    for (var k in by) { var g = merge(by[k]), n = g.attributes.position.count; stretch(id, { g: g, part: k.split('|')[0], kit: true }); g.deleteAttribute('color'); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('uv1', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.computeBoundingSphere(); g.boundingSphere.radius += .8; skin(g, pts); var a = k.split('|'); list.push({ g: g, part: a[0], mat: a[1], kit: true }); }
    return list;
  };
})();
