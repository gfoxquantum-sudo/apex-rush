/* 道具大亂鬥的規則：道具、金幣、加速板、跳台、甩尾集氣、追趕機制。只有規則和數字，畫面在 items3d.js，可以單獨測試。
   車子還是同一套物理：加速是真的推力、甩尾靠輪胎側滑過彎，道具只是對車子多施一個力或力矩（car.ext）。
   設計原則：第一次玩也會贏幾場，但最後決定名次的是集氣、走線和道具時機。 */
var HARD = { bay: 1, drm: 1, sno: 1, rok: 2, neo: 2, lav: 3, sto: 3 }; /* 對手強度跟著地圖難度走 */
var ITEMS = {
  nitro: { n: 'Nitro', t: 'One big burst of speed', c: '#38c8ff', w: [1.4, 3, 1.4] },
  tri: { n: 'Triple Nitro', t: 'Three bursts, use them when you like', c: '#4f8dff', w: [0, 1.4, 3], k: 3 },
  oil: { n: 'Oil Slick', t: 'Drop it behind you', c: '#b07cff', w: [4, 2, .3] },
  drone: { n: 'Seeker Drone', t: 'Chases the car ahead', c: '#ff5a3c', w: [.6, 3, 1.6] },
  shield: { n: 'Shield', t: 'Blocks one hit', c: '#5fe39a', w: [3, 1.5, .5] },
  pulse: { n: 'Shockwave', t: 'Spins everyone near you', c: '#ffcb45', w: [1, 1.6, .6] },
  storm: { n: 'Blackout', t: 'Cuts the power of every car ahead', c: '#c9d3ff', w: [0, .1, 1.1] },
  over: { n: 'Overdrive', t: 'Unstoppable autopilot sprint', c: '#ff8a1a', w: [0, .15, 2.8] }
};
/* 甩尾集氣：撐越久，放開時的加速越長。顏色依序是藍、橘、紫 */
var DRIFT = { T: [.8, 1.8, 3], B: [.65, 1.15, 1.8], C: ['#38c8ff', '#ff9a2a', '#c86bff'], VMIN: 10 };
function Brawl(T, R, o) {
  o = o || {}; this.T = T; this.R = R; this.o = o; this.rnd = o.rnd || Math.random; this.t = 0; this.oil = []; this.drones = []; this.waves = []; this.mercy = this.heat = 0; this.L = {}; this.flash = 0; this.used = [];
  this.ez = o.calm ? 1.8 : 1; this.place(); this.hz = !o.calm && T.def.arena && typeof Hazards !== 'undefined' ? new Hazards(T, this, this.used) : null; var s = this; R.forEach(function (r) { s.join(r); });
}
Brawl.MAXC = 10; Brawl.VLIM = 79;
Brawl.prototype = {
  join: function (r) { r.K = { it: '', n: 0, roll: 0, next: '', coins: 0, got: 0, b: 0, bf: 0, bl: 0, hit: 0, hitT: 1, dir: 1, inv: 0, shield: 0, dark: 0, over: 0, dr: 0, ch: 0, lv: 0, air: 0, trick: 0, tw: 0, sl: 0, use: 0, wait: 0, turn: -1, pad: 0, pa: 0, hits: 0, big: 0 }; r.car.ext = { f: 0, l: 0, y: 0, p: 0, r: 0, k: 1, slide: false }; },
  /* 找一段夠直的路：從 i 附近（前後 span）挑曲率最小的位置 */
  calm: function (i, span, len) { var T = this.T, n = T.n, best = i, bc = 1e9, k, q, m, w = Math.max(1, Math.round(len / T.ds)); for (k = -span; k <= span; k += 2) { m = 0; for (q = 0; q <= w; q += 2) m = Math.max(m, Math.abs(T.c[(i + k + q + n * 2) % n])); m += Math.abs(k) / (span || 1) * .002; if (m < bc) { bc = m; best = (i + k + n * 2) % n; } } return { i: best, c: bc }; },
  place: function () {
    var T = this.T, n = T.n, ds = T.ds, len = n * ds, s = this, i, k, N = Math.max(3, Math.round(len / 520)), used = [], W = T.hw - 1.3, st = 0;
    this.boxes = []; this.coins = []; this.pads = []; this.ramps = [];
    var free = function (i, m) { if (T.gaps && (m >= 60 && m < 80 || m < 40 ? T.inGap(i * ds, 14) || T.inGap(i * ds + 22, 0) : T.taken(i * ds - 10, i * ds + (m > 300 ? 60 : 12)))) return false; return used.every(function (u) { var d = Math.abs(u - i); return Math.min(d, n - d) * ds > m; }); }, far = function (i) { return i * ds > 70 && (n - i) * ds > 45; };
    // 分岔路：快的那邊放道具，慢的那邊放加速板和金幣，走哪邊都有理由
    (T.forks || []).forEach(function (f) { var L = f.b - f.a, long = L > 300, at = function (u) { return Math.round((f.a + L * u) / ds) % n; }, q, j; (long ? [.36, .72] : [.5]).forEach(function (e) { j = at(e); used.push(j); [.24, .52, .8].forEach(function (u) { s.boxes.push({ i: j, s: j * ds, d: f.br * T.hw * u, off: 0 }); }); }); (long ? [.26, .5, .78] : [.36, .66]).forEach(function (u) { q = at(u); used.push(q); s.pads.push({ i: q, s: q * ds, d: -f.br * T.hw * .5, w: 1.7, L: 7 }); }); for (q = 0; q < (long ? 10 : 5); q++) { j = at(long ? .32 + q * .015 + (q > 4 ? .24 : 0) : .45 + q * .03); s.coins.push({ i: j, s: j * ds, d: -f.br * T.hw * (.5 + .12 * Math.sin(q * 1.5)), off: 0 }); } });
    // 跳台：後面至少 150 公尺是直的才放，離心也不會飛出去
    for (i = Math.round(110 / ds); i < n && !T.def.school && this.ramps.length < (len > 2400 ? 2 : 1); i += 6) { var c = this.calm(i, 0, 118).c; if (c < .0042 && far(i) && (n - i) * ds > 130 && free(i, 450)) { this.ramps.push({ i: i, s: i * ds, L: 13, H: .8, d: (this.ramps.length % 2 ? -1 : 1) * W * .5, w: Math.min(2.5, W * .5) }); used.push(i); } }
    for (k = 0; k < N; k++) { var q = this.calm(Math.round((k + .55) / N * n), Math.round(110 / ds), 24); if (!far(q.i) || !free(q.i, 75)) q = this.calm(Math.round((k + .3) / N * n), Math.round(80 / ds), 24); for (var tr = 0; tr < 7 && (!far(q.i) || !free(q.i, 60)); tr++) q = this.calm(Math.round((k + [.8, .1, .45, .68, .2, .9, .36][tr]) / N * n), Math.round(60 / ds), 24); if (!far(q.i) || !free(q.i, 60)) continue; used.push(q.i); for (i = 0; i < 4; i++) this.boxes.push({ i: q.i, s: q.i * ds, d: (i / 3 * 2 - 1) * W * .84, off: 0 }); }
    for (k = 0; k < 4; k++) { q = this.calm(Math.round((k + .85) / 4 * n) % n, Math.round(90 / ds), 50); if (!far(q.i) || !free(q.i, 60) || q.c > .009) continue; used.push(q.i); this.pads.push({ i: q.i, s: q.i * ds, d: (k % 2 ? 1 : -1) * W * .45, w: 1.7, L: 7 }); }
    var G = Math.max(4, Math.round(len / 330)); for (k = 0; k < G; k++) { i = Math.round((k + .12) / G * n) % n; var fr = T.def.arena ? 22 : 34; for (q = 0; q < 6 && (!far(i) || !free(i, fr)); q++) i = (i + Math.round(24 / ds)) % n; if (!far(i) || !free(i, fr - 4)) continue; for (q = 0; q < 5; q++) { var j = (i + Math.round(q * 5.5 / ds)) % n; this.coins.push({ i: j, s: j * ds, d: clamp(T.line[j] * .8 + (k % 3 - 1) * 1.6, -W, W), off: 0 }); } }
    if (T.def.school) { /* 前 500 公尺要練轉向和煞車，不放東西 */ var late = function (b) { return b.s > 500; }; this.boxes = []; for (k = 640; k < len - 90; k += 170) for (i = 0; i < 5; i++) this.boxes.push({ i: Math.round(k / ds), s: k, d: (i / 2 - 1) * W * .82, off: 0 }); this.pads = this.pads.filter(late); this.coins = this.coins.filter(late); }
    this.boxes.concat(this.coins).forEach(function (b) { if (T.split(b.i) > .6) b.d = (b.d < 0 ? -1 : 1) * Math.max(Math.abs(b.d), 1.8); var w = T.W(b.i, b.d); b.x = T.x[b.i] + T.lx[b.i] * w; b.z = T.z[b.i] + T.lz[b.i] * w; b.y = T.yAt(b.i, b.d) + (T.deckH ? T.deckH(b.s, b.d) : 0); }); T.ramps = this.ramps.length ? this.ramps : null; this.used = used;
  },
  dispose: function () { this.T.ramps = null; if (this.hz) this.hz.dispose(); this.R.forEach(function (r) { r.car.ext = null; r.K = null; }); },
  order: function () { return this.R.filter(function (r) { return !r.gone; }).sort(function (a, b) { return a.fin != null || b.fin != null ? (a.fin == null ? 1e9 : a.fin) - (b.fin == null ? 1e9 : b.fin) : b.prog - a.prog; }); },
  gap: function (a, b) { var g = b - a, L = this.T.length; return g > L / 2 ? g - L : g < -L / 2 ? g + L : g; },
  /* 名次越後面、離第一名越遠，拿到的道具越強；第一名拿到的多半是防守 */
  draw: function (r) {
    var O = this.order(), p = O.indexOf(r), n = Math.max(1, O.length - 1), far = O.length > 1 ? (O[0].prog - r.prog) * this.T.ds : 0, u = p <= 0 ? 0 : clamp(.55 * p / n + .45 * clamp(far / 320, 0, 1), .12, 1), W = [], sum = 0, k; for (k in ITEMS) { var w = ITEMS[k].w, x = u < .5 ? lerp(w[0], w[1], u * 2) : lerp(w[1], w[2], u * 2 - 1); if (k === 'storm' && this.t < (this.stormT || 25)) x = 0; W.push([k, x]); sum += x; }
    var z = this.rnd() * sum; for (k = 0; k < W.length; k++) if ((z -= W[k][1]) <= 0) return W[k][0]; return 'nitro';
  },
  boost: function (r, sec, f, lv) { var K = r.K; K.b = Math.max(K.b, sec); K.bf = Math.max(K.b > sec ? K.bf : 0, f); K.bl = lv || 1; this.say('boost', r, lv || 1); },
  say: function (e, r, x, y) { if (this.o.say) this.o.say(e, r, x, y); },
  /* 被打中：有護盾就擋掉；剛被打過有 2.5 秒無敵 */
  hurt: function (r, by, kind) {
    var K = r.K; if (r.net) return false; /* 朋友的車有沒有被打中，由他自己那邊決定 */ if (r.fin != null || K.over > 0 || K.inv > 0 || K.hit > 0) return false; if (K.shield > 0) { K.shield = 0; K.inv = 1; this.say('block', r, by); return false; }
    K.hit = K.hitT = kind === 'zap' ? .85 : 1.15; K.dir = this.rnd() < .5 ? -1 : 1; K.b = 0; K.dr = 0; K.ch = 0; K.lv = 0; K.h0 = null; var lost = Math.min(3, K.coins); K.coins -= lost; if (r.me) this.mercy = 9; if (by && by !== r) by.K.hits++; this.say('hit', r, by, kind); return true;
  },
  /* ── 朋友連線：每個人只算自己有沒有中招，其他人的動作用收到的事件重現 */
  netUse: function (r, k, s, d, tg, u) { var K = r.K, S = r.s, D = r.d; K.use++; r.s = s; r.d = d; if (k !== 'oil') { r.s = S; r.d = D; } this.fire(r, k, tg); r.s = S; r.d = D; this.tag(r, k, u); this.say('use', r, k); },
  tag: function (r, k, u) { var L = k === 'oil' ? this.oil : k === 'drone' ? this.drones : null, o = L && L[L.length - 1]; if (o && o.by === r) o.u = u; return o; },
  netGone: function (u) { [this.oil, this.drones].forEach(function (L) { for (var i = L.length - 1; i >= 0; i--) if (L[i].u === u) L.splice(i, 1); }); },
  netHit: function (r, by, k) { var K = r.K; if (by === r) by = null; if (k === 'block') { K.shield = 0; return this.say('block', r, by); } if (by) by.K.hits++; if (k === 'dark') { K.dark = 2.4; return this.say('dark', r, by); } K.hit = K.hitT = k === 'zap' ? .85 : 1.15; K.b = 0; this.say('hit', r, by, k); },
  ahead: function (r) { var O = this.order(), i = O.indexOf(r); return i > 0 && O[i - 1].fin == null ? O[i - 1] : null; },
  use: function (r) {
    var K = r.K, T = this.T, s = this; if (!K.it || K.roll > 0 || K.hit > 0 || K.over > 0 || r.fin != null) return false; var k = K.it; K.use++; if (--K.n <= 0) K.it = '';
    this.fire(r, k); this.say('use', r, k); return true;
  },
  fire: function (r, k, tg) {
    var s = this, T = this.T, K = r.K; if (k === 'nitro' || k === 'tri') this.boost(r, 1.6, 12.5, 3); else if (k === 'shield') K.shield = 10; else if (k === 'over') { K.over = 4.6; K.dr = 0; K.b = 0; }
    else if (k === 'oil') { this.oil.push({ s: (r.s - 4.5 + T.length) % T.length, d: r.d, t: 28, by: r, age: 0 }); if (this.oil.length > 14) this.oil.shift(); }
    else if (k === 'drone') { var q = tg === undefined ? this.ahead(r) : tg, dir = 1; if (q && r.net && this.gap(r.s, q.s) < 0) dir = -1; if (!q && tg === undefined) { var O = this.order(), i = O.indexOf(r); q = O[i + 1] || null; dir = q ? -1 : 1; } if (q && q.me && !r.me && !r.net && this.mercy > 0) { q = null; } this.drones.push({ s: r.s + dir * 5, d: r.d, v: dir * Math.max(r.v + 24, 62), dir: dir, by: r, tg: q, t: 10 }); if (q) this.say('lock', q, r); }
    else if (k === 'pulse') { this.waves.push({ by: r, t: 0 }); this.R.forEach(function (q) { if (q === r) return; if (Math.hypot(q.car.p[0] - r.car.p[0], q.car.p[2] - r.car.p[2]) < 28) s.hurt(q, r, 'zap'); }); }
    else if (k === 'storm') { this.stormT = this.t + 30; this.flash = 1; this.R.forEach(function (q) { if (q === r || q.fin != null || q.prog <= r.prog || q.K.over > 0 || q.net) return; if (q.K.shield > 0) { q.K.shield = 0; s.say('block', q, r); return; } q.K.dark = 2.4; r.K.hits++; s.say('dark', q, r); }); }
  },
  step: function (dt, hold) {
    var s = this, T = this.T, R = this.R, L = T.length, i, k; this.t += hold ? 0 : dt; this.flash = Math.max(0, this.flash - dt * 1.6); this.mercy = Math.max(0, this.mercy - dt);
    this.boxes.forEach(function (b) { if (b.off > 0) b.off -= dt; }); this.coins.forEach(function (b) { if (b.off > 0) b.off -= dt; }); if (hold) return; this.ord = this.order(); /* heat：你跑在車隊前段才會升高，落在後面就退回 0，新手不會變難 */ var pq = this.ord.length > 1 ? this.ord.indexOf(R[0]) / (this.ord.length - 1) : 1; this.heat += ((pq < 0 ? 0 : clamp((.65 - pq) / .3, 0, 1)) - this.heat) * (1 - Math.exp(-dt / 4));
    R.forEach(function (r) {
      var K = r.K, c = r.car; if (r.gone) return; ['b', 'inv', 'shield', 'dark', 'over', 'pad'].forEach(function (q) { if (K[q] > 0) K[q] = Math.max(0, K[q] - dt); }); if (K.hit > 0 && (K.hit -= dt) <= 0) { K.hit = 0; K.inv = 2.5; }
      if (r.net) { if (r.fin != null) return; /* 朋友吃掉的箱子和金幣，我這邊也要消失 */ s.boxes.forEach(function (b) { if (b.off <= 0 && Math.abs(s.gap(r.s, b.s)) < 2.6 && Math.abs(r.d - b.d) < 1.8) { b.off = 2.6; s.say('box', r, b); } }); s.coins.forEach(function (b) { if (b.off <= 0 && Math.abs(s.gap(r.s, b.s)) < 2.4 && Math.abs(r.d - b.d) < 1.7) b.off = 9; }); if (K.over > 0) R.forEach(function (q) { if (q !== r && !q.net && Math.abs(s.gap(r.s, q.s)) < 4.6 && Math.abs(q.d - r.d) < 2.2) s.hurt(q, r, 'ram'); }); return; }
      if (K.roll > 0 && (K.roll -= dt) <= 0) { K.roll = 0; K.it = K.next; K.n = ITEMS[K.it].k || 1; K.wait = 1 + s.rnd() * 3.2; s.say('got', r, K.it); }
      if (r.fin != null) return;
      // 五秒都沒有往前（卡牆、原地打轉、逆向）就請場務送回賽道
      /* 五秒內要前進電腦 30 公尺、玩家 6 公尺：兩台車卡在一起慢慢磨也算卡住 */ if (K.pb === undefined || !r.ai && c.gear < 0 /* 自己倒車不算卡住 */ || r.prog > K.pb + (r.ai ? 30 : 6) / T.ds) { K.pb = r.prog; K.pt = 0; } else if (!r.net && (r.ai || c.in.throttle > .4) && (K.pt += dt) > 5) { K.pb = r.prog; K.pt = 0; s.say('lost', r); }
      s.boxes.forEach(function (b) { if (b.off > 0 || Math.abs(s.gap(r.s, b.s)) > 2.3 || Math.abs(r.d - b.d) > (r.me ? 1.9 : 1.55)) return; b.off = 2.6; s.say('box', r, b); if (!K.it && !K.roll) { K.roll = 1.15; K.next = s.draw(r); } });
      s.coins.forEach(function (b) { if (b.off > 0 || Math.abs(s.gap(r.s, b.s)) > 2 || Math.abs(r.d - b.d) > 1.6) return; if (!r.me && r.ai && s.rnd() < .5) return; b.off = 9; K.got++; if (K.coins < Brawl.MAXC) K.coins++; s.say('coin', r, b); });
      s.pads.forEach(function (b) { var g = s.gap(b.s, r.s); if (K.pad > 0 || g < 0 || g > b.L || Math.abs(r.d - b.d) > b.w + .7) return; K.pad = 1.2; s.boost(r, .9, 11, 2); s.say('pad', r, b); });
      // 尾流：貼著前車 1.3 秒，彈射一次
      if (c.draft > .42 && r.v > 22) { K.sl += dt; if (K.sl > 1.3) { K.sl = -3; s.boost(r, .9, 9, 1); s.say('sling', r); } } else if (K.sl > 0) K.sl = Math.max(0, K.sl - dt * 2); else K.sl = Math.min(0, K.sl + dt);
      if (K.over > 0) R.forEach(function (q) { if (q !== r && Math.abs(s.gap(r.s, q.s)) < 4.6 && Math.abs(q.d - r.d) < 2.2) s.hurt(q, r, 'ram'); });
      if (r.ai) s.brain(r, dt);
    });
    for (i = this.oil.length - 1; i >= 0; i--) { var o = this.oil[i]; o.t -= dt; o.age += dt; if (o.t <= 0) { this.oil.splice(i, 1); continue; } for (k = 0; k < R.length; k++) { var r = R[k]; if (r.gone || r.fin != null || r === o.by && o.age < 1.2 || Math.abs(this.gap(o.s, r.s)) > 2.4 || Math.abs(r.d - o.d) > 1.65 || r.K.air > .1 || r.net && o.u) continue; this.oil.splice(i, 1); if (o.u) this.say('gone', r, o); this.hurt(r, o.by, 'oil'); break; } }
    for (i = this.drones.length - 1; i >= 0; i--) { var m = this.drones[i], q = m.tg; m.t -= dt; m.s = (m.s + m.v * dt + L) % L; var j = Math.floor(m.s / T.ds) % T.n, g = q ? this.gap(m.s, q.s) * m.dir : 1e9, want = q && g < 70 ? q.d : T.line[j]; if (T.split(j) > .6) want = (m.d < 0 ? -1 : 1) * Math.max(1.4, want * (m.d < 0 ? -1 : 1)); m.d += clamp(want - m.d, -9 * dt, 9 * dt); if (q && g < 60 && g > 0) m.v = m.dir * Math.max(Math.abs(m.v), Math.max(q.v, 0) * (m.dir > 0 ? 1 : 0) + 14); var dead = m.t <= 0 || q && (q.fin != null || q.gone);
      for (k = this.oil.length - 1; k >= 0 && !dead; k--) if (this.oil[k].by !== m.by && Math.abs(this.gap(m.s, this.oil[k].s)) < 2.4 && Math.abs(this.oil[k].d - m.d) < 1.6) { this.oil.splice(k, 1); dead = true; this.say('pop', m.by, m); }
      if (!dead) for (k = 0; k < R.length; k++) { r = R[k]; if (r === m.by || r.gone || r.fin != null || Math.abs(this.gap(m.s, r.s)) > 2.8 || Math.abs(r.d - m.d) > 1.7) continue; dead = true; if (m.u && !r.net) this.say('gone', r, m); this.hurt(r, m.by, 'drone'); this.say('pop', m.by, m); break; } if (dead) this.drones.splice(i, 1); }
    for (i = this.waves.length - 1; i >= 0; i--) if ((this.waves[i].t += dt) > .9) this.waves.splice(i, 1); if (this.hz) this.hz.step(this.o.clock ? clamp(this.o.clock() - this.hz.t, 0, 1) : dt); /* 連線時機關照比賽時鐘走，大家看到的位置才一樣 */
  },
  /* 衝著你來的無人機還有幾公尺 */
  threat: function (r) { var s = this, d = 1e9; this.drones.forEach(function (m) { if (m.tg === r) d = Math.min(d, Math.abs(s.gap(m.s, r.s))); }); return d; },
  /* 電腦什麼時候用道具；出彎時偶爾也會放一次小加速 */
  brain: function (r, dt) {
    var K = r.K, T = this.T, s = this, me = this.R[0], i = r.loc ? r.loc.i : 0, lvl = this.o.level || 0, c0 = Math.abs(T.c[(i + 4) % T.n]), c1 = Math.abs(T.c[(i + Math.round(35 / T.ds)) % T.n]), straight = c0 < .006 && c1 < .008;
    if (c0 > .011) K.cor = (K.cor || 0) + dt; else if (K.cor > 0) { if (K.cor > .7 && straight && r.v > 14 && this.rnd() < .22 + lvl * .16) this.boost(r, K.cor > 1.8 ? 1.05 : .6, 7, K.cor > 1.8 ? 2 : 1); if (straight) K.cor = 0; }
    if (!K.it || K.roll > 0 || K.hit > 0) return; if ((K.wait -= dt) > 0) return; var a = this.ahead(r), go = false, near = function (m, side) { return s.R.some(function (q) { if (q === r || q.gone) return false; var g = s.gap(r.s, q.s) * side; return g > 0 && g < m; }); };
    if (K.it === 'nitro' || K.it === 'tri') go = straight && r.v > 12; else if (K.it === 'oil') go = near(32, -1) || K.wait < -9; else if (K.it === 'drone') go = !!a && this.gap(r.s, a.s) < 190 && !(a === me && this.mercy > 0) || K.wait < -12; else if (K.it === 'shield') go = this.threat(r) < 60 || K.wait < -5; else if (K.it === 'pulse') go = near(20, 1) || near(20, -1) && K.wait < -4; else go = true;
    if (K.it === 'pulse' && go && this.mercy > 0 && Math.hypot(me.car.p[0] - r.car.p[0], me.car.p[2] - r.car.p[2]) < 28) go = false; if (go) { this.use(r); K.wait = 1.2 + this.rnd() * 2; }
  },
  /* 追趕：電腦離你太遠就等你、落後就加把勁，比賽才會一路咬到最後。你落後很多時也有一點點順風 */
  band: function (r) {
    var me = this.R[0], a = r.ai; if (!a) return; if (a.b0 === undefined) a.b0 = a.base; var ph = this.o.laps ? clamp(me.prog / (this.o.laps * this.T.n), 0, 1) : .5, g = (r.prog - me.prog) * this.T.ds, hd = HARD[this.T.id] || 0, k = g > 0 ? (-.13 * clamp((g - 14) / 170, 0, 1) - .1 * clamp((g - 180) / 260, 0, 1)) * (1 - .12 * hd) : (.17 + .035 * hd) * clamp((-g - 20 + hd * 5) / (180 - hd * 25), 0, 1); /* 越貴的地圖對手越強 */ var O = this.ord || [], lead = O[0] === r && O[1] ? (r.prog - O[1].prog) * this.T.ds : 0; if (lead > 40) k -= .1 * clamp((lead - 40) / 120, 0, 1); /* 玩家領先時，第二、三名咬上來施壓 */ if (O[0] === me && g < -40 && (O[1] === r || O[2] === r)) k += .05 * clamp((-g - 40) / 60, 0, 1); /* 車隊拉太長：離領先者越遠越用力追 */ var far = O[0] ? (O[0].prog - r.prog) * this.T.ds : 0; if (far > 260) k += .06 * clamp((far - 260) / 300, 0, 1); if (O.length > 2 && O[O.length - 1] === r && O[O.length - 2].prog - r.prog > 30) k += .04; a.base = a.b0 * (1 + k * (1.1 - .35 * ph)) * (a.ek = 1 + (r.car.w.mu < .5 ? .18 : .24) * this.heat * (1 - clamp((g - 20) / 150, 0, 1))); /* 玩家有防打轉輔助，過彎很少失手：你跑在前段時電腦要跟著變強，比賽才咬得住；已經領先你一大段的車不加。雪地補少一點，因為速度低、車隊本來就擠 */ a.pull = g < -30 ? clamp((-g - 30) / 80, 0, 1) * 3.6 + clamp((-g - 140) / 200, 0, 1) * 4 : g > 90 ? -clamp((g - 90) / 160, 0, 1) * 1.6 : 0; if (far > 260 && g < 60) a.pull = Math.max(a.pull, 4.5 * clamp((far - 260) / 240, 0, 1)); if (a.pull > 0) a.pull *= 1 + .16 * hd;
  },
  /* 每個畫面一次：把狀態換成對車子的推力和力矩。I = 玩家的操作 { steer, drift, gas, brake }，電腦不用給 */
  drive: function (r, dt, I) {
    var K = r.K, c = r.car, X = c.ext, T = this.T, v = c.speed(), vb = c.toBody(c.v), up = c.R[4], gnd = 0, i, w = c.o[1]; for (i = 0; i < 4; i++) if (c.wheels[i].Fz > 60) gnd++;
    X.f = X.l = X.y = X.p = X.r = 0; X.k = 1; X.slide = false; X.soft = !!I; var beta = v > 4 ? Math.atan2(vb[0], Math.max(vb[2], 1)) : 0, pa = Math.atan2(c.v[0], c.v[2]), wp = 0; if (K.pv !== undefined && v > 6) { wp = pa - K.pv; wp -= Math.round(wp / 6.2832) * 6.2832; wp = clamp(wp / Math.max(dt, .004), -3, 3); } K.pv = pa; K.wp = (K.wp || 0) + (wp - (K.wp || 0)) * Math.min(1, dt * 14);
    var top = Brawl.VLIM + K.coins * .35, cap = clamp((top - v) / 7, 0, 1);
    // 防翻：高車身的貨卡和休旅車甩尾時不會側翻；真的翻了一秒多就請場務扶正
    if (up < .9985 && gnd) { X.r = clamp(-c.R[3] * 60 - c.o[2] * 8, -40, 40); X.p = clamp(c.R[5] * 6, -4, 4); } K.flip = up < .35 ? (K.flip || 0) + dt : 0; if (K.flip > 1.1) { K.flip = 0; this.say('flip', r); }
    // 空中：慢慢擺正再落地；按甩尾鍵做一次特技，落地就加速
    if (gnd === 0) { K.air += dt; if (K.air > .1) { /* 把車身上方轉回世界上方 */ X.p = clamp(c.R[5] * 26 - c.o[0] * 7, -20, 20); X.r = clamp(-c.R[3] * 26 - c.o[2] * 7, -20, 20); X.y = clamp((beta * .6 - w) * 5, -10, 10); if (I && I.tap && !K.trick && K.air < 1.2 && K.air > .14) { K.trick = 1; this.say('trick', r); } } }
    else { if (K.air > .3) { if (K.trick) this.boost(r, 1.15, 11, 2); this.say('land', r, K.air); } if (gnd > 1) { K.air = 0; K.trick = 0; } }
    if (K.hit > 0) { // 打轉一圈，結束時車頭剛好朝向前進方向
      var j = r.loc ? r.loc.i : 0, hd = Math.atan2(c.toWorld([0, 0, 1])[0], c.toWorld([0, 0, 1])[2]), u = 1 - K.hit / K.hitT, e = 1 - Math.pow(1 - u, 2.2); if (K.h0 === null || K.h0 === undefined) { K.h0 = hd; var q = T.hd[j] - hd; K.dh = q - Math.round(q / 6.2832) * 6.2832; } var er = K.h0 + K.dh * e + K.dir * 6.2832 * e - hd; er -= Math.round(er / 6.2832) * 6.2832; X.y = gnd ? clamp(er * 70 - (w - K.dir * 6.2832 * 2.2 * Math.pow(1 - u, 1.2) / K.hitT) * 13, -55, 55) : 0; X.k = .55; X.slide = true; X.f = v > 11 ? -9 : 0; c.in.throttle = 0; c.in.brake = v > 11 ? .5 : 0; c.in.hand = 0; c.in.steer = 0; K.dr = 0; return;
    }
    if (K.over > 0) { T.drive(c, { off: 0, pace: 1.4, brk: 1 }); X.k = 1.9; X.slide = false; X.f = v < 74 && c.in.brake < .05 ? 13 : 0; X.y = 0; if (K.over < .5) X.k = 1 + K.over * 1.8; return; }
    if (K.dark > 0) { c.in.throttle = 0; X.f -= v > 16 ? 5 : 0; }
    if (I && K.dark <= 0) { // 玩家的甩尾
      var st = I.steer; if (!K.dr) { if (I.drift && Math.abs(st) > .22 && v > DRIFT.VMIN && gnd > 2) { K.dr = st > 0 ? 1 : -1; K.ch = 0; K.lv = 0; this.say('slide', r); } }
      if (K.dr) {
        var bad = v < DRIFT.VMIN - 3 || Math.abs(beta) > 1.25 || (gnd > 2 && c.wheels.filter(function (x) { return x.surf >= 2; }).length > 2); if (bad) { K.dr = 0; if (K.lv) this.say('drop', r); K.lv = 0; K.ch = 0; }
        else if (!I.drift) { var lv = K.lv; K.dr = 0; K.ch = 0; K.lv = 0; if (lv) { if (lv === 3) K.big++; this.boost(r, DRIFT.B[lv - 1], 8.5 + lv * 1.2, lv); this.say('mini', r, lv); } }
        else {
          var into = clamp(st * K.dr, -1, 1), A = into > 0 ? lerp(.24, .44, into) : lerp(.24, .035, -into) - (I.help ? (K.keep || 0) * .1 : 0), tb = -K.dr * A; X.slide = true; X.k = 1.28; X.y = clamp(((K.wp + (beta - tb) * 5.2) - w) * 13, -30, 30); X.f = 11.5 * Math.sin(Math.min(Math.abs(beta), .6)) * I.gas * cap; c.in.steer = clamp(beta * .55 / c.s.maxSteer, -1, 1); c.in.hand = 0; if (I.help && K.keep) X.l -= K.dr * K.keep * 15;
          if (gnd > 1 && Math.abs(beta) > .05) K.ch += dt * this.ez * (.72 + .62 * Math.max(0, into) + Math.min(Math.abs(beta), .4) * .5); var L = K.ch > DRIFT.T[2] ? 3 : K.ch > DRIFT.T[1] ? 2 : K.ch > DRIFT.T[0] ? 1 : 0; if (L > K.lv) { K.lv = L; this.say('lv', r, L); }
        }
      }
    }
    if (K.b > 0 && !(I && I.brake > .5)) { X.f += K.bf * cap * Math.min(1, K.b * 4); X.k = Math.max(X.k, 1.1); } if (gnd && K.fear > 0) { X.f += K.fear * 7 * cap * (I ? I.gas : 1); X.k = Math.max(X.k, 1 + .12 * K.fear); } /* 黑洞貼在背後時腎上腺素上來：跑得更快 */ if (gnd) { /* 起步推一把：低速時不靠輪胎硬抓，按住油門就有明顯的加速感 */ if (v < 20 && vb[2] > -1 && K.dark <= 0 && c.in.brake < .2) X.f += 5.5 * (I ? I.gas : c.in.throttle) * clamp((20 - v) / 9, 0, 1) * (c.gear > 0 || c.nextGear > 0 ? 1 : 0); X.f += K.coins * .045 * (I ? I.gas : 1) * cap; if (r.ai && r.ai.pull && c.in.brake < .05) { /* 追趕的推力只在前面的彎道還過得去時才給，才不會追到衝出去 */ var pl = r.ai.pull, o = r.loc; if (pl > 0 && o) { var pr = T.profile(c.s.grip * c.w.mu * (c.w.water ? .8 : 1), r.ai.br), tv = 1e9; for (i = 0; i < 4; i++) tv = Math.min(tv, pr[(o.i + Math.round(Math.max(v, 0) * (.15 + i * .3) / T.ds)) % T.n]); pl *= clamp((tv * .97 - v) / 6, 0, 1) * (Math.abs(r.d || 0) < T.hw + 1 ? 1 : 0); X.k = Math.max(X.k, 1.08); } X.f += pl * cap; } if (I && r.back120) X.f += 1.6 * I.gas * cap; }
    if (r.ai && r.ai.ek) X.k *= c.w.mu < .5 ? r.ai.ek : r.ai.ek * r.ai.ek; /* 和 band() 的補償是一對：敢跑多快，就給多少抓地 */
    if (K.ice) { X.k *= .42; if (I) X.y += clamp((I.steer || 0) * 2.2, -2.2, 2.2); } if (K.flat > 0) X.f -= v > 24 ? 4 : 0; /* 冰面很滑、被壓扁跑不快 */
    if (!isFinite(X.f + X.l + X.y + X.p + X.r + X.k)) { X.f = X.l = X.y = X.p = X.r = 0; X.k = 1; } if (!isFinite(K.wp)) K.wp = 0; // 防護：任何一項算壞就這一格不推
  },
  /* 新手輔助：太快就幫忙帶煞車、快衝出路面就輕輕推回來。st 是玩家的方向，回傳 [方向, 油門上限, 煞車] */
  help: function (r, st, dt) {
    var c = r.car, T = this.T, o = r.loc, v = Math.max(c.speed(), 0); if (!o || v < 8) return [st, 1, 0]; var mu = c.s.grip * c.w.mu * (c.w.water ? .8 : 1), pr = T.profile(mu, T.split(o.i) > .6 ? o.d > 0 ? 1 : -1 : 0), n = T.n, i = o.i, tv = 1e9, k; for (k = 0; k <= 3; k++) tv = Math.min(tv, pr[(i + Math.round(Math.max(v, 0) * (.1 + k * .1) / T.ds)) % n]); tv *= r.K && r.K.dr ? 1.24 : 1.1; var ov = v - tv, g = clamp(1 - ov / 3, 0, 1), b = clamp((ov - 1.5) / 7, 0, .85);
    var dr = r.K && r.K.dr, sd = o.d + r.la * .55, e = T.side && T.side.length && T.sideAt(o.i, o.d) ? 0 : Math.abs(sd) - (T.hw - 1.6), push = e > 0 ? -Math.sign(sd) * clamp(e * .22, 0, .6) : 0; if (dr) { /* 甩尾：照離內側路邊的距離，限制往內切的速度 */ var li = r.la * dr, rm = Math.max(0, T.hw - 1.4 - o.d * dr - Math.max(0, li) * .4), lm = Math.min(v * .27, Math.sqrt(2 * (5 + Math.max(0, -T.c[i] * dr) * v * v) * rm)); r.K.keep = clamp((li - lm + 2) * .4, 0, 1); push = -dr * r.K.keep * 2; } else if (r.K) r.K.keep = 0; if (T.FZ && T.FZ[i]) { /* 岔路口：快撞上島的尖端就幫忙帶到比較近的那一邊 */ var fo = T.forks[T.FZ[i] - 1], nx = fo.n0 - r.s; if (nx < v * 1.1 && r.s < fo.n1) { var g0 = 2 - Math.abs(sd); if (g0 > 0) push = (o.d > 0 ? 1 : -1) * clamp(g0 * .3, 0, .6); } } /* 車頭斜著走：放開方向就慢慢順回道路方向；還按著時，太斜了就收一點，輕點一下不會衝出路面 */
    var sl = clamp((r.la || 0) / Math.max(v, 8), -1, 1), al = 0; if (!(r.K && (r.K.dr || r.K.ice || r.K.hit > 0)) && Math.abs(o.d) < T.wallD) { if (Math.abs(st) < .12) al = -clamp(sl * 1.8, -.3, .3); else if (sl * st > 0) st *= 1 - clamp((Math.abs(sl) - .24) / .3, 0, .75); }
    return [clamp(st + push + al, -1, 1), g, b, dr ? 1 : .5];
  }
};
if (typeof module !== 'undefined') module.exports = { ITEMS: ITEMS, Brawl: Brawl };
