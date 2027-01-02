/* 第九顆星：集滿八顆星屑後出現的隱藏任務。這裡放三樣東西：
   Ace       飛車駕駛（只決定方向、油門、高度，飛行一樣由 fly.js 的物理算）
   SkyField  空中障礙：綁在地上的浮標氣球。只有會飛的車上場時才放，在天上一樣會撞到東西
   Sky3D     氣球和飛車尾光的畫面 */
var Ace = {
  drive: function (r, T, tv) {
    var c = r.car, I = c.in, g = r.ag || (r.ag = {}), v = c.speed(); T.locate(c.p[0], c.p[2], g); var s = (g.i + g.t) * T.ds, k = (g.i + Math.round((12 + v * .7) / T.ds)) % T.n, d = r.ad || 0;
    /* 前方有浮標就換邊閃 */
    var want = 0; if (T.sky) for (var i = 0; i < T.sky.length; i++) { var b = T.sky[i], q = b.s - s; if (q < -T.length / 2) q += T.length; if (q > -4 && q < 60 && Math.abs(b.y - c.p[1]) < b.r + 2.4) { want = b.d > 0 ? b.d - b.r - 4 : b.d + b.r + 4; break; } }
    d = r.ad = d + clamp(clamp(want, -T.wallD + 4, T.wallD - 4) - d, r.wing && !want ? -.03 : -.12, r.wing && !want ? .03 : .12); var dx = T.x[k] + T.lx[k] * d - c.p[0], dz = T.z[k] + T.lz[k] * d - c.p[2], e = Math.atan2(dx, dz) - Math.atan2(c.R[2], c.R[8]); while (e > Math.PI) e -= 6.28318; while (e < -Math.PI) e += 6.28318;
    var cv = 0; for (i = 0; i < 70; i += 5) cv = Math.max(cv, Math.abs(T.c[(g.i + Math.round(i / T.ds)) % T.n])); var cap = Math.min(tv, Math.sqrt((r.wing ? 5.5 : 7.5) / Math.max(cv, .0012))); if (r.wing) for (i = 70; i < 260; i += 10) cap = Math.min(cap, Math.sqrt(6 / Math.max(Math.abs(T.c[(g.i + Math.round(i / T.ds)) % T.n]), .0012) + 11 * (i - 40)));
    if (r.wing) { /* 在空中沒有輪胎抓地，車會照慣性往彎外飄：看橫向速度提早修正 */ var lv = c.v[0] * T.lx[g.i] + c.v[2] * T.lz[g.i], a0 = v * v * (T.c[(g.i + Math.round(v * .25 / T.ds)) % T.n] || 0); if (c.land) d = r.ad = g.d; if (c.land && c.hgt < 2.2) { e = Math.atan2(c.v[0], c.v[2]) - Math.atan2(c.R[2], c.R[8]); while (e > Math.PI) e -= 6.28318; while (e < -Math.PI) e += 6.28318; } /* 快著地時車頭對準行進方向，輪子才不會一碰地就甩 */ I.al = clamp(a0 + (clamp((d - g.d) * .7, -4, 4) - lv) * 1.9, -8.6, 8.6); }
    I.stick = clamp(e * 2.4, -1, 1); I.steer = 0; I.hand = 0; I.throttle = clamp((cap - v) * .3, 0, 1); I.brake = clamp((v - cap - 3) * .12, 0, 1); I.lift = 0;
  }
};
/* 一般比賽裡的電腦飛天車：玩家自己解鎖那台之後，電腦開的同款車才會飛（由 game.js 決定要不要給 r.wing）。
   直線夠長、氣或電夠才起飛；要進站、安全車出來、快沒電、快到終點就落地。落地後照樣用輪子跑，等充好再飛 */
var Wing = {
  V: [56, 63, 69, 74], // 各難度在空中的目標速度（公尺／秒）
  turn: function (T, i, m, c) { for (var k = 0; k < m; k += 4) if (Math.abs(T.c[(i + Math.round(k / T.ds)) % T.n]) > c) return true; return false; }, // 前面 m 公尺內有沒有彎
  tick: function (r, T, dt, o) {
    var c = r.car, i0 = r.loc.i, v = c.speed(), e = c.sg ? c.sg.e : 0, no = o.stop || r.ctl || r.fix || r.fin != null || r.pit && (r.pit.want || r.pit.st) || o.left < 260; r.wt = Math.max(0, (r.wt === undefined ? 4 + (r.vo || 0) % 5 : r.wt) - dt); r.aceV = Wing.V[o.level] || 52; c.auto = true;
    if (!c.air) c.in.al = undefined; if (c.air) { if (!c.land && (no || e < (c.s.cold ? 0 : .3) || Wing.turn(T, i0, v * (c.hgt > 2 ? 3.8 : 1.8), .0052))) c.fly(false); return false; }
    if (no || r.wt > 0 || v < 20 || Math.abs(r.d) > T.hw - .5 || e < (c.s.cold ? .995 : .85)) return false;
    if (Math.abs(r.la || 0) > 1.8 || Math.abs(T.bank[i0]) > .1 || (c.s.cold ? Wing.turn(T, i0, Math.max(120, v * 3.6), .0056) : Wing.turn(T, i0, Math.max(210, v * 5.4), .0042))) return false; /* 冷氣車一次只飛幾秒，短一點的直路也能跳 */
    if (!c.fly(true)) return false; r.wt = 3; r.wing = 1; r.ad = clamp(r.d, -5, 5); return true;
  }
};
var SkyField = {
  /* 每 70 公尺左右一顆，左右交錯，高低不同；起跑和終點附近不放 */
  lay: function (T) { var L = [], n = Math.floor((T.length - 260) / 72), lim = Math.min(T.wallD - 3, 9); for (var j = 0; j < n; j++) { var s = 170 + j * 72, near = function (k) { return Math.abs(k * T.ds - s) < 20; }; for (var q = 0; q < 6 && (T.gate || []).some(near); q++) s += 8; /* 路標門架、鳥居前後 20 公尺內不放 */ var i = Math.floor(s / T.ds) % T.n, d = (j % 2 ? 1 : -1) * lim * (.25 + .6 * hash2(j, 3)), h = 6.6 + 6.6 * hash2(j, 9), x = T.x[i] + T.lx[i] * d, z = T.z[i] + T.lz[i] * d, y0 = Math.max(T.y[i], T.height(x, z, {})); /* 從球正下方的路面算高度：晃到最低時底部也離地 3 公尺多，不會卡到地面的車和鏡頭 */ L.push({ s: s, d: d, r: 1.7, h: h, x: x, z: z, y0: y0, y: y0 + h, ph: j * 1.7, hit: 0 }); } T.sky = L; return L; },
  step: function (T, t, dt) { if (T.sky) T.sky.forEach(function (b) { b.y = b.y0 + b.h + Math.sin(t * .8 + b.ph) * 1.5; if (b.hit > 0) b.hit -= dt; }); },
  clear: function (T) { if (T) T.sky = null; }
};
function Sky3D(T, W3) {
  var L = T.sky, S = W3.scene, d = new THREE.Object3D(), n = L.length, G = this.G = new THREE.Group(); this.T = T; this.S = S;
  /* 布面：十二片縫合，中間一圈黑白斜紋警示帶 */
  var tx = canvasTex(1024, 512, function (g, w, h) { for (var i = 0; i < 12; i++) { var x = i * w / 12, q = g.createLinearGradient(x, 0, x + w / 12, 0); q.addColorStop(0, '#b8470a'); q.addColorStop(.12, i % 2 ? '#f0751c' : '#ea6410'); q.addColorStop(.88, i % 2 ? '#f0751c' : '#ea6410'); q.addColorStop(1, '#b8470a'); g.fillStyle = q; g.fillRect(x, 0, w / 12 + 1, h); g.strokeStyle = 'rgba(255,236,210,.5)'; g.setLineDash([5, 5]); g.lineWidth = 1.5; [5, w / 12 - 5].forEach(function (o) { g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + o, h); g.stroke(); }); } g.setLineDash([]);
    g.save(); g.beginPath(); g.rect(0, h * .41, w, h * .18); g.clip(); g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17191c'; for (i = -1; i < 25; i++) { g.beginPath(); g.moveTo(i * w / 24, h * .6); g.lineTo(i * w / 24 + w / 48, h * .6); g.lineTo(i * w / 24 + w / 48 + 60, h * .4); g.lineTo(i * w / 24 + 60, h * .4); g.fill(); } g.restore(); g.fillStyle = 'rgba(40,20,8,.5)'; g.fillRect(0, h * .41 - 3, w, 3); g.fillRect(0, h * .59, w, 3); g.fillStyle = '#3a3d41'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 26, w, 26); }), o = {};
  this.W3 = W3; this.ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, World3D.lite ? 16 : 28, World3D.lite ? 10 : 18), new THREE.MeshStandardMaterial({ map: tx, roughness: .62, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .05 }), n);
  this.band = new THREE.InstancedMesh(new THREE.TorusGeometry(1.01, .035, 6, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3.2) }), n); // 夜裡才亮的燈條
  this.rope = new THREE.InstancedMesh(new THREE.CylinderGeometry(.018, .018, 1, 5).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x4a4f55, metalness: .6, roughness: .45 }), n * 2);
  /* 繩子綁在三公尺高的圍欄頂；沒有圍欄的地方立一根桿子。綁在矮牆上的話，繩子會從車頂的高度橫過路面 */
  var masts = []; this.tie = []; L.forEach(function (b) { var i = Math.floor(b.s / T.ds) % T.n, q = T.rel(i), net = !T.arena && !T.hwy && T.id !== 'alpine'; [1, -1].forEach(function (k) { var w = T.W(i, k * (T.wallAt ? T.wallAt(i, k) : T.wallD) + k * .12), x = T.x[i] + T.lx[i] * w, z = T.z[i] + T.lz[i] * w, y = T.height(x, z, o); this.tie.push(new THREE.Vector3(x, y + 3.2, z)); if (!net || k === T.pit.side && q > T.pit.i1 - 4 && q < T.pit.i2 + 4) masts.push([x, y - .3, z]); }, this); }, this);
  this.mast = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .065, 3.56, 8).translate(0, 1.78, 0), this.rope.material, masts.length || 1); this.mast.count = masts.length; masts.forEach(function (m, i) { d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.position.set(m[0], m[1], m[2]); d.updateMatrix(); this.mast.setMatrixAt(i, d.matrix); }, this); this.mast.frustumCulled = false; G.add(this.mast);
  [this.ball, this.band, this.rope].forEach(function (m) { m.frustumCulled = false; G.add(m); }); this.ball.castShadow = true; S.add(G); this.d = d; this.update(0);
}
Sky3D.prototype = {
  update: function (t) { var d = this.d, s = this, e = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); this.T.sky.forEach(function (b, i) { var k = b.r * (b.hit > 0 ? 1 - .35 * Math.sin(b.hit * 14) * b.hit : 1); d.rotation.set(Math.sin(t + b.ph) * .1, t * .4 + b.ph, 0); d.position.set(b.x, b.y, b.z); d.scale.setScalar(k); d.updateMatrix(); s.ball.setMatrixAt(i, d.matrix); s.band.setMatrixAt(i, d.matrix); for (var j = i * 2; j < i * 2 + 2; j++) { var A = s.tie[j]; e.set(b.x, b.y - b.r * .97, b.z).sub(A); d.position.copy(A); d.scale.set(1, e.length(), 1); d.quaternion.setFromUnitVectors(up, e.normalize()); d.updateMatrix(); s.rope.setMatrixAt(j, d.matrix); } }); var dk = this.W3.dark; this.band.visible = !!dk; this.ball.material.emissiveIntensity = dk ? .5 : .05;[this.ball, this.band, this.rope].forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); },
  dispose: function () { this.S.remove(this.G); this.G.children.forEach(function (m) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); m.dispose(); }); }
};
/* 第一堂課的路上道具：三道門、停車格、終點拱門 */
function Gates3D(T, W3) { this.T = T; this.S = W3.scene; this.G = new THREE.Group(); this.S.add(this.G); this.t = 0; this.L = []; }
Gates3D.prototype = {
  at: function (s, d, y) { var T = this.T, i = Math.floor(s / T.ds) % T.n; return [T.x[i] + T.lx[i] * d, T.y[i] - T.bank[i] * d + (y || 0), T.z[i] + T.lz[i] * d, T.hd[i]]; },
  clear: function () { var G = this.G; while (G.children.length) { var c = G.children[0]; G.remove(c); c.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); } this.L = []; },
  arch: function (s, d, w, h, col) { var g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]) }), p = this.at(s, d), self = this; [-1, 1].forEach(function (k) { var a = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, h, 10), m); a.position.set(k * w / 2, h / 2, 0); g.add(a); var b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .22, 18), new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: .5 })); b.position.set(k * w / 2, .11, 0); g.add(b); }); var t = new THREE.Mesh(new THREE.TorusGeometry(w / 2, .13, 8, 26, Math.PI), m); t.position.y = h; g.add(t); g.position.set(p[0], p[1], p[2]); g.rotation.y = p[3]; g.userData.m = m; this.G.add(g); this.L.push(g); return g; },
  lay: function (x) {
    this.clear(); var s = this; if (Array.isArray(x)) return x.forEach(function (g) { s.arch(g.s, g.d, 5, 1.6, [.5, 3.2, 5]); });
    var tx = canvasTex(256, 512, function (g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,205,40,.28)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd02a'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26); g.fillStyle = 'rgba(255,208,42,.8)'; for (var i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w * .3, h - 60 - i * 50); g.lineTo(w * .5, h - 84 - i * 50); g.lineTo(w * .7, h - 60 - i * 50); g.lineTo(w * .7, h - 48 - i * 50); g.lineTo(w * .5, h - 72 - i * 50); g.lineTo(w * .3, h - 48 - i * 50); g.fill(); } });
    for (var k = 0; k < 6; k++) { var p = this.at(x.s + (k + .5) * x.L / 6, 0, .06), m = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(T_W(this.T), 12), x.L / 6 + .12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })), uv = m.geometry.attributes.uv; for (var q = 0; q < uv.count; q++) uv.setY(q, (k + uv.getY(q)) / 6); m.position.set(p[0], p[1], p[2]); m.rotation.y = p[3] + Math.PI; m.rotation.order = 'YXZ'; this.G.add(m); } this.arch(x.s + x.L, 0, Math.min(T_W(this.T), 12), 2.4, [5, 3.4, .4]);
  },
  finish: function (s) { this.clear(); this.arch(s, 0, T_W(this.T) + 1, 3.4, [1.2, 5, 1.6]); this.arch(s + 1.6, 0, T_W(this.T) + 1, 3.4, [5, 5, 5]); },
  done: function (i, ok) { var g = this.L[i]; if (g) { g.userData.m.color.setRGB(ok ? .5 : 5, ok ? 5 : .6, ok ? 1.2 : .4); g.userData.go = .01; } },
  update: function (dt) { this.t += dt; var t = this.t; this.L.forEach(function (g, i) { if (g.userData.go) { g.userData.go += dt; var k = Math.max(.001, 1 - g.userData.go * 1.6); g.scale.set(1 + (1 - k) * .5, k, 1); g.visible = k > .01; } else g.scale.setScalar(1 + Math.sin(t * 4 - i) * .025); }); },
  dispose: function () { this.clear(); this.S.remove(this.G); }
};
function T_W(T) { return T.hw * 2; }
