/* 安全車的車頂警示燈、路邊救援車與技師，以及賽前開場的鏡頭。 */
function LightBar(car3d) { // 掛在車頂：黑色底座加左右各三顆琥珀燈
  var b = new THREE.Box3(), top = 0, z = 0, m = car3d, v = new THREE.Vector3(), inv = new THREE.Matrix4(); m.root.updateMatrixWorld(true); inv.copy(m.body.matrixWorld).invert();
  m.root.traverse(function (o) { if (!o.isMesh || !o.geometry.attributes.position || !o.visible) return; var g = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (var i = 0; i < g.count; i += 2) { v.fromBufferAttribute(g, i).applyMatrix4(M); if (Math.abs(v.x) < .3 && Math.abs(v.z) < .9 && v.y > top) { top = v.y; z = v.z; } } });
  var G = this.g = new THREE.Group(); G.position.set(0, top - .01, z); this.L = [];
  G.add(new THREE.Mesh(merge([{ g: new THREE.CapsuleGeometry(.05, .92, 4, 12).rotateZ(Math.PI / 2), m: mat4(0, .045, 0, 1, .7, 2) }, { g: rbox(.05, .06, .1), m: mat4(.36, 0, 0) }, { g: rbox(.05, .06, .1), m: mat4(-.36, 0, 0) }]), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: .4 })));
  for (var s = -1; s <= 1; s += 2) { var q = new THREE.Mesh(new THREE.CapsuleGeometry(.052, .3, 4, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a4a10, emissive: 0xff8a10, emissiveIntensity: 0, roughness: .25 })); q.position.set(s * .27, .085, 0); q.scale.set(1, .85, 1.5); G.add(q); this.L.push(q); }
  m.body.add(G); this.t = 0;
}
LightBar.prototype.run = function (on, dt, W, car) { // 左右輪流雙閃
  this.t += dt; var t = this.t % .9, self = this; this.L.forEach(function (q, i) { var u = t - i * .45, f = on && (u > 0 && u < .1 || u > .17 && u < .28) ? 1 : 0; q.material.emissiveIntensity = f ? 14 : on ? .5 : .05; if (f && W && Math.random() < .6) { var p = new THREE.Vector3(); q.getWorldPosition(p); W.fx.glow([p.x, p.y + .05, p.z], [car.v[0], car.v[1], car.v[2]], .85, .07, [7, 3.2, .4], .55, { wind: 0, drag: 0 }); } });
};
/* 救援車：廂型車加琥珀燈，從後面開過來停在你車後 */
function ServiceVan(W) {
  this.W = W; this.G = new THREE.Group(); this.G.visible = false; W.scene.add(this.G); var d = VSHAPE.van, m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, metalness: .2, clearcoat: .6 }), b = new THREE.Mesh(d.g(), m); m.color.set(0xffc21a); b.castShadow = true; this.G.add(b);
  var st = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: .6 }), w = merge([{ g: new THREE.CylinderGeometry(d.r, d.r, .24, 22).rotateZ(Math.PI / 2), c: 0x111112 }, { g: new THREE.CylinderGeometry(d.r * .62, d.r * .62, .26, 16).rotateZ(Math.PI / 2), c: 0x9ba1a6 }]), wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), self = this; this.wh = [];
  d.wh.forEach(function (p) { [1, -1].forEach(function (s) { var q = new THREE.Mesh(w, wm); q.position.set(s * p[0], d.r, p[1]); self.G.add(q); self.wh.push(q); }); });
  this.L = [-.4, .4].map(function (x) { var q = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .2, 4, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a4a10, emissive: 0xff8a10, emissiveIntensity: 0 })); q.position.set(x, 2.2, .5); self.G.add(q); return q; }); this.t = 0; this.x = 0;
}
ServiceVan.prototype.run = function (r, dt) { // r.fix 有值時出現
  var f = r && r.fix, T = this.W.T; if (!f) { if (this.G.visible) { this.back = (this.back || 0) + dt; if (this.back > 3) { this.G.visible = false; this.back = 0; } else return; } return; } this.back = 0; var c = r.car, stop = f.st === 'stop'; if (!stop && f.left > 26) { this.G.visible = false; this.x = 60; return; }
  if (!this.G.visible) { this.G.visible = true; this.x = 48; } var o = this.x; this.x = Math.max(8.4, this.x - dt * clamp((this.x - 7.9) * 1.5, .4, 26)); var k = r.loc.i + r.loc.t - this.x / T.ds, i = (Math.floor(k) + T.n) % T.n, d = lerp(r.d, r.d - f.side * 2.2, smooth(12, 40, this.x)), x = T.x[i] + T.lx[i] * d + Math.sin(T.hd[i]) * (k - Math.floor(k)) * T.ds, z = T.z[i] + T.lz[i] * d + Math.cos(T.hd[i]) * (k - Math.floor(k)) * T.ds, h = {}, y = T.height(x, z, h);
  this.G.position.set(x, y, z); this.G.rotation.set(0, T.hd[i], 0); this.wh.forEach(function (q) { q.rotation.x += (o - this.x) / .35; }, this); this.t += dt; var t = this.t % .8; this.L.forEach(function (q, j) { q.material.emissiveIntensity = (t < .4) === !!j ? 12 : .3; });
};
/* 路邊技師：沿用維修站的人物與工具，另外多備一組 */
(function () {
  var HID = new THREE.Matrix4().makeScale(0, 0, 0), HM = ['torso', 'head', 'leg', 'arm', 'boot', 'hand', 'tyr', 'band', 'gun', 'jackM', 'pole', 'noz', 'hose'], CN = [12, 12, 48, 48, 24, 24, 8, 8, 4, 2, 1, 1, 14];
  PitStage.prototype.aidHide = function () { var s = this, E = this.N; HM.forEach(function (k, j) { var m = s[k]; for (var i = 0; i < CN[j]; i++) m.setMatrixAt(E * CN[j] + i, HID); m.instanceMatrix.needsUpdate = true; }); this.aidOn = false; if (this.ballR) { this.ball.center.copy(this.ballC); this.ball.radius = this.ballR; } };
  PitStage.prototype.aid = function (r, dt, time) {
    var f = r && r.fix; if (!f || f.st !== 'stop') { if (this.aidOn) { this.aidHide(); if (r) r.wheelOff = null; } return; } var s = this, E = this.N, c = r.car, u = f.u, T = this.T, S = smooth, i;
    if (!this.aidOn) { this.aidOn = true; this.ballC = this.ball.center.clone(); this.ballR = this.ball.radius; this.ball.radius = 1e5; var hv = new THREE.Color(1, .42, .02), dk = new THREE.Color(.05, .06, .09), wt = new THREE.Color(.9, .9, .88); for (i = 0; i < 12; i++) { this.torso.setColorAt(E * 12 + i, hv); this.head.setColorAt(E * 12 + i, wt); for (var l = 0; l < 4; l++) { this.leg.setColorAt((E * 12 + i) * 4 + l, dk); this.arm.setColorAt((E * 12 + i) * 4 + l, l % 2 ? dk : hv); } } for (i = 0; i < 8; i++) this.band.setColorAt(E * 8 + i, new THREE.Color(TYRES[c.tyre].color)); [this.torso, this.head, this.leg, this.arm, this.band].forEach(function (m) { m.instanceColor.needsUpdate = true; }); }
    HM.forEach(function (k, j) { for (var i = 0; i < CN[j]; i++) s[k].setMatrixAt(E * CN[j] + i, HID); });
    var w = c.toWorld([0, 0, 1]), h = Math.atan2(w[0], w[2]), F = { X: c.p[0], Y: T.height(c.p[0], c.p[2], {}), Z: c.p[2], h: h, f: [Math.sin(h), Math.cos(h)], l: [Math.cos(h), -Math.sin(h)], b: T.bank[r.loc.i] }, van = [-f.side * .6, 0, -6.2], cars = this.cars, cam = this.cam; this.cars = [c]; r.wheelOff = f.who.map(function (q) { return q && u > .36 && u < .62; });
    var mix = function (a, b, t) { return a.map(function (q, i) { return lerp(q, b[i], t); }); }, n = 0, walk = function (a, b) { return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    c.wheels.forEach(function (q, i) {
      if (!f.who[i]) return; var id = E * 12 + n, sx = i % 2 ? -1 : 1, H = [q.x, .34 + f.jack * .09, q.z], side = [sx * 2.0, 0, -4.6], by = [H[0] + sx * 1.02, 0, H[2]], inn = S(.02, .16, u), outt = S(.86, 1, u), k = inn * (1 - outt), p = inn < .5 ? mix(van, side, inn * 2) : mix(side, by, inn * 2 - 1); if (outt > 0) p = outt < .7 ? mix(by, side, outt / .7) : mix(side, van, (outt - .7) / .3);
      var run = u < .16 || u > .87 && outt < 1 ? .9 : 0, kn = S(.14, .19, u) * (1 - S(.84, .88, u)), yw = run ? (u < .5 ? walk(inn < .5 ? van : side, inn < .5 ? side : by) : walk(by, side)) : -sx * Math.PI / 2, gunE = S(.2, .25, u) - S(.34, .37, u) + S(.6, .65, u) - S(.77, .8, u), fire = u > .25 && u < .33 || u > .65 && u < .76, g0 = [p[0] - sx * .4, lerp(.95, .5, kn), p[2] + .14], gp = mix(g0, [H[0] + sx * (.32 + (fire ? Math.sin(time * 180) * .006 : 0)), H[1], H[2]], gunE);
      // 舊胎拆下放旁邊，新胎從旁邊裝上
      var os = [H[0] + sx * 1.0, .4, H[2] - 1.15], ns = [H[0] + sx * 1.0, .4, H[2] + 1.2], old = u > .36 ? mix(H, os, S(.37, .46, u)) : null, neu = u > .15 && u < .62 ? mix(ns, H, S(.5, .61, u)) : null, carry = u > .36 && u < .46 ? old : u > .48 && u < .62 ? neu : null;
      if (u <= .16) neu = [p[0] + Math.sin(yw) * .42, .95, p[2] + Math.cos(yw) * .42]; if (outt > 0) old = null;
      s.man(F, id, { x: p[0], z: p[2], yaw: yw, h: lerp(.93, .5, kn), lean: kn * .25, run: run, ph: time * 13 + n, kneel: kn, hl: carry ? [carry[0] + sx * .12, carry[1] + .16, carry[2] + .24] : u <= .16 ? [neu[0], neu[1] - .05, neu[2] + .2] : kn > .3 ? [gp[0], gp[1] + .06, gp[2] + .08] : null, hr: carry ? [carry[0] + sx * .12, carry[1] + .16, carry[2] - .24] : u <= .16 ? [neu[0], neu[1] - .05, neu[2] - .2] : kn > .3 ? [gp[0] + sx * .1, gp[1] - .1, gp[2]] : null, look: kn > .3 ? H : null });
      [old, neu].forEach(function (o, j) { if (o) { s.basis(s.tyr, E * 8 + n * 2 + j, F, o, [0, 1, 0], [0, 0, sx]); s.basis(s.band, E * 8 + n * 2 + j, F, [o[0] + sx * .1, o[1], o[2]], [0, 1, 0], [0, 0, sx]); } });
      if (kn > .1) s.basis(s.gun, E * 4 + n, F, gp, [0, 1, 0], [-sx, 0, 0]); n++;
    });
    // 千斤頂手：從車側把那一邊頂起來
    var a = f.who.indexOf(true), js = a % 2 ? -1 : 1, jp = [js * 2.0, 0, a < 2 ? -.35 : .35], near = mix(van, [js * 2.3, 0, -3.4], S(0, .07, u)), jn = S(.07, .16, u) * (1 - S(.88, .98, u)), jm = mix(near, jp, jn), jy = -js * Math.PI / 2, pump = u > .15 && u < .25 ? Math.sin(time * 16) * .5 + .5 : f.jack > .5 ? 0 : .3, jb = [js * .92, .02, jp[2]]; if (u > .98) jm = van;
    s.man(F, E * 12 + 6, { x: jm[0], z: jm[2], yaw: jn > .9 ? jy : u < .5 ? walk(near, jp) : walk(jp, near), h: jn > .9 ? .86 : .93, lean: jn > .9 ? .3 : 0, run: jn > 0 && jn < 1 || u < .07 ? .8 : 0, ph: time * 13, hl: jn > .9 ? [js * 1.72, .75 + pump * .25, jp[2] + .16] : null, hr: jn > .9 ? [js * 1.72, .75 + pump * .25, jp[2] - .16] : null, look: jn > .9 ? jb : null }); if (jn > .5) s.basis(s.jackM, E * 2, F, [js * lerp(1.7, .8, S(.5, 1, jn)), 0, jp[2]], [0, 1, 0], [-js, 0, 0]);
    this.cars = cars; HM.forEach(function (k) { s[k].instanceMatrix.needsUpdate = true; });
  };
  /* 修胎運鏡：從賽道側看正在換的那一輪；那輪靠牆時改從車頭看 */
  PitStage.prototype.aidShot = function (r, tall) {
    var f = r.fix, c = r.car, a = Math.max(0, f.who.indexOf(true)), sx = a % 2 ? -1 : 1, z = a < 2 ? 1 : -1, u = f.u, wall = sx === f.side, w = c.toWorld([0, 0, 1]), h = Math.atan2(w[0], w[2]), F = { X: c.p[0], Y: this.T.height(c.p[0], c.p[2], {}), Z: c.p[2], f: [Math.sin(h), Math.cos(h)], l: [Math.cos(h), -Math.sin(h)], b: this.T.bank[r.loc.i] };
    var p = wall ? [sx * (.3 - u * .4), 1.6 + u * .2, 6.2 - u * .8] : u < .8 ? [sx * (4.6 - u * .7), 1.05 + u * .35, 3.6 * z - u * 1.6 * z] : [sx * 4.4, 1.7, 5.4], l = wall ? [sx * .9, .5, z * 1.2] : [sx * .6, .45, z * .9]; return { p: this.toW(F, p), l: this.toW(F, l), f: tall ? 66 : 46 }; };
})();
/* 賽前開場：空拍賽道 → 掃過起跑格介紹車手 → 停在你的車。回傳鏡頭與字卡，任何鍵都能跳過 */
function Opening(T, R, full, still) { this.T = T; this.R = R; this.full = full; this.still = still; this.t = 0; this.me = R[0]; this.G = R.slice().sort(function (a, b) { return b.prog - a.prog; }); this.a = 3.9; this.b = full ? 1.6 + Math.min(this.G.length, 8) * .62 : 0; this.c = 3.1; this.len = this.a + this.b + this.c; }
Opening.prototype.at = function (k, d, y) { var T = this.T, n = T.n, i = Math.floor(k), f = k - i, a = ((i % n) + n) % n, b = (a + 1) % n, x = lerp(T.x[a] + T.lx[a] * d, T.x[b] + T.lx[b] * d, f), z = lerp(T.z[a] + T.lz[a] * d, T.z[b] + T.lz[b] * d, f); return [x, lerp(T.y[a], T.y[b], f) + y, z]; };
Opening.prototype.run = function (dt, tall) {
  this.t += dt; var T = this.T, ds = T.ds, t = this.t, G = this.G, me = this.me, s = this, still = this.still, o; if (t >= this.len) return null;
  if (t < this.a) { var u = still ? .5 : t / this.a, e = u * u * (3 - 2 * u), k = T.n - (430 - 330 * e) / ds, p = this.at(k, -T.pit.side * lerp(26, 9, e), lerp(58, 15, e)); o = { p: p, l: this.at(k + (120 - 30 * e) / ds, 0, 0), f: tall ? 66 : 50, k: 'track' }; }
  else if (t < this.a + this.b) { u = (t - this.a) / this.b; var N = Math.min(G.length, 8), off = Math.max(0, G.length - N), x = clamp(u * (N + .6) - .3, 0, N - 1), j = still ? Math.min(N - 1, Math.floor(u * N)) : x, i = Math.min(N - 1, Math.round(j)), L = G.slice(0, N).reverse(), q = L[i], a = Math.floor(j), b = Math.min(N - 1, a + 1), sa = L[a].loc.i + L[a].loc.t, sb = L[b].loc.i + L[b].loc.t, kk = lerp(sa, sb, j - a), side = q.d > 0 ? 1 : -1; o = { p: this.at(kk + 6.4 / ds, this.sd = lerp(this.sd === undefined ? side * .1 : this.sd, 0, .1), 1.15), l: [lerp(L[a].car.p[0], L[b].car.p[0], j - a), lerp(L[a].car.p[1], L[b].car.p[1], j - a) + .1, lerp(L[a].car.p[2], L[b].car.p[2], j - a)], f: tall ? 62 : 48, k: 'car', r: q, pos: G.indexOf(q) + 1 }; }
  else { u = (t - this.a - this.b) / this.c; var c = me.car, th = still ? .7 : lerp(1.15, .42, u), d = still ? 5.6 : lerp(4.6, 6.2, u), sg = me.d > 0 ? -1 : 1, w = c.toWorld([sg * Math.sin(th) * d, 0, Math.cos(th) * d]); o = { p: [c.p[0] + w[0], c.p[1] + lerp(-.05, .75, still ? .5 : u), c.p[2] + w[2]], l: [c.p[0], c.p[1] + .08, c.p[2]], f: tall ? 60 : 44, k: 'you', r: me, pos: G.indexOf(me) + 1 }; }
  var g = T.height(o.p[0], o.p[2], {}) + .35; if (o.p[1] < g) o.p[1] = g; o.cut = this.last !== o.k; this.last = o.k; o.u = t / this.len; return o;
};
