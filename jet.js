/* 兩台飛行車的單人座艙：駕駛坐在正中間。
   sky  鯤：白色船艙，一整條環抱螢幕，右前方浮著賽道的立體投影。
   vapor 鷲：黑色戰機艙，三片斜切面板，前方一片抬頭顯示玻璃，兩側是會跟著噴氣變少的氣瓶。
   座標和 cockpit.js 相同：眼睛是原點，+X 向右、+Y 向上、−Z 朝前。 */
var JF = '"Barlow Condensed",sans-serif';
function JetCabin(ck, q) {
  var V3 = THREE.Vector3, sky = this.sky = ck.model.id === 'sky', root = q.root, put = q.put, box = q.box, cyl = q.cyl, tube = q.tube, loft = q.loft, self = this, M = q.M, S = THREE.MeshStandardMaterial, i, yT = this.yT = q.yd - .018, H = sky ? .148 : .16, fl = q.fl, HX = sky ? 0x8fe4ff : 0xff4a3c;
  this.ck = ck; this.col = '#' + new THREE.Color(HX).getHexString(); this.a2 = sky ? '#b9a4ff' : '#ffc27a'; this.tex = [];
  M.shell = sky ? new THREE.MeshPhysicalMaterial({ color: 0xaab2ba, roughness: .42, clearcoat: .7, clearcoatRoughness: .25, envMapIntensity: .5, side: 2 }) : M.trim; M.soft = new S({ color: sky ? 0x30363f : 0x121215, roughness: .9, side: 2 }); if (Surf) Surf.apply(M.soft, 'al');
  M.glow = new THREE.MeshBasicMaterial({ color: HX, side: 2 }); M.glow2 = new THREE.MeshBasicMaterial({ color: sky ? 0xa78cff : 0xffa040, side: 2 }); this.gl = [[M.glow, M.glow.color.clone()], [M.glow2, M.glow2.color.clone()]];
  // 橢圓弧：依弧長取點，畫面才不會被拉伸
  var A = sky ? .665 : .64, B = sky ? .3 : .32, C = .32, tb = [], L = 0, px = 0, pz = -(B + C); for (i = 0; i <= 200; i++) { var t = i / 200 * 1.35, x = A * Math.sin(t), z = -(B + C * Math.cos(t)); L += Math.hypot(x - px, z - pz); tb.push([L, x, z]); px = x; pz = z; }
  function arc(s) { var a = Math.min(Math.abs(s), L - 1e-4), j = 1; while (tb[j][0] < a) j++; var p = tb[j - 1], n = tb[j], f = (a - p[0]) / (n[0] - p[0]); return [lerp(p[1], n[1], f) * Math.sign(s || 1), lerp(p[2], n[2], f)]; }
  function at(s, y, k) { var p = arc(s); return new V3(p[0] * k, y, p[1] * k); }
  function row(E, f) { var r = []; for (var j = 0; j <= 72; j++) r.push(f(lerp(-E, E, j / 72))); return r; }
  function face(s, v, o) { return at(s, yT - H * (1 - v), lerp(.945, 1, v) - (o || 0)); } // v：1 上緣、0 下緣
  function strip(a, b, v0, v1, o, n) { var g = new THREE.BufferGeometry(), p = [], u = [], x = [], j; n = n || 48; for (j = 0; j <= n; j++) [v0, v1].forEach(function (v, k) { var w = face(lerp(a, b, j / n), v, o); p.push(w.x, w.y, w.z); u.push(j / n, k); }); for (j = 0; j < n; j++) x.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); g.computeVertexNormals(); return g; }
  var E = L - .01, ex = .775, dT = Math.max(q.dTop, yT - .02);
  function outer(s) { var p = arc(s), x = clamp(p[0] * 1.3, -ex, ex), f = q.F(x), w = smooth(.5, .74, Math.abs(s)); return new V3(x, lerp(f.y, dT, w), lerp(Math.min(f.z, p[1] - .04), p[1] - .03, w)); }
  // ── 台面：玻璃底緣一路收到螢幕上緣
  [0, 1].forEach(function (k) { var a = k ? .62 : 0, b = k ? 1 : .62, R = []; for (var j = 0; j <= 6; j++) { var f = lerp(a, b, j / 6); R.push(row(E, function (s) { var o = outer(s), e = at(s, yT + .016, 1.02); return o.lerp(e, f).setY(lerp(o.y, e.y, smooth(0, 1, f)) + Math.sin(f * Math.PI) * .008); })); } loft(R, k ? 'shell' : 'soft'); });
  loft([row(E, function (s) { return at(s, yT + .016, 1.02); }), row(E, function (s) { return at(s, yT + .017, .985); }), row(E, function (s) { return at(s, yT + .01, .968); }), row(E, function (s) { return at(s, yT + .003, .975); }), row(E, function (s) { return at(s, yT, 1.004); })], sky ? 'shell' : 'blk');
  put(tube(row(E, function (s) { return at(s, yT + .003, .972); }), .0016, 120), 'glow');
  // 台面上的導光線與面板接縫
  function dk(s, f, up) { var o = outer(s), e = at(s, yT + .016, 1.02), r = o.clone().lerp(e, f); r.y = lerp(o.y, e.y, smooth(0, 1, f)) + (f < .62 ? Math.sin(f / .62 * Math.PI) : Math.sin((f - .62) / .38 * Math.PI)) * .008 * 0 + Math.sin(f * Math.PI) * .008 + (up || .0025); return r; }
  put(tube(row(E - .05, function (s) { return dk(s, .62, .001); }), .0022, 90), sky ? 'blk' : 'glow2');
  (sky ? [.13, .24, .47] : [.11, .3]).forEach(function (a) { [-1, 1].forEach(function (s) { var P = []; for (var j = 0; j <= 10; j++) P.push(dk(s * (a + (sky ? .05 : -.03) * j / 10), .97 - j * .085)); put(tube(P, sky ? .0014 : .0018, 24), a === .24 ? 'glow2' : 'glow'); }); });
  if (!sky) [-1, 1].forEach(function (s) { for (var j = 0; j < 6; j++) { var a = dk(s * (.17 + j * .02), .9, .004), b = dk(s * (.17 + j * .02), .68, .004); put(tube([a, a.clone().lerp(b, .5), b], .0042, 6), 'blk'); } });
  // ── 螢幕
  var sc = function (w, h) { var s = q.screen(.1, .1, w, h); self.tex.push(s); return s; };
  if (sky) { var a = this.main = sc(2048, Math.round(2048 * H / (2 * .62))); a.mesh.geometry = strip(-.62, .62, 0, 1, .004, 90); root.add(a.mesh); this.cl = a; [-1, 1].forEach(function (s) { root.add(new THREE.Mesh(q.mir(strip(s < 0 ? -E + .01 : .63, s < 0 ? -.63 : E - .01, .06, .94, .004, 10), s), ck.mm)); }); }
  else { var pan = [[-.155, .155], [-.5, -.175], [.175, .5]]; this.pan = pan.map(function (p, j) { var n = sc(j ? 768 : 820, Math.round((j ? 768 : 820) * H / (p[1] - p[0]))); n.mesh.geometry = strip(p[0], p[1], .03, .97, .006, j ? 14 : 10); root.add(n.mesh); [p[0] - .004, p[1] + .004].forEach(function (s) { put(tube([face(s, 0, .012), face(s, .5, .012), face(s, 1, .012)], .003, 8), 'dark'); }); return n; }); this.cl = this.pan[0];
    [-1, 1].forEach(function (s) { root.add(new THREE.Mesh(q.mir(strip(s < 0 ? -E + .02 : .52, s < 0 ? -.52 : E - .02, .08, .92, .006, 10), s), ck.mm)); }); }
  loft([row(E, function (s) { return face(s, 1, -.012); }), row(E, function (s) { return face(s, 0, -.012); })], 'blk');
  // ── 螢幕下方：圓弧收進來再落到地板，像坐在船艙裡
  loft([[0, 1], [-.004, .93], [-.018, .915], [-.034, .925], [-.06, .97], [-.13, 1.02], [-.3, 1.04]].map(function (k) { return row(E, function (s) { return at(s, yT - H + k[0], k[1] * (k[1] < 1 ? 1 : .945 / .945)); }); }), 'shell');
  put(tube(row(E, function (s) { return at(s, yT - H - .036, .921); }), .0018, 120), 'glow2');
  // ── 兩側扶手台與艙壁
  var yc = this.yc = yT - H - .1; put(new THREE.PlaneGeometry(1.7, 1.6), 'rub', 0, fl, -.35, -Math.PI / 2);
  [-1, 1].forEach(function (s) {
    var Z = [-.56, -.44, -.3, -.1, .15, .45], cr = [[.35, fl], [.36, yc - .07], [.375, yc - .02], [.41, yc], [.56, yc + .006], [.66, yc + .02], [.735, yc + .07], [ex, dT]]; loft(cr.slice(0, 4).map(function (c) { return Z.map(function (z) { return new V3(s * c[0], c[1], z); }); }), 'shell'); loft(cr.slice(3, 6).map(function (c) { return Z.map(function (z) { return new V3(s * c[0], c[1], z); }); }), 'soft'); loft(cr.slice(5).map(function (c) { return Z.concat([.7]).map(function (z) { return new V3(s * c[0], c[1], z); }); }), sky ? 'shell' : 'soft');
    put(tube(Z.map(function (z) { return new V3(s * .372, yc - .016, z); }), .002, 40), 'glow'); put(tube([-.4, -.2, 0, .3].map(function (z) { return new V3(s * .738, yc + .085, z); }), .002, 30), 'glow2');
    // 艙框：一根肋條從台面繞到頭頂
    put(tube([new V3(s * .76, yc + .05, -.16), new V3(s * .755, dT + .02, -.2), new V3(s * .7, q.gy(s * .7, -.2) * .55, -.22)], sky ? .013 : .017, 30), sky ? 'shell' : 'dark');
  });
  // 左手邊的動力推桿：油門推多少，桿子就走多少
  var TH = this.th = new THREE.Group(); TH.position.set(-.5, yc + .01, -.4); root.add(TH); put(box(.07, .012, .19, .02), 'blk', -.5, yc + .008, -.36); [-.016, .016].forEach(function (x) { put(box(.003, .004, .15, .001), 'glow', -.5 + x, yc + .0155, -.36); });
  put(cyl(.006, .008, .07, 12), 'met', 0, .035, 0, 0, 0, 0, TH); put(tube([new V3(-.036, .075, .004), new V3(0, .08, 0), new V3(.036, .075, .004)], .0125, 14), sky ? 'shell' : 'blk', 0, 0, 0, 0, 0, 0, TH); put(box(.05, .003, .003, .001), 'glow', 0, .0795, .0125, 0, 0, 0, TH);
  if (sky) { // 立體投影台
    var h = this.holo = new THREE.Group(); h.position.set(-.33, yT + .088, -.585); root.add(h); put(new THREE.TorusGeometry(.05, .003, 8, 48), 'glow', -.33, yT + .022, -.585, Math.PI / 2); put(cyl(.047, .056, .01, 36), 'blk', -.33, yT + .017, -.585); this.hm = new THREE.MeshBasicMaterial({ color: 0x9fecff, transparent: true, opacity: .92, depthWrite: false });
    var cone = this.cone = new THREE.Mesh(new THREE.CylinderGeometry(.092, .044, .062, 36, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(.25,.7,1.,(1.-y)*.4);}' })); cone.position.set(-.33, yT + .052, -.585); root.add(cone);
    this.dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: .012, vertexColors: true, transparent: true, depthWrite: false })); this.dots.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(48), 3)); this.dots.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(48), 3)); h.add(this.dots);
    [0, 1, 2].forEach(function (j) { put(new THREE.TorusGeometry(.021, .0022, 8, 32), j === 1 ? 'glow2' : 'glow', .5, yc + .012, -.44 + j * .062, Math.PI / 2); put(cyl(.018, .019, .008, 28), 'blk', .5, yc + .01, -.44 + j * .062); });
  } else { // 抬頭顯示玻璃與氣瓶
    var hd = this.hud = sc(768, 420); hd.m.transparent = true; hd.m.blending = THREE.AdditiveBlending; hd.m.depthWrite = false; hd.mesh.geometry = new THREE.PlaneGeometry(.3, .164); hd.mesh.position.set(0, yT + .122, -.7); hd.mesh.rotation.x = -.16; hd.mesh.renderOrder = 6; root.add(hd.mesh);
    M.hg = new THREE.MeshPhysicalMaterial({ color: 0x101418, transparent: true, opacity: .1, roughness: .05, side: 2, depthWrite: false, envMapIntensity: .5 }); put(box(.31, .172, .003, .03), 'hg', 0, yT + .122, -.702, -.16); [-1, 1].forEach(function (s) { put(tube([new V3(s * .1, yT + .01, -.67), new V3(s * .148, yT + .03, -.695), new V3(s * .156, yT + .115, -.702)], .0035, 16), 'dark'); });
    this.tk = [-1, 1].map(function (s) { var g = new THREE.Group(); g.position.set(s * .5, yc + .06, -.2 + (s < 0 ? .06 : -.16)); g.rotation.set(Math.PI / 2, 0, 0); root.add(g); put(cyl(.034, .034, .2, 28), 'hg', 0, 0, 0, 0, 0, 0, g); [-.1, .1].forEach(function (y) { put(cyl(.037, .037, .018, 28), 'dark', 0, y, 0, 0, 0, 0, g); }); put(new THREE.TorusGeometry(.0375, .002, 8, 32), 'glow2', 0, .088, 0, Math.PI / 2, 0, 0, g); var c = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .18, 20).translate(0, .09, 0), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: .85 })); c.position.y = -.09; g.add(c); return c; });
    [0, 1, 2, 3].forEach(function (j) { put(cyl(.0035, .005, .024, 10), 'met', .43 + j * .034, yc + .02, -.46, .35); put(new THREE.TorusGeometry(.009, .0015, 6, 20), j === 2 ? 'glow' : 'glow2', .43 + j * .034, yc + .01, -.46, Math.PI / 2); }); }
}
/* 開口式操縱盤：兩支握把加一片窄面板，不會擋住螢幕 */
JetCabin.yoke = function (q, SP, sky) {
  var V3 = THREE.Vector3; [-1, 1].forEach(function (s) { q.put(q.tube([new V3(s * .118, .072, -.004), new V3(s * .15, .058, 0), new V3(s * .16, .012, 0), new V3(s * .154, -.045, 0), new V3(s * .122, -.078, -.002)], .0158, 30), 'alc'); q.put(q.tube([new V3(s * .128, .083, .008), new V3(s * .15, .073, .01), new V3(s * .1655, .045, .0125)], .0022, 14), 'glow'); q.put(q.box(.075, .02, .014, .007), sky ? 'shell' : 'trim', s * .095, -.066, -.004, 0, 0, s * .12); q.put(q.box(.06, .016, .012, .006), sky ? 'shell' : 'trim', s * .108, .004, -.006, 0, 0, -s * .1); });
  q.put(q.box(.15, .078, .018, .034), sky ? 'shell' : 'trim', 0, -.034, -.002); [[-.056, 'glow'], [.056, 'glow2']].forEach(function (b) { q.put(new THREE.TorusGeometry(.0095, .0016, 6, 24), b[1], b[0], -.03, .009); q.put(q.cyl(.0085, .0085, .006, 20), 'blk', b[0], -.03, .008, Math.PI / 2); });
};
var JP = JetCabin.prototype;
JP.dispose = function () { this.tex.forEach(function (s) { s.t.dispose(); s.m.dispose(); }); };
JP.update = function (dt, S, n) {
  var c = S.car, d = S.dark ? .55 : .95, e = c.sg ? c.flyFree ? 1 : c.sg.e : 0, self = this; this.tex.forEach(function (s) { s.m.color.setScalar(s === self.hud ? S.dark ? .7 : 1.25 : d); }); this.gl.forEach(function (g) { g[0].color.copy(g[1]).multiplyScalar(S.dark ? .75 : 1.1); });
  this.e = e; this.tq = lerp(this.tq || 0, c.in.throttle, Math.min(1, dt * 9)); this.th.position.z = -.31 - this.tq * .1; this.th.rotation.x = -.25 * this.tq;
  if (this.tk) this.tk.forEach(function (q) { q.scale.y = Math.max(.02, e); q.material.color.setRGB(e < .25 ? 1 : .5, e < .25 ? .3 : .82, e < .25 ? .2 : 1).multiplyScalar(d); });
  if (this.holo) this.map(S, n); if (this.sky) { if (n % 3 === 0) this.ribbon(S, n); } else { if (n % 3 === 0) this.center(S, n); if (n % 3 === 1) this.head(S); if (n % 8 === 2) this.left(S); if (n % 8 === 5) this.right(S); }
};
/* 立體賽道圖：前進方向永遠朝前 */
JP.map = function (S, n) {
  var T = S.T, h = this.holo, i, F = S.car.toWorld([0, 0, 1]); if (this.mT !== T) { this.mT = T; if (this.ln) { h.remove(this.ln); this.ln.geometry.dispose(); } var a = [1e9, -1e9, 1e9, -1e9, 1e9], p = []; for (i = 0; i < T.n; i++) { a[0] = Math.min(a[0], T.x[i]); a[1] = Math.max(a[1], T.x[i]); a[2] = Math.min(a[2], T.z[i]); a[3] = Math.max(a[3], T.z[i]); a[4] = Math.min(a[4], T.y[i]); } var k = this.mk = [(a[0] + a[1]) / 2, a[4], (a[2] + a[3]) / 2, .19 / Math.hypot(a[1] - a[0], a[3] - a[2])]; for (i = 0; i < T.n; i += 3) p.push(new THREE.Vector3((T.x[i] - k[0]) * k[3], (T.y[i] - k[1]) * k[3] * 1.8, (T.z[i] - k[2]) * k[3])); this.ln = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), Math.min(500, p.length), .0011, 5, true), this.hm); this.ln.userData.keep = true; h.add(this.ln); }
  h.rotation.y = Math.PI - Math.atan2(F[0], F[2]); if (n % 3) return; var P = this.dots.geometry.attributes.position, K = this.dots.geometry.attributes.color, k = this.mk; for (i = 0; i < 16; i++) { var r = S.R[i]; if (!r) { P.setXYZ(i, 0, -9, 0); continue; } P.setXYZ(i, (r.car.p[0] - k[0]) * k[3], (r.car.p[1] - k[1]) * k[3] * 1.8 + .002, (r.car.p[2] - k[2]) * k[3]); if (r.me) K.setXYZ(i, 1, 1, 1); else K.setXYZ(i, 1, .55, .1); } P.needsUpdate = K.needsUpdate = true;
};
function jt(g, t, x, y, z, c, al, w, mw) { g.font = (w || 600) + ' ' + z + 'px ' + JF; g.fillStyle = c || '#fff'; g.textAlign = al || 'center'; mw ? g.fillText(t, x, y, mw) : g.fillText(t, x, y); }
function jbar(g, x, y, w, h, v, c) { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > .01) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, Math.max(h, w * clamp(v, 0, 1)), h, h / 2); g.fill(); } }
/* 車身俯視：四輪溫度、受損的地方變紅；k 是整體大小 */
JP.body = function (g, c, x, y, k, col) {
  var D = c.dmg, hue = function (v) { return v < .02 ? 'rgba(255,255,255,.22)' : 'hsl(' + lerp(48, 2, Math.min(v * 1.4, 1)) + ',90%,56%)'; }; g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 5; g.lineCap = 'round';
  [[D.front, 'M-22-52Q0-68 22-52'], [D.rear, 'M-24 54Q0 62 24 54'], [D.left, 'M-28-44Q-32 0-28 46'], [D.right, 'M28-44Q32 0 28 46'], [D.roof, 'M-14-14Q0-22 14-14L16 22Q0 28-16 22Z']].forEach(function (q) { g.strokeStyle = hue(q[0]); g.stroke(new Path2D(q[1])); });
  c.wheels.forEach(function (w, j) { var X = j % 2 ? 42 : -42, Y = j < 2 ? -34 : 36; g.fillStyle = w.flat ? '#ff3b26' : w.T > 110 ? '#ff7a3a' : w.T < 50 ? '#5aa8f0' : col; g.beginPath(); g.roundRect(X - 6, Y - 14, 12, 28, 6); g.fill(); }); g.restore();
};
JP.alert = function (g, W, H, S, n) { // 新故障與起火：蓋滿整片
  var s = S.car.s; if (S.boom) { g.fillStyle = n % 24 < 12 ? '#c4160b' : '#1a0302'; g.fillRect(0, 0, W, H); jt(g, 'ENGINE FIRE', W / 2, H * .4, H * .42, '#fff', 'center', 700); jt(g, 'LEAVE THE CAR NOW', W / 2, H * .78, H * .2, '#ffd0c8'); return; }
  if (Warn.cardOn()) { var d = Warn.card, c = Warn.COL[d.lv], x = W / 2 - Math.min(W * .46, 420), w = Math.min(W * .92, 840); g.fillStyle = 'rgba(4,5,8,.94)'; g.beginPath(); g.roundRect(x, 6, w, H - 12, 34); g.fill(); g.strokeStyle = c; g.lineWidth = 5; g.stroke(); Warn.icon(g, d.k, x + 100, H / 2, H * .55, c, s.ev); jt(g, d.n, x + 200, H * .36, H * .28, '#fff', 'left', 700, w - 230); jt(g, d.d, x + 200, H * .68, H * .22, c, 'left', 600, w - 230); }
};
/* 鯤：環抱螢幕一次畫完。左：風扇與電量；中：車速；右：車況與時間 */
JP.ribbon = function (S, n) {
  var q = this.main, g = q.g, W = q.w, H = q.h, c = S.car, s = c.s, v = Math.abs(c.speed()) * 3.6, col = this.col, a2 = this.a2, cx = W / 2, m = H / 2, i, e = this.e, bat = c.fuel / s.tank, gr = c.gear || c.nextGear, pw = clamp(c.in.throttle * .95 - c.in.brake * .7, -1, 1); g.textBaseline = 'middle'; g.lineCap = 'round';
  if (!this.bg) { var b = this.bg = document.createElement('canvas'); b.width = W; b.height = H; var o = b.getContext('2d'), l = o.createLinearGradient(0, 0, W, 0); l.addColorStop(0, '#04070d'); l.addColorStop(.5, '#0a1a2c'); l.addColorStop(1, '#0b0716'); o.fillStyle = l; o.fillRect(0, 0, W, H); o.strokeStyle = 'rgba(130,215,255,.09)'; o.lineWidth = 2; for (i = 0; i < 5; i++) { o.beginPath(); for (var x = 0; x <= W; x += 24) o.lineTo(x, H * (.98 - i * .07) - Math.pow(Math.abs(x - cx) / cx, 2) * H * (.25 + i * .1)); o.stroke(); } }
  g.drawImage(this.bg, 0, 0);
  // 中央：車速，下面一條從中間往兩側長的功率線
  jt(g, Math.round(v), cx, m - 14, H * .62, '#fff', 'center', 600); jt(g, 'km/h', cx + 128, m + 22, 30, '#9db4c4', 'left'); jt(g, gr < 0 ? 'R' : c.air ? 'FLY' : 'D', cx - 128, m + 14, 54, c.air ? a2 : col, 'right', 700); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(cx - 230, H - 26); g.lineTo(cx + 230, H - 26); g.stroke(); g.strokeStyle = pw < 0 ? '#5df0a8' : col; if (Math.abs(pw) > .02) { g.beginPath(); g.moveTo(cx - 230 * Math.abs(pw), H - 26); g.lineTo(cx + 230 * Math.abs(pw), H - 26); g.stroke(); }
  // 左：四顆風扇
  var fx = 420; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p, j) { var X = fx + p[0] * 62, Y = m + p[1] * H * .23, R = H * .17; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); g.strokeStyle = c.air ? a2 : col; g.beginPath(); g.arc(X, Y, R, -1.57, -1.57 + 6.283 * (c.air ? .62 + .3 * c.in.throttle : e)); g.stroke(); g.lineWidth = 4; for (var k = 0; k < 3; k++) { var an = (c.air ? n * .55 : 0) * (p[0] * p[1]) + k * 2.094 + j; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(an) * R * .62, Y + Math.sin(an) * R * .62); g.stroke(); } });
  jt(g, c.air ? 'ALTITUDE' : 'LIFT FANS', fx - 130, m - 34, 27, '#9db4c4', 'right'); jt(g, c.air ? Math.max(0, c.hgt).toFixed(1) + ' m' : !s.fly ? 'LOCKED' : e >= .995 ? 'READY' : Math.floor(e * 100) + '%', fx - 130, m + 12, 56, !s.fly ? '#8492a0' : e < .25 ? '#ff6a55' : '#fff', 'right', 700); jbar(g, fx - 280, H - 38, 150, 10, e, a2);
  jt(g, Math.round(bat * 100) + '%', 610, m - 12, 62, bat < .15 ? '#ff6a55' : '#fff', 'center', 700); jt(g, 'BATTERY', 610, m + 34, 25, '#9db4c4'); jbar(g, 550, H - 38, 120, 10, bat, bat < .15 ? '#ff6a55' : col);
  // 右：車況、名次與時間
  this.body(g, c, 1420, m, H / 150, col); jt(g, Math.round((1 - Math.min(1, c.damage)) * 100) + '%', 1500, m - 12, 50, c.damage > .5 ? '#ff6a55' : '#fff', 'left', 700); jt(g, 'HULL', 1500, m + 30, 25, '#9db4c4', 'left'); jt(g, S.tm, 1615, m - 12, 62, '#fff', 'left', 700); jt(g, 'BEST ' + S.best, 1615, m + 34, 27, a2, 'left'); jt(g, 'P' + S.pos, 1900, m, 78, col, 'center', 700, 110);
  Warn.strip(g, cx - 330, 4, 660, 34, s.ev); this.alert(g, W, H, S, n); q.t.needsUpdate = true;
};
/* 鷲：三片面板 */
JP.pane = function (q) { var g = q.g, W = q.w, H = q.h, l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#120608'); l.addColorStop(1, '#050304'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.lineCap = 'round'; return g; };
JP.center = function (S, n) {
  var q = this.pan[0], g = this.pane(q), W = q.w, H = q.h, c = S.car, s = c.s, v = Math.abs(c.speed()) * 3.6, cx = W / 2, r = clamp(v / 420, 0, 1), i, gr = c.gear || c.nextGear, e = this.e; // 車速：一排往外張開的斜刻度
  for (i = 0; i < 34; i++) [-1, 1].forEach(function (d) { var on = i / 34 < r, x = cx + d * (120 + i * 8.2), h = 22 + i * 1.5; g.strokeStyle = on ? i > 26 ? '#ffd27a' : '#ff4a3c' : 'rgba(255,255,255,.1)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, H * .62); g.lineTo(x + d * h * .32, H * .62 - h * 1.7); g.stroke(); });
  jt(g, Math.round(v), cx, H * .42, H * .46, '#fff', 'center', 700); jt(g, 'km/h', cx, H * .69, 34, '#c9a8a8'); jt(g, gr < 0 ? 'R' : 'D', 70, H * .3, 84, gr < 0 ? '#ffd27a' : '#fff', 'center', 700); jt(g, 'P' + S.pos, W - 80, H * .3, 78, '#ffd27a', 'center', 700, 130);
  jbar(g, 40, H - 62, W - 80, 20, e, e >= .995 ? '#7df0b4' : e < .25 ? '#ff4a3c' : '#9fdcff'); jt(g, !s.cold ? 'THRUSTERS LOCKED' : c.air ? 'AIRBORNE' : e >= .995 ? 'THRUSTERS READY' : 'AIR TANKS ' + Math.floor(e * 100) + '%', cx, H - 24, 30, e >= .995 ? '#7df0b4' : '#e8d8d8'); Warn.strip(g, 60, 4, W - 120, 40, s.ev); this.alert(g, W, H, S, n); q.t.needsUpdate = true;
};
JP.left = function (S) { // 十個噴嘴的出力、電量
  var q = this.pan[1], g = this.pane(q), W = q.w, H = q.h, c = S.car, i, bat = c.fuel / c.s.tank, on = c.air || c.cgOn || 0, th = c.in; jt(g, 'COLD GAS', 40, 46, 38, '#ffb3aa', 'left', 700); jt(g, Math.round(this.e * 250) + ' bar', W - 40, 46, 38, '#fff', 'right', 700);
  for (i = 0; i < 10; i++) { var x = 68 + i * 70, k = this.e > .02 && on ? .35 + .65 * Math.abs(Math.sin(i * 2.1 + S.car.p[0])) : 0; g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.roundRect(x - 16, 92, 32, H * .42, 16); g.fill(); if (k) { g.fillStyle = '#9fdcff'; g.beginPath(); g.roundRect(x - 16, 92 + H * .42 * (1 - k), 32, H * .42 * k, 16); g.fill(); } }
  jt(g, 'BATTERY', 40, H - 66, 32, '#c9a8a8', 'left'); jt(g, Math.round(bat * 100) + '%', W - 40, H - 66, 44, bat < .15 ? '#ff4a3c' : '#fff', 'right', 700); jbar(g, 40, H - 38, W - 80, 14, bat, bat < .15 ? '#ff4a3c' : '#ffb05a'); q.t.needsUpdate = true;
};
JP.right = function (S) { // 雷達：前方和後方 120 公尺內的對手
  var q = this.pan[2], g = this.pane(q), W = q.w, H = q.h, c = S.car, cx = 190, cy = H / 2, R = H * .43, i; g.lineWidth = 3; for (i = 1; i < 4; i++) { g.strokeStyle = 'rgba(255,110,95,' + (.5 - i * .1) + ')'; g.beginPath(); g.arc(cx, cy, R * i / 3, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); for (i = -120; i <= 120; i += 8) { var T = S.T, k = ((T.near ? 0 : 0) + (S.R[0].lastI || 0) + Math.round(i / T.ds) + T.n) % T.n, b = c.toBody([T.x[k] - c.p[0], 0, T.z[k] - c.p[2]]); if (Math.hypot(b[0], b[2]) < 120) g.lineTo(cx - b[0] / 120 * R, cy - b[2] / 120 * R); } g.stroke();
  S.R.forEach(function (r) { if (r.me) return; var b = c.toBody([r.car.p[0] - c.p[0], 0, r.car.p[2] - c.p[2]]), d = Math.hypot(b[0], b[2]); if (d > 120) return; g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(cx - b[0] / 120 * R, cy - b[2] / 120 * R, 9, 0, 7); g.fill(); }); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 16); g.lineTo(cx + 11, cy + 12); g.lineTo(cx - 11, cy + 12); g.fill();
  jt(g, S.tm, W - 34, 62, 78, '#fff', 'right', 700); jt(g, 'BEST ' + S.best, W - 34, 122, 34, '#ffd27a', 'right'); this.body(g, c, W - 250, H * .69, H / 230, '#ffb05a'); jt(g, Math.round((1 - Math.min(1, c.damage)) * 100) + '%', W - 34, H * .66, 60, c.damage > .5 ? '#ff4a3c' : '#fff', 'right', 700); jt(g, 'HULL', W - 34, H * .82, 30, '#c9a8a8', 'right'); q.t.needsUpdate = true;
};
JP.head = function (S) { // 抬頭顯示：航向帶、俯仰線、實際前進方向
  var q = this.hud, g = q.g, W = q.w, H = q.h, c = S.car, cx = W / 2, cy = H * .56, i, F = c.toWorld([0, 0, 1]), U = c.toWorld([1, 0, 0]), hd = (Math.atan2(F[0], F[2]) * 180 / Math.PI + 360) % 360, pi = Math.asin(clamp(F[1], -1, 1)) * 57.3, ro = Math.asin(clamp(U[1], -1, 1)); g.clearRect(0, 0, W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.lineCap = 'round'; g.strokeStyle = '#ff7a5e'; g.lineWidth = 4;
  for (i = -4; i <= 4; i++) { var a = Math.round(hd / 10) * 10 + i * 10, x = cx + (a - hd) * 7; if (Math.abs(x - cx) > 250) continue; g.beginPath(); g.moveTo(x, 48); g.lineTo(x, a % 30 ? 58 : 66); g.stroke(); if (!(a % 30)) jt(g, ((a + 360) % 360) / 10 | 0, x, 28, 30, '#ff9a80'); }
  g.save(); g.translate(cx, cy); g.rotate(ro); g.beginPath(); for (i = -1; i <= 1; i++) { var y = (pi - i * 10) * 7; if (Math.abs(y) > 130) continue; var w = i ? 60 : 130; g.moveTo(-w - 44, y); g.lineTo(-44, y); g.moveTo(44, y); g.lineTo(w + 44, y); } g.stroke(); g.restore(); g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.moveTo(cx - 13, cy); g.lineTo(cx - 34, cy); g.moveTo(cx + 13, cy); g.lineTo(cx + 34, cy); g.moveTo(cx, cy - 13); g.lineTo(cx, cy - 26); g.stroke();
  jt(g, Math.round(Math.abs(c.speed()) * 3.6), 92, cy, 72, '#ffb09a', 'center', 700); jt(g, 'km/h', 92, cy + 46, 26, '#ff7a5e'); jt(g, Math.max(0, c.air ? c.hgt : 0).toFixed(1), W - 92, cy, 72, '#ffb09a', 'center', 700); jt(g, 'ALT m', W - 92, cy + 46, 26, '#ff7a5e'); q.t.needsUpdate = true;
};
