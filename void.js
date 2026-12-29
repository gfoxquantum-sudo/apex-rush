/* 黑洞大逃亡：一顆黑洞沿著賽道從後面追上來。每一波它會加速，直到吞掉最後一名；撐到只剩一台就贏，之後還能繼續逃，看能多撐幾秒。
   只有規則和數字，畫面在 void3d.js。車子和道具沿用 items.js 的 Brawl。
   位置 s 是「從起跑線算起的總公尺數」，和 prog × ds 同一把尺。 */
function VoidRun(T, R, B) {
  var s = this; this.T = T; this.R = R; this.B = B; this.t = 0; this.wave = 0; this.ph = 'chase'; this.pt = 0; this.enc = 0; this.over = false; this.out = []; this.close = 0; this.n = R.length; this.s = Math.min.apply(0, R.map(function (r) { return r.prog * T.ds; })) - 75; this.v = 0; this.mg = 99;
}
VoidRun.CHASE = 12; VoidRun.WARN = 5; VoidRun.BACK = 55;
VoidRun.prototype = {
  alive: function () { return this.R.filter(function (r) { return !r.gone; }); },
  /* 這台車離黑洞邊緣還有幾公尺 */
  gap: function (r) { return r.prog * this.T.ds - this.s; },
  place: function (r) { var k = this.out.indexOf(r); return k < 0 ? 1 : this.n - k; },
  eat: function (r, say) { r.gone = true; r.sunk = this.t; this.out.push(r); this.R.forEach(function (q) { if (q.K) q.K.fear = 0; }); say('eat', r); },
  step: function (dt, hold, say) {
    if (hold || this.over) return; var s = this, ds = this.T.ds, L = this.alive(), last = null, me = this.R[0], i; this.t += dt; this.pt += dt; if (!L.length) { this.over = true; return; }
    L.forEach(function (r) { if (!last || r.prog < last.prog) last = r; }); var g = this.gap(last), lv = Math.max(last.v || 0, 0), want;
    if (L.length === 1) { // 只剩一台：黑洞越來越快，直到追上為止
      if (this.ph !== 'encore') { this.ph = 'encore'; this.pt = 0; this.s = Math.max(this.s, last.prog * ds - 80); say('last', last); } this.enc += dt; want = 25 + this.enc * .62 + Math.max(0, g - 110) * .4; this.v += clamp(want - this.v, -12 * dt, 12 * dt);
    } else if (this.ph === 'chase') { want = lv + (g - VoidRun.BACK) * .35; this.v += clamp(want - this.v, -40 * dt, 30 * dt); this.v = clamp(this.v, 0, 95); if (this.pt > Math.max(7, VoidRun.CHASE - this.wave * .8)) { this.ph = 'warn'; this.pt = 0; say('warn', last); } }
    else if (this.ph === 'warn') { want = lv + (g - 32) * .4; this.v += clamp(want - this.v, -40 * dt, 30 * dt); if (this.pt >= VoidRun.WARN) { this.ph = 'surge'; this.pt = 0; say('surge', last); } }
    else { want = lv + 7 + this.pt * 3.2; this.v += clamp(want - this.v, -60 * dt, 26 * dt); }
    this.v = Math.max(0, this.v); this.s += this.v * dt; if (this.ph !== 'surge' && this.ph !== 'encore') this.s = Math.min(this.s, last.prog * ds - 12); // 還沒進攻前不會突然吞人
    L.forEach(function (r) { var q = s.gap(r); r.K.fear = q < 75 ? clamp(1 - q / 75, 0, 1) * (r.me ? 1 : .8) : 0; if (r.me) { if (q < 16) s.near = Math.min(s.near === undefined ? 99 : s.near, q); else if (s.near !== undefined && q > 34) { s.close++; say('close', r, s.near); s.near = undefined; } } });
    this.mg = this.gap(me); for (i = 0; i < L.length; i++) if (this.gap(L[i]) < 3) { var enc = this.ph === 'encore'; this.eat(L[i], say); if (L[i] === me || enc) { this.over = true; this.pl = this.place(me); say('end', L[i]); return; } this.wave++; this.ph = 'chase'; this.pt = 0; this.v = Math.max(0, lv - 14); break; }
  },
  /* 還有幾秒開始進攻，0–1 */
  bar: function () { return this.ph === 'chase' ? 1 - this.pt / Math.max(7, VoidRun.CHASE - this.wave * .8) : this.ph === 'warn' ? this.pt / VoidRun.WARN : 1; },
  score: function () { return { pl: this.pl || this.place(this.R[0]), t: this.t, enc: this.enc }; }
};
if (typeof module !== 'undefined') module.exports = { VoidRun: VoidRun };
