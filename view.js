/* 鏡頭。六種視角共用同一套規則：
   1. 位置和方向都用「與更新率無關」的阻尼平滑，路面小顛簸不會直接傳到畫面。
   2. 晃動用連續的波形產生（不是每格亂數），車速、路面、撞擊決定大小。
   3. 拖曳滑鼠、手指或右搖桿可以轉頭看四周，放開後自動回正；按住 B 看後方。
   車身座標：+X 左、+Y 上、+Z 前。 */
var VIEWS = [[0, 'Chase camera'], [4, 'Far chase camera'], [1, 'Bonnet camera'], [2, 'Cockpit camera'], [5, 'TV camera'], [3, 'Orbit camera']];
function View(cam) { this.cam = cam; this.t = 0; this.look = { x: 0, y: 0, tx: 0, ty: 0, hold: false, wait: 0 }; this.zoom = 1; this.back = false; this.fresh = true; this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.u = new THREE.Vector3(); this.g = { x: 0, z: 0, y: 0 }; this.yaw = this.pit = this.y = this.turn = this.apex = this.orb = 0; this.tv = null; this.sp = 0; }
(function () {
  var P = View.prototype, damp = function (a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }, ang = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  P.snap = function () { this.fresh = true; this.tv = null; };
  P.name = function (m) { for (var i = 0; i < VIEWS.length; i++) if (VIEWS[i][0] === m) return VIEWS[i][1]; return ''; };
  P.next = function (m) { for (var i = 0; i < VIEWS.length; i++) if (VIEWS[i][0] === m) return VIEWS[(i + 1) % VIEWS.length][0]; return 0; };
  P.drag = function (dx, dy) { var l = this.look; l.tx = clamp(l.tx - dx, -3.1, 3.1); l.ty = clamp(l.ty - dy, -.6, .9); l.wait = .7; };
  // 引擎蓋高度：直接量這台車的車身，每台車的鏡頭才會剛好在引擎蓋上方
  P.hood = function (model) {
    if (model.hoodY) return model.hoodY; var top = .2, v = this.a, inv = new THREE.Matrix4(), z0 = Math.max(.85, model.eye.z + .5) - .1; model.root.updateWorldMatrix(true, true); inv.copy(model.root.matrixWorld).invert();
    model.root.traverse(function (o) { if (!o.isMesh || !o.geometry.attributes.position || !o.visible) return; var g = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), n = 1; for (var i = 0; i < g.count; i += n) { v.fromBufferAttribute(g, i).applyMatrix4(m); if (Math.abs(v.x) < .4 && v.z > z0 && v.z < z0 + .3 && v.y > top) top = v.y; } });
    return model.hoodY = top;
  };
  /* S = { car, model, T, mode, dt, cockX, shake, amt, fov, road, roll } → 回傳目標視角角度。
     roll：車身只在畫面上繞車頭方向翻滾的角度（道具賽的空中特技）。引擎蓋和座艙鏡頭是固定在車上的，要跟著翻，
     不然會變成車子繞著駕駛的頭轉、人卻浮在中間不動 */
  P.run = function (S) {
    var cam = this.cam, car = S.car, T = S.T, dt = S.dt, m = S.mode, p = car.p, v = car.speed(), F = car.toWorld([0, 0, 1]), L = this.look, tall = cam.aspect < 1, fast = clamp(v / 75, 0, 1), fr = this.fresh, me = this; this.t += dt; if (this.m !== m) { fr = true; this.tv = null; this.m = m; }
    if (!L.hold && (L.wait -= dt) < 0 && m !== 3) { L.tx = damp(L.tx, 0, 5, dt); L.ty = damp(L.ty, 0, 5, dt); } L.x = damp(L.x, L.tx, 16, dt); L.y = damp(L.y, L.ty, 16, dt);
    var gx = clamp(car.acc[0] / G, -2, 2), gz = clamp(car.acc[2] / G, -2, 2), gy = clamp(car.acc[1] / G - 1, -1.5, 1.5), g = this.g; if (fr) g.x = g.y = g.z = 0; g.x = damp(g.x, gx, 5, dt); g.z = damp(g.z, gz, 5, dt); g.y = damp(g.y, gy, 9, dt); this.turn = damp(this.turn, clamp(car.o[1], -1.5, 1.5), 4, dt);
    var fov = 55, amp = 1, back = this.back;
    if (m === 0 || m === 4) {
      // 追車：朝向取車頭與實際行進方向的中間，側滑時看得到車身角度；倒車時自動轉向後方
      var far = m === 4, hd = Math.atan2(F[0], F[2]), mv = Math.hypot(car.v[0], car.v[2]), want = hd; if (mv > 4 && v > 0) want = hd + clamp(ang(Math.atan2(car.v[0], car.v[2]) - hd), -.9, .9) * .5; if (v < -2) want = hd + Math.PI;
      if (fr) { this.yaw = want; this.pit = F[1]; this.y = p[1]; } this.yaw += ang(want - this.yaw) * (1 - Math.exp(-(far ? 4.2 : 5.5 + fast * 3) * dt)); this.pit = damp(this.pit, clamp(F[1], -.4, .4) * (v < -2 ? -1 : 1), 3.5, dt);
      this.y = damp(this.y, p[1], 11, dt); this.y = clamp(this.y, p[1] - .22, p[1] + .22);
      var a = this.yaw + L.x + (back ? Math.PI : 0), e = clamp(.0 + L.y, -.25, .9), r = ((tall ? 7.4 : 5.5) + (far ? 2.7 : 0) + fast * .55 + g.z * .4) * this.zoom, h = (far ? 2.05 : 1.28) * (.6 + .4 * this.zoom), sl = back ? -this.pit : this.pit, dx = Math.sin(a), dz = Math.cos(a);
      this.a.set(p[0] - dx * r * Math.cos(e), this.y - sl * r * .8 + h + Math.sin(e) * r, p[2] - dz * r * Math.cos(e)); this.keep(T, this.a);
      var side = back ? 0 : clamp(this.turn * v * .03, -1.1, 1.1); // 往彎內多看一點
      this.b.set(p[0] + dx * 4 + dz * side, this.y + (far ? .35 : .5) + sl * 4 - Math.sin(e) * 1.5, p[2] + dz * 4 - dx * side); cam.up.set(0, 1, 0); cam.position.copy(this.a); cam.lookAt(this.b); cam.rotateZ(clamp(g.x * .011, -.02, .02)); fov = (far ? 48 : 52) + fast * (S.road ? 22 : 16); amp = .8;
    } else if (m === 1 || m === 2) {
      var ck = m === 2, md = S.model, dz0 = car.a - MODEL_FZ, hx = car.s.hcg, pos, rl = back ? 0 : S.roll || 0, cr = Math.cos(rl), sr = Math.sin(rl), rz = function (a) { return rl ? [a[0] * cr - a[1] * sr, a[0] * sr + a[1] * cr, a[2]] : a; }, U = car.toWorld(rz([0, 1, 0])), uk = .65 + .35 * Math.min(1, Math.abs(Math.sin(rl / 2)) * 3); /* 翻滾時鏡頭的「上」完全跟車頂走；平常混一點世界的上，畫面比較穩 */
      if (back) { pos = [0, md.eye.y + .12 - hx, -car.b - .95]; ck = false; } else if (ck) pos = [S.cockX + clamp(-g.x * .035, -.07, .07), md.eye.y - hx - clamp(g.y * .02, -.035, .035), md.eye.z + dz0 - clamp(g.z * .045, -.08, .07)]; else pos = [0, this.hood(md) + .12, Math.max(.85, md.eye.z + .5)];
      if (ck && Math.abs(L.x) > .5) pos[0] -= Math.sign(L.x) * -.05; var q = car.toWorld(rz(pos));
      // 視線：看向前方彎道，加上一點方向盤角度
      var ax = 0; if (v > 6 && !back) { var o = {}; T.locate(p[0], p[2], o); var k = (o.i + Math.round((10 + v * .85) / T.ds)) % T.n, ln = T.line ? T.W(k, T.lineAt(k, T.split(o.i) > .6 ? o.d > 0 ? 1 : -1 : 0)) : 0, wx = T.x[k] + T.lx[k] * ln - p[0], wz = T.z[k] + T.lz[k] * ln - p[2]; ax = ang(Math.atan2(wx, wz) - Math.atan2(F[0], F[2])); if (Math.abs(ax) > .9) ax = 0; } this.apex = damp(fr ? 0 : this.apex, clamp(ax * .38, -.2, .2) + car.rack * .1, 3.5, dt);
      var yw = this.apex + clamp(L.x, ck ? -2.1 : -1.7, ck ? 2.1 : 1.7) + (back ? Math.PI : 0), pt = clamp((ck ? -.13 : -.06) - L.y * .8 - g.z * (ck ? .012 : .008), -.75, .5), l = car.toWorld(rz([Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)]));
      cam.position.set(p[0] + q[0], p[1] + q[1], p[2] + q[2]); this.b.set(l[0], l[1], l[2]); if (fr) this.u.copy(this.b); this.u.lerp(this.b, 1 - Math.exp(-(ck ? 26 : 18) * dt)); // 高頻顛簸濾掉，慢動作的俯仰保留
      this.b.copy(cam.position).add(this.u); cam.up.set(U[0] * uk, U[1] * uk + 1 - uk, U[2] * uk).normalize(); cam.lookAt(this.b); fov = ck ? (tall ? 76 : 66) + fast * 5 : 60 + fast * (S.road ? 16 : 12); amp = ck ? .45 : .7;
    } else if (m === 5) {
      // 轉播：攝影機設在前方賽道的彎外側，車子經過後換下一台，用長鏡頭跟拍
      var c = this.tv, d = c ? Math.hypot(p[0] - c.p.x, p[2] - c.p.z) : 0; o = {}; T.locate(p[0], p[2], o); if (c) { c.t += dt; var ps = o.i - c.i; if (ps < -T.n / 2) ps += T.n; if (ps > T.n / 2) ps -= T.n; if (c.was !== undefined && d > c.was) c.out = (c.out || 0) + dt; else c.out = 0; c.was = d; }
      if (!c || ps * T.ds > 42 || d > 190 || c.out > 2.2 && d > 25 || c.t > 14 && d > 18) { c = this.tv = this.spot(T, (o.i + Math.round((38 + Math.max(v, 0) * 1.25) / T.ds)) % T.n, o.d); d = Math.hypot(p[0] - c.p.x, p[2] - c.p.z); this.u.set(p[0], p[1], p[2]); cam.fov = 0; }
      this.u.lerp(this.b.set(p[0] + car.v[0] * .09, p[1] + .25, p[2] + car.v[2] * .09), fr ? 1 : 1 - Math.exp(-14 * dt)); cam.position.copy(c.p); cam.up.set(0, 1, 0); cam.lookAt(this.u); cam.rotateY(L.x * .5); cam.rotateX(-L.y * .3); fov = clamp(2 * Math.atan((tall ? 6.5 : 3.6) * this.zoom / Math.max(d, 4)) * 57.3, tall ? 14 : 8, 62); amp = .12; if (!cam.fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    } else {
      this.orb += dt * (L.hold || L.wait > 0 ? 0 : .3); a = this.orb + L.x; e = clamp(.16 + L.y, .02, 1.1); r = (tall ? 8.4 : 6.1) * this.zoom; if (fr) this.y = p[1]; this.y = damp(this.y, p[1], 10, dt); this.y = clamp(this.y, p[1] - .3, p[1] + .3); this.a.set(p[0] - Math.sin(a) * Math.cos(e) * r, this.y + .35 + Math.sin(e) * r, p[2] - Math.cos(a) * Math.cos(e) * r); this.keep(T, this.a); cam.position.copy(this.a); cam.up.set(0, 1, 0); cam.lookAt(this.b.set(p[0], this.y + .3, p[2])); fov = 46; amp = .3;
    }
    // 晃動：連續波形疊加；草地與沙地更明顯
    var ro = 0; car.wheels.forEach(function (w) { if (w.surf >= 2) ro += .25; else if (w.surf === 1) ro += .12; }); var A = S.amt * amp * (S.shake * .011 + Math.max(0, v - 25) * .000022 + ro * Math.min(Math.abs(v) / 25, 1) * .0035), t = this.t; if (A > 0) { cam.rotateX(A * (Math.sin(t * 47) * .6 + Math.sin(t * 71 + 1.3) * .4)); cam.rotateY(A * .7 * (Math.sin(t * 39 + 2) * .6 + Math.sin(t * 83) * .4)); cam.rotateZ(A * .5 * Math.sin(t * 31 + .7)); }
    this.fresh = false; return clamp(fov + (m === 5 ? 0 : S.fov), 8, 100);
  };
  /* 轉播攝影機架在哪裡：彎外側、牆內一公尺。避開維修區（人和設備）、斷崖、高架和壓床，而且一定高過前面四十公尺的路面，
     不然在坡頂或起跳坡後面會像從地底往上拍。side：岔路時跟車子同一邊；h：0–1，同一個地方也有高有低 */
  P.spot = function (T, i, side, h) {
    var n = T.n, ds = T.ds, at = function (k) { return ((k % n) + n) % n; }, m = function (x) { return Math.round(x / ds); }; if (h === undefined) h = Math.random();
    (T.gaps || []).forEach(function (g) { if (i > g.ia - m(12) && i < g.ib + m(26)) i = at(g.ib + m(30)); });
    var j = at(i + m(30)), h0 = ang(T.hd[j] - T.hd[at(i - m(30))]), sd = Math.abs(h0) > .08 ? -Math.sign(h0) : this.tvS = -(this.tvS || 1), D = {}, q = T.rel(i); if (sd === T.pit.side && q > T.pit.i0 - 6 && q < T.pit.i3 + 6) sd = -sd; if (T.split(i) > 3) sd = side > 0 ? 1 : -1;
    (T.decks || []).forEach(function (g) { if (i * ds > g.a - 45 && i * ds < g.b + 45) sd = -g.sd; }); if (T.haz) T.haz.crush.forEach(function (c) { if (Math.abs(i * ds - c.s) < 20) sd = c.d > 0 ? -1 : 1; }); // 高架和壓床會把整條路擋住，架到對面
    T.locate(T.x[i] + T.lx[i] * T.W(i, sd * 3), T.z[i] + T.lz[i] * T.W(i, sd * 3), D); var w = T.W(i, sd * (T.wallO(D) - 1)), x = T.x[i] + T.lx[i] * w, z = T.z[i] + T.lz[i] * w, top = -1e9; for (var k = 0; k <= 10; k++) top = Math.max(top, T.yAt(at(i - m(k * 4)), sd * T.hw * .5));
    return { i: i, t: 0, p: new THREE.Vector3(x, Math.max(T.height(x, z, {}) + (T.board && T.board.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 14; }) ? 3.7 : 1.5 + h * 1.9), top + 1.3 + h * .8), z) }; /* 旁邊有煞車牌就架高一點，從牌子上方拍 */
  };
  // 不穿牆、不入地
  P.keep = function (T, q) { var o = {}; T.locate(q.x, q.z, o); if (o.isl > 1.4 && o.wd > 3) { var si = (o.d > 0 ? 1 : -1) * Math.min(o.isl - 1.4, 5); q.x += o.lx * si; q.z += o.lz * si; q.y += Math.min(o.isl - 1.4, 5) * .3; } var ov = Math.abs(o.d) - (T.wallO(o) - .6); if (ov > 0 && ov < 9) { var s = Math.sign(o.d) * ov; q.x -= o.lx * s; q.z -= o.lz * s; q.y += ov * .35; } var y = T.height(q.x, q.z, {}) + .45; if (q.y < y) q.y = y; };
})();
/* 一鏡到底的運鏡：停站和路邊換胎用。鏡頭記成「繞著車的角度 a、距離 d、高度 h、看哪裡 x y z、視角 f」七個數，
   每一格用臨界阻尼往目標靠過去，所以不會硬切、也不會從車身穿過去；快做完時先滑回駕駛視角，車子一動就接得上。
   a = 0 在正後方，往 side 的反方向（車道那一側）為正。 */
function Glide() { this.on = false; this.w = 0; this.s = {}; this.v = {}; this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.e = new THREE.Vector3(); this.l = new THREE.Vector3(); this.d = new THREE.Vector3(); }
Glide.K = ['a', 'd', 'h', 'x', 'y', 'z', 'f'];
Glide.prototype = {
  axes: function (car) { var f = car.toWorld([0, 0, 1]), n = Math.hypot(f[0], f[2]) || 1; return { f: [f[0] / n, f[2] / n], x: car.p[0], y: car.p[1] - car.s.hcg, z: car.p[2] }; },
  /* 世界座標的鏡頭（位置 p、看的點 l、視角 f）→ 繞車座標 */
  rig: function (car, side, p, l, f) {
    var A = this.axes(car), at = function (q) { var x = q[0] - A.x, z = q[2] - A.z; return [x * A.f[1] - z * A.f[0], q[1] - A.y, x * A.f[0] + z * A.f[1]]; }, a = at(p), b = at(l);
    return { a: Math.atan2(-side * a[0], -a[2]), d: Math.hypot(a[0], a[2]), h: a[1], x: b[0], y: b[1], z: b[2], f: f };
  },
  home: function (car, side, cam) { cam.getWorldDirection(this.d); var p = cam.position, k = Math.max(3, Math.hypot(p.x - car.p[0], p.z - car.p[2])), d = this.d; return this.rig(car, side, [p.x, p.y, p.z], [p.x + d.x * k, p.y + d.y * k, p.z + d.z * k], cam.fov); },
  /* 從這個位置開始（駕駛視角現在的樣子，或直接就定位） */
  set: function (t) { var s = this.s, v = this.v; Glide.K.forEach(function (k) { s[k] = t[k]; v[k] = 0; }); this.on = true; this.w = 1; },
  step: function (t, time, dt) {
    var s = this.s, v = this.v, o = 2 / time, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x); dt = Math.max(dt, 1e-4);
    Glide.K.forEach(function (k) { var g = t[k], c, m; if (k === 'a') g += Math.round((s.a - g) / 6.28318) * 6.28318; /* 走比較近的那一邊 */ c = s[k] - g; if (k === 'a') c = clamp(c, -1.3 * time, 1.3 * time); /* 繞車最快每秒 75 度，看了不會暈 */ g = s[k] - c; m = (v[k] + o * c) * dt; v[k] = (v[k] - o * m) * e; s[k] = g + (c + m) * e; });
  },
  /* 把結果放到鏡頭上；w < 1 時和駕駛視角混合 */
  put: function (car, side, cam) {
    var A = this.axes(car), s = this.s, sn = -side * Math.sin(s.a) * s.d, cs = -Math.cos(s.a) * s.d, W = function (v, x, y, z) { return v.set(A.x + x * A.f[1] + z * A.f[0], A.y + y, A.z - x * A.f[0] + z * A.f[1]); }, w = smooth(0, 1, this.w), U = this.d.set(0, 1, 0);
    W(this.p, sn, s.h, cs); W(this.l, s.x, s.y, s.z); this.q.setFromRotationMatrix(this.m.lookAt(this.p, this.l, U));
    if (w >= 1) { cam.position.copy(this.p); cam.quaternion.copy(this.q); cam.fov = s.f; } else { cam.position.lerp(this.p, w); cam.quaternion.slerp(this.q, w); cam.fov += (s.f - cam.fov) * w; } cam.updateProjectionMatrix();
  }
};
