/* 新手的手感：把「只有按和放」的按鍵變成順手的方向盤動作。只有規則，沒有畫面，可以單獨測試（test-hands.js）。
   只在 soft（設定裡的「防打轉」有開，新玩家預設開）時作用；關掉的人手感和以前一模一樣。
   1. lock：慢速踩油門時不要一次打到底，否則前輪橫著磨地、循跡系統切動力，起步會卡在時速 10 公里。
      一直按著方向（想掉頭）或放開油門時，還是能打到底。
   2. rate：高速時輕點只動一點點，放開時慢慢回正，不會甩來甩去。按住不放還是打得到底。 */
var Hands = {
  /* 同一個方向連續按了幾秒 */
  held: function (h, want, dt) { return Math.abs(want) > .6 && want * h >= 0 ? clamp(h + Math.sign(want) * dt, -3, 3) : 0; },
  /* full 是抓地極限的舵角，slip 是前輪抓地最好的滑移角。越慢、按得越短，留給加速的抓地力越多；時速 60 以上不管 */
  lock: function (s, v, gas, h, full, slip, soft) {
    if (!soft || v < -.5) return full; var k = Math.max(1 - smooth(.1, .6, gas), smooth(.5, 1.3, Math.abs(h)), smooth(9, 17, v)); if (k >= 1) return full;
    var vv = Math.max(v, 4.5), c = Math.atan(s.wb * s.grip * .5 * 9.81 / (vv * vv)) * .45 + slip * .4; return lerp(Math.min(full, c), full, k);
  },
  /* 方向每秒動多少（1＝打到底） */
  rate: function (k, want, v, kb, soft) {
    var back = want === 0 || want * k < 0, r = (back ? 6.5 : 3.6) * kb; if (!soft) return r;
    var f = smooth(8, 25, v); return back ? lerp(r, 4.6, f) : lerp(r, 2 + 2.6 * Math.abs(k), f);
  }
};
