/* 生涯：從一台小車開始，五個章節一路開到頂尖聯賽。只有規則和數字，沒有畫面，可以單獨測試。
   k：race 比賽、road 高速公路限時、item 道具賽、void 黑洞大逃亡。每場最多三顆星。
   ref：對手的動力和抓地力向哪一台車看齊（所以買好車、改零件真的有用）。 */
var CAREER = [
  { n: 'Street Start', t: 'Small cars, short races', ref: 'kei', col: '#3f9a5c', pool: ['kei', 't86', 'lite', 'retro', 'ff'], E: [
    { n: 'First Green Light', k: 'race', track: 'forest', laps: 1, riv: 3, lv: 0, pay: 6000 },
    { n: 'Seaside Sprint', k: 'race', track: 'coast', laps: 2, riv: 5, lv: 0, tod: 'dusk', pay: 7000 },
    { n: 'Night Shift', k: 'road', track: 'hwcity', cp: [1, 2, 4], tod: 'night', pay: 7000 },
    { n: 'Petals Everywhere', k: 'race', track: 'sakura', laps: 2, riv: 5, lv: 0, pay: 8000 },
    { n: 'Street Final', k: 'race', track: 'oval', laps: 3, riv: 7, lv: 1, pay: 16000, end: 1 }] },
  { n: 'Club Racer', t: 'Hot hatches, rain and your first item race', ref: 'ff', col: '#2a9dc0', pool: ['ff', 'fr', 'rally', 'muscle', 'retro', 'lite', 't86'], E: [
    { n: 'Rain on Neon', k: 'race', track: 'city', laps: 2, riv: 5, lv: 1, wx: 'wet', tod: 'night', pay: 12000 },
    { n: 'Steam and Mirrors', k: 'item', track: 'gey', laps: 2, riv: 7, lv: 0, pay: 11000 },
    { n: 'Dust Bowl', k: 'race', track: 'desert', laps: 2, riv: 7, lv: 1, pay: 13000 },
    { n: 'Coast Road Duel', k: 'duel', track: 'hwcoast', laps: 1, riv: 2, lv: 1, pay: 13000 },
    { n: 'Club Final', k: 'race', track: 'forest', laps: 3, riv: 7, lv: 1, pay: 26000, end: 1 }] },
  { n: 'National Series', t: 'Snow, night traffic and faster rivals', ref: 'gt', col: '#8d6bd8', pool: ['gt', 'drift', 'ev', 'suv', 'rally', 'muscle', 'fr', 'truck'], E: [
    { n: 'White Pass', k: 'race', track: 'alpine', laps: 2, riv: 7, lv: 1, wx: 'snow', pay: 24000 },
    { n: 'Rush Hour', k: 'road', track: 'hwcoast', cp: [2, 4, 6], dens: 2, tod: 'night', pay: 24000 },
    { n: 'Lantern Night', k: 'item', track: 'drm', laps: 2, riv: 7, lv: 1, tod: 'dusk', pay: 26000 },
    { n: 'Harbour After Dark', k: 'race', track: 'city', laps: 3, riv: 7, lv: 2, tod: 'night', pay: 30000 },
    { n: 'National Final', k: 'race', track: 'volcano', laps: 3, riv: 9, lv: 2, tod: 'dusk', pay: 65000, end: 1 }] },
  { n: 'World Tour', t: 'Supercars on the hardest circuits', ref: 'r9', col: '#d17636', pool: ['r9', 'awd', 'f2', 'gt', 'drift', 'ev', 'wasp'], E: [
    { n: 'Crater Run', k: 'race', track: 'volcano', laps: 3, riv: 7, lv: 2, wx: 'wet', pay: 48000 },
    { n: 'Two-Way Trouble', k: 'road', track: 'hwcity', cp: [3, 5, 7], two: true, pay: 46000 },
    { n: 'Something Behind You', k: 'void', track: 'rok', riv: 7, lv: 1, pay: 46000 },
    { n: 'Storm Front', k: 'race', track: 'coast', laps: 3, riv: 9, lv: 2, wx: 'wet', tod: 'night', pay: 55000 },
    { n: 'World Final', k: 'race', track: 'desert', laps: 5, riv: 9, lv: 2, tod: 'dusk', pay: 130000, end: 1 }] },
  { n: 'Apex League', t: 'The fastest cars and the best drivers', ref: 'v12', col: '#cc3b20', pool: ['v12', 'hyper', 'proto', 'f2', 'wasp', 'r9', 'awd'], E: [
    { n: 'Ice Kings', k: 'race', track: 'alpine', laps: 3, riv: 7, lv: 3, wx: 'snow', tod: 'night', pay: 85000 },
    { n: 'Bank Holiday', k: 'race', track: 'oval', laps: 5, riv: 9, lv: 3, pay: 85000 },
    { n: 'Event Horizon', k: 'void', track: 'neo', riv: 7, lv: 2, tod: 'night', pay: 85000 },
    { n: 'Midnight Three', k: 'duel', track: 'hwcity', laps: 2, riv: 3, lv: 3, tod: 'night', pay: 90000 },
    { n: 'Apex Final', k: 'race', track: 'sakura', laps: 5, riv: 9, lv: 3, tod: 'dusk', pay: 300000, end: 1 }] }
];
var Career = {
  START: ['kei', 't86', 'lite'], CASH: 5000, NEED: 6,
  fresh: function () { return { star: {}, ch: 0 }; },
  id: function (c, e) { return c + '.' + e; }, at: function (id) { var p = id.split('.'); return CAREER[p[0]] && CAREER[p[0]].E[p[1]]; },
  /* 這一章拿到幾顆星 */
  stars: function (S, c) { var n = 0; for (var i = 0; i < CAREER[c].E.length; i++) n += S.star[c + '.' + i] || 0; return n; },
  total: function (S) { var n = 0; for (var i = 0; i < CAREER.length; i++) n += this.stars(S, i); return n; },
  max: function () { return CAREER.reduce(function (a, c) { return a + c.E.length * 3; }, 0); },
  /* 上一章的決賽有星就開下一章；決賽要先在這一章拿到 NEED 顆星 */
  open: function (S, c) { return c === 0 || !!S.star[(c - 1) + '.' + (CAREER[c - 1].E.length - 1)]; },
  can: function (S, c, e) { return this.open(S, c) && (!CAREER[c].E[e].end || this.stars(S, c) >= this.NEED); },
  /* 名次、檢查點數、獎牌換成星星 */
  rate: function (E, v) { if (E.k === 'road') return E.cp.filter(function (x) { return v >= x; }).length; return E.riv < 3 ? v === 1 ? 3 : v === 2 && E.riv > 1 ? 1 : 0 : clamp(4 - v, 0, 3); },
  /* 記錄成績。回傳 { got 這次星數, add 新增的星, pay 獎金, next 新開的章節, gift 送的車 } */
  score: function (S, id, v) {
    var p = id.split('.'), c = +p[0], E = this.at(id), got = this.rate(E, v), old = S.star[id] || 0, was = c + 1 < CAREER.length && this.open(S, c + 1), add = Math.max(0, got - old); if (add) S.star[id] = got;
    return { got: got, add: add, pay: Math.round(E.pay * add / 3 / 100) * 100, next: c + 1 < CAREER.length && !was && this.open(S, c + 1) ? c + 1 : 0, gift: E.gift && !old && got ? E.gift : '' };
  },
  /* 下一場該跑哪一場：沒拿過星的優先，再來是還沒滿星的 */
  next: function (S) { var a = '', b = ''; for (var c = 0; c < CAREER.length; c++) for (var e = 0; e < CAREER[c].E.length; e++) if (this.can(S, c, e)) { var n = S.star[c + '.' + e] || 0; if (!n) a = a || c + '.' + e; else if (n < 3) b = b || c + '.' + e; } return a || b || '0.0'; }
};
