/* 收集品和領車動畫的畫面。規則在 quest.js。
   Relic3D  小捷徑上的星屑（鯤）或霜核（鷲）
   Reveal   領到新車：八個收集品飛進來 → 收成一點 → 掃描線把車子一層一層「印」出來 → 亮燈 → 飛行車升空 */
var RELIC = { sky: { c: [.25, 1.5, 2.6], h: '#48d2ff' }, vapor: { c: [2.3, .55, .8], h: '#ff7f8c' }, car: { c: [2.6, 1.6, .5], h: '#ffc65a' } };
function relicMesh(id) {
  var G = new THREE.Group(), q = RELIC[id] || RELIC.car, core = new THREE.MeshBasicMaterial({ color: new THREE.Color(q.c[0], q.c[1], q.c[2]) }), m;
  if (id === 'vapor') { // 霜核：玻璃球裡一顆結霜的核心，外面兩圈金屬環
    m = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 0), new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: .25, flatShading: true, emissive: 0x8fc8ff, emissiveIntensity: .7 })); G.add(m); G.add(new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), core));
    G.add(new THREE.Mesh(new THREE.SphereGeometry(.46, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: .22, roughness: .05, clearcoat: 1, depthWrite: false })));
    var rm = new THREE.MeshStandardMaterial({ color: 0x8f1822, metalness: .8, roughness: .3 }); [0, 1].forEach(function (i) { var r = new THREE.Mesh(new THREE.TorusGeometry(.52, .035, 8, 40), rm); r.rotation.set(i ? 1.2 : 0, i ? .5 : 1.2, 0); r.userData.w = i ? 1.3 : -1.7; G.add(r); });
  } else { // 星屑：一顆長的主晶體和幾塊繞著它的碎片
    var cm = new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: .12, metalness: .1, flatShading: true, emissive: new THREE.Color(q.h), emissiveIntensity: .8 }); m = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), cm); m.scale.set(.75, 1.7, .75); G.add(m);
    for (var i = 0; i < 5; i++) { var b = new THREE.Mesh(new THREE.OctahedronGeometry(.1, 0), i % 2 ? core : cm), a = i * 1.257; b.position.set(Math.cos(a) * .55, (i % 3 - 1) * .3, Math.sin(a) * .55); b.scale.y = 1.6; G.add(b); }
  }
  return G;
}
function relicGlow(h) { return canvasTex(128, 128, function (g) { var l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, h); l.addColorStop(.25, h + '88'); l.addColorStop(1, h + '00'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); }
function Relic3D(W3, T, id) {
  var q = T.side[0], s = (q.a + q.b) / 2, x = s / T.ds, i = Math.floor(x) % T.n, d = q.sd * q.c, o = {}, X = T.x[i] + T.lx[i] * d, Z = T.z[i] + T.lz[i] * d, h = RELIC[id].h;
  this.id = id; this.S = W3.scene; this.p = [X, T.height(X, Z, o) + 1.15, Z]; this.t = 0; this.got = 0; var G = this.G = new THREE.Group(); G.position.set(X, this.p[1], Z); this.m = relicMesh(id); G.add(this.m);
  this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: relicGlow(h), color: 0xffffff, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending })); this.halo.scale.setScalar(2); G.add(this.halo);
  var bt = canvasTex(32, 256, function (g) { var a = g.createLinearGradient(0, 0, 0, 256), b; a.addColorStop(0, h + '00'); a.addColorStop(1, h + 'cc'); g.fillStyle = a; g.fillRect(0, 0, 32, 256); g.globalCompositeOperation = 'destination-in'; b = g.createLinearGradient(0, 0, 32, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.5, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, 0, 32, 256); });
  this.beam = new THREE.Mesh(new THREE.PlaneGeometry(.9, 9), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: .5, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); this.beam.position.y = 3.4; G.add(this.beam); this.S.add(G);
}
Relic3D.prototype = {
  /* 回傳 true 表示這一刻被撿走 */
  update: function (dt, car, cam) {
    this.t += dt; var t = this.t, a = car.p, hit = false; this.m.rotation.y = t * 1.3; this.m.position.y = Math.sin(t * 2) * .12; this.m.children.forEach(function (c) { if (c.userData.w) c.rotation.y += c.userData.w * dt; }); this.beam.rotation.y = Math.atan2(cam.position.x - this.p[0], cam.position.z - this.p[2]); this.halo.material.opacity = .6 + .15 * Math.sin(t * 3);
    if (!this.got && Math.hypot(a[0] - this.p[0], a[2] - this.p[2]) < 2.9 && Math.abs(a[1] - this.p[1]) < 3) { this.got = .001; hit = true; } if (this.got) { this.got += dt; var k = Math.max(0, 1 - this.got * 1.7); this.G.scale.setScalar(Math.max(.001, k)); this.G.position.y = this.p[1] + (1 - k) * 2.5; if (k <= 0) this.G.visible = false; } return hit;
  },
  dispose: function () { this.S.remove(this.G); this.G.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); }
};

function Reveal(renderer, show, model, id, on) {
  var S = show.scene, self = this, fly = id === 'sky' || id === 'vapor', q = RELIC[id] || RELIC.car, V = THREE.Vector3, box = new THREE.Box3(), i; this.r = renderer; this.show = show; this.model = model; this.id = id; this.fly = fly; this.on = on || function () { }; this.t = fly ? 0 : 2.6; this.step = 0; this.done = false; this.q = q; var pc = model.M.paint.color; this.k0 = show.key.intensity; this.k1 = 250 * (1 - .76 * clamp((pc.r * .3 + pc.g * .6 + pc.b * .1 - .12) / .6, 0, 1)); this.x0 = show.exposure;
  this.hid = S.children.filter(function (c) { return c !== model.root && !c.isLight && c.visible; }); this.hid.forEach(function (c) { c.visible = false; }); this.lt = []; S.traverse(function (c) { if (c.isLight && c !== show.key) self.lt.push([c, c.intensity]); }); this.bg = S.background; this.fog = S.fog; S.background = new THREE.Color(0x04060b); S.fog = new THREE.Fog(0x04060b, 12, 34);
  var G = this.G = new THREE.Group(), H = this.H = new THREE.Color(q.c[0], q.c[1], q.c[2]); S.add(G);
  var fl = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: .38, metalness: .5 })); fl.receiveShadow = true; G.add(fl);
  var grid = canvasTex(1024, 1024, function (g) { g.clearRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = q.h; for (var r = 60; r < 510; r += 45) { g.globalAlpha = .5 * (1 - r / 520); g.lineWidth = r % 90 === 60 ? 3 : 1; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (var a = 0; a < 72; a++) { g.save(); g.rotate(a * Math.PI / 36); g.globalAlpha = a % 6 ? .16 : .45; g.lineWidth = 2; g.beginPath(); g.moveTo(a % 6 ? 330 : 280, 0); g.lineTo(a % 6 ? 350 : 420, 0); g.stroke(); g.restore(); } }); this.grid = new THREE.Mesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: grid, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); this.grid.position.y = .012; G.add(this.grid);
  // 掃過去的光環：一圈方角的框跟著掃描高度往上走
  this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: H.clone().multiplyScalar(1.6), transparent: true })); this.ring.scale.set(1.5, 1, 2.9); this.ring.visible = false; G.add(this.ring);
  this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: relicGlow(q.h), transparent: true, opacity: .5, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); this.sheet.visible = false; G.add(this.sheet);
  this.orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: relicGlow(q.h), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.orb.position.y = 1; this.orb.visible = false; G.add(this.orb);
  this.rel = []; if (fly) for (i = 0; i < 8; i++) { var m = relicMesh(id); m.scale.setScalar(.7); m.visible = false; G.add(m); this.rel.push(m); } this.lp = new Float32Array(9 * 3); var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(this.lp, 3)); this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: H.clone().multiplyScalar(1.2), transparent: true, opacity: .7 })); this.line.frustumCulled = false; this.line.visible = fly; G.add(this.line);
  // 車子：掃描線以下是真的車，以上是線框
  model.root.updateMatrixWorld(true); this.y0 = model.root.position.y; this.top = 1.75; this.pl = new THREE.Plane(new V(0, -1, 0), 0); this.pu = new THREE.Plane(new V(0, 1, 0), 0); this.mats = []; this.holo = []; this.hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(q.h), wireframe: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: [this.pu] });
  var L = []; model.root.traverse(function (c) { if (c.isMesh && c.material) { L.push(c); [].concat(c.material).forEach(function (x) { if (self.mats.indexOf(x) < 0) { self.mats.push(x); x.userData.cp0 = x.clippingPlanes; x.clippingPlanes = [self.pl]; x.needsUpdate = true; } }); } }); L.forEach(function (c) { var n = c.geometry.attributes.position ? c.geometry.attributes.position.count : 0; if (c.isInstancedMesh || c.isSkinnedMesh || n < 200 || n > 60000 || !c.visible) return; var h = new THREE.Mesh(c.geometry, self.hm); h.renderOrder = 4; c.add(h); self.holo.push([c, h]); });
  this.clip0 = renderer.localClippingEnabled; renderer.localClippingEnabled = true;
  // 起飛時貼著地面往外吹開的氣
  var N = this.N = 150; this.wp = new Float32Array(N * 3); this.wv = []; for (i = 0; i < N; i++) { this.wp[i * 3 + 1] = -9; this.wv.push([0, 0, 9]); } var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(this.wp, 3)); this.wash = new THREE.Points(wg, new THREE.PointsMaterial({ map: relicGlow('#dfeaf2'), size: .7, color: new THREE.Color(q.h).lerp(new THREE.Color(1, 1, 1), .6), transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending })); this.wash.frustumCulled = false; this.wash.visible = fly; G.add(this.wash);
}
Reveal.prototype = {
  END: 7.6,
  skip: function () { if (this.t < this.END) this.t = this.END; },
  tick: function (dt, cam) {
    var t = this.t += dt, G = this, s = this.show, asp = cam.aspect, ease = function (a, b) { return smooth(a, b, t); }, lift = this.fly ? ease(6.4, 8.6) : 0, scan = ease(3.4, 6), lit = ease(5.7, 6.9), st = this.step, i, a;
    // 收集品飛進來、連成一圈，再往中間收
    if (this.fly) { var col = ease(2.3, 3.3); for (i = 0; i < 8; i++) { var u = smooth(i * .2, i * .2 + .9, t), r = lerp(9, 2.7, u) * (1 - col), m = this.rel[i]; a = i * Math.PI / 4 + t * .55 + col * 3; m.visible = u > 0 && col < .98; m.position.set(Math.cos(a) * r, lerp(.4 + (i % 3) * .5, 1.25, u) + Math.sin(t * 2 + i) * .08 * (1 - col), Math.sin(a) * r); m.rotation.y = t * 2 + i; m.scale.setScalar(.7 * (1 - col * .7)); var p = u >= 1 ? m.position : this.rel[Math.max(0, i - 1)].position; this.lp[i * 3] = p.x; this.lp[i * 3 + 1] = p.y; this.lp[i * 3 + 2] = p.z; if (u > .9 && st <= i) { this.step = i + 1; this.on('one', i); } } var e = t > 2.4 ? 0 : 7; for (i = 0; i < 3; i++) this.lp[24 + i] = this.lp[(e ? 7 : 0) * 3 + i]; this.line.geometry.attributes.position.needsUpdate = true; this.line.visible = t > .9 && col < .95; }
    if (t > 3.1 && this.step < 9) { this.step = 9; this.on('merge'); } if (t > 5.8 && this.step < 10) { this.step = 10; this.on('lit'); } if (t > 6.4 && this.step < 11) { this.step = 11; if (this.fly) this.on('fly'); } if (t > this.END && this.step < 12) { this.step = 12; this.done = true; this.on('end'); }
    var o = ease(2.9, 3.4) * (1 - ease(3.5, 4.3)); this.orb.visible = o > .01; this.orb.scale.setScalar(.5 + o * 3.2); this.orb.material.opacity = o * .8;
    // 掃描
    var y = lerp(-.02, this.top, scan), run = scan > .001 && scan < .999; this.pl.constant = scan >= 1 ? 50 : y; this.pu.constant = -y; this.ring.visible = this.sheet.visible = run; this.ring.position.y = this.sheet.position.y = y; this.hm.opacity = .1 * ease(3, 3.6) * (1 - ease(5.6, 6.1)); this.hm.visible = this.hm.opacity > .002; this.grid.material.opacity = .35 + .35 * ease(0, 1.5) - .25 * lit; this.grid.rotation.y = t * .06;
    // 燈光
    s.key.intensity = this.k1 * (.05 + .2 * scan + .75 * lit); this.lt.forEach(function (l) { l[0].intensity = l[1] * (.08 + .5 * lit); }); s.exposure = this.x0 * (.62 + .38 * lit); this.model.M.headlight.emissiveIntensity = lit * (2.6 + 4 * Math.max(0, 1 - Math.abs(t - 6.2) * 2));
    // 起飛
    var b = lift * (.62 + Math.sin(t * 1.5) * .045); this.model.root.position.y = this.y0 + b; this.model.root.rotation.z = lift * Math.sin(t * .9) * .018; if (this.fly) { for (i = 0; i < this.N; i++) { var v = this.wv[i]; v[2] += dt; if (v[2] > .9 + (i % 7) * .09) { if (lift > .02) { a = Math.random() * 6.283; var sx = (i % 2 ? .75 : -.75), sz = (i % 4 < 2 ? 1.25 : -1.25); this.wp[i * 3] = sx + Math.cos(a) * .15; this.wp[i * 3 + 1] = .12; this.wp[i * 3 + 2] = sz + Math.sin(a) * .15; v[0] = Math.cos(a) * (1.8 + Math.random() * 2); v[1] = Math.sin(a) * (1.8 + Math.random() * 2); v[2] = Math.random() * .2; } else this.wp[i * 3 + 1] = -9; } else { this.wp[i * 3] += v[0] * dt; this.wp[i * 3 + 2] += v[1] * dt; this.wp[i * 3 + 1] += dt * .35; } } this.wash.geometry.attributes.position.needsUpdate = true; }
    // 鏡頭：先低低地繞，車成形時靠近車頭，最後退到四分之三側面。直的畫面站遠一點
    var far = asp < .8 ? 2.3 : asp < 1.2 ? 1.25 : 1, w = ease(5.4, 7.6), an = lerp(-1.1 + t * .22, .62 + Math.sin((t - 7) * .16) * .5, w), R = lerp(lerp(7.4, 4.9, ease(2.6, 5.2)), 6.3, w) * far, hy = lerp(lerp(2.3, .85, ease(1.5, 4.5)), 1.25, w); cam.position.set(Math.sin(an) * R, hy, Math.cos(an) * R); cam.fov = lerp(cam.fov, 38, .2); cam.up.set(0, 1, 0); cam.lookAt(0, lerp(.75, .62 + b * .75, w), 0); cam.updateProjectionMatrix();
  },
  dispose: function () {
    var S = this.show.scene, s = this.show; this.hid.forEach(function (c) { c.visible = true; }); this.lt.forEach(function (l) { l[0].intensity = l[1]; }); s.key.intensity = this.k0; s.exposure = this.x0; S.background = this.bg; S.fog = this.fog; this.mats.forEach(function (x) { x.clippingPlanes = x.userData.cp0 || null; delete x.userData.cp0; x.needsUpdate = true; }); this.holo.forEach(function (h) { h[0].remove(h[1]); }); this.hm.dispose(); this.r.localClippingEnabled = this.clip0; this.model.root.position.y = this.y0; this.model.root.rotation.z = 0; this.model.M.headlight.emissiveIntensity = 2.6;
    S.remove(this.G); this.G.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } });
  }
};
