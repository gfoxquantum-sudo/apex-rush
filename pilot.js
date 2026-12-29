/* 車裡的人：安全帽、上半身和兩隻手。手抓著方向盤一起轉，頭會看向彎道內側、看旁邊的車，煞車時往前點。
   只有近的車才畫，自己在車內視角時不畫。純外觀，不影響物理。 */
var HELMET = [0xe9e7e0, 0xc8231b, 0x2458b0, 0xe8a714, 0x16181b, 0x1d8a56, 0xe0571a, 0x5a34a0, 0x9fc6dc, 0xd84f86];
function Pilot(model, wheel, hue, num) {
  var G = this.g = new THREE.Group(), lod = model.lod, C = new THREE.Color(hue || 0x2c5fa8), suit = 0x1d2126, self = this, hex = C.getHex(), S = THREE.MeshStandardMaterial; this.m = model; this.w = wheel.clone(); this.x = wheel.x; this.yaw = this.pit = this.rol = 0; this.look = 0; this.lt = 0; this.sg = null;
  var mt = this.mt = new S({ vertexColors: true, roughness: .72, envMapIntensity: 1.5 }), hm = this.hm = new S({ vertexColors: true, roughness: .22, metalness: .1, envMapIntensity: 1.9 });
  var e = model.eye; this.head = new THREE.Vector3(this.x, e.y + .005 - ({ awd: .035, proto: .055, f2: .055, v12: .055, hyper: .035, wasp: .045, sky: .04, vapor: .1 }[model.id] || 0), e.z - .06); this.sh = [1, -1].map(function (s) { return new THREE.Vector3(self.x + s * .185, e.y - .27, e.z - .13); });
  var hy = this.head, body = [{ g: lathe([[0, -.5], [.15, -.5], [.165, -.3], [.19, -.1], [.17, .02], [.07, .09], [0, .09]], 14), c: suit, m: mat4(hy.x, hy.y - .28, hy.z - .07, 1.12, 1, .72) }, { g: lathe([[.075, 0], [.1, .015], [.1, .05], [.07, .07]], 14), c: 0x101214, m: mat4(hy.x, hy.y - .2, hy.z - .05) }];
  [1, -1].forEach(function (s) { body.push({ g: rod([hy.x + s * .1, hy.y - .19, hy.z + .03], [hy.x + s * .075, hy.y - .6, hy.z + .07], .021, 6), c: hex }); body.push({ g: new THREE.SphereGeometry(.068, 10, 8), c: suit, m: mat4(hy.x + s * .185, hy.y - .275, hy.z - .07) }); });
  var add = function (g, m, p) { var q = new THREE.Mesh(g, m); q.userData.keep = true; q.receiveShadow = false; (p || G).add(q); return q; }; add(merge(body), mt);
  // 安全帽：帽殼、色帶、面罩、下巴通風口
  var H = this.H = new THREE.Group(); H.position.copy(hy); G.add(H); var shell = new THREE.SphereGeometry(.132, 20, 14); add(merge([{ g: shell, c: HELMET[(+num || 0) % HELMET.length], m: mat4(0, .012, -.012, .94, 1.02, 1.1) }, { g: new THREE.TorusGeometry(.131, .011, 6, 28, Math.PI), c: hex, m: mat4(0, .016, -.012, 1.04, 1.05, 1, Math.PI / 2) }, { g: rbox(.15, .062, .06, .026), c: hex, m: mat4(0, -.075, .098) }, { g: rbox(.07, .016, .02, .006), c: 0x0c0d0f, m: mat4(0, -.074, .124) }]), hm, H);
  add(new THREE.SphereGeometry(.136, 18, 8, Math.PI * .16, Math.PI * .68, Math.PI * .37, Math.PI * .2), this.vm = new S({ color: 0x07090c, roughness: .05, metalness: .75, side: 2, envMapIntensity: 2.4 }), H).scale.set(.95, 1.03, 1.12);
  // 手臂：每隻兩段，用兩節關節算出手肘位置
  this.arms = [1, -1].map(function (s) { return { s: s, u: add(Pilot.seg(.05, .043, .25, suit), mt), f: add(merge([{ g: Pilot.seg(.041, .032, .24, suit) }, { g: new THREE.SphereGeometry(.041, 8, 7), c: hex, m: mat4(0, .245, .006, 1, 1.15, .9) }]), mt) }; });
  if (lod) { this.ring = add(new THREE.TorusGeometry(.165, .015, 7, 24), new S({ color: 0x0b0c0d, roughness: .6 })); this.ring.position.copy(wheel); this.ring.rotation.x = .38; }
  G.visible = false; this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.Y = new THREE.Vector3(0, 1, 0); model.body.add(G);
}
Pilot.seg = function (a, b, l, c) { return merge([{ g: new THREE.CylinderGeometry(b, a, l, 8).translate(0, l / 2, 0), c: c }, { g: new THREE.SphereGeometry(a, 8, 6), c: c }]); };
Pilot.prototype.run = function (r, R, dt, dist, hide) {
  var on = !hide && !r.boom && dist < 60; this.g.visible = on; if (!on) return; var c = r.car, st = c.rack !== undefined ? c.rack : c.in.steer * c.s.maxSteer, v = Math.max(c.speed(), 0), s = this, k = 1 - Math.exp(-dt * 7);
  // 看哪裡：平常看向彎裡；旁邊有車時，偶爾瞄一眼
  if ((this.lt -= dt) < 0) { this.look = 0; this.lt = .5 + Math.random() * 1.6; if (Math.random() < .6) { var best = 7; for (var i = 0; i < R.length; i++) { var q = R[i]; if (q === r || q.boom) continue; var b = c.toBody([q.car.p[0] - c.p[0], 0, q.car.p[2] - c.p[2]]), d = Math.hypot(b[0], b[2]); if (d < best && b[2] < 4) { best = d; this.look = clamp(Math.atan2(b[0], Math.max(b[2] + 3, .8)), -1, 1); this.lt = .45 + Math.random() * .4; } } } }
  var ax = c.acc ? c.acc[0] / G : 0, az = c.acc ? c.acc[2] / G : 0, yaw = this.look || clamp(st * 2.6, -.6, .6); this.yaw += (yaw - this.yaw) * k; this.pit += (clamp(-az * .13, -.12, .2) - this.pit) * k; this.rol += (clamp(ax * .11, -.24, .24) - this.rol) * k;
  this.H.rotation.set(this.pit, this.yaw, this.rol); this.H.position.set(this.head.x - this.rol * .12, this.head.y + Math.sin(c.p[0] * 3 + c.p[2] * 2) * .003 * Math.min(1, v / 20), this.head.z + this.pit * .12);
  var turn = clamp(st * 4.6, -2.1, 2.1), A = this.A, B = this.B;
  this.arms.forEach(function (m, i) { // 手握三點鐘與九點鐘；轉太多時換手，不會扭在一起
    var a = m.s > 0 ? 0 : Math.PI, t = turn; if (Math.abs(t) > 1.15) t = Math.sign(t) * (1.15 - (Math.abs(t) - 1.15) * .8); a += t; var x = Math.cos(a) * .165, y = Math.sin(a) * .165; A.set(s.w.x + x, s.w.y + y * Math.cos(.38), s.w.z + y * Math.sin(.38) - .01);
    var p = s.sh[i], L1 = .25, L2 = .26, d = Math.min(A.distanceTo(p), L1 + L2 - .004); B.copy(A).sub(p).normalize(); var h = (L1 * L1 - L2 * L2 + d * d) / (2 * d), e = Math.sqrt(Math.max(0, L1 * L1 - h * h)), ex = p.x + B.x * h + m.s * e * .55, ey = p.y + B.y * h - e * .82, ez = p.z + B.z * h;
    m.u.position.copy(p); m.u.quaternion.setFromUnitVectors(s.Y, B.set(ex, ey, ez).sub(p).normalize()); m.f.position.set(ex, ey, ez); m.f.quaternion.setFromUnitVectors(s.Y, B.copy(A).sub(m.f.position).normalize());
  });
  if (this.ring) this.ring.rotation.z = turn;
};
