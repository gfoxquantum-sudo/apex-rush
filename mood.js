/* 光線與氣氛：黃昏的金色時刻、逆光透光的葉子與草、依時段天氣的電影調色、城市夜晚的燈串、重播與拍照的景深。
   只改畫面，不碰物理。 */
var Mood = (function () {
  var TR = { value: new THREE.Color(0, 0, 0) }; // 透過葉子的陽光顏色
  // 調色：[陰影色, 亮部色, 對比]
  var G = {
    day: [[.95, 1, 1.07], [1.05, 1.01, .95], 1.06], dusk: [[1, .97, .98], [1.15, 1.01, .8], 1.08], night: [[.88, .98, 1.16], [1.08, 1.01, .92], 1.04],
    grey: [[.95, 1, 1.06], [1.03, 1.01, .97], 1.05]
  };
  return {
    sunny: function (tod, dry) { return tod === 'dusk' && dry; },
    grade: function (post, tod, wx) {
      var g = G[tod !== 'night' && wx !== 'dry' ? 'grey' : tod] || G.day, U = post.fin.uniforms; U.shT.value.set(g[0][0], g[0][1], g[0][2]); U.hiT.value.set(g[1][0], g[1][1], g[1][2]); U.ct.value = g[2];
    },
    off: function (post) { var U = post.fin.uniforms; U.shT.value.set(1, 1, 1); U.hiT.value.set(1, 1, 1); U.ct.value = 1; post.dof = 0; },
    /* 葉子很薄：太陽在葉子後面時，光會透過來，變成亮亮的黃綠色 */
    leaf: function (m) {
      var f = m.onBeforeCompile, k = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) {
        f.call(m, s, r); s.uniforms.uTr = TR; s.fragmentShader = 'uniform vec3 uTr;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#ifdef USE_FOG\n{vec3 w=normalize(vAir);float m=max(dot(w,airS.xyz),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.,.55)*uTr*(.12+m*m*.55+pow(m,8.)*.9);}\n#endif');
      }; m.customProgramCacheKey = function () { return k + 'trans'; };
    },
    light: function (W, tod, wx) {
      var dry = wx === 'dry'; TR.value.set(0); if (dry && tod !== 'night') TR.value.copy(W.sun.color).multiplyScalar(tod === 'dusk' ? 1.5 : .55);
      if (W.bulbM) W.bulbM.color.setScalar(tod === 'night' ? 5 : tod === 'dusk' ? 3 : .6);
      W.skyU.gold.value = tod === 'dusk' && dry ? 1 : 0;
    },
    /* 城市街道上方的燈串：兩側細柱拉一條垂下來的線，燈泡只有一個實例網格 */
    festoon: function (W, T) {
      if (T.def.theme !== 'city' || T.def.hwy || T.def.arena) return; var st = Math.max(4, Math.round(30 / T.ds)), D = T.wallD + .7, P = [], L = [], B = [], C = [], c = new THREE.Color(), pal = [0xffd9a0, 0xffb45e, 0xff7a4a], n = T.n, i, j;
      var q = function (k, d, y) { return new THREE.Vector3(T.x[k] + T.lx[k] * d, T.yAt(k, 0) + y, T.z[k] + T.lz[k] * d); };
      for (i = st; i < n - st; i += st) {
        var r = T.rel(i), pit = r >= T.pit.i1 - 6 && r <= T.pit.i2 + 6; if (pit || T.split && T.split(i) > 0 || T.gaps && T.gaps.length && T.inGap(i * T.ds, 8) || r * r * T.ds * T.ds < 3600) continue;
        P.push(q(i, -D, 3.3), q(i, D, 3.3)); var a = null; for (j = 0; j <= 14; j++) { var f = j / 14 * 2 - 1, v = q(i, f * D, 6.9 - 1.5 * (1 - f * f)); if (a) L.push(a.x, a.y, a.z, v.x, v.y, v.z); a = v; if (j && j < 14) { B.push(v.clone().setY(v.y - .17)); C.push(pal[(j + i / st) % 3 | 0]); } }
      }
      if (!B.length) return; var M = new THREE.Matrix4(), g = new THREE.Group(), pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .07, 7.4, 6), new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: .5, metalness: .6 }), P.length), bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.15, 8, 6), W.bulbM = new THREE.MeshBasicMaterial({ color: 0xffffff }), B.length);
      P.forEach(function (v, i) { pm.setMatrixAt(i, M.makeTranslation(v.x, v.y, v.z)); }); B.forEach(function (v, i) { bm.setMatrixAt(i, M.makeTranslation(v.x, v.y, v.z)); bm.setColorAt(i, c.set(C[i])); });
      var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.add(pm, bm, new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x15181c }))); pm.frustumCulled = bm.frustumCulled = false; W.scene.add(g);
    }
  };
})();
