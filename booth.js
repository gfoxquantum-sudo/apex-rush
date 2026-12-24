/* 轉播席：主播 C 和球評 D 看著整場比賽說話。
   句子大多是當場拼的：「誰＋做了什麼＋對誰＋在哪一彎」，內容全部來自比賽當下的資料，再由球評接話。 */
(function () {
  var R = Radio, any = function (p) { return Math.random() < p; }, one = function (a) { return a[Math.random() * a.length | 0]; };
  var nm = function (r) { return 'n' + (r.me ? 12 : r.vo); }, at = function (S, r) { return r.loc && S.T.turns().length ? 'w' + S.T.where(r.loc.i) : null; };
  var TENTH = [3, 5, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];
  /* 差距（秒）→ 工程師念的片段 */
  R.secs = function (x) { var b = null, d = 9; TENTH.forEach(function (q) { var e = Math.abs(q / 10 - x); if (e < d) { d = e; b = q; } }); return d < .16 + x * .12 ? 's' + b + 's' : null; };
  /* 球評接話 */
  R.duo = function (key, p) { var s = this; return any(p === undefined ? .55 : p) ? function () { s.say('D', key, { pri: 1.6, cd: 0, wait: 2.5 }); } : null; };
  /* 笑話：主播開頭 a1…，球評接梗 b1…，挑最久沒講的 */
  R.joke = function (a, b, cd) { var s = this, V = window.VOICE && window.VOICE.C, i = 1, L = []; if (!V || this.cd.joke > this.T) return false; while (V[a + i]) L.push(a + i++); if (!L.length) return false; var k = this.least(L.map(function (x) { return 'C.' + x + '.0'; })).split('.')[1], ok = s.say('C', k, { pri: .5, cd: 60, keep: 1, then: function () { s.say('D', b + k.slice(1), { pri: 2.2, cd: 0, wait: 7 }); } }); if (ok) this.cd.joke = this.T + cd * .5; return ok; };
  /* 起跑前介紹 */
  R.grid = function (L) { var s = this, a = L[0], b = L[1], z = L[L.length - 1]; s.say('C', 'intro', { pri: 3, first: 1, wait: 6, then: function () { s.say('D', 'aIntro', { pri: 2.5, first: 1, cd: 0, wait: 4, then: function () { s.mix('C', b && b !== z ? ['pole', nm(a), 'also', nm(b)] : ['pole', nm(a)], { pri: 2, first: 1, wait: 4, then: function () { if (z !== a) s.mix('C', ['back', nm(z)], { pri: 2, first: 1, wait: 4 }); } }); } }); } }); };
  /* 自己這圈和最佳比 */
  R.lapCall = function (t, best) { if (best == null) return; var d = best - t, k = Math.round(Math.abs(d) * 10); if (k < 1 || Math.abs(d) > 4) return; this.mix('E', ['y' + Math.min(k, 10), d > 0 ? 'gq' : 'gs'], { pri: 1, cd: 20, wait: 7 }); };
  /* 安全車各階段 */
  R.safety = function (ph) {
    var s = this, w = this.w || {}; if (ph === 'out') { s.say('E', 'scO', { pri: 2.5, wait: 6 }); s.say('C', 'sc0', { pri: 2, wait: 10, then: s.duo('aSc', .9) }); s.say(any(.7) ? 'P' : 'E', any(.5) ? 'sc' : 'scP', { pri: 1, wait: 16, delay: 3 }); w.scT = 1; }
    if (ph === 'lead') { s.say('C', 'sc1', { pri: 1, wait: 12, then: s.duo('aSc', .7) }); s.say('E', 'scF', { pri: 1, wait: 16 }); }
    if (ph === 'in') { s.say('E', 'scI', { pri: 2.5, wait: 4 }); s.say('C', 'sc2', { pri: 2, wait: 8, then: s.duo('aRe', .8) }); }
    if (ph === 'green') { s.say('E', 'scG', { pri: 3, wait: 3 }); s.say('P', 'scg', { pri: 1, wait: 5 }); s.say('C', 'sc3', { pri: 1.2, wait: 9 }); } };

  R.commentary = function (S, dt, w, v, busy) {
    var s = this, me = S.R[0], c = S.car, T = S.T, K = w.cm || (w.cm = { t: 0, fil: 15, ch: 24, self: 40, cand: 0, bat: 0, cd: 0, hist: [], pits: new Map(), fl: new Map(), bestT: null, lap: 0 }); K.t += dt; K.cd -= dt;
    var say = function (k, o) { return s.say('C', k, Object.assign({ pri: .7, wait: 9, cd: 12 }, o || {})); }, mix = function (p, o) { return s.mix('C', p, Object.assign({ pri: .8, wait: 6, cd: 0 }, o || {})); };
    if (!S.vs) { if (K.t > 3 && !K.sky) { K.sky = 1; say('tr_' + S.id, { cd: 900 }); } K.self -= dt; if (K.self < 0 && v > 20) K.self = s.say('P', 'self', { pri: .4, cd: 30 }) ? 60 + Math.random() * 50 : 4; return; }
    if (K.t > 1 && !K.go) { K.go = 1; say('start', { pri: 1.2, cd: 60, wait: 6, then: s.duo('aStart', .8) }); }
    if (K.t > 22 && !K.sky) { K.sky = 1; var ws = S.wx === 'wet' ? 'Wet' : S.wx === 'snow' ? 'Snow' : S.tod === 'night' ? 'Night' : '', k0 = ws && any(.7) ? ws.toLowerCase() : 'tr_' + S.id; say(k0, { cd: 900, pri: .5, then: ws ? s.duo('a' + ws, .9) : null }) || (K.sky = 0, K.t = 17); }
    var road = S.road, L = T.length, O = S.R.filter(function (r) { return !r.boom; }).sort(function (a, b) { return b.prog - a.prog; }), id = O.map(nm).join(), lead = O[0]; if (!lead) return; if (!K.O) { K.O = O; K.id = id; } var lap = Math.floor(lead.prog / T.n), lf = S.laps - lap, tgap = function (a, b) { return (a.prog - b.prog) * T.ds / Math.max(b.car.speed(), 12); };
    // ── 名次變化：穩定一下再報，並找出是誰超了誰
    if (id !== K.id) { if (K.cid !== id) { K.cid = id; K.cand = 0; } if ((K.cand += dt) > .8) {
      var P = K.O; K.id = id; K.O = O; if (K.t > 7 && !S.sc) {
        var ev = null; O.forEach(function (r, i) { var j = P.indexOf(r); if (j <= i) return; var u = O.slice(i + 1).filter(function (q) { return P.indexOf(q) >= 0 && P.indexOf(q) < j && !(q.pit && q.pit.inLane); })[0]; if (!u) return; var sc = i === 0 ? 5 : r.me || u.me ? 4 : 1; if (!ev || sc > ev.sc) ev = { r: r, u: u, i: i, sc: sc }; });
        if (ev && (ev.sc > 1 || K.cd < 0)) { var r = ev.r, u = ev.u, x = Math.random(), wh = any(.6) ? at(S, r) : null, D = s.duo(ev.i === 0 ? 'aLead' : r.me && any(.5) ? 'aYou' : u.me && any(.3) ? 'aYouB' : 'aOv', .5), o = { pri: ev.sc > 1 ? 1.1 : .8, then: D, hype: ev.i === 0 ? .04 : .02 }, ok;
          if (ev.i === 0 && x < .35) ok = mix([nm(r), 'u1'], o); else if (ev.i === 0 && x < .6) ok = r.me ? say('lead', o) : say(any(.5) ? 'ps' + r.vo : 'ld' + r.vo, o); else if (r.me && x < .35) ok = say('you', o); else if (u.me && x < .3) ok = say('drop', o); else if (x > .82 && ev.i > 0 && ev.i < 12) ok = mix([nm(r), 'u' + (ev.i + 1)], o); else ok = mix([nm(r), 'ov', nm(u), wh], o); if (ok) K.cd = 5; } } } } else K.cand = 0;
    // ── 和你並排
    var side = !busy && S.R.some(function (r) { if (r.me || r.boom) return false; var q = c.toBody([r.car.p[0] - c.p[0], 0, r.car.p[2] - c.p[2]]); return Math.abs(q[2]) < 3 && Math.abs(q[0]) < 4 && v > 20; }); K.bat = side ? K.bat + dt : 0; if (K.bat > 1.8) { K.bat = -10; say('bat', { cd: 25, hype: .03, then: s.duo('aBat') }); }
    if (S.cr > (K.cr || 0)) say('cryou', { pri: 1, cd: 12, hype: .04, then: s.duo('aCr', .7) }); K.cr = S.cr; if (w.spin > .5 && any(dt * 2)) say('spin', { cd: 30, wait: 2 });
    // ── 每台車：進站、爆胎、衝出賽道
    S.R.forEach(function (r) {
      if (r.boom || r.fin != null) return; var p = !!(r.pit && r.pit.inLane && r.pit.st), f = r.car.wheels.some(function (q) { return q.flat; });
      if (p && !K.pits.get(r)) (r.me && any(.4) ? say('pit', { pri: .9, wait: 6, then: s.duo('aPit') }) : mix([nm(r), 'pt'], { pri: r.me ? .9 : .6, then: s.duo('aPit', .4) })); K.pits.set(r, p);
      if (f && !K.fl.get(r) && K.t > 4) mix([nm(r), 'fx', any(.5) ? at(S, r) : null], { pri: 1, wait: 8, then: s.duo('aFlat', .8) }); if (!f && K.fl.get(r) && !p) mix([nm(r), 'bk'], { pri: .6 }); K.fl.set(r, f);
      var out = r.me ? w.grass > .6 : r.outT > 1.1 && r.outT < 1.1 + dt * 1.5; if (out && !road && !(K.wd > K.t) && any(.75)) { K.wd = K.t + 14; mix([nm(r), 'wd', at(S, r)], { then: s.duo('aWide') }); }
      if (r.best != null && (K.bestT == null || r.best < K.bestT - .001)) { var first = K.bestT == null; K.bestT = r.best; if (!first && K.t > 60 && r.lapT < 2) mix([nm(r), 'fl'], { pri: .9, wait: 9, then: s.duo('aFl', .7) }); }
    });
    // ── 圈數
    if (lap > K.lap && lap >= 1) { K.lap = lap; if (lf === 1) say('last', { pri: 1, wait: 9, hype: .03, then: s.duo('aLast', .8) }); else if (lf > 1 && lap < 10) { var q0 = { pri: .7, then: s.duo('aLap', .85) }; any(.5) ? mix(['L' + (lap + 1)], q0) : mix(['G' + lf], q0); } }
    // 安全車期間：慢跑很無聊，兩個人開始閒聊
    if (S.sc) { if ((K.scf = (K.scf === undefined ? 14 : K.scf) - dt) < 0 && (s.quiet || 0) < s.T - .8 && !s.Q.length && !s.cur) K.scf = (any(.7) ? s.joke('q', 'r', 30) : say('scf', { pri: .5, cd: 8, then: s.duo('aScf', .8) })) ? 9 + Math.random() * 6 : 2; return; } K.scf = 14;
    // ── 空檔：從目前的情況挑一種話題，最近講過的不重複
    var quiet = (s.quiet || 0) < s.T - .8 && !s.Q.length && !s.cur;
    if ((K.fil -= dt) < 0 && quiet) {
      var g01 = O[1] ? tgap(lead, O[1]) : 9, ps = null, pg = 1.3; for (var i = 1; i < O.length; i++) { var g = tgap(O[i - 1], O[i]); if (g < pg && !(O[i].pit && O[i].pit.inLane)) { pg = g; ps = [O[i], O[i - 1]]; } }
      var fast = O.slice().sort(function (a, b) { return b.car.speed() - a.car.speed(); })[0], kh = Math.round(fast.car.speed() * 3.6 / 20) * 20, my = O.indexOf(me), f = { pri: .5 };
      var TP = {
        joke: [16, function () { return s.joke('j', 'k', 36); }],
        gap: [2, function () { var k = g01 < .75 ? 'sA' : g01 < 1.5 ? 'sB' : g01 < 2.5 ? 'sC' : g01 < 3.5 ? 'sD' : g01 < 4.5 ? 'sE' : 'sF'; return O[1] && mix([nm(lead), 'lb', k], { pri: .5, then: s.duo('aGap') }); }],
        top: [1.3, function () { return O[2] && mix(['top', nm(O[0]), nm(O[1]), 'and', nm(O[2])], f); }],
        chase: [4, function () { return ps && mix([nm(ps[0]), 'ch', nm(ps[1])], { pri: .5, then: s.duo(ps[0].me ? 'aYou' : any(.6) ? 'd' + ps[0].vo : 'aBat', .7) }); }],
        speed: [2, function () { return kh >= 200 && kh <= 360 && mix([nm(fast), 'dg', 'k' + kh], f); }],
        ask: [2.4, function () { var q = one([['qA', 'aPace'], ['qB', 'aTyre'], ['qC', ''], ['qD', 'aDo'], ['qE', 'aOpen']]); return say(q[0], { pri: .5, cd: 120, then: function () { if (q[1]) s.say('D', q[1], { pri: 1.6, cd: 0, wait: 2.5 }); else s.mix('D', ['bet', nm(one(O.slice(0, 3)))], { pri: 1.6, cd: 0, wait: 2.5 }); } }); }],
        who: [1.6, function () { var r = one(O.filter(function (r) { return !r.me; })); return r && s.say('D', 'd' + r.vo, { pri: .5, cd: 200 }); }],
        you: [1.6, function () { return s.say('D', my < O.length / 2 ? 'aYou' : 'aYouB', { pri: .5, cd: 80 }); }],
        dfil: [2, function () { return s.say('D', 'aFill', { pri: .5, cd: 30 }); }], fil: [2, function () { return say('fil', { pri: .5, cd: 20 }); }],
        close: [g01 < .8 ? 1.5 : 0, function () { return say('close', { pri: .5, cd: 60, then: s.duo('aBat') }); }], away: [lead.me && g01 > 5 ? 1.5 : 0, function () { return say('away', { pri: .5, cd: 90, then: s.duo('aGap') }); }],
        wx: [S.wx !== 'dry' || S.tod === 'night' ? 1.4 : 0, function () { return s.say('D', S.wx === 'wet' ? 'aWet' : S.wx === 'snow' ? 'aSnow' : 'aNight', { pri: .5, cd: 90 }); }]
      }, done = false; for (var tr = 0; tr < 6 && !done; tr++) { var ks = Object.keys(TP).filter(function (k) { return TP[k][0] > 0 && K.hist.indexOf(k) < 0; }), sum = 0; ks.forEach(function (k) { sum += TP[k][0]; }); var z = Math.random() * sum, pk = ks[0]; ks.some(function (k) { pk = k; return (z -= TP[k][0]) < 0; }); if (!pk) break; done = TP[pk][1](); K.hist.push(pk); if (K.hist.length > 4) K.hist.shift(); }
      K.fil = done ? 4 + Math.random() * 5 : 1; }
    // 對手和你自己的碎念
    if ((K.ch -= dt) < 0 && quiet && s.mode === 'all') { var a = O.filter(function (r) { return !r.me; }), who = a.length && one(a); K.ch = who && s.say(who.vo, 'ch', { pri: .4, cd: 90 }) ? 26 + Math.random() * 24 : 3; }
    if ((K.self -= dt) < 0 && quiet && v > 20) K.self = s.say('P', 'self', { pri: .4, cd: 30 }) ? 50 + Math.random() * 40 : 3;
  };
})();
