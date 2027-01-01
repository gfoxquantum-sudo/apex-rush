/* 岩漿：路上的熔岩流、火山賽道路肩外的熔岩池，還有車子被烤熱（規則 Lava、畫面 Lava3D）。
   熱量照熱輻射算：岩漿約 1050 °C，每平方公尺放出 ε·σ·T⁴ ≈ 165 kW，車底大約 7 平方公尺；底盤離得越高吃到越少。
   熱先進冷卻水（熱容量和 physics.js 同一個 65 kJ/K），所以水溫表、降載、冒蒸氣都走原本的物理。
   離開岩漿後，剛被烤熱的那一層先被風吹涼，再慢慢回到正常水溫。永遠留一條不用碰岩漿的路。 */
var LAVA = { T: 1323, E: .95, A: 7, C: 65000, TOP: 140, END: 121, COOL: 5.5, BURN: 3 };
LAVA.Q = LAVA.E * 5.67e-8 * Math.pow(LAVA.T, 4) * LAVA.A; /* 整個車底都在岩漿上：約 1.16 MW，水溫每秒升 18 °C 左右 */
/* B：道具賽的規則物件（可以沒有），用來避開道具箱、金幣和其他機關；avoid：場景裡已經有東西的位置 [[x, z], …] */
function Lava(T, B, avoid) {
  this.T = T; this.B = B || null; this.P = []; T.lava = this; var s = this, L = T.length, W = T.hw, ds = T.ds, rnd = function (a, b) { return hash2(a * 3.71 + T.id.length, b * 1.93 + T.id.charCodeAt(1)); };
  var make = function (a, len, d, half, lo, hi, k) { var N = Math.max(6, Math.round(len / 1.5)), l = [], h = []; for (var i = 0; i <= N; i++) { var e = Math.pow(Math.max(0, Math.sin(Math.PI * i / N)), .45), m = d + (noise2(i * .13 + k * 7, k * 3.1) - .1) * half * .3; l.push(clamp(m - half * e * (.86 + .3 * noise2(i * .37, k * 5.3)), lo, hi)); h.push(clamp(m + half * e * (.86 + .3 * noise2(i * .37 + 40, k * 5.3)), lo, hi)); } s.P.push({ s: a, L: len, N: N, l: l, h: h, d: d, w: half }); };
  if (T.def.arena) {
    var U = B ? B.used.map(function (u) { return u * ds; }) : [], C = B ? B.coins.map(function (q) { return q.s; }) : [], H = B && B.hz, X = H ? H.vents.concat(H.hops).map(function (q) { return q.s; }) : [];
    var ok = function (a, b) { if (a < 90 || b > L - 60) return false; for (var q = a - 10; q < b + 12; q += 3) if (T.taken(q - 3, q + 3) || T.forkAt(q, 14) || T.inGap(q, 14)) return false; var far = function (u, m) { return u < a - m || u > b + m; }; return U.every(function (u) { return far(u, 9); }) && X.every(function (u) { return far(u, 7); }) && C.every(function (u) { return far(u, 5); }) && s.P.every(function (p) { return b + 45 < p.s || a - 45 > p.s + p.L; }); };
    for (var k = 0; k < 11; k++) { var len = 20 + 13 * rnd(k, 1), mid = k % 4 === 3, sg = k % 2 ? 1 : -1; for (var q = 0; q < 60; q++) { var a = (k + .5) / 11 * L + (q % 2 ? 1 : -1) * q * 3; if (!ok(a, a + len)) continue; if (mid) make(a, len, 0, 2.3, -3, 3, k); else make(a, len, sg * W * .47, W * .37, sg > 0 ? .4 : -W + .5, sg > 0 ? W - .5 : -.4, k); break; } }
  } else if (T.turns) {
    var pit = T.pit || {}, near = function (a, b, d) { return (avoid || []).some(function (p) { for (var q = a; q <= b; q += 4) { var i = Math.floor(q / ds) % T.n, w = T.W(i, d); if (Math.hypot(T.x[i] + T.lx[i] * w - p[0], T.z[i] + T.lz[i] * w - p[1]) < 5) return true; } return false; }); };
    T.turns().slice().sort(function (p, q) { return (q.b - q.a) - (p.b - p.a); }).forEach(function (t, k) {
      if (s.P.length > 5) return; var c = 0, i; for (i = t.a; i <= t.b; i++) c += T.c[i % T.n]; var sg = c > 0 ? -1 : 1, len = 26 + 16 * rnd(k, 2), at = [t.b * ds - len * .55, t.b * ds - len * .2, t.b * ds + 8, t.b * ds - len - 6];
      for (var j = 0; j < at.length; j++) { var a = at[j], b = a + len, i0 = Math.floor(a / ds), i1 = Math.ceil(b / ds), wl = 1e9, bad = a < 120 || b > L - 170 || T.forkAt(a, len + 20) || T.sideAt && (T.sideAt(i0, sg) || T.sideAt(i1, sg)); for (i = i0; i <= i1 && !bad; i++) wl = Math.min(wl, T.wallAt(i % T.n, sg)); var lo = W + 1.5, hi = wl - .9; if (bad || hi - lo < 2.4 || near(a, b, sg * (lo + hi) / 2)) continue; make(a, len, sg * (lo + hi) / 2, (hi - lo) * .52, sg > 0 ? lo : -hi, sg > 0 ? hi : -lo, k + 20); break; }
    });
  }
}
Lava.has = function (T) { return T.id === 'lav' || T.id === 'volcano'; };
Lava.prototype = {
  dispose: function () { if (this.T.lava === this) this.T.lava = null; },
  gap: function (a, b) { var g = b - a, L = this.T.length; return g > L / 2 ? g - L : g < -L / 2 ? g + L : g; },
  /* 這個位置的車寬有幾成壓在岩漿上（0～1）；邊緣和畫面用同一組數字，看到壓到才算壓到 */
  at: function (a, d) { for (var j = 0; j < this.P.length; j++) { var p = this.P[j], g = this.gap(p.s, a); if (g <= 0 || g >= p.L) continue; var u = g / p.L * p.N, i = Math.min(p.N - 1, Math.floor(u)), f = u - i, l = lerp(p.l[i], p.l[i + 1], f), h = lerp(p.h[i], p.h[i + 1], f); return clamp(Math.min(d + .95, h) - Math.max(d - .95, l), 0, 1.9) / 1.9; } return 0; },
  step: function (R, dt, say) {
    this.t += dt; for (var i = 0; i < R.length; i++) { var r = R[i], c = r.car, H = r.hot || (r.hot = { e: 0, q: 0, b: 0, on: 0, k: 0 }), K = r.K, q = 0; if (r.net || r.gone || r.boom || r.sunk != null || r.s == null) { H.q = H.b = H.on = 0; H.k = 0; continue; }
      if (!(K && (K.over > 0 || K.shield > 0))) { q = (this.at(r.s + 1.3, r.d) + this.at(r.s - 1.3, r.d)) / 2; if (q > 0 && r.loc) { var y = Math.max(0, c.p[1] - c.s.hcg - this.T.yAt(r.loc.i, r.loc.d)); q /= 1 + y * y / 1.2; } }
      H.q += (q - H.q) * Math.min(1, dt * 14); var was = H.on; H.on = q > .04 ? Math.min(H.on + dt, 99) : 0; if (H.on && !was && say) say('in', r);
      if (H.b > 0) { H.b -= dt; c.Tw = LAVA.TOP; if (H.b <= 0) { H.b = 0; c.Tw = LAVA.END; H.e = Math.min(H.e, LAVA.END - 92); if (say) say('ok', r); } }
      else if (q > .04) { var up = LAVA.Q * q / LAVA.C * dt; H.e += up; c.Tw += up; if (c.Tw >= LAVA.TOP) { c.Tw = LAVA.TOP; H.b = LAVA.BURN; if (say) say('burn', r); } }
      else if (H.e > 0) { var dn = H.e * (1 - Math.exp(-dt / LAVA.COOL)); H.e -= dn; if (H.e < .2) H.e = 0; c.Tw = Math.max(88, c.Tw - dn); }
      if (q > .04) { for (var w = 0; w < 4; w++) if (c.wheels[w].T < 122) c.wheels[w].T += 24 * q * dt; var m = 1 - .1 * q * dt; c.v[0] *= m; c.v[2] *= m; /* 岩漿很黏，會拖住車子 */ }
      H.k = H.e > .5 || H.q > .02 || H.b > 0 ? clamp((c.Tw - 92) / (LAVA.TOP - 92), 0, 1) : 0; }
  },
  /* 給電腦看的：前方的岩漿要從哪邊繞過去 */
  stones: function (add) { this.P.forEach(function (p) { for (var g = 3; g < p.L; g += 7) { var i = Math.min(p.N, Math.round(g / p.L * p.N)); if (p.h[i] - p.l[i] > .5) add(p.s + g, (p.l[i] + p.h[i]) / 2, (p.h[i] - p.l[i]) / 2 + 1.15); } }); }
};
/* 畫面：貼著路面的發光熔岩，邊緣是冷卻的黑色岩殼，外圈的路面被照紅；火星、煙、車底的火光都從這裡放 */
var Lava3D = typeof THREE === 'undefined' ? null : function (V, W, lite) {
  this.V = V; this.W = W; this.lite = lite; this.f = 0; var T = V.T, P = [], E = [], U = [], I = [], M = 10, G = 1.7;
  V.P.forEach(function (p) { var n0 = P.length / 3; for (var i = -1; i <= p.N + 1; i++) { var k = clamp(i, 0, p.N), g = i < 0 ? -G : i > p.N ? p.L + G : i / p.N * p.L, l = p.l[k], h = p.h[k], en = Math.min(g, p.L - g); for (var j = 0; j <= M; j++) { var d = j === 0 ? l - G : j === M ? h + G : lerp(l, h, (j - 1) / (M - 2)), q = T.pos(p.s + g, clamp(d, -T.wallD + .3, T.wallD - .3), .022), e = j === 0 || j === M ? -G : Math.min(d - l, h - d); P.push(q[0], q[1], q[2]); E.push(en < 0 ? -G : Math.min(e, en * 1.4 + .02)); U.push(d, g + p.s); if (i <= p.N && j < M) { var a = n0 + (i + 1) * (M + 1) + j; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); } } } });
  var geo = this.geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('e', new THREE.Float32BufferAttribute(E, 1)); geo.setAttribute('q', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  this.U = { t: { value: 0 }, huM: Hull.M, huH: Hull.H, dk: { value: 1 } };
  this.mat = new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
    vertexShader: 'attribute float e;attribute vec2 q;varying float vE;varying vec2 u;varying vec3 vH;uniform mat4 huM;void main(){vE=e;u=q;vH=(huM*modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vE;varying vec2 u;varying vec3 vH;uniform vec3 huH;uniform float t,dk;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){if(all(lessThan(abs(vH),huH)))discard;vec2 p=u*.62;p.y-=t*.05;float r=vE+(n(u*1.6)-.5)*.9+(n(u*5.)-.5)*.28;vec2 w=vec2(n(p*.7+t*.05),n(p*.7+9.-t*.04));float a=abs(n(p+w*2.)-.5)*2.,b=abs(n(p*2.6+w*3.+4.)-.5)*2.,g=n(p*9.);float c=smoothstep(.46,0.,a)+.55*smoothstep(.3,0.,b)+.16*g;c*=.8+.2*sin(t*1.3+u.y*.6);' +
      'float in1=smoothstep(.05,1.25,r);c=c*in1+smoothstep(.5,.12,r)*smoothstep(-.02,.14,r)*.5;vec3 col=mix(vec3(.02,.013,.011)*(.6+g),vec3(2.7,.46,.035),clamp(c,0.,1.));col+=vec3(3.4,1.9,.4)*smoothstep(.85,1.45,c);float al=smoothstep(-.06,.05,r);float gl=exp(-max(-vE,0.)*1.9)*smoothstep(-1.7,-.9,vE);vec3 halo=vec3(.95,.2,.02)*gl*(.34+.1*sin(t*2.1+u.y))*dk;gl_FragColor=vec4(col*al+halo*(1.-al),al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  this.m = new THREE.Mesh(geo, this.mat); this.m.renderOrder = 2; this.m.frustumCulled = false; this.m.visible = V.P.length > 0; W.scene.add(this.m);
};
if (Lava3D) Lava3D.prototype = {
  dispose: function () { this.W.scene.remove(this.m); this.geo.dispose(); this.mat.dispose(); },
  update: function (dt, cam, R) {
    var V = this.V, T = V.T, F = this.W.fx, J = function (k) { return (Math.random() - .5) * 2 * k; }, s = this; this.U.t.value += dt; this.U.dk.value = this.W.tod === 'day' ? .55 : 1.25; if ((this.f += dt) < .05) return; var n = this.f / .05; this.f = 0;
    // 熔岩表面：偶爾噴起的火星和熱煙
    V.P.forEach(function (p) { var u = Math.random(), i = Math.floor(u * p.N), d = lerp(p.l[i], p.h[i], .15 + .7 * Math.random()), a = p.s + u * p.L, q = T.pos(a, d, .1), D = Math.hypot(q[0] - cam.position.x, q[2] - cam.position.z); if (D > 90 || D < 3) return; if (Math.random() < .5 * n) F.glow(q, [J(.5), 1.4 + Math.random() * 2.2, J(.5)], .07, .7 + Math.random() * .7, [9, 2.4, .25], .95, { grow: .3, drag: .5 }); if (!s.lite && Math.random() < .12 * n) F.smoke(q, [J(.3), 1.1, J(.3)], .7, 2.6, [.2, .15, .13], .16, { grow: 3.2, drag: .8 }); if (Math.random() < .03 * n) for (var k = 0; k < 5; k++) F.spark(q, [J(2.4), 3 + Math.random() * 3.5, J(2.4)], .9, [15, 4.6, .6], q[1]); });
    // 車子
    R.forEach(function (r) { var H = r.hot, c = r.car; if (!H || !(H.q > .03 || H.b > 0 || H.e > 6)) return; if (Math.hypot(c.p[0] - cam.position.x, c.p[2] - cam.position.z) > 80) return; var v = c.v, at = function (x, y, z) { var q = c.toWorld([x, y - c.s.hcg, z]); return [c.p[0] + q[0], c.p[1] + q[1], c.p[2] + q[2]]; };
      if (H.q > .03) { c.wheels.forEach(function (w) { if (!(w.Fz > 100)) return; var q = [w.cp[0] + J(.12), w.cp[1] + .1, w.cp[2] + J(.12)]; F.glow(q, [v[0] * .35 + J(.6), 1.1 + Math.random(), v[2] * .35 + J(.6)], .3, .22, [7, 2, .25], .5 * H.q + .2, { tile: 7, rot: J(.7), spin: 0, grow: .8 }); if (Math.random() < .6) F.spark(q, [v[0] * .4 + J(3), 1.5 + Math.random() * 3.5, v[2] * .4 + J(3)], .6, [14, 4.4, .6], w.cp[1]); if (!s.lite || Math.random() < .4) F.smoke(q, [v[0] * .2 + J(.7), 1 + Math.random() * .7, v[2] * .2 + J(.7)], .34, 1.4, [.1, .085, .08], .34 * H.q + .06, { grow: 5, drag: 1.6 }); }); F.glow(at(J(.5), .12, J(1.2)), [v[0], 0, v[2]], 1.7, .12, [3.4, .8, .06], .34 * H.q, { wind: 0, drag: 0 }); }
      if (H.b > 0) { var dz = c.a - MODEL_FZ, e = c.s.eng === 'front' ? 1.45 + dz : -1.15 + dz; for (var k = 0; k < 2; k++) F.glow(at(J(.55), .82, e + J(.3)), [v[0] * .82 + J(.5), 1.7 + Math.random() * 1.2, v[2] * .82 + J(.5)], .5, .38, [6, 1.9, .25], .8, { tile: 7, rot: J(.7), spin: 0, grow: .9 }); F.smoke(at(J(.5), 1, e), [v[0] * .5 + J(.6), 2.4, v[2] * .5 + J(.6)], .5, 1.9, [.05, .045, .045], .5, { grow: 5, drag: 1.1 }); }
      else if (H.e > 6 && H.q < .03 && Math.random() < .5) F.smoke(at(J(.8), .12, J(1.8)), [v[0] * .4, .8, v[2] * .4], .22, 1.1, [.3, .28, .27], .02 * Math.min(H.e, 14), { grow: 5, drag: 1.3 }); });
  }
};
if (typeof module !== 'undefined') module.exports = { LAVA: LAVA, Lava: Lava };
