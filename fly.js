/* 會飛的電動車。四個輪子向外翻平就是四具涵道風扇，全部用力和力矩去算：
   升力   每具風扇的推力有上限與轉速延遲；左右、前後推力差產生滾轉與俯仰力矩
   轉彎   車身傾斜，讓一部分升力指向彎內（和真的旋翼機一樣），不是直接改方向
   功率   P = T^1.5 / (2·√(ρA))，涵道風扇的動量理論；懸停約 700 kW，所以非常耗電
   阻力   風扇吸進的空氣要先被車子帶著走，產生衝壓阻力，飛得越快越大
   飛控   依高度、傾角、角速度決定四具風扇各要多少推力；玩家只要給方向、油門、升降 */
var FLY = { A: 1.37, CAP: 3.0e7, MIN: 4, MAX: 28, CHARGE: 42 };
/* 冷氣推進器（vapor）：高壓空氣從噴嘴膨脹噴出，推力 = 每秒噴出的質量 × 噴氣速度，沒有燃燒。
   噴氣速度用等熵膨脹算：v = √(2·cp·T·(1 − (大氣壓/噴嘴壓)^((γ−1)/γ)))，室溫空氣、70 bar 約 650 m/s（比衝約 66 秒）。
   懸停每秒要噴掉約 30 公斤空氣，所以一缸氣只夠飛幾秒，飛完要等壓縮機重新灌氣。
   M 氣瓶裝的空氣（公斤）、T 灌滿秒數。真的壓縮機要灌十幾分鐘以上，這裡縮短成 18 秒 */
var GAS = { M: 330, T: 18, P0: 70, MIN: 4, MAX: 20 }; GAS.ve = Math.sqrt(2 * 1005 * 293 * (1 - Math.pow(1 / GAS.P0, .2857)));
(function (P) {
  /* on = true 起飛、false 降落。回傳 false 代表現在不能飛 */
  P.fly = function (on) {
    if (!this.s.fly) return false; var S = this.sg || (this.sg = { on: false, e: this.s.cold ? 0 : 1 });
    if (on) { if (this.s.cold ? S.e < .995 && !this.air : S.e < .12 && !this.flyFree || this.dmg.total > .7 || this.R[4] < .8 || this.off) return false; if (!this.air) { this.air = true; this.fanT = [0, 0, 0, 0]; this.jet = 0; this.gh = null; } this.land = false; this.hold = FLY.MIN; return true; }
    if (this.air) this.land = true; return true;
  };
  P.grounded = function () { this.air = this.land = false; this.fan = 0; this.fold = 0; this.jet = 0; this.hgt = 0; this.net = 0; };
  P.flight = function (force, Tb, F, Lf, U, spd, mass) {
    var s = this.s, dt = DT, I = this.in, W = this.wheels, S = this.sg, i, cold = s.cold, free = this.flyFree && !cold;
    var gh = (W[0].g.h + W[1].g.h + W[2].g.h + W[3].g.h) / 4, alt = this.hgt = this.p[1] - s.hcg - gh;
    if (!this.air) { this.fan = Math.max(0, (this.fan || 0) - dt / .6); this.fold = Math.max(0, (this.fold || 0) - dt / .4); S.on = false; this.mdot = 0; if (cold) { if (!this.off) S.e = Math.min(1, S.e + dt / GAS.T * (1 - .45 * I.throttle * smooth(3, 12, spd))); return; } /* 馬達全力輸出時，分給壓縮機的電比較少 */ S.e = Math.min(1, S.e + dt * (1 / FLY.CHARGE + (this.regen || 0) * .6 / FLY.CAP)); return; }
    this.fan = Math.min(1, (this.fan || 0) + dt / (cold ? .12 : .7)); S.on = true; if (this.gh === null || this.gh === undefined) { this.gh = gh; this.dg = 0; }
    var ga = this.ga || (this.ga = {}); this.world.query(this.p[0] + this.v[0] * .4, this.p[2] + this.v[2] * .4, ga); this.dg += (clamp((ga.h - gh) / .4, -14, 14) - this.dg) * Math.min(1, dt / .08); this.gh = gh; /* 看前方 0.4 秒的地形 */ if (S.e <= 0 && !free) this.land = true;
    /* 飛行電腦隨時算好安全下降要留多少氣，剩那麼多就自己降落 */ if (cold) { this.gasR = mass * G / GAS.ve * (alt / 4.6 + 1.4) / GAS.M; if (S.e < this.gasR + .02) this.land = true; }
    // 高度：放開升降鍵就維持目前離地高度，並跟著地形起伏
    var up = this.land ? 0 : clamp(I.lift || 0, -1, 1), vt; if (up) this.hold = clamp(alt + up * 3, FLY.MIN, cold ? GAS.MAX : FLY.MAX);
    vt = this.land ? -clamp(alt * 1.3, .9, 6.5) : clamp((this.hold - alt) * 1.6, -6.5, 7.5); vt += this.dg;
    var ay = clamp((vt - this.v[1]) * 3.4, -7, 9), hl = Math.hypot(F[0], F[2]) || 1, fx = F[0] / hl, fz = F[2] / hl, lx = fz, lz = -fx, vf = this.v[0] * fx + this.v[2] * fz, vl = this.v[0] * lx + this.v[2] * lz;
    // 方向：先決定想要的轉彎速率，再換算成側向加速度與傾角
    var st = clamp(I.stick === undefined ? I.steer : I.stick, -1, 1), rc = st * Math.min(1.25, 11 / Math.max(Math.abs(vf), 6)) * (vf < -1 ? -1 : 1), al = rc * vf - 1.7 * vl;
    // 場地圍欄：靠近賽道邊界時，斥力場把車推回來（不會飛出賽道抄近路）
    this.net = Math.max(0, (this.net || 0) - dt * 2); if (this.world.locate && this.world.wallD) {
      var g = this.fg || (this.fg = {}); this.world.locate(this.p[0], this.p[2], g); var edge = (this.world.wallO ? this.world.wallO(g) : this.world.wallD) - 1.3, sd = Math.sign(g.d) || 1, vo = (this.v[0] * g.lx + this.v[2] * g.lz) * sd, ov = Math.abs(g.d) + Math.max(0, vo) * .75 - (edge - 1.5);
      if (ov > 0) { var a = clamp(ov * 5, 0, 16) * -sd; al += a * (g.lx * lx + g.lz * lz); } var near = Math.abs(g.d) - (edge - 2.6);
      if (near > 0 && vo > -1.5) { var fa = mass * clamp(near * 7 + Math.max(0, vo) * 6.5, 0, 75) * -sd, fw = this.toBody([g.lx * fa, 0, g.lz * fa]); force(fw, [0, 0, 0]); this.net = Math.min(1, this.net + dt * 9); rc += clamp((g.lx * lx + g.lz * lz) * -sd * near * .3, -.5, .5); }
      if (alt > 1.2 && Math.abs(g.d) > edge && vo > 0) { this.v[0] -= g.lx * sd * vo; this.v[2] -= g.lz * sd * vo; }
    }
    var sh = Math.min(1, alt / 1.4), cap = .72 * sh, rl = U[0] * lx + U[2] * lz, rw = clamp(al / Math.hypot(al, G), -cap, cap), thr = this.land && this.auto ? 0 : I.throttle, brk = I.brake, pw = (-.07 * thr + .1 * brk * smooth(2, 12, spd)) * sh;
    // 升力：總推力扣掉傾斜損失，再依力臂分配給四具風扇
    var dm = 1 - .35 * this.dmg.aero, Tm = cold && S.e <= 0 ? 0 : 1.8 * mass * G * this.fan * dm, T = clamp(mass * (G + ay) / clamp(U[1], .55, 1), 0, Tm), za = this.a, zb = this.b, wb = za + zb, xa = 1.1;
    var tx = s.I[0] * (20 * (F[1] - pw) - 8 * (this.o[0] - rc * Lf[1])), tz = s.I[2] * (24 * (rl - rw) - 9 * (this.o[2] - rc * F[1])), ty = s.I[1] * clamp((rc * U[1] - this.o[1]) * 5.5, -5, 5) * this.fan, sum = 0;
    for (i = 0; i < 4; i++) { var fr = i < 2, side = i % 2 ? -1 : 1, want = clamp((fr ? T * zb : T * za) / wb / 2 + (fr ? -1 : 1) * tx / (2 * wb) + side * tz / (4 * xa), 0, Tm * .5); this.fanT[i] += (want - this.fanT[i]) * Math.min(1, dt / (cold ? .02 : .055)); sum += this.fanT[i]; force([0, this.fanT[i], 0], [side * xa, 0, fr ? za : -zb]); }
    Tb[1] += ty;
    // 車尾兩具推進器：受推力與功率雙重限制，煞車時反向
    var j = thr * (cold ? .7 * mass * G : Math.min(.62 * mass * G, 430000 / Math.max(spd, 8))); /* 噴氣的推力和車速無關，風扇會被功率限制 */ if (brk > .02) j -= brk * (spd > .6 ? .85 : spd > -6 ? .16 : 0) * mass * G; this.jet += (j * this.fan * dm - this.jet) * Math.min(1, dt / .12); force([0, 0, this.jet], [0, 0, -zb - .5]);
    var w = Math.sqrt(sum / (RHO_AIR * FLY.A)), ram = .22 * RHO_AIR * FLY.A * w, vb = this.toBody(this.v); if (cold) { if (S.e <= 0) this.jet = 0; this.mdot = (sum + Math.abs(this.jet) + Math.abs(ty) / 2) / GAS.ve; S.e = Math.max(0, S.e - this.mdot * dt / GAS.M); this.flyP = 0; this.fold = 0; if (alt > 1) this.up = 1; } else { force([-ram * vb[0], 0, -ram * vb[2]], [0, 0, 0]);
    this.flyP = Math.pow(sum, 1.5) / (2 * Math.sqrt(RHO_AIR * FLY.A)) + Math.abs(this.jet * spd) / .75; if (!free) S.e = Math.max(0, S.e - this.flyP * dt / FLY.CAP);
    this.fold = clamp((this.fold || 0) + clamp(smooth(.5, 1.5, alt) - (this.fold || 0), -dt / .35, dt / .55), 0, 1); }
    // 落地：輪子接住車重就關掉風扇
    var on = 0; for (i = 0; i < 4; i++) if (W[i].Fz > 200) on++; if (this.land && on >= 3 && alt < .12) { this.air = false; this.land = false; this.jet = 0; this.net = 0; }
  };
})(Car.prototype);
/* 飛行環：一圈的空中圓環，照順序穿過。漏掉一個加 3 秒。高度和左右位置每條賽道固定，才能比成績。 */
function SkyRun(T) {
  this.R = []; this.i = 0; this.time = 0; this.hit = 0; this.miss = 0; this.chain = 0; this.best = 0; this.over = false; this.go = 0; var n = Math.floor(T.length / 125), w = Math.min(3, T.hw * .5), L = T.n - 6;
  for (var i = 0; i < n; i++) this.R.push({ k: Math.round(Math.min(70 + i * (L - 70) / (n - 1), L)), d: w * Math.sin(i * 1.3), h: i ? 8 + 3.2 * Math.sin(i * .85) : 5, s: 0 });
  this.par = [T.length / 19, T.length / 25, T.length / 30];
}
SkyRun.RAD = 4.8; SkyRun.PEN = 3;
SkyRun.prototype = {
  total: function () { return this.time + this.miss * SkyRun.PEN; },
  step: function (dt, prog, d, alt, say) {
    if (this.over) return; this.time += dt; var q;
    while ((q = this.R[this.i]) && prog >= q.k) { var o = Math.hypot(d - q.d, alt + .5 - q.h), ok = o < SkyRun.RAD; q.s = ok ? 1 : -1; this.i++; if (ok) { this.hit++; this.chain++; this.best = Math.max(this.best, this.chain); } else { this.miss++; this.chain = 0; } say(ok ? 'ring' : 'miss', ok ? o : 0); }
    if (this.i >= this.R.length) { this.over = true; say('over'); }
  },
  medal: function () { var t = this.total(); return this.hit * 2 < this.R.length ? 0 : this.par.filter(function (p) { return t <= p; }).length; }
};
