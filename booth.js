/* 轉播席：主播 C 和球評 D 看著整場比賽說話。
   優先講整句的「故事」：這場比賽到目前為止發生過什麼（誰掉了幾名又追回來、哪兩台一直在打、領先換了幾次），每個故事只講一次。
   對手之間的超車才用拼句（誰＋做了什麼＋對誰＋在哪一彎）。空檔聊這台車、這條賽道、開車技術和笑話，話多話少由設定決定（S.talk）。 */
(function () {
  var road0 = function (S) { return !!S.road; };
  var R = Radio, any = function (p) { return Math.random() < p; }, one = function (a) { return a[Math.random() * a.length | 0]; };
  var nm = function (r) { return 'n' + (r.me ? 12 : r.vo); }, at = function (S, r) { return r.loc && S.T.turns().length ? 'w' + S.T.where(r.loc.i) : null; };
  var TENTH = [3, 5, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];
  /* 差距（秒）→ 工程師念的片段 */
  R.secs = function (x) { var b = null, d = 9; TENTH.forEach(function (q) { var e = Math.abs(q / 10 - x); if (e < d) { d = e; b = q; } }); return d < .16 + x * .12 ? 's' + b + 's' : null; };
  /* 球評接話 */
  R.duo = function (key, p) { var s = this; return any(p === undefined ? .55 : p) ? function () { s.say('D', key, { pri: 1.6, cd: 0, wait: 2.5 }); } : null; };
  /* 一問一答：pools = [[主播前綴, 球評前綴], …]，挑最久沒講的一組 */
  R.joke = function (pools, cd) {
    var s = this, V = window.VOICE && window.VOICE.C, M = {}, L = []; if (!V || this.cd.joke > this.T) return false;
    pools.forEach(function (q) { for (var i = 1; V[q[0] + i]; i++) { M[q[0] + i] = q[1] + i; L.push(q[0] + i); } }); if (!L.length) return false;
    var k = this.least(L.map(function (x) { return 'C.' + x + '.0'; })).split('.')[1], ok = s.say('C', k, { pri: .5, cd: 60, keep: 1, then: function () { s.say('D', M[k], { pri: 2.2, cd: 0, wait: 7 }); } }); if (ok) this.cd.joke = this.T + cd; return ok;
  };
  /* 主播一句、球評接一句，兩句是一起寫好的 */
  R.tell = function (a, b, o) { var s = this; return s.say('C', a, Object.assign({ pri: .5, wait: 9, cd: 600, keep: 1, then: b && function () { s.say('D', b, { pri: 2.2, cd: 0, wait: 7 }); } }, o || {})); };
  /* 衝線：依名次、差距、錦標賽結果挑一種收尾 */
  R.final = function (p, n, gap, sea) {
    var o = { pri: 3, wait: 16, cd: 5 }; if (sea === 'win') { this.say('P', 'chw', { pri: 3, wait: 9 }); return this.tell('chWin', 'chWinD', o); }
    var k = gap < .35 ? 'photo' : p === 1 && gap > 8 ? 'easy' : p === 2 || p === 3 ? 'podium' : p === n && n > 2 ? 'lastpl' : null, ok = k && this.tell(k, k + 'D', o); if (sea === 'lose') this.say('C', 'chLose', { pri: 2.8, wait: 25 }); return ok;
  };
  /* 起跑前介紹 */
  R.grid = function (L) { var s = this, a = L[0], b = L[1], z = L[L.length - 1]; var o0 = s.open0 || ['intro', 'aIntro']; s.open0 = null; s.say('C', o0[0], { pri: 3, first: 1, wait: 6, then: function () { s.say('D', o0[1], { pri: 2.5, first: 1, cd: 0, wait: 4, then: function () { s.mix('C', b && b !== z ? ['pole', nm(a), 'also', nm(b)] : ['pole', nm(a)], { pri: 2, first: 1, wait: 4, then: function () { if (z !== a) s.mix('C', ['back', nm(z)], { pri: 2, first: 1, wait: 4 }); } }); } }); } }); };
  /* 自己這圈和最佳比 */
  R.lapCall = function (t, best) { if (best == null) return; var d = best - t, k = Math.round(Math.abs(d) * 10); if (k < 1 || Math.abs(d) > 4) return; this.mix('E', ['y' + Math.min(k, 10), d > 0 ? 'gq' : 'gs'], { pri: 1, cd: 20, wait: 7 }); };
  /* 安全車各階段 */
  R.safety = function (ph) {
    var s = this, w = this.w || {}; if (ph === 'out') { s.say('E', 'scO', { pri: 2.5, wait: 6 }); s.say('C', 'sc0', { pri: 2, wait: 10, then: s.duo('aSc', .9) }); s.say(any(.7) ? 'P' : 'E', any(.5) ? 'sc' : 'scP', { pri: 1, wait: 16, delay: 3 }); w.scT = 1; }
    if (ph === 'lead') { s.say('C', 'sc1', { pri: 1, wait: 12, then: s.duo('aSc', .7) }); s.say('E', 'scF', { pri: 1, wait: 16 }); }
    if (ph === 'in') { s.say('E', 'scI', { pri: 2.5, wait: 4 }); s.say('C', 'sc2', { pri: 2, wait: 8, then: s.duo('aRe', .8) }); }
    if (ph === 'green') { s.say('E', 'scG', { pri: 3, wait: 3 }); s.say('P', 'scg', { pri: 1, wait: 5 }); s.say('C', 'sc3', { pri: 1.2, wait: 9 }); } };

  /* 即時實況：場上剛剛發生的事，馬上說。消息來自 AI.news（對手的決定）和這裡的觀察（尾流、施壓、打滑、追近、帶傷）。
     一次只挑最值得講的一件：和你有關、名次越前面、越新鮮越優先；超過兩秒半就算過時，不補講。 */
  var EV = { miss: ['zms', 3, 'zaM', 1], lock: ['zlk', 3, 'zaL', 1], dodge: ['zdg', 2.4, null, 1], in: ['zin', 2.6, 'zaI', 1], out: ['zou', 2.6, 'zaO', 1], pull: ['zpl', 2, 'zaT', 0], shut: ['zsh', 2.4, 'zaS', 1], back: ['zbk', 1.8, 'zaB', 0], cut: ['zcu', 3.4, 'zaC', 0], touch: ['zct', 3, 'zaX', 1], save: ['zsv', 3.2, 'zaV', 0], press: ['zpr', 1.9, 'zaP', 0], tow: ['ztw', 1.5, 'zaT', 0], side: ['zss', 2.8, 'aBat', 1], catch: ['zcl', 1.7, null, 0], hurt: ['zdm', 1.8, 'zaD', 0], worn: ['zty', 1.8, 'aTyre', 0], drop: ['zrg', 1.2, null, 0], clear: ['zfr', 1, null, 0] };
  var EN = { in: 'zeI', out: 'zeO', pull: 'zeP', back: 'zeB', cut: 'zeC', shut: 'zeS' };
  R.live = function (S, dt, K, O, tgap, busy) {
    var s = this, N = AI.news, L = K.lv || (K.lv = { cd: 6, m: new Map(), hist: [], sum: 38, chk: 0 }), TK = S.talk === undefined ? 1 : S.talk, me = S.R[0]; AI.now = s.T; L.cd -= dt; L.sum -= dt; if (S.road || S.sc || K.t < 7) { N.length = 0; return false; }
    var tell = function (r, k, q) { AI.tell(r, k, q); }, once = function (r, k, gap) { var id = k + nm(r); if (L.m.get(id) > s.T) return false; L.m.set(id, s.T + gap); return true; };
    // 觀察：每 0.2 秒看一次全場
    if ((L.chk += dt) > .2) { var h = L.chk; L.chk = 0; O.forEach(function (r, i) {
      if (r.pit && r.pit.inLane || r.fin != null) return; var f = O[i - 1], c = r.car, sp = c.speed(), o = L.m.get(r) || { sl: 0, pr: 0, tw: 0, sd: 0, gt: 0 }; L.m.set(r, o); var b = c.toBody(c.v), sl = sp > 16 ? Math.abs(Math.atan2(b[0], Math.abs(b[2]))) : 0;
      if (sl > .2) o.sl += h; else { if (o.sl > .35 && sp > 14 && !r.me && c.impact < .5 && once(r, 'save', 30)) tell(r, 'save'); o.sl = 0; }
      if (c.damage > .4 && once(r, 'hurt', 400)) tell(r, 'hurt'); if (Math.max.apply(null, c.wheels.map(function (q) { return q.wear; })) > .75 && once(r, 'worn', 300)) tell(r, 'worn');
      if (!f || f.pit && f.pit.inLane) return; var g = tgap(f, r), near = Math.abs(f.prog - r.prog) * S.T.ds;
      o.sd = near < 3.2 && Math.abs(f.d - r.d) > 1.6 && sp > 18 ? o.sd + h : 0; if (o.sd > .9 && once(r, 'side', 16)) tell(r, 'side', f);
      o.pr = g < .55 ? o.pr + h : 0; if (o.pr > 5 && once(f, 'press', 45)) { o.pr = 0; tell(f, 'press', r); } o.tw = c.draft > .45 && sp > 36 && g < 1.2 ? o.tw + h : 0; if (o.tw > 1.2 && once(r, 'tow', 60)) tell(r, 'tow', f);
      if ((o.gt += h) > 9) { if (o.f === f && o.g - g > .55 && g > .7 && g < 6 && once(r, 'catch', 50)) tell(r, 'catch', f); else if (o.f === f && g - o.g > 1.2 && g > 2 && !r.me && once(r, 'drop', 120)) tell(r, 'drop'); o.gt = 0; o.f = f; o.g = g; } }); }
    // 有人要對你出手：工程師先提醒
    N.forEach(function (e) { if (e.e || busy) return; e.e = 1; if (e.q === me && EN[e.k] && (e.k !== 'pull' || any(.6))) s.say('E', EN[e.k], { pri: 1.4, co: 1, cd: 14, wait: 1.1 }); else if (e.k === 'miss' && !e.r.me && O.indexOf(me) === O.indexOf(e.r) + 1 && O.indexOf(me) > 0 && tgap(e.r, me) < 1.3) s.say('E', 'zeM', { pri: 1.4, co: 1, cd: 20, wait: 1.2 }); });
    for (var i = N.length - 1; i >= 0; i--) if (s.T - N[i].t > 2.5) N.splice(i, 1);
    if (L.cd > 0 || s.cur || s.Q.length) return false; var best = null, bs = [2.6, 1.7, 1][TK];
    N.forEach(function (e) { var d = EV[e.k], p = O.indexOf(e.r); if (!d || p < 0 || e.r.boom || (e.q && e.q.boom)) return; var x = d[1] * (e.r.me || e.q === me ? 1.45 : 1) * (p < 3 ? 1.2 : p > 6 ? .8 : 1) * (1 - (s.T - e.t) * .2) * (L.hist.indexOf(e.k) >= 0 ? .55 : 1); if (x > bs) { bs = x; best = e; } });
    if (best) {
      var d = EV[best.k], P = [nm(best.r), d[0]]; if (d[1] > 2.3 && any(.28)) P.unshift('zwt'); if (best.q) P.push(nm(best.q)); if (d[3] && any(.55)) P.push(at(S, best.r));
      if (s.mix('C', P, { pri: .85, wait: 1.6, cd: 0, hype: d[1] > 2.5 ? .035 : .01, then: d[2] ? s.duo(d[2], .5) : null })) { N.length = 0; L.hist.push(best.k); if (L.hist.length > 3) L.hist.shift(); L.cd = [15, 6.5, 2.5][TK] + Math.random() * [8, 4, 2][TK]; K.fil = Math.max(K.fil, 4); return true; } }
    // 每隔一陣子把全場掃一遍：誰領先、誰在追誰、你在第幾
    if (L.sum < 0 && (s.quiet || 0) < s.T - .6 && O.length > 2) {
      var my = O.indexOf(me), z = null, zg = 1.6, j; for (j = 1; j < O.length; j++) { var g = tgap(O[j - 1], O[j]); if (g < zg && !(O[j].pit && O[j].pit.inLane)) { zg = g; z = j; } } var q0 = { pri: 1, wait: 3, cd: 0 }, own = function () { if (my > 0 && my < 10 && !(z && O[z] === me)) s.mix('C', ['zmw', nm(me), 'zi' + (my + 1)], q0); };
      if (s.mix('C', ['zwh', nm(O[0]), 'zi1'], { pri: .7, wait: 4, cd: 0, keep: 1, then: function () { if (z) s.mix('C', [nm(O[z]), 'ch', nm(O[z - 1])], { pri: 1, wait: 3, cd: 0, keep: 1, then: own }); else own(); } })) { L.sum = [120, 62, 40][TK] + Math.random() * 20; L.cd = 6; K.fil = Math.max(K.fil, 9); return true; } L.sum = 3; }
    return false;
  };

  R.commentary = function (S, dt, w, v, busy) {
    var s = this, me = S.R[0], c = S.car, T = S.T, K = w.cm || (w.cm = { t: 0, fil: 15, ch: 24, self: 40, cand: 0, bat: 0, cd: 0, hist: [], st: {}, duel: {}, swaps: 0, leadT: 0, off: 0, run: 0, npit: 0, sl: 0, air: 0, w3: 0, pits: new Map(), fl: new Map(), bestT: null, lap: 0 }); K.t += dt; K.cd -= dt;
    var say = function (k, o) { return s.say('C', k, Object.assign({ pri: .7, wait: 9, cd: 12 }, o || {})); }, mix = function (p, o) { return s.mix('C', p, Object.assign({ pri: .8, wait: 6, cd: 0 }, o || {})); };
    var TK = S.talk === undefined ? 1 : S.talk, tell = function (a, b, o) { return s.tell(a, b, o); }, ci = function () { return s.tell('ci_' + S.cid, 'cj_' + S.cid); };
    // ── 你開出來的畫面：漂亮的側滑、飛起來、貼著牆過去
    var hb = c.toBody(c.v), be = v > 12 ? Math.abs(Math.atan2(hb[0], Math.abs(hb[2]))) : 0, dry4 = c.wheels.every(function (q) { return q.Fz < 1; }); K.sl = be > .3 && be < 1.1 && w.grass < .1 ? K.sl + dt : 0; K.air = dry4 && v > 14 ? K.air + dt : 0;
    if (!busy && !me.boom) { if (K.sl > 1.1) { K.sl = -6; s.tell('slide', 'slideD', { pri: .9, cd: 28, hype: .03 }); } if (K.air > .42) { K.air = -9; s.tell('jump', 'jumpD', { pri: 1, cd: 60, wait: 4, hype: .04 }); } if (!road0(S) && me.loc && v > 26 && T.wallO) { var wd = T.wallO(me.loc) - Math.abs(me.loc.d); if (wd < 1.15 && wd > .2) K.nw = (K.nw || 0) + dt; else { if (K.nw > .12 && c.impact < .5 && K.crn !== S.cr) s.say('C', 'near', { pri: .9, cd: 70, wait: 2, hype: .04 }); K.nw = 0; } K.crn = S.cr; } }
    if (!S.vs) { if (K.t > 16 && !K.car) { K.car = 1; if (!ci()) K.car = 0, K.t -= 3; } if (K.t > 3 && !K.sky) { K.sky = 1; say('tr_' + S.id, { cd: 900 }); } K.self -= dt; if (K.self < 0 && v > 20) K.self = s.say('P', 'self', { pri: .4, cd: 30 }) ? 60 + Math.random() * 50 : 4; return; }
    if (K.t > 1 && !K.go) { K.go = 1; say('start', { pri: 1.2, cd: 60, wait: 6, then: s.duo('aStart', .8) }); }
    if (K.t > 22 && !K.sky) { K.sky = 1; var ws = S.wx === 'wet' ? 'Wet' : S.wx === 'snow' ? 'Snow' : S.tod === 'night' ? 'Night' : '', k0 = ws && any(.7) ? ws.toLowerCase() : 'tr_' + S.id; say(k0, { cd: 900, pri: .5, then: ws ? s.duo('a' + ws, .9) : null }) || (K.sky = 0, K.t = 17); }
    var road = S.road, L = T.length, O = S.R.filter(function (r) { return !r.boom; }).sort(function (a, b) { return b.prog - a.prog; }), id = O.map(nm).join(), lead = O[0]; if (!lead) return; if (!K.O) { K.O = O; K.id = id; K.g0 = O.indexOf(me); } var lap = Math.floor(lead.prog / T.n), lf = S.laps - lap, tgap = function (a, b) { return (a.prog - b.prog) * T.ds / Math.max(b.car.speed(), 12); };
    // ── 名次變化：穩定一下再報，並找出是誰超了誰
    if (id !== K.id) { if (K.cid !== id) { K.cid = id; K.cand = 0; } if ((K.cand += dt) > .8) {
      var P = K.O; K.id = id; K.O = O; if (K.t > 7 && !S.sc) {
        var ev = null; O.forEach(function (r, i) { var j = P.indexOf(r); if (j <= i) return; var u = O.slice(i + 1).filter(function (q) { return P.indexOf(q) >= 0 && P.indexOf(q) < j && !(q.pit && q.pit.inLane); })[0]; if (!u) return; var sc = i === 0 ? 5 : r.me || u.me ? 4 : 1; if (!ev || sc > ev.sc) ev = { r: r, u: u, i: i, sc: sc }; });
        if (ev && ev.i === 0) { K.swaps++; K.leadT = 0; } var dv = ev && (ev.r.me ? ev.u.vo : ev.u.me ? ev.r.vo : null), nd = dv !== null && dv !== undefined ? K.duel[dv] = (K.duel[dv] || 0) + 1 : 0;
        if (ev && ev.i === 0 && K.swaps >= 3 && (K.st.stSwap || 0) < 2 && tell('stSwap', 'stSwapD', { pri: 1.1, cd: 60, hype: .04 })) { K.st.stSwap = (K.st.stSwap || 0) + 1; K.cd = 6; }
        else if (nd >= 3 && nd % 2 && tell('stRiv', 'stRivD', { pri: 1.1, cd: 45, hype: .03 })) K.cd = 6;
        else if (ev && (ev.sc > 1 || K.cd < 0)) { var r = ev.r, u = ev.u, x = Math.random(), wh = any(.6) ? at(S, r) : null, D = s.duo(ev.i === 0 ? 'aLead' : r.me && any(.5) ? 'aYou' : u.me && any(.3) ? 'aYouB' : 'aOv', .5), o = { pri: ev.sc > 1 ? 1.1 : .8, then: D, hype: ev.i === 0 ? .04 : .02 }, ok;
          if (ev.i === 0 && x < .35) ok = mix([nm(r), 'u1'], o); else if (ev.i === 0 && x < .6) ok = r.me ? say('lead', o) : say(any(.5) ? 'ps' + r.vo : 'ld' + r.vo, o); else if (r.me && c.in.brake > .35 && x < .7) ok = tell('brk', 'brkD', { pri: .9, wait: 5, cd: 40, hype: .03 }); else if (r.me && x < .55) ok = say('you', o); else if (u.me && x < .5) ok = say('drop', o); else if (x > .82 && ev.i > 0 && ev.i < 12) ok = mix([nm(r), 'u' + (ev.i + 1)], o); else ok = mix([nm(r), 'ov', nm(u), wh], o); if (ok) K.cd = [14, 7, 4][TK]; } } } } else K.cand = 0;
    // ── 和你並排
    var side = !busy && S.R.some(function (r) { if (r.me || r.boom) return false; var q = c.toBody([r.car.p[0] - c.p[0], 0, r.car.p[2] - c.p[2]]); return Math.abs(q[2]) < 3 && Math.abs(q[0]) < 4 && v > 20; }); K.bat = side ? K.bat + dt : 0; if (K.bat > 1.8) { K.bat = -10; say('bat', { cd: 25, hype: .03, then: s.duo('aBat') }); }
    if (S.cr > (K.cr || 0)) { K.crPos = O.indexOf(me); K.crT = K.t; } if (S.cr > (K.cr || 0)) say('cryou', { pri: 1, cd: 12, hype: .04, then: s.duo('aCr', .7) }); K.cr = S.cr; if (w.spin > .5 && any(dt * 2)) say('spin', { cd: 30, wait: 2 });
    // ── 每台車：進站、爆胎、衝出賽道
    S.R.forEach(function (r) {
      if (r.boom || r.fin != null) return; var p = !!(r.pit && r.pit.inLane && r.pit.st), f = r.car.wheels.some(function (q) { return q.flat; });
      if (p && !K.pits.get(r)) K.npit++; if (p && !K.pits.get(r)) (r.me && any(.4) ? say('pit', { pri: .9, wait: 6, then: s.duo('aPit') }) : mix([nm(r), 'pt'], { pri: r.me ? .9 : .6, then: s.duo('aPit', .4) })); K.pits.set(r, p);
      if (f && !K.fl.get(r) && K.t > 4) mix([nm(r), 'fx', any(.5) ? at(S, r) : null], { pri: 1, wait: 8, then: s.duo('aFlat', .8) }); if (!f && K.fl.get(r) && !p) mix([nm(r), 'bk'], { pri: .6 }); K.fl.set(r, f);
      var out = r.me ? w.grass > .6 : r.outT > 1.1 && r.outT < 1.1 + dt * 1.5; if (r.me && out && !K.wo) K.off++; if (r.me) K.wo = out; if (out && !road && !(K.wd > K.t) && any(.75)) { K.wd = K.t + 14; mix([nm(r), 'wd', at(S, r)], { then: s.duo('aWide') }); }
      if (r.best != null && (K.bestT == null || r.best < K.bestT - .001)) { var first = K.bestT == null; K.bestT = r.best; K.fast = r; if (!first && K.t > 60 && r.lapT < 2) mix([nm(r), 'fl'], { pri: .9, wait: 9, then: s.duo('aFl', .7) }); }
    });
    // ── 圈數
    if (lap > K.lap && lap >= 1) { K.lap = lap; if (lf === 1) say('last', { pri: 1, wait: 9, hype: .03, then: s.duo('aLast', .8) }); else if (lf > 1 && lap < 10) { var q0 = { pri: .7, then: s.duo('aLap', .85) }; any(.5) ? mix(['L' + (lap + 1)], q0) : mix(['G' + lf], q0); } }
    // 安全車期間：慢跑很無聊，兩個人開始閒聊
    if (S.sc) { if ((K.scf = (K.scf === undefined ? 14 : K.scf) - dt) < 0 && (s.quiet || 0) < s.T - .8 && !s.Q.length && !s.cur) K.scf = (any(.7) ? s.joke([['q', 'r'], ['pq', 'pa']], 14) : say('scf', { pri: .5, cd: 8, then: s.duo('aScf', .8) })) ? 9 + Math.random() * 6 : 2; return; } K.scf = 14;
    if (s.live(S, dt, K, O, tgap, busy)) return;
    // ── 空檔：從目前的情況挑一種話題，最近講過的不重複
    var quiet = (s.quiet || 0) < s.T - .8 && !s.Q.length && !s.cur;
    K.leadT += dt; var my0 = O.indexOf(me);
    // 三車並排、終點前的拚鬥：不等空檔，當場講
    var trio = !busy && O.some(function (a, i) { var b = O[i + 1], q = O[i + 2]; return q && a.car.speed() > 18 && Math.abs(a.prog - q.prog) * T.ds < 5 && Math.abs(a.d - b.d) > 1.5 && Math.abs(b.d - q.d) > 1.5 && Math.abs(a.d - q.d) > 1.5; }); K.w3 = trio ? K.w3 + dt : 0; if (K.w3 > .5 && !K.st.w3 && K.t > 12 && tell('stWide3', 'stWide3D', { pri: 1.1, wait: 3, hype: .04 })) K.st.w3 = 1;
    if (lf <= 1 && lead.prog / T.n > S.laps - .16 && !K.st.phF && O[1] && tgap(lead, O[1]) < .9 && tell('photoF', 'photoFD', { pri: 1.2, wait: 5, hype: .05 })) K.st.phF = 1;
    if ((K.fil -= dt) < 0 && quiet) {
      // ── 先看有沒有故事可以講；每個故事一場最多一次
      var ga = my0 > 0 ? tgap(O[my0 - 1], me) : 99, gb = my0 < O.length - 1 ? tgap(me, O[my0 + 1]) : 99, train = false; for (var ti = 2; ti < O.length; ti++) if (tgap(O[ti - 2], O[ti - 1]) < .8 && tgap(O[ti - 1], O[ti]) < .8) train = true;
      var ST = [
        ['car', K.t > 26, ci], ['trk', lap >= 1 || S.laps < 2 && K.t > 45, function () { return tell('tk' + S.id, 'dk' + S.id); }],
        ['chL', S.sea === 'lead' && K.t > 40, function () { return s.say('C', 'chLead', { pri: .5, wait: 9, cd: 600, keep: 1 }); }], ['chC', S.sea === 'chase' && K.t > 40, function () { return s.say('C', 'chChase', { pri: .5, wait: 9, cd: 600, keep: 1 }); }], ['stUp', K.g0 - my0 >= 3], ['stDown', my0 - K.g0 >= 3], ['stBack', K.crPos !== undefined && my0 < K.crPos && K.t > K.crT + 20], ['stLead', K.leadT > 85 && lap >= 1],
        ['stClean', S.laps > 1 && lead.prog / T.n > S.laps * .5 && lead.prog / T.n < S.laps * .66 && !(s.nCr > 0) && !S.cr], ['stMess', (s.nCr || 0) + S.cr >= 4], ['stGrass', K.off >= 3], ['stFast', K.fast === me && lap >= 2], ['stTrain', train],
        ['stPitN', S.life && S.laps >= 3 && lead.prog / T.n > S.laps * .4 && !K.npit], ['stAlone', K.t > 60 && ga > 5 && gb > 5 && O.length > 2]
      ].filter(function (q) { return q[1] && !K.st[q[0]]; }), hit = false;
      if (!road && ST.length && any(.8)) { var q1 = K.t > 26 && !K.st.car ? ST[0] : one(ST); hit = q1[2] ? q1[2]() : tell(q1[0], q1[0] + 'D'); if (hit) K.st[q1[0]] = 1; }
      var g01 = O[1] ? tgap(lead, O[1]) : 9, ps = null, pg = 1.3; for (var i = 1; i < O.length; i++) { var g = tgap(O[i - 1], O[i]); if (g < pg && !(O[i].pit && O[i].pit.inLane)) { pg = g; ps = [O[i], O[i - 1]]; } }
      var fast = O.slice().sort(function (a, b) { return b.car.speed() - a.car.speed(); })[0], kh = Math.round(fast.car.speed() * 3.6 / 20) * 20, my = O.indexOf(me), f = { pri: .5 };
      var TP = {
        joke: [7, function () { return s.joke([['j', 'k'], ['mq', 'ma']], 45); }], tech: [8, function () { return s.joke([['xq', 'xa']], 40); }],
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
      }, done = hit; for (var tr = 0; tr < 6 && !done; tr++) { var ks = Object.keys(TP).filter(function (k) { return TP[k][0] > 0 && K.hist.indexOf(k) < 0; }), sum = 0; ks.forEach(function (k) { sum += TP[k][0]; }); var z = Math.random() * sum, pk = ks[0]; ks.some(function (k) { pk = k; return (z -= TP[k][0]) < 0; }); if (!pk) break; done = TP[pk][1](); K.hist.push(pk); if (K.hist.length > 4) K.hist.shift(); }
      if (done) K.run = K.run > 2 ? 0 : K.run + 1; /* 連講幾段後停一下，讓引擎聲出來 */ K.fil = done ? [17, 7, 3][TK] + Math.random() * [14, 7, 4][TK] + (K.run === 0 ? [10, 9, 3][TK] : 0) : 1; }
    // 對手和你自己的碎念
    if ((K.ch -= dt) < 0 && quiet && s.mode === 'all' && (TK || any(dt))) { var a = O.filter(function (r) { return !r.me; }), who = a.length && one(a); K.ch = who && s.say(who.vo, 'ch', { pri: .4, cd: 90 }) ? 26 + Math.random() * 24 : 3; }
    if ((K.self -= dt) < 0 && quiet && v > 20) K.self = s.say('P', 'self', { pri: .4, cd: 30 }) ? 50 + Math.random() * 40 : 3;
  };
})();
