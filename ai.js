/* 電腦車手。每位車手有自己的性格參數，決定何時跟車、從哪一側超、會不會擋人、多早煞車、多常失誤，
   還有情緒：被撞、被超會生氣或緊張，並且記得是誰幹的。
   只輸出「想走哪條線、開多快」，實際動作仍由輪胎與車身物理決定，所以判斷錯誤就真的會打滑或撞車。
   agg 進攻 def 防守 late 晚煞 gap 跟車距離 err 失誤率 side 偏好內/外線 react 起跑反應 pace 基本速度
   cor 彎中速度 apex 走線幅度 room 並排時留的空間 tmp 被惹怒的程度 nerve 緊張時失誤倍增 phase 賽程前/中/後段速度 */
var DRIVERS = [
  { n: 'B. Chen', t: 'Attacker', d: 'Dives into every gap', agg: 1, def: .35, late: 1.06, gap: .9, err: .05, side: 0, react: .16, flash: 1, range: 1.35, tmp: .8, room: .92, phase: [.006, .004, 0] },
  { n: 'T. Lin', t: 'Ice cold', d: 'No mistakes, waits for yours', agg: .3, def: .3, late: .97, gap: 2.6, err: .004, side: 0, react: .24, pace: 1.014, tmp: 0, room: 1.12, hunt: 1, easy: 1 },
  { n: 'R. Sato', t: 'Late braker', d: 'Dives inside under braking', agg: .75, def: .4, late: 1.13, gap: 1.5, err: .05, side: 1, react: .2, dive: 1, cor: .985, tmp: .4 },
  { n: 'M. Rossi-Bell', t: 'The wall', d: 'Blocks, then blocks again', agg: .45, def: 1, late: 1, gap: 2.4, err: .015, side: 0, react: .22, block2: 1, apex: .84, pace: .996, tmp: .5 },
  { n: 'C. Wu', t: 'Trickster', d: 'Weaves and fakes you out', agg: .9, def: .5, late: 1.03, gap: 1.2, err: .055, side: 0, react: .13, feint: 1, flash: 1, weave: 1, tmp: .2 },
  { n: 'A. Lindqvist', t: 'Slipstreamer', d: 'Hides behind you, then slingshots', agg: .6, def: .25, late: 1, gap: .6, err: .015, side: 0, react: .21, tow: 1, tmp: .1 },
  { n: 'M. Takahashi', t: 'Outside line', d: 'Sweeps around the outside', agg: .75, def: .2, late: .99, gap: 1.8, err: .025, side: -1, react: .19, cor: 1.018, room: 1.08, tmp: .2 },
  { n: 'K. Okafor', t: 'Rocket start', d: 'Flies early, fades later', agg: .85, def: .45, late: 1.02, gap: 1.4, err: .03, side: 0, react: .08, flash: 1, phase: [.03, 0, -.016], tmp: .5 },
  { n: 'A. Hsu', t: 'Tyre saver', d: 'Slow start, strong finish', agg: .4, def: .3, late: .96, gap: 2.8, err: .008, side: 0, react: .22, cor: .992, phase: [-.018, .002, .03], tmp: .05, room: 1.1, easy: 1 },
  { n: 'D. Moreau', t: 'Veteran', d: 'Studies you, then strikes', agg: .5, def: .65, late: 1.03, gap: 1.6, err: .008, side: 1, react: .2, study: 1, tmp: .1 },
  { n: 'J. Park', t: 'Hard man', d: 'Never lifts, leans on you', agg: .95, def: .85, late: 1.05, gap: .8, err: .035, side: 0, react: .17, room: .84, tmp: 1 },
  { n: 'P. Tsai', t: 'Rookie', d: 'Fast one lap, wild the next', agg: .7, def: .25, late: 1.07, gap: 1.6, err: .06, side: -1, react: .15, pace: 1.004, form: .022, nerve: 1, tmp: .3 }
];
var AI = {
  init: function (r, i, pace) { var p = r.per; r.ai = { off: 0, tgt: 0, pace: pace * (p.pace || 1), base: pace * (p.pace || 1), cap: 0, brk: 1, st: 'line', t: Math.random() * .1, corner: -1, wide: 0, used: 0, feint: 0, rev: 0, revD: 0, dodge: 0, passT: 0, foe: null, react: p.react * (.8 + Math.random() * .5), go: 0, flash: 0, mad: 0, rel: new Map(), mem: {}, cv: 0, wa: 0, hs: 0, th: 0, bk: 0, lift: 0, hz: 0, wt: 0, sw: 0, ab: 0, ph: Math.random() * 9, form: 0, lap: -9, clock: Math.random() * 9 }; },
  len: 0, // 整場比賽的長度（索引數），用來判斷現在是前段還是後段
  PRO: { push: .04, late: 1.035, err: .22, lift: .4, try: 5, rest: 5 }, /* 職業級對決時：節奏多拉幾成、煞車點晚多少；err、lift、try、rest 只給王牌職業車手（a.ace 而且 a.pro 滿格）：失誤機率打幾折、被碰到時鬆油的時間剩幾成、出手幾秒還沒並排就收手、收手後至少等幾秒 */
  /* 被撞、被超：依個性生氣或緊張，並記住對象 */
  upset: function (r, foe, k) { var a = r.ai; if (!a) return; a.mad = clamp(a.mad + k, 0, 1); if (k > .1 && (r.per.tmp || 0) < .9) a.lift = (.25 + Math.random() * .3) * (a.ace && a.pro >= 1 ? this.PRO.lift : 1); if (k > .1) { a.foe = foe; a.foeT = 25; } },
  /* 拉回賽道的位置：從原地開始往後找，挑一個 7 公尺內沒有別台車的地方，才不會放下去就卡在一起 */
  clear: function (R, T, r, i) {
    for (var b = 0; b < 12; b++) { var k = (i - Math.round(b * 5 / T.ds) + T.n * 2) % T.n, L = [T.line[k], -T.hw * .5, T.hw * .5, 0].map(function (d) { return T.safe(k, d); }); for (var j = 0; j < 4; j++) { var x = T.x[k] + T.lx[k] * T.W(k, L[j]), z = T.z[k] + T.lz[k] * T.W(k, L[j]); if (!R.some(function (q) { return q !== r && !q.gone && Math.hypot(q.car.p[0] - x, q.car.p[2] - z) < (Math.abs(q.car.speed()) > 6 ? 7 : 5.5); })) return { i: k, d: L[j] }; } }
    return { i: i, d: T.safe(i, T.line[i]) };
  },
  sense: function (R, T) { this.T0 = T; // 每個畫面一次：所有車在賽道座標中的位置
    R.forEach(function (r) { var c = r.car, L = r.loc || (r.loc = {}); T.locate(c.p[0], c.p[2], L); r.s = (L.i + L.t) * T.ds; r.d = L.d; r.v = c.speed(); var h = T.hd[L.i], f = c.toWorld([0, 0, 1]); r.al = c.v[0] * Math.sin(h) + c.v[2] * Math.cos(h); r.la = c.v[0] * L.lx + c.v[2] * L.lz - (L.isl > -90 ? L.sl * r.al : 0); r.face = f[0] * Math.sin(h) + f[2] * Math.cos(h); });
  },
  /* 正在路邊停車或修胎的車：回傳距離、在哪一側、通過時的界線 */
  work: function (R, me) { for (var i = 0; i < R.length; i++) { var q = R[i], f = q.fix; if (f && q !== me && (f.st === 'stop' || q.v < 14)) return { r: q, s: f.side, d: (f.st === 'stop' ? q.d : f.d) - f.side * 5.9, g: this.gap(me, q, this.T0) }; } return null; },
  gap: function (a, b, T) { var g = b.s - a.s, L = T.length; if (g > L / 2) g -= L; if (g < -L / 2) g += L; return g; },
  say: null, news: [], now: 0, lvl: 1,
  /* 這台是不是真人在開的那台（第一台、沒有交給電腦） */
  isMe: function (q, R) { return q === R[0] && !q.ai; },
  /* 給播報員的即時消息：誰、做了什麼、對誰 */
  tell: function (r, k, q) { if (q && q.traf) return; this.news.push({ r: r, k: k, q: q || null, t: this.now }); if (this.news.length > 12) this.news.shift(); },
  think: function (r, R, T, dt, hold, props) {
    var a = r.ai, p = r.per, c = r.car, v = Math.max(r.v, 0), n = T.n, i0 = r.loc.i, lim = T.hw - 1.15, self = this, fz = T.FZ ? T.FZ[i0] : 0, fk = 0, fm = 1.7;
    if (fz) { var fo = T.forks[fz - 1], fs = r.s < fo.n0 ? fo.n0 - r.s : r.s < fo.n1 ? 0 : -1; if (a.fz !== fz) { a.fz = fz; a.br = Math.random() < .64 ? fo.br : -fo.br; } if (fs > 0) fm = 3.2; if (fs === 0) a.br = r.d > 0 ? 1 : -1; if (fs >= 0 && fs < 34 + v * 1.8) fk = a.br; } else a.fz = a.br = 0; /* 分岔：提早選一邊，過了島的尖端就不再換 */ a.cap = 0; a.clock += dt;
    if (hold) { a.go = 0; c.in.throttle = 0; c.in.brake = 1; return; } a.go += dt; if (a.go < a.react) { a.hold = true; return; } a.hold = false;
    /* 職業級（a.pro，由比賽設定；紀錄榜的單飛圈沒有）：玩家就在前後時進入對決——不讓路、提早卡住內線、直線上擋一次、晚一點煞車、節奏再拉高，而且很少失誤。
       yg 玩家在前面幾公尺（負的是在後面）；press 玩家從後面逼近的程度；duel 0～1 */
    var PRO = a.pro && !T.def.hwy ? a.pro : 0, you = PRO && R[0] !== r && self.isMe(R[0], R) && !(R[0].pit && R[0].pit.inLane) && R[0].fin == null ? R[0] : null, yg = you ? self.gap(r, you, T) : 999, press = you && yg < 0 ? clamp((34 + yg) / 20, 0, 1) : 0, duel = you ? Math.max(press, yg > 0 ? clamp((60 - yg) / 20, 0, 1) : 0) * Math.min(1, PRO) : 0; /* a.pro 是力道：職業 1，高手 .6（一樣會守、會反擊，節奏拉得沒那麼高） */

    // ── 前方彎道
    var k0 = Math.round(v * .5 / T.ds), nc = 0, nd = 0; for (var k = k0; k < k0 + 130; k += 3) { var cc = T.c[(i0 + k) % n]; if (Math.abs(cc) > .011) { nc = cc > 0 ? 1 : -1; nd = k * T.ds; break; } } // nc>0 左彎，內側 d>0
    var inTurn = Math.abs(T.c[(i0 + 4) % n]) > .009, cid = nc ? Math.round((i0 + nd / T.ds) / 12) : -1;
    // 失誤：接近彎道時擲一次骰子，失誤就煞太晚、往外飄
    if (nc && nd < 70 && cid !== a.corner && v > 22) { a.corner = cid; a.used = 0; var pressed = R.some(function (q) { var g = self.gap(q, r, T); return q !== r && g > 0 && g < 14; }); a.miss = Math.random() < p.err * (pressed ? 1.8 : 1) * (a.ace && PRO >= 1 ? AI.PRO.err : self.lvl > 2 ? .45 : PRO ? .7 : 1) * (a.hunt > 0 || duel > .5 ? .35 : 1) * (1 + a.mad * ((p.tmp || 0) * .8 + (p.nerve || 0) * 2.5)) ? 1.7 : 0;
      // 人不會每次都開得一模一樣：煞車點、切彎的位置每次都差一點；上一圈在這裡失誤過，這圈就會小心
      var tn = T.turns ? T.where((i0 + Math.round(nd / T.ds)) % n) : 0, ga0 = function () { return Math.random() + Math.random() + Math.random() - 1.5; }, me0 = a.mem[tn] || 0; a.tn = tn; a.cv = ga0() * (.006 + p.err * .32) * (1 + a.mad) - me0; a.wa = ga0() * (.18 + p.err * 7); a.mem[tn] = a.miss ? .035 : me0 * .55; if (a.miss) self.tell(r, 'miss'); a.swOk = Math.random() < .25 + p.agg * .5; }
    if (a.miss > 0) a.miss -= dt; a.mad = Math.max(0, a.mad - dt / 28); if (a.foeT > 0 && (a.foeT -= dt) <= 0) a.foe = null;
    var hot = a.mad * (p.tmp || 0), agg = p.agg + hot * .45, gapK = p.gap * (1 - .4 * hot), roomK = (p.room || 1) * (1 - .1 * hot), lapN = Math.floor(r.prog / n) || 0, ph = this.len ? clamp(r.prog / this.len, 0, 1) : .5;
    if (lapN !== a.lap) { a.lap = lapN; a.form = p.form ? (Math.random() * 2 - 1) * p.form : 0; }

    /* 被玩家超過之後會鎖定玩家：更敢出手、少失誤、出彎更早補油；搶回來以後會守一陣子 */
    var hunt = a.hunt > 0 ? (a.hunt -= dt, self.lvl > 2 ? 1 : .6) : 0; if (a.keep > 0) a.keep -= dt; if (PRO && yg > 0) hunt = Math.max(hunt, duel); agg += hunt * .45; gapK *= 1 - hunt * .45;
    // ── 掃描周圍車輛
    var ahead = null, ga = 1e9, behind = null, gb = 1e9, near = [], hazard = null;
    R.forEach(function (q) {
      if (q === r || (q.pit && q.pit.inLane)) return; var g = self.gap(r, q, T), dv = r.al - q.al; if (g > (q.traf ? Math.max(90, v * 2.6) : 90) || g < -40) return;
      var bad = g > 2 && g < 20 + (q.al < -2 ? v - q.al : v) * 1.7 && (q.al < v * .45 && v > 9 || q.face < .55 || q.park > 2); // 前車打轉、停住或逆向；park 是安全車規則記的「停在場上超過兩秒」，沒有安全車的玩法不會有
      if (bad && !q.traf) { q.seen = q.seen || new Map(); var se = (q.seen.get(r) || 0) + dt; q.seen.set(r, se); if (se < p.react * 1.2) bad = false; } else if (q.seen) q.seen.delete(r); near.push({ q: q, g: g, dv: dv, bad: bad }); if (!q.traf && Math.abs(g) < 16) { var was = a.rel.get(q), now = g > 1.5 ? 1 : g < -1.5 ? -1 : was; if (was === -1 && now === 1 && !a.rev) { self.upset(r, q, .35); a.lostT = 3; if (q === R[0] && self.lvl > 1 && !q.ai) { a.hunt = self.lvl > 2 ? 45 : 26; a.keep = 0; if (self.say && self.lvl > 2 && !(a.hT > a.clock)) { a.hT = a.clock + 20; self.say(r, 'intent', 'wants that place back'); } } } else if (was === 1 && now === -1 && a.hunt > 0 && q === R[0]) { a.hunt = 0; a.keep = 14; } a.rel.set(q, now); } else if (!q.traf) a.rel.delete(q); if (bad && (!hazard || g < hazard.g)) hazard = { g: g, d: q.d, q: q };
      if (g > 0 && g < ga) { ga = g; ahead = q; } if (g < 0 && -g < gb) { gb = -g; behind = q; }
    });
    var stones = []; for (k = 0; k < props.length; k++) { var o = props[k]; if (!o.s0) { o.s0 = T.locate(o.home[0], o.home[2], {}); } if (Math.abs(o.p[0] - c.p[0]) > 60 || Math.abs(o.p[2] - c.p[2]) > 60) continue; if (Math.abs(o.p[0] - o.home[0]) + Math.abs(o.p[2] - o.home[2]) < 1) continue; var ol = T.locate(o.p[0], o.p[2], {}), og = self.gap(r, { s: ol.i * T.ds }, T); if (og > 1 && og < 15 + v * 1.3 && Math.abs(ol.d) < T.hw) stones.push({ g: og, d: ol.d, m: o.m }); } if (T.haz) T.haz.stones(r, v, stones); /* 競技場的機關也要閃 */

    // ── 決定意圖
    var look = (i0 + Math.round((6 + Math.max(v, 0) * .55) / T.ds)) % n, line = T.def.hwy ? T.line[look] * (p.apex || 1) : clamp(T.lineAt(look, a.br) * (p.apex || 1) + (inTurn || nc && nd < 60 ? a.wa : Math.sin(a.clock * .41 + a.ph) * .24 + Math.sin(a.clock * .97 + a.ph * 2) * .1), -lim, lim), prefer = line, st = 'line', bias = 0, defend = 0;
    var close = ahead && ga < (9 + v * .55) * (p.range || 1), faster = ahead ? r.al - ahead.al : 0, straight = !inTurn && (!nc || nd > 45 + v * .6);
    a.passT = close ? a.passT + dt : 0;
    if (close && ahead) {
      var brakeZone = nc && nd < 120, urge = agg * .7 + Math.min(a.passT * .12, .5) + clamp(faster * .1, -.3, .5) + (ahead === a.foe ? .15 + hot * .3 : 0) + (ahead === R[0] ? hunt * .45 : 0);
      if (p.dive) urge += brakeZone ? .4 : -.25; if (p.study) urge += a.passT > 6 ? .5 : -.12; if (p.hunt && ahead.ai && ahead.ai.miss > 0) urge += 1; // 晚煞型只在煞車區出手；老手先觀察再出手；冷靜型等你失誤
      var want = urge > .72 || faster > 5 || ahead.car.damage > .4, room = ahead.d > 0 ? -1 : 1;
      if (p.tow && straight && ga > 7 && faster < 4) want = false;
      /* 王牌職業車手：看到機會才出手。機會 = 直線上追得上（有速度差，或貼得夠近又吃到尾流）、煞車區已經夠近、前車受傷或正在失誤、速度差很大。
         沒機會就留在行車線上跟著（跑在旁邊的線上彎裡比較慢，超不過去只是白白掉時間）；出手太久還沒並排就收手，等下一個機會 */
      var smart = a.ace && PRO >= 1, opp = smart && (faster > 4.5 || ahead.car.damage > .4 || ahead.ai && ahead.ai.miss > 0 || straight && (faster > .8 || ga < 7 && c.draft > .25) || brakeZone && nd > 12 && ga < 7.5 + v * .1 && faster > -.6);
      if (smart) { if (a.cool > 0) { a.cool -= dt; if (faster < 4.5 && ga > 5.5) want = false; } if (want && !opp && a.st !== 'attack') want = false; if (a.st === 'attack' && want) { a.atk = (a.atk || 0) + dt; if (a.atk > AI.PRO.try && ga > 5.5 && !opp) { a.cool = AI.PRO.rest + Math.random() * 4; a.atk = 0; want = false; } } else a.atk = 0; }
      // 想到不等於做到：先猶豫一下才出手；來不及並排就收手
      if (want && a.st !== 'attack' && (a.wt += dt) < p.react * (hunt ? .8 : 2.2)) want = false; else if (!want) a.wt = 0;
      if (!T.def.hwy && want && a.ab <= 0 && a.st === 'attack' && nc && nd < 32 && nd > 8 && ga > 5.5 && Math.abs(ahead.d - r.d) < 1.5 && p.agg < .97) { a.ab = 1.4 + Math.random(); self.tell(r, 'back', ahead); } if (a.ab > 0) { a.ab -= dt; want = false; } // 尾流型：先躲在車尾省力
      if (want) {
        st = 'attack'; var inner = nc || room; if (nc && nd > 150) inner = room;
        bias = p.dive && brakeZone ? inner : p.side > 0 ? inner : p.side < 0 ? -inner : (Math.abs(ahead.d) > 1.4 ? room : inner);
        if (T.hw - Math.abs(ahead.d) < 2.4 && Math.sign(ahead.d) === bias) bias = -bias; // 那一側沒位置就換邊
        if (p.feint && ga < 13 && a.feint <= 0 && Math.random() < dt * .5) a.feint = 1.3; if (a.feint > 0) { a.feint -= dt; if (a.feint > .65) bias = -bias; }
        prefer = clamp(ahead.d + bias * 2.55, -lim, lim);
      } else { st = 'follow'; prefer = straight ? ahead.d : line; }
      if (p.flash && st === 'attack' && ga < 11 && Math.random() < dt * .35) a.flash = .7;
    }
    if (a.flash > 0) a.flash -= dt;
    // 交叉線：對方從內線塞進來時不硬擋，放慢一點走外線，出彎再從內側搶回來
    if (!T.def.hwy && nc && nd < 45 && v > 14 && a.sw <= 0 && a.swOk && p.agg > .35) { var ins = near.filter(function (m) { return Math.abs(m.g) < 5 && (m.q.d - r.d) * nc > 1.2 && m.q.al > r.al - 1; })[0]; if (ins) { a.sw = 2.6; a.swOk = false; self.tell(r, 'cut', ins.q); } }
    if (a.sw > 0) { a.sw -= dt; st = 'attack'; prefer = (a.sw > 1.3 ? -1 : 1) * (nc || Math.sign(T.c[(i0 + 4) % n]) || 1) * lim * .7; }
    // 防守：直線上後車逼近時往它那側移一次（正規賽事只准變換一次路線）
    if (p.weave && behind && gb < 16 && straight && st === 'line' && v > 20) { prefer = clamp(line + Math.sin(a.clock * 1.7) * lim * .42, -lim, lim); st = 'defend'; }
    if (p.easy && !PRO && !hunt && !(a.keep > 0) && behind && gb < 7 && behind.al > r.al + 1.5 && st === 'line' && !inTurn) { prefer = clamp(-Math.sign(behind.d - r.d || 1) * lim * .7, -lim, lim); if (self.say && behind === R[0] && !(a.gave > 0)) { a.gave = 20; self.say(r, 'yield', 'lets you through'); } } a.gave = (a.gave || 0) - dt;
    if (p.block2 && a.used && (a.usedT = (a.usedT || 0) + dt) > 1.8) { a.usedT = 0; a.used = 0; }
    var proD = PRO && behind === you, busy = st === 'attack' && !(proD && !(ahead && ga < 7.5)); /* 職業級對玩家：每一位都會守，守得更早、更近、更徹底；自己正在追前車也先守住（除非已經跟前車並排了） */
    if (behind && gb < 15 * (p.def > .9 || proD ? 1.5 : 1) && gb > 5 && behind.al > r.al - (proD ? 2.5 : 1) && !busy && (proD || p.def + hot * .3 + (a.keep > 0 ? .5 : 0) > .3) && !inTurn && nc && nd < (proD ? 250 : 190)) { if (!a.used) a.used = Math.abs(behind.d - r.d) > .5 ? Math.sign(behind.d - r.d) : nc; defend = proD ? Math.max(p.def, .88) : p.def; st = 'defend'; prefer = clamp(lerp(line, a.used * lim * .62, defend), -lim, lim); }
    /* 職業級：直線上玩家從後面拉出來，就往那一側擋一次。只擋一次；對方已經並排就不再動，留出位置 */
    if (proD && (st === 'line' || st === 'follow' || st === 'attack' && !busy) && !inTurn && gb < 15 && gb > 5.8 && behind.al > r.al + .3 && v > 18 && (a.blk || (gb - 4.7) / (behind.al - r.al) > 1.3)) { if (!a.blk) { a.blk = 1; a.blkD = clamp(behind.d, -lim * .78, lim * .78); } prefer = a.blkD; defend = 1; st = 'defend'; } /* 對方衝得太快、來不及反應的時候不擋：擋人要留時間給後車 */ else if (a.blk && (!proD || gb > 28 || inTurn)) a.blk = 0;
    if (a.miss > 0) { st = 'error'; prefer = -nc * lim * .8 || line; }

    // ── 在九條候選路線中挑成本最低的
    var best = prefer, bc = 1e9, cur = r.d; for (var L = -4; L <= 4.01; L += .5) {
      var d = L / 4 * lim, cost = Math.abs(d - prefer) * 1 + Math.abs(d - line) * (inTurn ? .5 : .12) + Math.abs(d - cur) * .16 + (T.def.hwy ? Math.abs(d - (a.pick === undefined ? cur : a.pick)) * .7 : 0) + (T.two && d > -1.2 ? 26 + d * 2 : 0) + (fk && d * fk < fm ? 30 + 9 * (fm - d * fk) : 0); // 對開公路：對向車道能不走就不走
      near.forEach(function (m) {
        var q = m.q, qd = q.d + q.la * clamp(m.g / Math.max(v, 8), 0, .9), fq = Math.min(1, Math.abs(q.face == null ? 1 : q.face)), w = m.bad ? Math.max(3.3, 1.55 + .95 * fq + 2.3 * Math.sqrt(1 - fq * fq)) : q.wide ? q.wide + 1.3 : 2.25 * roomK, lat = Math.abs(d - qd); // 橫在路上的車比較寬，要多留一點
        if (q.traf) { // 車流：看得更遠，打了方向燈的車兩個車道都當作有人
          var tw = q.wide + 1.55, lt = Math.min(lat, q.sig && q.next !== undefined && q.sigT > 0 ? Math.abs(d - LANE[q.next]) : 99, q.tl !== q.lane && !q.loose ? Math.abs(d - LANE[q.tl]) : 99), room = 2.4 + q.len;
          if (Math.abs(m.g) < room + 1.5) { if (lt < tw) cost += (tw - lt) * 14; if ((d - qd) * (cur - q.d) < 0) cost += 40; return; } if (m.g < 0) return;
          var tt = (m.g - room) / Math.max(m.dv, .4); if (lt < tw) cost += (tw - lt) * clamp(6.5 - tt, 0, 6.5) * 2; if (tt < 1.3 && (d - qd) * (cur - q.d) < 0) cost += 18; return;
        }
        if (Math.abs(m.g) < 5.4) { if (lat < w) cost += (w - lat) * 9; if ((d - qd) * (cur - q.d) < 0) cost += 30; return; } // 並排：留空間，也不穿過對方
        if (m.g < 0) { if (m.g > -9 && lat < w && !defend && Math.abs(d - cur) > 1) cost += (w - lat) * (2.6 - agg) * 2; return; }
        var ttc = (m.g - 4.7) / Math.max(m.dv, .4), u = m.bad ? 16 : clamp(5 - ttc, 0, 5) * 1.6; if (m.g < 8) u += 3; if (st === 'follow') u *= .25; if (lat < w) cost += (w - lat) * u;
      });
      stones.forEach(function (o) { var lat = Math.abs(d - o.d); var sw = o.w || 1.6; if (lat < sw) cost += (sw - lat) * (o.m > 10 ? 9 : 2.5); }); if (cost < bc) { bc = cost; best = d; }
    }
    if ((hazard || T.def.hwy) && Math.abs(best - prefer) > .6 || stones.some(function (o) { return Math.abs(o.d - cur) < (o.w || 1.6); })) { st = 'dodge'; a.dodge = .6; } else if (a.dodge > 0) { a.dodge -= dt; st = 'dodge'; }

    // 路邊有人在修車：提早靠到另一側，離技師至少兩個人的距離
    var wk = this.work(R, r); if (wk && wk.r !== r && wk.g > -14 && wk.g < 110) { best = wk.s > 0 ? Math.min(best, wk.d) : Math.max(best, wk.d); if (wk.g < 70) st = 'dodge'; }
    // ── 側向移動速度：平常柔順，閃避時快
    var rate = (st === 'dodge' ? 6.5 : st === 'attack' ? 2.4 + agg * 2.2 : st === 'defend' ? 3 : 2) * clamp(v / 14, .3, 1);
    if (T.def.hwy) { a.pick = best; rate = 3.6 * clamp(v / 14, .3, 1); var vt = clamp((best - a.tgt) * 1.6, -rate, rate); a.tv = (a.tv || 0) + clamp(vt - (a.tv || 0), -7 * dt, 7 * dt); a.tgt += a.tv * dt; if (v < 4) a.tgt += clamp(r.d - a.tgt, -4 * dt, 4 * dt); } // 高速變換車道要有緩急，太猛會甩尾
    else { if (fk) { best = fk * Math.max(best * fk, fm); if (a.tgt * fk < fm) rate = Math.max(rate, 6.5); } a.tgt += clamp(best - a.tgt, -rate * dt, rate * dt); } a.off = a.tgt - line; a.want = a.tgt;

    // ── 車速：跟車距離、閃避減速、晚煞
    near.forEach(function (m) {
      if (m.g < 1 || m.g > (m.q.traf ? Math.max(70, v * 2.4) : 70)) return; var qd = m.q.d + m.q.la * .35, lat = Math.min(Math.abs(cur - qd), Math.abs(a.tgt - m.q.d)), w = m.q.traf ? m.q.wide + 1.25 : m.bad ? 2.5 : 2.02; if (lat > w && Math.abs(cur - qd) > w) return; if (Math.abs(cur - qd) > w && m.g > (m.q.traf ? 9 + m.dv * .8 : 9)) return;
      var safe = (m.q.len ? 2.4 + m.q.len : 4.75) + gapK * (st === 'attack' ? .35 : 1), dist = m.g - safe, qv = Math.max(m.q.al, 0), cap = dist > 0 ? Math.sqrt(qv * qv + 2 * 6.5 * c.w.mu * dist) : qv + dist * 1.4; if (m.q.park > 2) { cap = dist > 2 ? Math.max(cap, 2.5) : .05; a.cap = a.cap ? Math.min(a.cap, cap) : cap; return; } /* 停死在場上的車：正後方就真的停下來，不再用最低車速一直頂它；停久了會自己倒車繞開 */ if (m.bad) cap = Math.max(cap, 5); a.cap = a.cap ? Math.min(a.cap, Math.max(cap, 3)) : Math.max(cap, 3);
    });
    a.brk = (1 + (T.def.hwy ? 0 : a.cv)) * (a.sw > 1.3 ? .95 : 1) * (a.miss > 0 ? 1.16 : st === 'attack' && nc ? p.late : press > .4 && nc ? Math.max(1 + (p.late - 1) * .5, AI.PRO.late) : 1 + (p.late - 1) * .5); var pf = p.phase; a.pace = a.base * (st === 'attack' ? 1.012 : st === 'defend' ? (PRO ? 1 : .985) : 1) * (1 + a.form + (PRO ? Math.max(hunt, duel) * AI.PRO.push : hunt * .03) + (pf ? ph < .33 ? pf[0] : ph < .67 ? pf[1] : pf[2] : 0) + hot * .012 - a.mad * (p.nerve || 0) * .02) * (inTurn || nc && nd < 40 ? p.cor || 1 : 1); if (a.pmax && a.pace > a.pmax) a.pace = a.pmax; /* 職業級（game.js 的 proPace）：這台車在這條賽道的極限，追得再兇也不超過 */

    // ── 卡住：先倒車脫困，再不行才由場務吊回
    a.v0 = a.v0 === undefined ? v : a.v0 + (v - a.v0) * Math.min(1, dt / .4);
    if (a.rev > 0) { /* 三點式掉頭：車頭歪向哪邊，倒車時方向盤就打那邊；角度夠了、退得夠遠或後面有東西就停 */
      var fw = c.toWorld([0, 0, 1]), ix = r.loc.i, nose = fw[0] * T.lx[ix] + fw[2] * T.lz[ix], back = -c.speed(); a.rev -= dt; a.rs = clamp((nose + .3 * (r.d > 0 ? 1 : -1)) * 4, -1, 1); if (c.gear < 0) { a.rt += dt; a.rm += Math.max(back, 0) * dt; }
      if (r.face > .7 && a.rm > 2.2 || a.rm > 9 || a.rt > 1.6 && back < .3) a.rev = 0; if (a.rev <= 0) { a.rev = 0; a.go = 0; if (a.rm < .5) a.revD++; }
    } else if (v < 1.2) { r.stuck += dt * (v - a.v0 > .06 ? .15 : r.prog < 0 || a.cap && a.cap < 4 ? .3 : a.revD > 3 ? 1.6 : 1); /* 速度有在往上爬（雪地、碎石起步慢）、還在起跑格、前面有車擋著：都不算卡住；試過幾次都不行就早點叫場務 */ if (r.stuck > 1.5 && a.revD < 4) { a.rev = 4; a.rt = a.rm = a.rs = 0; a.revD++; r.stuck = 0; } } else { r.stuck = 0; if (v > 12) a.revD = 0; }

    // ── 告訴玩家和播報員發生了什麼
    if (st !== a.st) { if (st === 'attack' && ahead && a.sw <= 0) self.tell(r, nc && bias === nc ? 'in' : nc && bias === -nc ? 'out' : 'pull', ahead); else if (st === 'defend' && behind && a.used) self.tell(r, 'shut', behind); else if (st === 'dodge' && hazard) self.tell(r, 'dodge', hazard.q); var me = R[0], g = self.gap(r, me, T); if (self.say && a.stT > .5) { if (st === 'attack' && ahead === me) self.say(r, 'intent', nc && bias === nc ? 'dives for the inside' : nc && bias === -nc ? 'goes around the outside' : bias > 0 ? 'pulls out to the left' : 'pulls out to the right'); else if (st === 'defend' && behind === me) self.say(r, 'tight', 'is blocking you'); else if (st === 'dodge' && hazard && hazard.q === me) self.say(r, '', 'swerves around you'); else if (st === 'error' && Math.abs(g) < 60) self.say(r, '', 'braked too late'); } a.st = st; a.stT = 0; } a.stT = (a.stT || 0) + dt;
  },
  // 每 10 毫秒：把決定轉成方向盤、油門、煞車
  drive: function (r, T) {
    var a = r.ai, c = r.car; if (a.hold) { c.in.throttle = .25; c.in.brake = 1; return; }
    var gr = c.gear || c.nextGear;
    if (a.rev > 0) { c.in.steer = a.rs; if (gr > 0) { c.in.throttle = 0; c.in.brake = 1; if (c.shiftT <= 0) c.shift(-c.gear - 1); return; } var bv = -c.speed(), sp0 = 0; c.wheels.forEach(function (w) { sp0 = Math.max(sp0, Math.abs(w.O * w.Re) - bv); }); c.in.steer = a.rs * Math.min(1, 26 / Math.max(bv * bv, 1)); c.in.brake = clamp((bv - 5.6) * .35, 0, .7); c.in.throttle = sp0 > 2.5 ? .08 : clamp((5 - bv) * .4, 0, bv < 1 ? clamp(a.rt * 1.6, .5, 1) : .6); return; } /* 倒車輕踩油門，輪子空轉就收；下坡倒太快要煞車、方向盤少打一點，不然高的車會側翻 */
    if (gr < 0) { c.in.throttle = 0; c.in.brake = 1; if (c.shiftT <= 0) c.shift(2); return; } /* 還掛著倒檔：先煞停再換前進檔。倒車太快時變速箱不讓換，只喊一次會一路倒到撞牆 */
    T.drive(c, a); if (T.def.hwy) return;
    // 手和腳有速度限制：方向盤要時間轉、油門要慢慢踩深、煞車先重後輕；被撞或嚇到會先收油
    var I = c.in, dt = .01, v = c.speed(), w = c.w.mu < .5 ? 0 : 1; if (a.lift > 0) { a.lift -= dt; I.throttle *= .25; }
    var sp = v > 4 ? 7.5 : 12; a.hs += clamp(I.steer - a.hs, -sp * dt, sp * dt); I.steer = a.hs + (v > 15 ? w * Math.sin(a.clock * 9 + a.ph) * Math.sin(a.clock * 2.3) * .0035 * (1 + a.mad) : 0);
    if (v > 3) { a.th += clamp(I.throttle - a.th, -14 * dt, 5.5 * dt); a.bk += clamp(I.brake - a.bk, -5 * dt, 13 * dt); I.throttle = a.bk > .15 && true ? Math.min(a.th, .15) : a.th; I.brake = Math.max(a.bk, 0); } else { a.th = I.throttle; a.bk = I.brake; }
    // 煞太重鎖死：冒煙，車手會放鬆再踩
    if (a.miss > 0 && I.brake > .8 && v > 20 && !a.lk && c.wheels[0].Fz > 0 && Math.abs(c.wheels[0].k) > .16) { a.lk = 1; this.tell(r, 'lock'); } if (I.brake < .1) a.lk = 0;
  }
};
