/* 車況：把物理狀態整理成一件一件的零件清單，並畫成俯視圖。
   每個數字都取自正在運算的車（板金潰縮深度、懸吊歪斜角、胎溫、碟溫、水溫…），沒有另外編造的損傷值。 */
var CarStatus = (function () {
  var COL = ['rgba(255,255,255,.2)', '#f0c437', '#ff8c2e', '#ff4133'], WN = ['Front left', 'Front right', 'Rear left', 'Rear right'];
  function pct(v) { return Math.round(v * 100) + '%'; }
  function read(c, m, life) {
    var L = [], D = c.dmg, W = c.wheels, s = c.s, full = c.dmgMode === 'full', gone = m && m.gone || {}, vis = function (k) { return !m || !m.parts || !m.parts[k] || m.parts[k].visible; };
    // 每片板金：取對應結構點中最深的一點
    function deep(f) { var d = 0; c.box.forEach(function (p) { if (p.k !== 'floor' && f(p, p.r0[0], p.r0[1] + s.hcg, p.r0[2])) d = Math.max(d, p.d); }); return Math.max(0, d - .03); }
    function add(g, id, n, lv, t, fx) { L.push({ g: g, id: id, n: n, lv: lv, t: t, fx: fx || '' }); }
    function panel(id, n, d, off, fx) { var lv = off ? 3 : d < .015 ? 0 : d < .08 ? 1 : d < .22 ? 2 : 3; add('Bodywork', id, n, lv, off ? 'Torn off' : !lv ? 'OK' : (lv === 1 ? 'Dented ' : lv === 2 ? 'Bent in ' : 'Crushed ') + Math.max(1, Math.round(d * 100)) + ' cm', lv > 1 ? fx : ''); }
    var fr = function (x0, x1, hi) { return deep(function (p, x, y) { return p.k === 'front' && x > x0 && x < x1 && (hi === undefined || y > .5 === hi); }); }, rr = function (hi) { return deep(function (p, x, y) { return p.k === 'rear' && y > .5 === hi; }); }, sd = function (sg, z0, z1) { return deep(function (p, x, y, z) { return p.k === 'side' && x * sg > 0 && z > z0 && z < z1; }); }, a = c.a, b = c.b;
    panel('fb', 'Front bumper', fr(-2, 2, false)); panel('hood', 'Bonnet', fr(-.7, .7, true), gone.hood, gone.hood ? 'Engine bay is open' : D.front > .42 ? 'Latch broken, lifting at speed' : '');
    panel('fl', 'Left front wing', Math.max(sd(1, a - .6, 9), fr(.8, 2))); panel('fr', 'Right front wing', Math.max(sd(-1, a - .6, 9), fr(-2, -.8)));
    panel('dl', 'Left door', sd(1, -.3, .7), gone.doorL); panel('dr', 'Right door', sd(-1, -.3, .7), gone.doorR);
    panel('ql', 'Left rear quarter', sd(1, -9, -.5)); panel('qr', 'Right rear quarter', sd(-1, -9, -.5));
    panel('roof', 'Roof', deep(function (p) { return p.k === 'roof'; })); panel('boot', 'Boot lid', rr(true)); panel('rb', 'Rear bumper', rr(false));
    if (!m || !m.parts || m.parts.wing.children.length || gone.wing) add('Bodywork', 'wing', 'Rear wing', gone.wing ? 3 : D.rear > .3 ? 2 : 0, gone.wing ? 'Torn off' : D.rear > .3 ? 'Mounts bent' : 'OK');
    add('Bodywork', 'ml', 'Left mirror', gone.mirrorL ? 2 : 0, gone.mirrorL ? 'Torn off' : 'OK'); add('Bodywork', 'mr', 'Right mirror', gone.mirrorR ? 2 : 0, gone.mirrorR ? 'Torn off' : 'OK');
    var ck = clamp(Math.max(D.front * 1.5 - .6, D.roof * 4, D.left * 2 - .6, D.right * 2 - .6), 0, 1); add('Glass and lights', 'gf', 'Windscreen', ck < .05 ? 0 : ck < .5 ? 1 : 2, ck < .05 ? 'OK' : ck < .5 ? 'Cracked' : 'Badly cracked', ck > .4 ? 'Harder to see from inside' : '');
    [['gl', 'Left window', vis('glassL')], ['gr', 'Right window', vis('glassR')], ['gb', 'Rear window', vis('glassB')]].forEach(function (q) { add('Glass and lights', q[0], q[1], q[2] ? 0 : 2, q[2] ? 'OK' : 'Shattered'); });
    [['hl', 'Left headlight', fr(.7, 2)], ['hr', 'Right headlight', fr(-2, -.7)]].forEach(function (q) { var o = D.front > .55, k = q[2] > .1; add('Glass and lights', q[0], q[1], o ? 2 : k ? 1 : 0, o ? 'Broken' : k ? 'Cracked' : 'OK', o ? 'No light at night' : ''); });
    // 動力
    var hot = smooth(118, 140, c.Tw), pw = 1 - (1 - .6 * D.engine) * (1 - .6 * hot);
    add('Engine and fuel', 'eng', s.ev ? 'Motor' : 'Engine', D.engine > .5 ? 3 : D.engine > .15 ? 2 : D.engine > .01 ? 1 : 0, D.engine > .01 ? 'Damaged ' + pct(D.engine) : 'OK', pw > .02 ? 'Power down ' + pct(pw) : '');
    add('Engine and fuel', 'rad', s.ev ? 'Battery cooler' : 'Radiator', D.cooling > .5 ? 3 : D.cooling > .12 ? 2 : D.cooling > .01 ? 1 : 0, D.cooling > .5 ? 'Burst' : D.cooling > .01 ? 'Leaking' : 'OK', D.cooling > .01 ? 'Cooling down ' + pct(.93 * D.cooling) : '');
    add('Engine and fuel', 'tw', 'Water temperature', c.Tw > 126 ? 3 : c.Tw > 115 ? 2 : c.Tw > 106 ? 1 : 0, Math.round(c.Tw) + ' °C', hot > .02 ? 'Overheating, engine cutting power' : '');
    add('Engine and fuel', 'gear', 'Gearbox', D.gear > .5 ? 3 : D.gear > .15 ? 2 : D.gear > .01 ? 1 : 0, D.gear > .01 ? 'Damaged ' + pct(D.gear) : 'OK', D.gear > .01 ? 'Shifts take ' + (.16 * (1 + 3 * D.gear)).toFixed(2) + ' s' : '');
    var sq = SIG[s.sig], so = c.sg || {}; if (sq) add('Engine and fuel', 'sig', sq.n, 0, sq.a ? (so.on ? sq.a : sq.b) : 'Always on', s.sig === 'ff' || s.sig === 'f2' ? 'Charge ' + pct(so.e) : s.ev && so.on ? 'Returning ' + Math.round(c.regen / 1000) + ' kW' : '');
    var fu = c.fuel / s.tank, lk = D.leak > .02 && c.use.fuel; add('Engine and fuel', 'fuel', s.ev ? 'Battery' : 'Fuel tank', fu <= 0 || lk && D.leak > .5 ? 3 : lk || fu < .1 ? 2 : fu < .2 ? 1 : 0, lk ? 'Leaking' : s.ev ? pct(fu) : c.fuel.toFixed(1) + ' L', lk ? (s.ev ? pct(fu) + ' left, pack damaged' : c.fuel.toFixed(1) + ' L left, losing ' + (D.leak * 5.4).toFixed(1) + ' L per minute') : life && life.left > life.laps ? 'Not enough to finish' : '');
    // 底盤：四輪各自的懸吊、輪胎、煞車
    W.forEach(function (w, i) {
      var N = WN[i], G = N + ' corner', deg = 57.3, b2 = w.bend, tw = Math.abs(w.toe) * deg;
      add(G, 's' + i, 'Suspension', b2 > .5 ? 3 : b2 > .2 ? 2 : b2 > .02 ? 1 : 0, b2 > .02 ? 'Bent ' + pct(b2) : 'OK', b2 > .02 ? 'Toe ' + tw.toFixed(1) + '°, camber ' + (w.camber * deg).toFixed(1) + '°' : '');
      add(G, 'p' + i, 'Damper', b2 > .6 ? 3 : b2 > .3 ? 2 : b2 > .1 ? 1 : 0, b2 > .1 ? 'Weak' : 'OK', b2 > .1 ? 'Damping down ' + pct(.6 * b2) : '');
      var lf = 1 - Math.min(w.wear, 1); add(G, 't' + i, 'Tyre', w.flat ? 3 : lf < .15 ? 3 : lf < .3 ? 2 : lf < .5 ? 1 : 0, w.flat ? 'Puncture' : pct(lf) + ' left', w.flat ? 'Grip down 42%' : w.T > 118 ? 'Overheating, ' + Math.round(w.T) + ' °C' : w.T < 45 ? 'Cold, ' + Math.round(w.T) + ' °C' : Math.round(w.T) + ' °C');
      var fd = 1 - (w.fade === undefined ? 1 : w.fade), ls = 1 - (1 - fd) * (1 - (w.line || 0)); add(G, 'b' + i, 'Brake', w.line > .4 || fd > .3 ? 3 : w.line > .02 || fd > .08 ? 2 : w.Tb > 520 ? 1 : 0, w.line > .02 ? 'Line leaking' : fd > .08 ? 'Fading' : w.Tb > 520 ? 'Very hot' : 'OK', Math.round(w.Tb) + ' °C' + (ls > .03 ? ', force down ' + pct(ls) : ''));
    });
    // 整體影響
    var toe = (W[0].toe + W[1].toe) / 2 * 57.3, gs = c.R[4] < .2; add('Effect on driving', 'str', 'Steering', Math.abs(toe) > 2 ? 3 : Math.abs(toe) > .8 ? 2 : Math.abs(toe) > .1 ? 1 : 0, Math.abs(toe) > .1 ? 'Pulls to the ' + (toe > 0 ? 'left' : 'right') : 'Straight', Math.abs(toe) > .1 ? Math.abs(toe).toFixed(1) + '° off centre' : '');
    var A = full ? D.aero : 0; add('Effect on driving', 'aero', 'Aerodynamics', A > .5 ? 3 : A > .2 ? 2 : A > .02 ? 1 : 0, A > .02 ? 'Drag up ' + pct(A * .55) : 'Clean', A > .02 ? 'Downforce down ' + pct(A * .75) : '');
    add('Effect on driving', 'tot', 'Structure', c.damage > .8 ? 3 : c.damage > .45 ? 2 : c.damage > .05 ? 1 : 0, pct(1 - c.damage) + ' intact', gs ? 'Car is upside down' : ''); return L;
  }
  /* 依嚴重程度排序的問題清單；同一輪的懸吊與避震合併成最嚴重的一項 */
  function faults(L) { var bent = {}; L.forEach(function (q) { if (q.id[0] === 's' && q.id.length === 2 && q.lv) bent[q.id[1]] = 1; }); return L.filter(function (q) { return q.lv > 0 && q.id !== 'tot' && !(q.id[0] === 'p' && q.id.length === 2 && bent[q.id[1]]); }).sort(function (a, b) { return b.lv - a.lv || rank(b) - rank(a); }); }
  function rank(q) { return /corner|Engine/.test(q.g) ? 3 : q.g === 'Effect on driving' ? 2 : q.g === 'Bodywork' ? 1 : 0; }
  function name(q) { return / corner$/.test(q.g) ? q.g.replace(' corner', ' ') + q.n.toLowerCase() : q.n; }
  /* 俯視圖，車頭朝上。mode：'body' 外觀、'mech' 機件、'both' 小圖 */
  function draw(g, x, y, w, h, L, c, mode) {
    var M = {}; L.forEach(function (q) { M[q.id] = q; }); var k = Math.min(w / 130, h / 236), cx = x + w / 2, y0 = y + (h - 236 * k) / 2, body = mode !== 'mech', mech = mode !== 'body';
    g.save(); g.translate(cx, y0); g.scale(k, k); g.lineJoin = 'round'; var f = function (id, p, ln) { var q = M[id]; if (!q) return; g.fillStyle = COL[q.lv]; g.beginPath(); p.forEach(function (v) { g.lineTo(v[0], v[1]); }); g.closePath(); g.fill(); g.strokeStyle = 'rgba(8,10,12,.95)'; g.lineWidth = 1.6; g.stroke(); if (q.t === 'Torn off' || q.t === 'Shattered') { g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[2][0], p[2][1]); g.moveTo(p[1][0], p[1][1]); g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); g.stroke(); } }, mir = function (p) { return p.map(function (v) { return [-v[0], v[1]]; }); }, two = function (l, r, p) { f(l, mir(p)); f(r, p); }; // 俯視、車頭朝上：車的左側在畫面左邊
    if (body) {
      f('fb', [[-38, 20], [-30, 9], [0, 4], [30, 9], [38, 20], [36, 25], [-36, 25]]); two('hl', 'hr', [[24, 26], [37, 26], [38, 36], [27, 33]]); f('hood', [[-25, 26], [25, 26], [28, 72], [-28, 72]]); two('fl', 'fr', [[29, 35], [40, 38], [42, 72], [31, 72]]);
      f('gf', [[-29, 74], [29, 74], [23, 94], [-23, 94]]); f('roof', [[-23, 96], [23, 96], [23, 146], [-23, 146]]); two('dl', 'dr', [[33, 76], [43, 76], [43, 142], [33, 142]]); two('gl', 'gr', [[25, 96], [31, 82], [31, 144], [25, 144]]); two('ml', 'mr', [[45, 80], [54, 82], [54, 90], [45, 88]]);
      f('gb', [[-23, 148], [23, 148], [28, 168], [-28, 168]]); two('ql', 'qr', [[33, 145], [43, 145], [41, 200], [31, 196], [31, 170]]); f('boot', [[-28, 170], [28, 170], [27, 200], [-27, 200]]); f('rb', [[-39, 203], [39, 203], [35, 216], [-35, 216]]); f('wing', [[-42, 219], [42, 219], [42, 228], [-42, 228]]);
    } else { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; g.beginPath(); [[-38, 20], [-30, 9], [0, 4], [30, 9], [38, 20], [43, 76], [43, 145], [39, 206], [35, 216], [-35, 216], [-39, 206], [-43, 145], [-43, 76]].forEach(function (v) { g.lineTo(v[0], v[1]); }); g.closePath(); g.stroke(); }
    var Rr = function (id, a, b, ww, hh, r) { var q = M[id]; if (!q || mode === 'both' && !q.lv) return; g.fillStyle = COL[q.lv]; g.strokeStyle = mode === 'both' ? '#0c0e10' : 'rgba(8,10,12,.95)'; g.lineWidth = 2; g.beginPath(); g.roundRect(a, b, ww, hh, r || 2); g.fill(); g.stroke(); };
    if (mech) { var ef = c.s.eng === 'front', ey = ef ? 44 : 158; Rr('rad', -22, 16, 44, 8); Rr('eng', -14, ey, 28, 34, 4); Rr('gear', -8, ef ? 81 : 194, 16, ef ? 26 : 18, 3); Rr('fuel', -20, ef ? 158 : 124, 40, 22, 5); if (mode === 'mech') { g.fillStyle = COL[Math.min(M.str.lv, 3)]; g.fillRect(-30, 36, 60, 3); if (ef) { g.fillStyle = COL[0]; g.fillRect(-2, 108, 4, 78); } } }
    c.wheels.forEach(function (q, i) {
      var sx = i % 2 ? 1 : -1, wx = sx * 53, wy = i < 2 ? 50 : 184, T = M['t' + i], S = M['s' + i], B = M['b' + i]; g.strokeStyle = COL[S.lv]; g.lineWidth = 3; g.beginPath(); g.moveTo(sx * 30, wy - 9); g.lineTo(sx * 46, wy); g.lineTo(sx * 30, wy + 9); if (mech || S.lv) g.stroke();
      g.save(); g.translate(wx, wy); g.rotate(-(q.toe || 0) * 3 - (q.steer || 0) * .8); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(-6, -17, 12, 34, 3); g.fill(); var lf = q.flat ? 1 : 1 - Math.min(q.wear, 1); g.fillStyle = T.lv ? COL[T.lv] : 'rgba(255,255,255,.62)'; g.beginPath(); g.roundRect(-6, 17 - 34 * lf, 12, 34 * lf, 3); g.fill(); if (B.lv) { g.fillStyle = COL[B.lv]; g.fillRect(-sx * 8 - 2, -9, 4, 18); } g.restore();
    }); g.restore();
  }
  return { read: read, faults: faults, name: name, draw: draw, COL: COL };
})();

/* 儀表板警示燈：把零件清單歸成九盞燈，和真車一樣。
   新的故障先快閃並跳出說明，之後嚴重的繼續慢閃、其他的恆亮；修好就熄滅。座艙和一般視角的儀表共用同一份狀態。 */
var Warn = {
  G: [['eng', /^eng$/, 1], ['temp', /^(tw|rad)$/, 1], ['tyre', /^t\d$/, 2], ['brake', /^b\d$/, 2], ['steer', /^(s\d|p\d|str)$/, 1], ['gear', /^gear$/, 1], ['fuel', /^fuel$/, 2], ['body', /^(fb|hood|fl|fr|dl|dr|ql|qr|roof|boot|rb|wing|ml|mr|aero)$/, 1], ['lamp', /^(gf|gl|gr|gb|hl|hr)$/, 1]],
  COL: ['rgba(255,255,255,.13)', '#ffc531', '#ff9a2e', '#ff3b28'], S: {}, L: [], T: 0, cards: [], card: null, bulb: 0, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches,
  reset: function (bulb) { this.S = {}; this.L = []; this.cards = []; this.card = null; this.T = 0; this.bulb = bulb || 0; },
  /* 回傳 true 表示有新的嚴重故障，讓遊戲發出提示音 */
  read: function (list) {
    var s = this, ring = false, F = CarStatus.faults(list); this.L = F;
    this.G.forEach(function (g) { var top = F.filter(function (q) { return g[1].test(q.id) && q.lv >= g[2]; })[0], o = s.S[g[0]] || (s.S[g[0]] = { lv: 0, t: -99 }), lv = top ? top.lv : 0; if (lv > o.lv) { o.t = s.T; s.cards = s.cards.filter(function (c) { return c.k !== g[0]; }); s.cards.push({ k: g[0], n: CarStatus.name(top), d: top.t, lv: lv }); if (lv === 3) ring = true; } o.lv = lv; });
    this.cards = this.cards.filter(function (c) { return s.S[c.k].lv; }); return ring;
  },
  tick: function (dt) { this.T += dt; var c = this.card; if (c && (this.T - c.t > 2.6 || !this.S[c.k] || !this.S[c.k].lv)) c = this.card = null; if (!c && this.cards.length) { this.cards.sort(function (a, b) { return b.lv - a.lv; }); c = this.card = this.cards.shift(); c.t = this.T; } },
  any: function () { for (var k in this.S) if (this.S[k].lv) return true; return this.T < this.bulb; },
  lit: function (k) { var o = this.S[k], a; if (this.T < this.bulb) return 1; if (!o || !o.lv) return 0; if (this.calm) return o.lv; a = this.T - o.t; if (a < 5) return a * 2.4 % 1 < .6 ? o.lv : 0; return o.lv < 3 || a % 1.2 < .8 ? o.lv : 0; },
  cardOn: function () { return !!this.card && (this.calm || (this.T - this.card.t) * 2.2 % 1 < .72); },
  line: function () { var n = this.L.length; if (!n) return null; var i = Math.floor(this.T / 2.2) % n, q = this.L[i]; return { n: CarStatus.name(q), d: q.t, lv: q.lv, i: i + 1, of: n }; },
  /* 圖示畫在 32×32 的格子裡，中心在 (x, y) */
  icon: function (g, k, x, y, s, col, ev) {
    var l = function (P, z) { g.beginPath(); P.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); if (z) g.closePath(); }, arc = function (a, b, r, c, d) { g.beginPath(); g.arc(a, b, r, c, d); g.stroke(); }, bang = function (X, Y, h) { g.fillRect(X - 1.4, Y - h, 2.8, h * 1.25); g.beginPath(); g.arc(X, Y + h * .72, 1.8, 0, 7); g.fill(); };
    g.save(); g.translate(x, y); g.scale(s / 32, s / 32); g.strokeStyle = g.fillStyle = col; g.lineWidth = 2.6; g.lineJoin = g.lineCap = 'round';
    if (k === 'eng') { l([[-9, -6], [-4, -6], [-4, -9], [4, -9], [4, -6], [8, -6], [11, -2], [11, 1], [14, 1], [14, -4], [14, 8], [14, 5], [11, 5], [11, 9], [-5, 9], [-9, 5], [-9, -6]]); g.stroke(); l([[-9, 0], [-13, 0], [-13, -5], [-13, 5]]); g.stroke(); l([[-4, -12], [4, -12]]); g.stroke(); }
    else if (k === 'temp') { l([[0, -13], [0, 1]]); g.stroke(); l([[0, -12], [5, -12]]); g.stroke(); l([[0, -7], [5, -7]]); g.stroke(); l([[0, -2], [5, -2]]); g.stroke(); g.beginPath(); g.arc(0, 4, 4, 0, 7); g.fill(); g.beginPath(); for (var i = -14; i <= 14; i++) if (Math.abs(i) > 6) { var Y = 6 + Math.sin(i * .9) * 1.8; i === -14 || i === 7 ? g.moveTo(i, Y) : g.lineTo(i, Y); } for (i = -14; i <= 14; i++) { Y = 12 + Math.sin(i * .9) * 1.8; i === -14 ? g.moveTo(i, Y) : g.lineTo(i, Y); } g.stroke(); }
    else if (k === 'tyre') { g.beginPath(); g.moveTo(-8, 9); g.bezierCurveTo(-15, 1, -13, -7, -9, -12); g.moveTo(8, 9); g.bezierCurveTo(15, 1, 13, -7, 9, -12); g.stroke(); l([[-9, 11], [-6, 9], [-3, 12], [0, 9], [3, 12], [6, 9], [9, 11]]); g.stroke(); bang(0, -1, 9); }
    else if (k === 'brake') { arc(0, 0, 9, 0, 7); arc(0, 0, 14, 2.4, 3.9); arc(0, 0, 14, -.75, .75); bang(0, 1, 6); }
    else if (k === 'steer') { arc(-3, 0, 10, 0, 7); g.beginPath(); g.arc(-3, 0, 2.6, 0, 7); g.fill(); l([[-13, -1], [-5, 0]]); g.stroke(); l([[7, -1], [-1, 0]]); g.stroke(); l([[-3, 3], [-3, 10]]); g.stroke(); bang(12.5, 2, 9); }
    else if (k === 'gear') { arc(0, 0, 8, 0, 7); for (i = 0; i < 8; i++) { var a = i * Math.PI / 4; l([[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 13, Math.sin(a) * 13]]); g.stroke(); } bang(0, 1, 5); }
    else if (k === 'fuel') { if (ev) { l([[-13, -7], [13, -7], [13, 9], [-13, 9]], 1); g.stroke(); l([[-9, -11], [-4, -11]]); g.stroke(); l([[4, -11], [9, -11]]); g.stroke(); l([[-9, 1], [-3, 1]]); g.stroke(); l([[3, 1], [9, 1]]); g.stroke(); l([[6, -2], [6, 4]]); g.stroke(); } else { l([[-10, 12], [-10, -12], [4, -12], [4, 12]], 1); g.stroke(); g.fillRect(-7, -9, 8, 7); l([[4, 0], [8, 0], [8, 8], [12, 8], [12, -5], [8, -9]]); g.stroke(); } }
    else if (k === 'body') { l([[-14, 6], [-14, 0], [-8, -1], [-4, -7], [6, -7], [10, -1], [14, 1], [14, 6]], 1); g.stroke(); g.beginPath(); g.arc(-7, 7, 3, 0, 7); g.arc(8, 7, 3, 0, 7); g.fill(); l([[-15, -10], [-11, -6]]); g.stroke(); l([[-9, -13], [-8, -8]]); g.stroke(); }
    else { g.beginPath(); g.arc(4, 0, 9, -1.57, 1.57); g.lineTo(1, 9); g.quadraticCurveTo(-4, 0, 1, -9); g.closePath(); g.stroke(); [-6, 0, 6].forEach(function (q) { l([[-6, q], [-14, q + 2]]); g.stroke(); }); l([[-13, -10], [-5, 11]]); g.stroke(); }
    g.restore();
  },
  strip: function (g, x, y, w, h, ev) { var s = this, n = this.G.length, c = w / n, z = Math.min(h * .84, c * .86); this.G.forEach(function (q, i) { var v = s.lit(q[0]), X = x + c * (i + .5), Y = y + h / 2; if (v) { var r = g.createRadialGradient(X, Y, 0, X, Y, z * .85); r.addColorStop(0, v === 3 ? 'rgba(255,50,30,.5)' : 'rgba(255,175,40,.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(X - z, Y - z, z * 2, z * 2); } s.icon(g, q[0], X, Y, z, s.COL[v], ev); }); }
};
