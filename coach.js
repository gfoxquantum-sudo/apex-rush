/* 新手引導：第一場比賽邊開邊教。一次只講一件事，做到了就換下一件；沒做也不會卡住。
   只看玩家的輸入和車子狀態，不碰物理。st 由 game.js 每格給：
   { dev, hold, charge, green, steer, throttle, brake, v, turn, cam, pit, busy, laps } */
var COACH = {
  /* 各種操作裝置的按鍵名稱 */
  KEY: {
    kb: { gas: ['W', '↑'], brk: ['S', '↓'], str: ['←', '→'], cam: ['C'], rst: ['R'], pit: ['T'] },
    pad: { gas: ['RT'], brk: ['LT'], str: ['L'], cam: ['Y'], rst: ['Back'], pit: ['X'] },
    touch: {}, phone: {}
  },
  STEPS: [
    { id: 'charge', key: 'gas', t: 'Hold the throttle to charge', s: 'Let the bar reach the green zone, then wait for the lights to go out', when: function (q) { return q.hold && q.charge !== null; }, ok: function (q) { return q.charge > .8 || !q.hold; }, end: 0 },
    { id: 'gas', key: 'gas', t: 'Keep the throttle down', s: 'The car shifts gears by itself', ok: function (q) { return q.v > 14; }, end: 14 },
    { id: 'steer', key: 'str', t: 'Steer gently', s: 'Short taps work better than holding the key', phone: 'Turn the phone like a steering wheel', ok: function (q, m) { return (m.a = (m.a || 0) + (Math.abs(q.steer) > .15 ? q.dt : 0)) > .5; }, end: 14 },
    { id: 'line', key: '', t: 'Follow the line on the road', s: 'Green means go. Red means slow down', ok: function (q, m) { return m.t > 5; }, end: 6 },
    { id: 'brake', key: 'brk', t: 'Brake before the corner', s: 'Slow down in a straight line, then turn', when: function (q) { return !!q.turn && q.turn.db >= 0 && q.turn.db < q.v * 1.7; }, ok: function (q, m) { return (m.a = (m.a || 0) + (q.brake > .3 ? q.dt : 0)) > .45; }, end: 7 },
    { id: 'exit', key: 'gas', t: 'Accelerate as you straighten up', s: 'Too much too early makes the tyres slide', when: function (q) { return !q.turn || q.turn.db < 0 || q.turn.db > 60; }, ok: function (q, m) { return m.t > 1.5 && q.throttle > .7 && Math.abs(q.steer) < .25; }, end: 9 },
    { id: 'cam', key: 'cam', t: 'Change the view', s: 'There are six cameras, including the cockpit', ok: function (q, m) { if (m.c === undefined) m.c = q.cam; return q.cam !== m.c; }, end: 8 },
    { id: 'reset', key: 'rst', t: 'Stuck or facing the wrong way?', s: 'This puts you back on the track', ok: function (q, m) { return m.t > 5; }, end: 6 },
    { id: 'pit', key: 'pit', t: 'Pit when tyres or fuel run low', s: 'The car drives itself in, and the crew does the rest', skip: function (q) { return !q.pit; }, ok: function (q, m) { return m.t > 6 || q.pitOn; }, end: 7 },
    { id: 'end', key: '', t: 'That is all you need', s: 'Have a good race!', ok: function (q, m) { return m.t > 3; }, end: 3.2 }
  ]
};
function Coach() { this.i = 0; this.m = { t: 0 }; this.gap = .6; this.done = 0; this.on = false; this.off = false; }
Coach.prototype = {
  /* 回傳 null（沒事）、'show'（換了新的一張）、'ok'（做到了）、'hide'、'end' */
  step: function (q, dt) {
    if (this.off) return null; var S = COACH.STEPS, s = S[this.i]; q.dt = dt; if (!s) { this.off = true; return 'end'; }
    if (s.skip && s.skip(q)) { this.next(0); return null; }
    if (q.busy) { if (this.on) { this.on = false; this.m = { t: 0 }; return 'hide'; } return null; } // 進站、爆炸、安全車時先不打擾
    if (this.done > 0) { if ((this.done -= dt) <= 0) { this.next(s.id === 'charge' ? .1 : 1.1); return 'hide'; } return null; }
    if (!this.on) { if ((this.gap -= dt) > 0) return null; if (s.id === 'charge' && !q.hold) { this.next(0); return null; } if (s.when && !s.when(q)) return null; this.on = true; this.m = { t: 0 }; return 'show'; }
    this.m.t += dt; if (s.ok(q, this.m)) { this.done = s.id === 'charge' && !q.hold ? .05 : .7; return s.id === 'line' || s.id === 'reset' || s.id === 'end' ? null : 'ok'; }
    if (s.end && this.m.t > s.end) { this.next(.8); return 'hide'; } return null;
  },
  next: function (gap) { this.i++; this.gap = gap; this.on = false; this.done = 0; this.m = { t: 0 }; },
  get cur() { return COACH.STEPS[this.i]; }, get part() { return (this.i + 1) / COACH.STEPS.length; }
};
