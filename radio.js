/* 車隊無線電：選手（你）、工程師、對手，以及場邊主播的語音。
   語音檔在 voice.js、voice2.js、voice3.js、voice4.js（事先離線合成），播放時加上無線電的頻寬、失真和雜訊；一次只有一個人說話，重要的先說。 */
var Radio = {
  Q: [], cur: null, gap: 0, cd: {}, last: {}, seen: {}, bag: {}, cmt: true, mode: 'all', co: 'all', who: 0, vol: 80, muted: false, T: 0,
  reset: function (names, colors) { this.stop(); this.cd = {}; this.used = {}; this.calm = 0; this.names = names; this.colors = colors; this.w = null; this.T = 0; this.turn = null; this.nCr = 0; if (typeof AI !== 'undefined') AI.news.length = 0; },
  stop: function () { this.Q.length = 0; if (this.cur && this.cur.src) try { this.cur.src.stop(); } catch (e) { } this.cur = null; this.gap = 0; if (this.show) this.show(null); if (typeof Sound !== 'undefined') Sound.talk = 0; },
  hush: function () { this.cut(); if (this.show) this.show(null); if (typeof Sound !== 'undefined') Sound.talk = 0; }, // 暫停時只停聲音，還沒講的留著
  /* 講完一段就讓引擎聲出來，話多話少由設定決定；同一場比賽裡，一句話只會聽到一次（安全提醒和報彎除外） */
  REST: [24, 13, 5], talk: 1, calm: 0, used: {},
  still: function (pri, o) { return !o.first && pri < 1.5 && this.calm - (pri >= 1.1 ? this.REST[this.talk] * .55 : 0) > this.T; },
  stale: function (me, key, L, pri, o) { var s = this; return pri < 1.8 && !o.co && !o.first && L.every(function (_, j) { return s.used[me + '.' + key + '.' + j]; }); },
  /* who：'P' 選手、'E' 工程師、數字是對手編號。o = {pri 重要性 0–3, cd 冷卻秒數, wait 最多等幾秒, delay} */
  say: function (who, key, o) {
    o = o || {}; var pri = o.pri === undefined ? 1 : o.pri, id = who + key, me = this.id(who); if ((who === 'C' || who === 'D') && !this.cmt) return false; if (this.mode === 'off' || this.mode === 'key' && pri < 2 && !o.co || !this.T && !o.first) return false;
    if (o.cd !== 0 && this.cd[id] > this.T || !(o.cd === 0) && pri < .6 && (this.quiet || 0) > this.T) return false; var V = window.VOICE && window.VOICE[me], L = V && V[key]; if (!L || this.still(pri, o) || this.stale(me, key, L, pri, o)) return false;
    if (this.Q.some(function (q) { return q.id === id; }) || pri < .6 && (this.cur || this.Q.length)) return false; this.cd[id] = this.T + (o.cd === undefined ? 12 : o.cd);
    this.push(id, who, me, [this.pick(me, key, L)], pri, o); return true;
  },
  id: function (who) { return who === 'P' ? 'P' + this.who : typeof who === 'string' ? who : 'R' + who; },
  /* 即時拼句：keys 是同一個人的片段代號（null 略過），缺任何一段就不說 */
  mix: function (who, keys, o) {
    o = o || {}; var me = this.id(who), V = window.VOICE && window.VOICE[me], s = this, pri = o.pri === undefined ? 1 : o.pri, id = who + 'mix' + keys[keys.length > 1 ? 1 : 0]; keys = keys.filter(Boolean); if (!V || (who === 'C' || who === 'D') && !this.cmt || this.mode === 'off' || this.mode === 'key' && pri < 2 || !this.T && !o.first || keys.some(function (k) { return !V[k]; }) || this.still(pri, o) || s.stale(me, keys[keys.length > 1 ? 1 : 0], V[keys[keys.length > 1 ? 1 : 0]], pri, o)) return false;
    if (o.cd && this.cd[id] > this.T || pri < .6 && ((this.quiet || 0) > this.T || this.cur || this.Q.length) || this.Q.some(function (q) { return q.id === id; })) return false; if (o.cd) this.cd[id] = this.T + o.cd;
    this.push(id, who, me, keys.map(function (k) { return s.pick(me, k, V[k]); }), pri, o); return true;
  },
  /* 挑講過最少次的說法；次數存在瀏覽器裡，所以下一場也不會馬上重複 */
  heard: null,
  count: function (id) { if (!this.heard) { try { this.heard = JSON.parse(localStorage.getItem('apex.heard')) || {}; } catch (e) { this.heard = {}; } } return this.heard[id] || 0; },
  note: function (id) { this.heard[id] = this.count(id) + 1; if (++this.nh > 5) { this.nh = 0; try { localStorage.setItem('apex.heard', JSON.stringify(this.heard)); } catch (e) { } } }, nh: 0,
  least: function (ids) { var s = this, m = 1e9, L = []; ids.forEach(function (k) { var c = s.count(k); if (c < m) { m = c; L = []; } if (c === m) L.push(k); }); return L[Math.random() * L.length | 0]; },
  pick: function (me, key, L) { var k = this.least(L.map(function (_, j) { return me + '.' + key + '.' + j; })); this.note(k); this.used[k] = 1; return L[+k.slice(k.lastIndexOf('.') + 1)]; },
  push: function (id, who, me, parts, pri, o) {
    if (o.co && this.cur && this.cur.pri < 1 && !this.cur.keep) this.cut(); if (pri === 3) { this.Q = this.Q.filter(function (q) { return q.pri === 3; }); if (this.cur && this.cur.pri < 3) this.cut(); }
    this.Q.push({ id: id, who: who, me: me, c: [parts.map(function (p) { return p[0]; }).join(' ')], parts: parts, then: o.then, keep: o.keep, hype: o.hype || 0, pri: pri, at: this.T + (o.delay || 0), end: this.T + (o.delay || 0) + (o.wait || 4), co: !!o.co });
  },
  cut: function () { var c = this.cur; if (c && c.src) try { c.src.stop(); } catch (e) { } this.cur = null; this.gap = .08; },
  tick: function (dt) {
    this.T += dt; if (this.gap > 0) this.gap -= dt; var c = this.cur, s = this, T = this.T; if (c) { c.left -= dt; if (c.left <= 0) { this.cur = null; this.gap = .16; this.quiet = T + 1.6; if (!c.co) this.calm = T + this.REST[this.talk] * (c.pri < 2.3 || c.who === 'D' ? 1 : .5) * (.8 + Math.random() * .4); if (this.show) this.show(null); Sound.talk = 0; if (c.then && (c.keep || !this.Q.some(function (q) { return q.pri >= 1.5; }))) c.then(); } else return; }
    if (this.gap > 0) return; this.Q = this.Q.filter(function (q) { return q.end > T; }); var i = -1; var soon = this.turn && !this.turn.now && this.turn.d < (this.vNow || 0) * 2.4; this.Q.forEach(function (q, j) { if (soon && (q.who === 'C' || q.who === 'D') && q.pri < 1) return; /* 快到彎了，主播讓工程師先講 */ if (q.at <= T && (i < 0 || q.pri > s.Q[i].pri + (s.Q[i].co ? .5 : 0))) i = j; }); if (i < 0) return; this.play(this.Q.splice(i, 1)[0]);
  },
  play: function (q) {
    var s = this, A = Sound.c, sub = q.c[0]; this.cur = q; q.left = .6 + sub.length * .062; if (this.show) this.show(q.who, sub, q.parts); this.seen[q.me + '.' + sub] = 1; Sound.talk = 1; if (!A || this.muted || !this.vol) return;
    q.left += 1; var N = q.parts.length, B = [], got = 0, bad = function (e) { s.err = String(e); };
    // 每段去掉頭尾的靜音再接起來；語速每次略有不同，激動時快一點
    var go = function () { if (s.cur !== q) return; var r = ((window.VOICE_RATE || {})[q.me] || 1) * (1 + (Math.random() - .5) * .035 + q.hype), t = A.currentTime + .09, t0 = t, out = s.chain(q.who), src = []; B.forEach(function (buf, i) { var d = buf.getChannelData(0), a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < .012) a++; while (z > a && Math.abs(d[z]) < .012) z--; var h = buf.sampleRate, st = Math.max(0, a / h - .015), len = Math.min(buf.duration, z / h + .05) - st, n = A.createBufferSource(); n.buffer = buf; n.playbackRate.value = r; n.connect(out); n.start(t, st, len); src.push(n); t += len / r + (i < N - 1 ? .015 : 0); }); q.src = { stop: function () { src.forEach(function (n) { try { n.stop(); } catch (e) { } }); } }; q.left = t - t0 + .15; s.hiss(q.left, q.who); };
    q.parts.forEach(function (c, i) { var b = atob(c[1]), u = new Uint8Array(b.length), j; for (j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); try { var p = A.decodeAudioData(u.buffer, function (buf) { B[i] = buf; if (++got === N) go(); }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); } });
  },
  chain: function (who) { // 工程師與對手：窄頻無線電；選手：安全帽裡的麥克風，比較清楚
    var A = Sound.c; if (this.A !== A) { this.A = A; this.out = A.createGain(); this.out.connect(Sound.master); this.ch = {}; } this.out.gain.value = 1.25 * Math.pow(this.vol / 100, 1.3); var k = who === 'P' ? 0 : who === 'E' ? 1 : who === 'C' || who === 'D' ? 3 : 2; if (this.ch[k]) return this.ch[k];
    var h = A.createBiquadFilter(), l = A.createBiquadFilter(), m = A.createBiquadFilter(), w = A.createWaveShaper(), g = A.createGain(), cv = new Float32Array(257), d = [1.5, 2.2, 3, 1.15][k], i; for (i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * d) / Math.tanh(d);
    h.type = 'highpass'; h.frequency.value = [190, 330, 420, 110][k]; l.type = 'lowpass'; l.frequency.value = [5200, 3700, 3000, 7500][k]; m.type = 'peaking'; m.frequency.value = 1900; m.gain.value = [3, 5, 6, 1.5][k]; w.curve = cv; g.gain.value = [.95, .85, .62, .8][k]; h.connect(m); m.connect(w); w.connect(l); l.connect(g); g.connect(this.out); return this.ch[k] = h;
  },
  hiss: function (d, who) { if (who === 'C' || who === 'D') return; var A = Sound.c, t = A.currentTime, n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), v = who === 'P' ? .008 : .018; n.buffer = Sound.nb; n.loop = true; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = .5; g.gain.setValueAtTime(.12, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + d - .07); g.gain.linearRampToValueAtTime(.11, t + d - .03); g.gain.linearRampToValueAtTime(0, t + d + .02); n.connect(f); f.connect(g); g.connect(this.out); n.start(t, Math.random()); n.stop(t + d + .05); },

  /* 每格觀察比賽狀況，決定要不要講話。S = {car, R, T, road, vs, laps, wx, tod, rush, run, life} */
  watch: function (S, dt) {
    var s = this, c = S.car, me = S.R[0], w = this.w || (this.w = { pos: 0, posT: 0, side: 0, sideT: 0, tyre: 0, fuel: 0, dmg: 0, flat: 0, lap: 0, off: 0, grass: 0, spin: 0, t: 0 }), v = this.vNow = c.speed(); w.t += dt; this.TT = S.T; if (me.boom || me.fin != null) return; var busy = me.pit.st && me.pit.inLane;
    // 名次：穩定一秒才算數
    if (!S.road && !busy) s.road(S, dt, w, v); else s.turn = null; if (S.road) s.lane(S, w, v); s.crashes(S, dt, w, v, busy); if (!busy) s.faults(S, w); s.coach(S, dt, w, v, busy); if (s.cmt) s.commentary(S, dt, w, v, busy);
    if (S.vs) {
      var n = 1; S.R.forEach(function (r) { if (r !== me && r.prog > me.prog) n++; }); if (!w.pos) w.pos = n; if (n !== w.pos) { if (w.cand !== n) { w.cand = n; w.posT = 0; } if ((w.posT += dt) > 1 && w.t > 7) { var up = n < w.pos, near = null, nd = 40; S.R.forEach(function (r, i) { if (r === me || r.pit.inLane || r.boom) return; var d = Math.abs(r.prog - me.prog) * S.T.ds; if ((r.prog < me.prog) === up && d < nd) { nd = d; near = r; } }); w.pos = n;
        if (!busy && near) { if (up) { s.say('P', 'pass', { cd: 16 }); if (Math.random() < .35) s.say(near.vo, 'lost', { cd: 25, wait: 6 }); else if (Math.random() < .6) s.say('E', 'nice', { cd: 25, wait: 6 }); if (n < 4) s.say('E', 'p' + n, { cd: 20, wait: 7 }); } else { if (Math.random() < .6) s.say(near.vo, 'pass', { cd: 20 }); s.say('P', 'lost', { cd: 14, wait: 6 }); if (Math.random() < .4) s.say('E', 'calm', { cd: 40, wait: 7 }); } } } } else w.posT = 0;
      var lap = Math.floor(me.prog / S.T.n); if (lap !== w.lap && lap > 0) { w.lap = lap; var lf = S.laps - lap; if (lf === 1) { s.say('E', 'l1', { pri: 2 }); s.say('P', 'last', { wait: 7 }); } else if (lf === 2 || lf === 3) s.say('E', 'l' + lf, { wait: 6 }); }
      // 觀察員：旁邊有車
      if (!busy && v > 14 && w.t > 9) { var sd = 0, bh = false, ah = false; S.R.forEach(function (r) { if (r === me || r.boom) return; var q = c.toBody([r.car.p[0] - c.p[0], 0, r.car.p[2] - c.p[2]]); if (Math.abs(q[2]) < 4.2 && Math.abs(q[0]) > 1.4 && Math.abs(q[0]) < 4.5) sd = q[0] > 0 ? 1 : -1; if (q[2] < -5 && q[2] > -13 && Math.abs(q[0]) < 3) bh = r; if (q[2] > 8 && q[2] < 24 && Math.abs(q[0]) < 3 && v > r.car.speed() + 1) ah = r; });
        if (sd !== w.side) { if ((w.sideT += dt) > .35) { if (sd) s.say('E', sd > 0 ? 'left' : 'right', { cd: 14, wait: 1 }); else if (w.side) s.say('E', 'clear', { cd: 16, wait: 1.2, pri: 0 }); w.side = sd; w.sideT = 0; } } else w.sideT = 0;
        w.bh = bh ? (w.bh || 0) + dt : 0; if (w.bh > 2.5) { w.bh = -20; var rb = Math.random(); if (rb < .28) s.say('E', 'nb' + bh.vo, { cd: 90, pri: 0 }); else if (rb < .5) s.say('E', 'behind', { cd: 45, pri: 0 }); else s.say(bh.vo, 'close', { cd: 60, pri: 0 }); } w.ah = ah ? (w.ah || 0) + dt : 0; if (w.ah > 2) { w.ah = -15; if (!w.tip) w.tip = {}; if (!w.tip[ah.vo] && Math.random() < .6) { if (s.say('E', 'tip' + ah.vo, { cd: 200, pri: .5, wait: 5 })) w.tip[ah.vo] = 1; } else s.say('E', Math.random() < .4 ? 'na' + ah.vo : 'ahead', { cd: 50, pri: 0 }); } if (c.draft > .45 && v > 35) { if ((w.tow = (w.tow || 0) + dt) > 1.6) { w.tow = -30; s.say('P', 'tow', { cd: 50, pri: 0 }); } } else if (w.tow > 0) w.tow = 0; }
    }
    // 車況
    var fl = c.wheels.some(function (q) { return q.flat; }), wear = Math.max.apply(null, c.wheels.map(function (q) { return q.wear; })); if (fl && !w.flat) s.say('P', 'flat', { pri: 2 }); w.flat = fl;
    if (wear > .72 && w.tyre < 1 && !S.road) { w.tyre = 1; s.say('P', 'tyre'); s.say('E', 'tbad', { pri: 2, wait: 7 }); } if (wear < .3) w.tyre = 0;
    if (S.life && w.fuel < 1 && c.fuel / c.s.tank < .5 && S.life.left > S.life.laps + .15 && S.life.laps < 1.4) { w.fuel = 1; s.say('P', c.s.ev ? 'batt' : 'fuel'); s.say('E', c.s.ev ? 'elow' : 'flow', { pri: 2, wait: 7 }); } if (c.fuel / c.s.tank > .6) w.fuel = 0;
    if (c.damage > .45 && w.dmg < 1) { w.dmg = 1; s.say('P', 'dmg', { delay: 2.5, wait: 7 }); } if (c.damage > .8 && w.dmg < 2) { w.dmg = 2; s.say('E', 'dbad', { pri: 2, delay: 1.5, wait: 7 }); } if (c.damage < .1) w.dmg = 0; if (c.Tw > 122) s.say('E', 'hot', { cd: 60, pri: 2 });
    // 失控與出界
    var gr = c.wheels.filter(function (q) { return q.surf >= 2; }).length; w.grass = gr === 4 && Math.abs(v) > 12 ? w.grass + dt : 0; if (w.grass > .5) s.say('P', 'off', { cd: 25 }); var b = c.toBody(c.v), sl = Math.hypot(b[0], b[2]) > 9 && Math.abs(Math.atan2(b[0], Math.abs(b[2]))) > .55; w.spin = sl ? w.spin + dt : 0; if (w.spin > .45) s.say('P', 'spin', { cd: 25 });
    if (w.t > 13 && !w.sky) { w.sky = 1; s.say('E', S.wx === 'wet' ? 'wet' : S.wx === 'snow' ? 'snow' : S.tod === 'night' ? 'night' : '-', { wait: 7 }); if (S.wx !== 'dry') s.say('P', 'wet', { wait: 9 }); }
    if (S.run && S.rush && S.rush.time < 9 && S.rush.time > 1) s.say('E', 'time', { cd: 25, pri: 2 }); if (S.rush && !S.vs && S.rush.mult >= 6) s.say('E', 'mult', { cd: 60 });
  },
  /* 教練：依你實際的操作給建議，也報前後車差距、時速里程碑與胎溫 */
  coach: function (S, dt, w, v, busy) {
    var s = this, c = S.car, me = S.R[0], W = c.wheels, straight = Math.abs(c.rack) < .06 && c.in.brake < .05; if (busy || w.t < 8) return; var C = w.co || (w.co = { abs: 0, tc: 0, inn: null, ok: 0, spd: 0, gap: 25, fill: 55, tmp: 0, chk: 0 });
    C.abs = Math.max(0, C.abs + (c.absOn && v > 14 ? dt : -dt * .12)); if (C.abs > 2.4) { C.abs = 0; s.say('E', 'cAbs', { cd: 75, pri: .6, wait: 3 }); }
    C.tc = Math.max(0, C.tc + (c.tcOn && c.in.throttle > .6 ? dt : -dt * .12)); if (C.tc > 2.8) { C.tc = 0; s.say('E', 'cTc', { cd: 75, pri: .6, wait: 3 }); }
    // 出彎時回頭看這個彎：有沒有跑出去、有沒有開到接近極限
    if (!S.road && s.turn) { var on = s.turn.now; if (on) { if (C.inn !== on.n) { C.inn = on.n; C.ok = 1; C.g = 0; } if (W.some(function (q) { return q.surf >= 2; })) C.ok = 0; if (Math.abs(Math.atan2(c.toBody(c.v)[0], Math.abs(v) + 1)) > .22) C.ok = Math.min(C.ok, .5); C.g = Math.max(C.g, Math.abs(c.acc[0]) / G); } else if (C.inn) { if (C.ok === 1 && C.g > c.s.grip * c.w.mu * .8 && Math.random() < .3) s.say('E', 'cGood', { cd: 60, pri: 0 }); else if (!C.ok && C.g > .5 && Math.random() < .6) s.say('E', 'cWide', { cd: 70, pri: .6, wait: 2.5 }); C.inn = null; } }
    [[300, 'v300'], [250, 'v250'], [200, 'v200']].some(function (q, i) { if (v * 3.6 > q[0] && C.spd < q[0]) { C.spd = q[0]; if (straight) s.say('E', q[1], { cd: 400, pri: .4, wait: 1.2 }); return true; } });
    if ((C.tmp += dt) > 3) { C.tmp = 0; var T = 0; W.forEach(function (q) { T += q.T / 4; }); if (w.t < 30 && T < 58 && S.wx === 'dry') s.say('E', 'tcold', { cd: 500, pri: .4, wait: 4 }); if (T > 118) s.say('E', 'thot', { cd: 90, pri: .7, wait: 4 }); }
    if (S.tuned && !w.mod && w.t > 18 && straight) { w.mod = 1; s.say(Math.random() < .5 ? 'P' : 'E', 'mod', { cd: 900, pri: .4, wait: 5 }); }
    if (S.vs) {
      if (!w.half && S.laps > 1 && me.prog / S.T.n > S.laps / 2) { w.half = 1; s.say('E', 'half', { pri: .8, wait: 6 }); }
      S.R.forEach(function (r) { var p = r.pit && r.pit.inLane && r.pit.st; if (!r.me && p && !r.saidPit && Math.abs(r.prog - me.prog) < S.T.n * .4) { r.saidPit = 1; s.say('E', 'pt' + r.vo, { cd: 60, pri: .5, wait: 5 }); } else if (!p) r.saidPit = 0; });
      if ((C.gap -= dt) < 0 && straight && v > 22) {
        var A = 1e9, B = 1e9; S.R.forEach(function (r) { if (r.me || r.boom || r.fin != null || r.pit && r.pit.inLane) return; var d = (r.prog - me.prog) * S.T.ds / Math.max(v, 15); if (d > 0) A = Math.min(A, d); else B = Math.min(B, -d); });
        var tag = function (x) { return x < .75 ? 'A' : x < 1.5 ? 'B' : x < 2.7 ? 'C' : x > 6 ? 'D' : ''; }, dA = C.la !== undefined && A < 9 && C.la < 9 ? A - C.la : 0, k = Math.abs(dA) > .35 && Math.random() < .5 ? dA < 0 ? 'gain' : 'drift' : A < 1e8 && (B > 2.5 || Math.random() < .5) ? tag(A) && 'ga' + tag(A) : tag(B) && 'gb' + tag(B), who = null; S.R.forEach(function (r) { if (r.me || r.boom || r.fin != null || r.pit && r.pit.inLane) return; var d = (r.prog - me.prog) * S.T.ds / Math.max(v, 15); if (d === A || -d === B) (who = who || {})[d > 0 ? 'a' : 'b'] = r.vo; }); C.la = A;
        var na = who && who.a !== undefined && (who.b === undefined || Math.random() < .5), ex = who && Math.random() < .6 && s.secs(na ? A : B); C.gap = ex && s.mix('E', [na ? 'ah' + who.a : 'bh' + who.b, ex], { pri: .5 }) || k && s.say('E', k, { cd: 40, pri: 0 }) ? 26 + Math.random() * 16 : 4;
      }
    }
    if ((C.fill -= dt) < 0 && straight && v > 25 && (s.quiet || 0) < s.T - 5) C.fill = s.say('E', 'fill', { cd: 60, pri: 0 }) ? 70 + Math.random() * 50 : 3;
  },
  /* 彎道與煞車點：用這台車現在的抓地力算出每一點能跑多快，再決定什麼時候該喊煞車 */
  road: function (S, dt, w, v) {
    var T = S.T, c = S.car, me = S.R[0], n = T.n, ds = T.ds, i = me.loc ? me.loc.i : T.locate(c.p[0], c.p[2], {}).i, L = T.turns(), nx = null, nd = 1e9, k, s = this, C = this.co; if (!L.length) return;
    L.forEach(function (q) { var d = (q.a - i + n) % n * ds; if (d < nd) { nd = d; nx = q; } }); var inn = L.filter(function (q) { return i >= q.a && i <= q.b; })[0], vm = 99, mu = c.s.grip * c.tyreK() * c.w.mu * (c.w.water ? .78 : c.w.mu < .5 ? .7 : .92) * (1 - .3 * c.dmg.total), P = T.profile(mu), dB = -1;
    for (k = nx.a; k <= nx.b; k++) vm = Math.min(vm, P[k % n]); for (k = 0; k * ds < nd + 20; k++) if (P[(i + k) % n] < v * .985) { dB = k * ds; break; }
    var gr = vm > 37.5 ? 1 : vm > 27.8 ? 2 : vm < 20.5 && nx.ang > 1.5 ? 4 : 3, over = v > vm * 1.06, foll = L[nx.n % L.length], fd = (foll.a - nx.b + n) % n * ds; this.turn = { n: nx.n, s: nx.s, g: gr, d: nd, db: over ? dB : -1, v: vm, now: inn, next: fd < 55 ? foll.s : 0 };
    if (v < 9 || w.t < 4 || C === 'off' || me.face !== undefined && me.face < .3) return; var id = nx.n + ':' + Math.floor((me.prog + n * .5) / n), tt = Math.min(nd, over && dB >= 0 ? dB : nd) / v;
    if (w.turn !== id && tt < 2.5 && nd > 8) { var hard = v > vm * 1.12, sd = nx.s > 0 ? 'L' : 'R', key = (hard ? 'b' + Math.max(2, gr) : 'c' + gr) + sd;
      if (w.qid !== id) { w.qid = id; w.qok = me.prog < n || Math.random() < .25; } /* 第二圈起不再每個彎都報 */ if (C === 'all' && w.qok || hard && gr >= 3 && me.prog < n) { if (s.say('E', key, { pri: 1.5, co: 1, cd: 1, wait: 1.5 })) { w.turn = id; if (fd < 55) s.say('E', foll.s > 0 ? 'thL' : 'thR', { pri: 1.5, co: 1, cd: 1, wait: 1.9 }); else if ((nx.b - nx.a) * ds > 200 && gr < 4) s.say('E', 'lng', { pri: 1.5, co: 1, cd: 45, wait: 3 }); else if (S.wx !== 'dry' && gr > 2) s.say('E', 'slip', { pri: 1.5, co: 1, cd: 40, wait: 3 }); } } }
    // 該煞車了還沒煞
    w.late = over && dB >= 0 && dB < v * .12 && nd < 130 && nd > 4 && v > vm * 1.22 && c.in.brake < .2 ? w.late + dt : 0; if (w.late > .22) { w.late = -3; s.say('E', 'brk', { pri: 2, co: 1, cd: 16, wait: .4 }); }
    if (C === 'all' && w.inn && !inn && nd > 330) s.say('E', 'str', { pri: 1, co: 1, cd: 25, wait: 1.2 }); w.inn = !!inn;
  },
  /* 公路：前方慢車、哪一側有空、對向來車 */
  lane: function (S, w, v) {
    if (!S.F || v < 20 || this.co === 'off' || w.t < 6) return; var me = S.R[0], T = S.T, near = null, ng = 1e9, on = false, gap = function (q) { var g = q.s - me.s, l = T.length; return g > l / 2 ? g - l : g < -l / 2 ? g + l : g; }, free = function (d) { return Math.abs(d) < T.hw - 1.2 && !(S.two && d > -1) && !S.F.L.some(function (q) { var g = gap(q); return q.s !== undefined && Math.abs(q.d - d) < 2.4 && g > -9 && g < v * 2.2; }); };
    S.F.L.forEach(function (q) { if (q.s === undefined) return; var g = gap(q); if (g < 4 || g > v * 3.4 || Math.abs(q.d - me.d) > 1.9) return; if (q.al < 0) { if (g < (v - q.al) * 2.6) on = true; } else if (v - q.al > 9 && g / (v - q.al) < 3.2 && g < ng) { ng = g; near = q; } });
    if (on) this.say('E', 'onc', { pri: 2, co: 1, cd: 9, wait: .6 }); else if (near) { var l = free(me.d + 3.5), r = free(me.d - 3.5); if (l || r) this.say('E', l && r ? me.d > 0 ? 'gapR' : 'gapL' : l ? 'gapL' : 'gapR', { pri: 1.5, co: 1, cd: 7, wait: .7 }); else this.say('E', 'slow', { pri: 1.5, co: 1, cd: 9, wait: .7 }); }
  },
  /* 遊戲偵測到對手重撞時呼叫 */
  crash: function (r, dv) { if (this.w && !(r.crT > this.T - 6)) { r.crT = this.T; (this.w.cr = this.w.cr || []).push({ r: r, t: this.T, v: dv }); if (dv > 5) { this.nCr = (this.nCr || 0) + 1; var o = { pri: .9, cd: 12, delay: 1.6, wait: 6, hype: .03, then: this.duo('aCr', .7) }, x = Math.random(); if (x < .3) this.say('C', 'xx' + r.vo, o); else if (x < .45) this.say('C', 'cr', o); else this.mix('C', ['n' + r.vo, 'hw', r.loc && this.TT ? 'w' + this.TT.where(r.loc.i) : null], o); } } },
  /* 哪裡出事：誰、在幾號彎、在前面還是後面、停在哪一側 */
  crashes: function (S, dt, w, v, busy) {
    var s = this, me = S.R[0], T = S.T, half = T.n / 2, rel = function (r) { var g = ((r.loc ? r.loc.i : 0) - (me.loc ? me.loc.i : 0)) % T.n; if (g > half) g -= T.n; if (g < -half) g += T.n; return g * T.ds; }, at = function (r) { var q = T.where(r.loc.i); if (T.turns().length) s.say('E', q ? 't' + q : 'atS', { pri: 2, cd: 0, wait: 6 }); };
    if (w.cr && w.cr.length && this.T - w.cr[0].t > .4) { var e = w.cr.shift(), pair = w.cr.length && Math.abs(rel(w.cr[0].r) - rel(e.r)) < 25 && w.cr.shift(), g = rel(e.r); if (e.r.loc && !(Math.abs(g) < 9 && !pair) && !(w.crT > this.T)) { w.crT = this.T + 9; if (g > 0 && g < 260) { s.say('E', 'crA', { pri: 2, cd: 8 }); at(e.r); } else if (g < 0 && g > -90) s.say('E', 'crB', { pri: 1, cd: 20 }); else { s.say('E', pair ? 'two' : 'x' + e.r.vo, { pri: 2, cd: 8, wait: 6 }); at(e.r); } } }
    var block = null, bg = 1e9; S.R.forEach(function (r) {
      if (r === me || !r.loc || r.pit && r.pit.inLane || r.fin != null) return; var g = rel(r), out = r.car.wheels.every(function (q) { return q.surf >= 2; }); r.outT = out && !r.boom ? (r.outT || 0) + dt : 0; if (r.outT > 1.1 && r.outT < 1.1 + dt * 1.5 && w.t > 12 && !(w.crT > s.T) && Math.random() < .7) { w.crT = s.T + 7; if (s.say('E', 'o' + r.vo, { pri: 1, cd: 25, wait: 4 })) at(r); }
      r.stopT = Math.abs(r.car.speed()) < 5 ? (r.stopT || 0) + dt : 0; if (w.t > 12 && r.stopT > 1 && g > 25 && g < 60 + v * 4.5 && g < bg && Math.abs(r.d) < T.hw + 3) { bg = g; block = r; } });
    if (block && !busy) { w.blk = 1; w.blkT = 0; s.say('E', Math.abs(block.d) < 1.8 ? 'hzM' : block.d > 0 ? 'hzL' : 'hzR', { pri: 2, cd: 11, wait: 1.5 }); } else if (w.blk && (w.blkT += dt) > 3) { w.blk = 0; s.say('E', 'green', { pri: 1, cd: 15 }); }
  },
  /* 自己的車壞了哪裡：每種損傷只報一次，修好後重新計算 */
  faults: function (S, w) {
    var c = S.car, D = c.dmg, m = S.R[0].model, G = m && m.gone || {}, s = this, F = w.said || (w.said = {}); if (c.damage < .02 && !c.wheels.some(function (q) { return q.flat; })) { w.said = {}; return; }
    var put = function (k, on, pri) { if (on && !F[k]) { F[k] = 1; s.say('E', k, { pri: pri || 1, cd: 3, delay: 1.2, wait: 11 }); } }; c.wheels.forEach(function (q, i) { put('f' + i, q.flat, 2); }); put('dEng', D.engine > .12, 2); put('dRad', D.cooling > .12, 2); c.wheels.forEach(function (q, i) { put('s' + i, q.bend > .28, 2); });
    put('dGear', D.gear > .2); put('dWing', G.wing); put('dHood', G.hood); put('dLamp', S.tod !== 'day' && m && m.lampOut, 2); put('hF', D.front > .3); put('hB', D.rear > .4); put('hL', D.left > .35); put('hR', D.right > .35); put('hT', D.roof > .25); if (Math.max(c.wheels[0].Tb, c.wheels[1].Tb) > 690) s.say('E', 'dBrk', { cd: 50 });
  },
  /* 你按 V：呼叫車隊，工程師依照現在的車況回報 */
  ask: function (S) {
    if (this.mode === 'off') return false; var c = S.car, me = S.R[0], s = this, w = Math.max.apply(null, c.wheels.map(function (q) { return q.wear; })), fl = c.wheels.some(function (q) { return q.flat; }), L = []; if (this.cd.ask > this.T) return false; this.cd.ask = this.T + 5; this.Q.length = 0; if (this.cur) this.cut();
    if (S.vs) { var n = 1; S.R.forEach(function (r) { if (r !== me && r.prog > me.prog) n++; }); L.push('p' + n); var lf = Math.max(1, S.laps - Math.max(0, Math.floor(me.prog / S.T.n))); L.push('l' + (lf > 3 ? 5 : lf)); } else if (S.road) L.push('road'); if (!S.road) L.push(fl ? 'flat' : w < .35 ? 'tgood' : w < .72 ? 'tmid' : 'tbad'); if (S.vs && S.life) { var ok = S.life.left <= S.life.laps + .05; L.push(c.s.ev ? ok ? 'eok' : 'elow' : ok ? 'fok' : 'flow'); } L.push(c.damage < .15 ? 'dok' : c.damage < .6 ? 'dmid' : 'dbad');
    s.say('P', 'ask', { pri: 2, cd: 0, wait: 30 }); L.forEach(function (k) { s.say('E', k, { pri: 2, cd: 0, wait: 40 }); }); s.say('P', 'copy', { pri: 2, cd: 0, wait: 45 }); return true;
  }
};
