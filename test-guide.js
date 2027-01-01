/* 新手課：jsc physics.js fly.js track.js ai.js pit.js hazards.js items.js guide.js test-guide.js
   三種新手：照著做的人、完全不動的人、亂按的人。每一種都要走得完，不能卡住。 */
var bad = 0; function ok(n, v, a, b) { var g = v >= a && v <= b; if (!g) bad++; print((g ? '  OK  ' : '  NG  ') + n + ' = ' + (+v).toFixed(2) + '   [' + a + ' ~ ' + b + ']'); }
/* ── 前兩章：駕訓場。真的物理、真的道具規則 */
function school(who, ch, seed) {
  var rn = seed || 7, rnd = function () { rn = (rn * 16807) % 2147483647; return rn / 2147483647; }, T = new Track('sch'), g = {}, ev = [], hint = [], t = 0, i, L, q0 = 0, cam = 0, rst = 0, was = 0, nx = 0, act = { g: 0, s: 0, h: 0, b: 0 };
  var mk = function (k, me, id) { var c = new Car(CARS[id], T, 'dry'); c.place(T.x[k] + T.lx[k] * (me ? -2.6 : 2.6), T.z[k] + T.lz[k] * (me ? -2.6 : 2.6), T.hd[k]); for (var j = 0; j < 500; j++) c.step(); c.assist = { abs: true, tc: true, esc: true, auto: true }; return { car: c, me: me, s: 0, d: 0, prog: k - T.n, lastI: k, ai: me ? null : {}, fin: null }; };
  var R = [mk(T.n - 10, true, 'kei'), mk(T.n - 4, false, 'retro')], me = R[0], co = R[1], B = new Brawl(T, R, { calm: true, level: 0, laps: 0, rnd: rnd, say: function (e, r, x) { if (r === me && (e === 'mini' || e === 'use')) L.event(e); if (e === 'hit' && r === co) L.event('hit'); if (e === 'lost' && r === me) { T.locate(me.car.p[0], me.car.p[2], g); me.car.place(T.x[g.i], T.z[g.i], T.hd[g.i]); } } });
  var say = function (e, x) { ev.push(e === 'step' ? x.id : e); if (e === 'hint') hint.push(x.id); }, place = function () { R.forEach(function (r) { T.locate(r.car.p[0], r.car.p[2], g); var d = g.i - r.lastI; if (d < -T.n / 2) d += T.n; if (d > T.n / 2) d -= T.n; r.prog += d; r.lastI = g.i; r.s = (g.i + g.t) * T.ds; r.d = g.d; r.v = r.car.speed(); r.loc = { i: g.i, t: g.t }; }); };
  place(); L = new Guide(ch, T, R, say);
  while (!L.over && t < 700) {
    place(); var c = me.car, vb = c.toBody ? c.toBody(c.v) : null, fw = [c.R[2], c.R[8]], vf = c.v[0] * fw[0] + c.v[2] * fw[1]; L.step(.01, { v: c.speed(), vf: vf, cam: cam, rst: rst }); co.K.it = ''; B.step(.01, false); var k = L.cur || {}, I = c.in;
    if (who === 'good') {
      var off = 0, cap = 24; if (k.id === 'gate') { var G = L.gates.find(function (x) { return !x.ok; }); if (G) off = G.d - T.line[me.loc.i]; } if (k.id === 'stop' && L.box) { var z = L.gap(me.s, L.box.s + 6); cap = z < 0 ? 0 : Math.min(24, Math.sqrt(Math.max(0, z - 1) * 9)); if (z < 4) cap = 0; } if (k.id === 'duel') cap = 45; if (k.id === 'coin' || k.id === 'box') { var P = (k.id === 'coin' ? B.coins : B.boxes).filter(function (b) { var a = L.gap(me.s, b.s); return b.off <= 0 && a > 4 && a < 160; }).sort(function (a, b) { return L.gap(me.s, a.s) - L.gap(me.s, b.s); })[0]; if (P) off = P.d - T.line[me.loc.i]; }
      T.drive(c, { off: off, pace: k.id === 'duel' ? 1 : .9, brk: 1, cap: Math.max(cap, .01) }); I.hand = 0; if (cap === 0) { I.throttle = 0; I.brake = 1; }
      if (k.id === 'back' && L.wait <= 0) { I.throttle = 0; I.brake = 1; I.steer = 0; } /* 停住之後按住煞車 = 倒車，由遊戲的控制層換檔 */ if (k.id === 'back') { if (c.speed() < .6 || c.gear < 0) { if (c.gear >= 0) c.gear = c.nextGear = -1; I.throttle = 1; I.brake = 0; } } else if (c.gear < 0) { c.gear = c.nextGear = 1; }
      if (k.id === 'cam' && L.t > 1) cam = 1; if (k.id === 'rst' && L.t > 1 && !was) { was = 1; rst++; } if (k.id === 'dft' && Math.abs(T.c[me.loc.i]) > .004) { me.K.dr0 = 1; if (L.t > 4) B.say('mini', me, 1); } if (k.id === 'use' && L.t > 1.5 && me.K.it) B.use(me);
    } else if (who === 'none') { I.throttle = 0; I.brake = 0; I.steer = 0; I.hand = 0; }
    else { if (t > nx) { nx = t + .2 + rnd() * .9; act = { g: rnd() < .85 ? .5 + rnd() * .5 : 0, b: rnd() < .1 ? 1 : 0, s: rnd() < .4 ? 0 : rnd() * 2 - 1, h: rnd() < .25 ? 1 : 0 }; if (rnd() < .1) cam++; if (rnd() < .06) { rst++; c.place(T.x[me.loc.i], T.z[me.loc.i], T.hd[me.loc.i]); } if (rnd() < .3 && me.K.it) B.use(me); } I.throttle = act.g; I.brake = act.b; I.steer = act.s; I.hand = act.h; }
    T.drive(co.car, { off: 0, pace: .9, brk: 1, cap: Math.max(.01, L.cap(co)) }); for (i = 0; i < 10; i++) R.forEach(function (r) { r.car.step(); }); t += .01;
    if (!(me.car.p[0] === me.car.p[0])) { ok('座標壞掉', 1, 0, 0); break; }
  }
  return { L: L, t: t, ev: ev, hint: hint };
}
var o, steps = function (o) { return o.ev.filter(function (e) { return GUIDE.S.drive.concat(GUIDE.S.items).some(function (s) { return s.id === e; }); }); };
print('第 1 章，照著做的人'); o = school('good', 0); print('  ' + o.ev.join(' ')); ok('上完（秒）', o.t, 40, 200); ok('自己做到的步數', o.L.n.ok, 6, 7); ok('有結束', o.ev[o.ev.length - 1] === 'end' ? 1 : 0, 1, 1);
print('第 2 章，照著做的人'); o = school('good', 1); print('  ' + o.ev.join(' ')); ok('上完（秒）', o.t, 40, 200); ok('自己做到的步數', o.L.n.ok, 4, 5); ok('有結束', o.ev[o.ev.length - 1] === 'end' ? 1 : 0, 1, 1); ok('打中教練', o.L.hits, 1, 9);
print('手機方向盤練習，照著做的人'); o = school('good', GUIDE.PI); print('  ' + o.ev.join(' ')); ok('上完（秒）', o.t, 40, 200); ok('自己做到的步數', o.L.n.ok, 5, 6); ok('有結束', o.ev[o.ev.length - 1] === 'end' ? 1 : 0, 1, 1);
print('手機方向盤練習，完全不動的人'); o = school('none', GUIDE.PI); print('  ' + o.ev.join(' ')); ok('還是會走完（秒）', o.t, 20, 420); ok('每一步都有出現', GUIDE.S.phone.filter(function (x) { return o.ev.indexOf(x.id) >= 0; }).length, 6, 6); ok('有給提示', o.hint.length, 1, 9);
[5, 23].forEach(function (s) { o = school('mash', GUIDE.PI, s); print('手機方向盤練習，亂按的人 ' + s + '：' + o.ev.join(' ')); ok('走得完（秒）', o.t, 10, 420); });
[0, 1].forEach(function (c) { print('第 ' + (c + 1) + ' 章，完全不動的人'); o = school('none', c); print('  ' + o.ev.join(' ')); ok('還是會走完（秒）', o.t, 20, 420); ok('每一步都有出現', steps(o).filter(function (e, i, a) { return a.indexOf(e) === i; }).length, GUIDE.S[GUIDE.CH[c].id].length, GUIDE.S[GUIDE.CH[c].id].length); ok('有給提示', o.hint.length, 1, 9); });
[3, 11, 29].forEach(function (s) { [0, 1].forEach(function (c) { o = school('mash', c, s); print('第 ' + (c + 1) + ' 章，亂按的人 ' + s + '：' + o.ev.join(' ')); ok('走得完（秒）', o.t, 10, 420); }); });
/* ── 第四章：第一場比賽。只驗規則：用假的進站狀態走一遍 */
function race(press) {
  var T = new Track('oval'), me = { car: { speed: function () { return 40; } }, prog: -20, s: 0, d: 0, K: null, pit: { st: '' } }, ev = [], q = { v: 40, vf: 40, cam: 0, rst: 0, hold: true, charge: 0, draft: 0, want: false, st: '', pn: 0, pt: 0, need: 5, ent: 1e4, last: false, fin: false, left: 1e4 }, t = 0, st = 0, auto = 0, L = new Guide(3, T, [me], function (e, x) { ev.push(e === 'step' ? x.id : e === 'text' ? e + x : e); if (e === 'auto') { auto++; q.want = true; } });
  while (!L.over && t < 400) { t += .02; q.hold = t < 5; q.charge = Math.min(.9, t / 3); if (!q.hold && !(q.st === 'stop')) me.prog += (q.st ? 20 : 40) * .02 / T.ds; q.draft = me.prog * T.ds > 200 && me.prog * T.ds < 420 ? .6 : 0; q.ent = ((T.pit.i0 - me.prog) % T.n + T.n) % T.n * T.ds; q.last = me.prog > T.n + T.pit.i0; q.left = 2 * T.length - me.prog * T.ds; if (press && L.cur && L.cur.id === 'pit' && L.t > 1.5) q.want = true;
    if (q.want && !q.st && q.ent < 60) { q.st = 'in'; st = t; } if (q.st === 'in' && t - st > 5) { q.st = 'stop'; st = t; q.pt = 0; } if (q.st === 'stop') { q.pt = t - st; if (q.pt > 5) { q.st = 'out'; q.pn = 1; q.want = false; st = t; } } if (q.st === 'out' && t - st > 4) q.st = ''; if (q.left <= 0) q.fin = true; L.step(.02, q); }
  return { ev: ev, t: t, auto: auto, L: L };
}
print('第 4 章，自己按進站'); o = race(true); print('  ' + o.ev.join(' ')); ok('上完（秒）', o.t, 60, 200); ok('車隊沒有代按', o.auto, 0, 0); ok('六步都有', GUIDE.S.race.filter(function (s) { return o.ev.indexOf(s.id) >= 0; }).length, 6, 6);
print('第 4 章，忘了按'); o = race(false); print('  ' + o.ev.join(' ')); ok('車隊幫忙叫一次', o.auto, 1, 1); ok('有結束', o.ev[o.ev.length - 1] === 'end' ? 1 : 0, 1, 1);
/* ── 內容檢查：句子夠短、每一步都有圖 */
var all = [].concat(GUIDE.S.drive, GUIDE.S.items, GUIDE.S.race, GUIDE.S.phone); ok('最長的標題（字數）', Math.max.apply(0, all.map(function (s) { return s.t.split(' ').length; })), 1, 9); ok('每一步都有圖', all.filter(function (s) { return !GUIDE.I[s.id]; }).length, 0, 0); ok('每一步都有放行時間', all.filter(function (s) { return !(s.max > 0); }).length, 0, 0);
print(bad ? bad + ' 項沒過' : '全部通過');
