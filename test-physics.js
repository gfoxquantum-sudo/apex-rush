/* 物理驗證。執行：
   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc physics.js track.js test-physics.js */
var fails = 0;
function check(name, val, lo, hi, unit) { var ok = val >= lo && val <= hi; if (!ok) fails++; print((ok ? '  OK  ' : ' FAIL ') + name + ' = ' + (+val).toFixed(3) + ' ' + (unit || '') + '   [' + lo + ' ~ ' + hi + ']'); }
function flat(slope, mu) { return { query: function (x, z, o) { var l = Math.hypot(slope, 1); o.h = slope * z; o.nx = 0; o.ny = 1 / l; o.nz = -slope / l; o.mu = mu || 1; o.crr = 0.012; o.surf = 0; return o; } }; }
function run(c, t, f) { for (var i = 0; i < t * 1000; i++) { if (f && f(i / 1000) === false) return i / 1000; c.step(); } return t; }
function sumFz(c) { return c.wheels.reduce(function (a, w) { return a + w.Fz; }, 0); }

Object.keys(CARS).forEach(function (id) {
  var S = CARS[id], c = new Car(S, flat(0)); print('\n== ' + S.name + ' ' + S.kind); c.place(0, 0, 0);
  run(c, 3); check('靜止輪荷總和 / mg', sumFz(c) / (c.totalMass() * G), 0.995, 1.005);
  check('前軸配重', (c.wheels[0].Fz + c.wheels[1].Fz) / sumFz(c), S.front - 0.01, S.front + 0.01);
  check('靜止漂移', Math.hypot(c.p[0], c.p[2]), 0, 0.03, 'm');

  c.in.throttle = 1; var t100 = 0, t200 = 0, mx = 0;
  var pk = 0, x0 = c.p[2]; run(c, 90, function (t) { var v = c.speed() * 3.6; if (!t100 && v >= 100) t100 = t; if (!t200 && v >= 200) t200 = t; mx = Math.max(mx, v); });
  check('0-100 km/h', t100, 2.1, 8.4, 's'); print('      0-200 km/h = ' + t200 + ' s');
  check('極速', mx, 195, 440, 'km/h');
  var pw = 0; for (var r = 1000; r < S.red; r += 50) pw = Math.max(pw, table(S.torque, r) * r * Math.PI / 30);
  print('      最大馬力 = ' + (pw / 745.7).toFixed(0) + ' hp');
  var vt = Math.pow(2 * pw * S.eff / (RHO_AIR * S.CdA), 1 / 3) * 3.6; check('極速 / 理論上限(P=½ρCdAv³)', mx / vt, S.ev ? 0.6 : 0.8, 1.0); // 電動車受單一齒比限速，到不了阻力極限

  c = new Car(S, flat(0)); c.place(0, 0, 0); run(c, 1); c.v[2] = 100 / 3.6; c.wheels.forEach(function (w) { w.O = c.v[2] / 0.325; }); c.gear = c.nextGear = 3; c.we = 300;
  run(c, 0.3); var z = c.p[2], v0 = c.speed(), dF, dT; c.in.brake = 1;
  var tb = run(c, 8, function (t) {
    if (Math.abs(t - 1) < 5e-4) { dF = (c.wheels[0].Fz + c.wheels[1].Fz) - c.totalMass() * G * S.front; dT = -c.acc[2] * c.totalMass() * S.hcg / S.wb; }
    return c.speed() > 0.05;
  });
  check('100-0 煞車距離', (c.p[2] - z) * Math.pow(27.78 / v0, 2), 27, 52, 'm'); check('煞車重量轉移 / 理論(mah/L)', dF / dT, 0.85, 1.2);
  run(c, 3); check('煞停後殘餘速度', Math.abs(c.speed()), 0, 0.01, 'm/s');

  // 定圓：逐漸加速直到抓地極限
  c = new Car(S, flat(0)); c.place(0, 0, 0); c.assist.esc = false; var best = 0;
  run(c, 45, function (t) {
    var tv = Math.min(8 + t * 0.5, 30), rr = Math.max(4, c.speed()) / Math.max(0.05, c.o[1]);
    c.in.steer = clamp(((c.k0 = clamp((c.k0 || 0.1) + (rr - 50) * 0.00002, 0, 0.35))) / S.maxSteer, 0, 1);
    c.in.throttle = clamp((tv - c.speed()) * 0.4 + 0.1, 0, 0.7); if (t > 8) best = Math.max(best, Math.abs(c.acc[0]) / G);
  }); check('最大側向 G', best, 0.85, 1.45, 'g');

  // 斜坡駐車 20%
  c = new Car(S, flat(0.2)); c.place(0, 0, 0); c.in.brake = 1; run(c, 1); z = c.p[2]; run(c, 5); check('20% 坡煞停滑動', Math.abs(c.p[2] - z), 0, 0.02, 'm');
  // 自由落體 5 m
  c = new Car(S, flat(0)); c.place(0, 0, 0); run(c, 1); c.p[1] += 5; z = c.p[1]; var tf = run(c, 3, function () { return sumFz(c) === 0 || c.p[1] > z - 0.5; });
  check('5 m 落下觸地 / √(2h/g)', tf / Math.sqrt(10 / G), 0.93, 1.03); run(c, 4); check('落地後輪荷 / mg', sumFz(c) / (c.totalMass() * G), 0.98, 1.02);
});

print('\n== 天氣'); ['dry', 'wet', 'snow'].forEach(function (k) {
  var c = new Car(CARS.fr, flat(0), k); c.place(0, 0, 0); run(c, 1); c.v[2] = 22.2; c.wheels.forEach(function (w) { w.O = 22.2 / 0.325; }); c.gear = c.nextGear = 3; var z = c.p[2]; c.in.brake = 1;
  run(c, 20, function () { return c.speed() > 0.05; }); print('      ' + k + ' 80-0 = ' + (c.p[2] - z).toFixed(1) + ' m');
  c.assist.abs = false; c.place(0, 0, 0); c.in.brake = 0; run(c, 1); c.v[2] = 22.2; c.wheels.forEach(function (w) { w.O = 22.2 / 0.325; }); c.gear = c.nextGear = 3; z = c.p[2]; c.in.brake = 1;
  run(c, 30, function () { return c.speed() > 0.05; }); print('      ' + k + ' 80-0 關 ABS = ' + (c.p[2] - z).toFixed(1) + ' m');
});


// ── 撞擊：正面撞剛性牆，與 CRASH3 公式比較
print('\n== 撞擊潰縮');
function wallAt(z0) { return { wallD: 0, query: flat(0).query, locate: function (x, z, o) { o.d = z - z0; return o; }, wall: function (o, w) { if (o.d < 0) return false; w.x = 0; w.z = -1; w.pen = o.d; return true; } }; }
var prevC = 0; [5, 15, 30, 56, 80, 110].forEach(function (kmh) {
  var c = new Car(CARS.fr, wallAt(4.5)); c.place(0, 0, 0); run(c, 0.5); c.v[2] = kmh / 3.6; c.wheels.forEach(function (w) { w.O = kmh / 3.6 / 0.35; }); c.gear = c.nextGear = kmh > 30 ? 3 : 1; c.we = Math.max(90, c.wheels[2].O * c.ratio(c.gear)); c.assist.auto = false;
  var pitch = 0, v1 = 0, t0 = 0, t1 = 0, z = 0; run(c, 5, function (t) { pitch = Math.max(pitch, Math.asin(Math.min(1, Math.abs(c.R[7]))) * 57.3); var hit = c.box.some(function (p) { return p.t > 0; }); if (!hit) { v1 = c.speed(); t0 = t; z = c.p[2]; } if (hit && c.speed() <= 0.02 && !t1) t1 = t; if (t1 && t > t1 + 1.2) return false; });
  var mx = 0, E = 0; c.box.forEach(function (p) { mx = Math.max(mx, p.d); }); c.assess();
  print('      ' + kmh + ' km/h：最大凹陷 ' + (Math.max(0, mx - 0.03) * 100).toFixed(1) + ' cm，歷時 ' + ((t1 - t0) * 1000).toFixed(0) + ' ms，平均 ' + (v1 / (t1 - t0) / G).toFixed(0) + ' G，引擎損 ' + c.dmg.engine.toFixed(2) + ' 水箱損 ' + c.dmg.cooling.toFixed(2) + ' 氣動 ' + c.dmg.aero.toFixed(2) + ' 前輪彎 ' + c.wheels[0].bend.toFixed(2));
  check('撞擊後最大俯仰', pitch, 0, 25, '度'); if (mx < prevC - 0.01) check('撞越快凹越深', 0, 1, 1); prevC = mx; if (kmh === 5) check('5 km/h 輕碰凹陷', mx * 100, 0, 7, 'cm'); if (kmh === 56) check('56 km/h 潰縮深度（實車約 45~65 cm）', mx * 100, 40, 72, 'cm');
});
(function () { // 兩車對撞動量守恆
  var A = new Car(CARS.fr, flat(0)), B = new Car(CARS.awd, flat(0)); A.place(0, 0, 0); B.place(0.3, 6, Math.PI); [A, B].forEach(function (c) { c.wheels.forEach(function (w) { w.stat = 0; }); }); A.v[2] = 14; B.v[2] = -10; A.wheels.concat(B.wheels).forEach(function (w) { w.O = 14 / 0.35; });
  var p0 = A.totalMass() * A.v[2] + B.totalMass() * B.v[2], max = 0; for (var i = 0; i < 260; i++) { var a = A.totalMass() * A.v[2] + B.totalMass() * B.v[2]; carVsCar(A, B); max = Math.max(max, Math.abs(A.totalMass() * A.v[2] + B.totalMass() * B.v[2] - a)); A.step(); B.step(); }
  check('對撞每步動量誤差', max, 0, 1e-6, 'kg·m/s'); A.assess(); B.assess(); print('      變形 A ' + A.dmg.front.toFixed(2) + ' B ' + B.dmg.front.toFixed(2)); check('兩車都有變形', Math.min(A.dmg.front, B.dmg.front), 0.1, 1);
})();
(function () { // 車損拖慢車速
  var r = [0, 1].map(function (d) { var c = new Car(CARS.fr, flat(0)); c.place(0, 0, 0); if (d) { c.box.forEach(function (p) { if (p.k === 'front') { p.d = 0.55; } }); c.assess(); } c.in.throttle = 1; run(c, 60); return c.speed() * 3.6; }); print('      極速 完好 ' + r[0].toFixed(0) + ' → 車頭重損 ' + r[1].toFixed(0) + ' km/h'); check('重損極速比例', r[1] / r[0], 0.3, 0.85);
})();
Object.keys(TRACKS).forEach(function (id) {
  print('\n== 賽道 ' + TRACKS[id].name); var T = new Track(id), mr = 1e9, jump = 0, bank = 0, o = {}; T.c.forEach(function (c) { mr = Math.min(mr, 1 / Math.max(1e-9, Math.abs(c))); }); check('長度', T.length, 1300, 4500, 'm'); check('最小半徑', mr, T.wallD + 8, T.def.hwy ? 260 : 120, 'm');
  var near = 1e9; for (var i = 0; i < T.n; i += 4) for (var j = i + 80; j < T.n; j += 4) if (T.n - (j - i) > 80) near = Math.min(near, Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j])); check('路段最小間距', near, 60, 1e9, 'm');
  for (i = 0; i < T.n; i += 3) for (var d = -T.wallD - 3; d <= T.wallD + 3; d += 1) { var x = T.x[i] + T.lx[i] * d, zz = T.z[i] + T.lz[i] * d; var h0 = T.height(x, zz, o), in0 = o.isl > .5, h1 = T.height(x + 0.2, zz, o), dh = Math.abs(h0 - h1); if (in0 && o.isl > .5) bank = Math.max(bank, dh); else jump = Math.max(jump, dh); } check('地面 0.2 m 內最大落差', jump, 0, 0.2, 'm'); if (T.forks && T.forks.length) check('分岔中間的島坡（有護欄，車開不進去）', bank, 0, 0.45, 'm');
  if (T.gaps.length) return print('      有斷軌：掉下去要靠道具賽規則拉回來，整圈改由 test-items.js 測'); // 純物理沒有復位規則
  (id === 'forest' ? [['fr', 'dry'], ['ff', 'dry'], ['awd', 'dry'], ['fr', 'wet'], ['awd', 'snow']] : [['fr', 'dry'], ['ff', 'wet'], ['awd', 'dry']]).forEach(function (a) {
    var c = new Car(CARS[a[0]], T, a[1]); c.place(T.x[0], T.z[0], T.hd[0]); var md = 0, last = 0, lap = 0, prog = 0, top = 0, t0 = Date.now();
    run(c, 300, function (t) { if (Math.round(t * 1000) % 10 === 0) { T.drive(c); T.locate(c.p[0], c.p[2], o); var di = o.i - last; if (di < -T.n / 2) di += T.n; if (di > T.n / 2) di -= T.n; prog += di; last = o.i; md = Math.max(md, Math.abs(o.d)); top = Math.max(top, c.speed() * 3.6); } if (prog >= T.n) { lap = t; return false; } });
    check(a.join(' ') + ' 單圈', lap, 40, 260, 's'); print('      偏離 ' + md.toFixed(1) + ' m（路半寬 ' + T.hw + '），最高 ' + top.toFixed(0) + ' km/h，損傷 ' + c.damage.toFixed(2) + '，水溫 ' + c.Tw.toFixed(0) + '，運算 ' + ((Date.now() - t0) / c.time / 10).toFixed(1) + '%');
  });
});
print('\n— 尾流與性能平衡');
(function () {
  var T = new Track('forest'), mk = function (z) { var c = new Car(CARS.fr, T, 'dry'), h = T.hd[40]; c.place(T.x[40] + Math.sin(h) * z, T.z[40] + Math.cos(h) * z, h); c.v = c.toWorld([0, 0, 50]); return c; }, a = mk(0), b = mk(9), s = mk(-80);
  slipstream([a, b, s]); check('後車 9 m 尾流強度', a.draft, .6, .9); check('前車沒有尾流', b.draft, 0, 0); check('遠車沒有尾流', s.draft, 0, 0);
  function pk(s) { return Math.max.apply(0, s.torque.map(function (t) { return t[0] * t[1]; })) / s.mass; } ['fr', 'ff', 'awd'].forEach(function (r) { ['fr', 'ff', 'awd'].forEach(function (i) { check(i + ' 對齊 ' + r + ' 馬力重量比', pk(balance(CARS[i], CARS[r])) / pk(CARS[r]), .999, 1.001); }); });
})();
print(fails ? '\n' + fails + ' 項失敗' : '\n全部通過');
