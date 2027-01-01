/* 車手等級、每日任務、集章、加速火焰收藏。只有規則和數字。
   原則：全部靠玩就拿得到、只影響外觀和獎金、沒有抽獎、少玩一天也不會倒扣或歸零。 */
var LEVELS = (function () {
  var L = [null, null], T = { 2: 'ember', 4: 'mint', 7: 'sakura', 10: 'neon', 14: 'gold', 18: 'ice', 22: 'toxic', 26: 'void', 31: 'magma', 36: 'comet', 40: 'rainbow' }, N = { 3: 'Weekend Racer', 6: 'Corner Hunter', 9: 'Slide Artist', 13: 'Night Runner', 17: 'Rain Master', 21: 'Track Boss', 25: 'Boost Addict', 30: 'Untouchable', 35: 'Legend', 39: 'Apex Predator' };
  for (var i = 2; i <= 40; i++) L[i] = T[i] ? { k: 'trail', v: T[i] } : N[i] ? { k: 'title', v: N[i] } : { k: 'cash', v: (6 + i * 1.5 | 0) * 1000 }; return L;
})();
/* 獎勵箱：達成的獎勵先放進來，玩家自己按「領取」才會到手。永遠不會過期。
   k：lv 等級、ms 每日任務、st 集章、go 挑戰、car 整台車 */
var Box = {
  list: function (p) { if (!Array.isArray(p.box)) p.box = []; return p.box; },
  put: function (p, o) { p.boxN = (p.boxN || 0) + 1; o.i = p.boxN; this.list(p).push(o); return o; },
  find: function (p, k, v) { return this.list(p).find(function (o) { return o && o.k === k && (o.v === v); }); },
  cash: function (o) { return o.k === 'lv' ? LEVELS[o.v] && LEVELS[o.v].k === 'cash' ? LEVELS[o.v].v : 0 : o.cr || 0; },
  /* 領一個；回傳領到的東西，已經領過就是 null */
  take: function (p, i) { var L = this.list(p), j = L.findIndex(function (o) { return o && o.i === i; }); if (j < 0) return null; var o = L.splice(j, 1)[0]; p.cr += this.cash(o); if (o.k === 'car') p.own[o.v] = 1; return o; }
};
var Prog = {
  MAX: 40, need: function (l) { return 260 + l * 70; }, // 從 l 級升到 l+1 級需要的經驗
  at: function (xp) { var l = 1; while (l < this.MAX && xp >= this.need(l)) { xp -= this.need(l); l++; } return { l: l, xp: l >= this.MAX ? 0 : xp, need: this.need(l) }; },
  /* 加經驗，回傳這次升到的每一級和獎勵 */
  gain: function (p, n) { var a = this.at(p.xp || 0).l, out = [], b, i; p.xp = (p.xp || 0) + Math.max(0, Math.round(n)); b = this.at(p.xp).l; for (i = a + 1; i <= b; i++) { out.push({ l: i, r: LEVELS[i] }); Box.put(p, { k: 'lv', v: i }); } return out; },
  has: function (p, trail) { if (!trail) return true; var l = this.at(p.xp || 0).l; for (var i = 2; i <= l; i++) if (LEVELS[i].k === 'trail' && LEVELS[i].v === trail) return !Box.find(p, 'lv', i); return false; },
  titles: function (p) { var l = this.at(p.xp || 0).l, T = ['Rookie Driver']; for (var i = 2; i <= l; i++) if (LEVELS[i].k === 'title' && !Box.find(p, 'lv', i)) T.push(LEVELS[i].v); return T; },
  next: function (l, k) { for (var i = l + 1; i <= this.MAX; i++) if (LEVELS[i].k === k) return i; return 0; },
  /* 一場比賽的經驗：跑得久、名次好就多，最後一名也有 */
  race: function (sec, p, n) { return Math.round(70 + Math.min(sec, 420) * .7 + (n > 1 ? 170 * (n - p) / (n - 1) : 60) + (p === 1 && n > 1 ? 60 : 0)); }
};
/* 道具賽地圖：第一張免費，之後照順序用獎金一張一張解鎖，越後面越難也越貴 */
var MAPS = {
  list: ['gey', 'bay', 'drm', 'sno', 'rok', 'neo', 'lav', 'sto'], price: [0, 20000, 35000, 55000, 80000, 110000, 150000, 200000], lv: [0, 1, 1, 1, 2, 2, 3, 3], LV: ['Gentle', 'Tricky', 'Tough', 'Brutal'],
  /* 舊存檔：已經在那張圖撿到星屑的，直接算解鎖過 */
  init: function (p) { if (p.maps && typeof p.maps === 'object') return; p.maps = {}; for (var k in p.shard || {}) if (p.shard[k]) p.maps[k] = 1; },
  has: function (p, k) { return this.list.indexOf(k) < 1 || !!(p.maps && p.maps[k]); }, cost: function (k) { return this.price[this.list.indexOf(k)] || 0; },
  next: function (p) { var s = this; return this.list.find(function (k) { return !s.has(p, k); }) || ''; },
  /* 只能買下一張；錢不夠或跳著買都不會扣錢 */
  buy: function (p, k) { if (!k || this.next(p) !== k || p.cr < this.cost(k)) return false; p.cr -= this.cost(k); p.maps[k] = 1; return true; }
};
/* 比賽獎金：照花的時間給，難的、要花錢解鎖的圖給得多。
   PAR 是每張圖一圈的標準秒數（用賽道物理算出來的，test-pay.js 會核對），所以短圈的圖不能拿來刷錢。 */
var Pay = {
  PAR: { forest: 77, coast: 86, alpine: 97, city: 77, sakura: 97, desert: 93, volcano: 92, oval: 48, gey: 114, bay: 117, rok: 128, sno: 123, lav: 121, neo: 124, drm: 121, sto: 125, hwcity: 81, hwcoast: 79 },
  K: { alpine: 1.12, volcano: 1.12, city: 1.05, sakura: 1.05, desert: 1.05, oval: .92 }, LV: [.75, 1, 1.45, 2.05], PF: [1, .78, .63, .52, .44, .38, .34, .32, .31, .3], RATE: 7400, ITEM: 6500, ROAD: 8200,
  /* 道具地圖照解鎖順序，一張比一張多 */
  k: function (t) { var i = MAPS.list.indexOf(t); return i >= 0 ? 1 + .13 * i : this.K[t] || 1; },
  min: function (t, laps) { return (this.PAR[t] || 90) * laps / 60 + .4; },
  place: function (p) { return this.PF[Math.min(p, this.PF.length) - 1]; },
  /* 名次獎金。o = { t 地圖, laps, p 名次, n 車數, lv 難度, net 連線 }；和朋友比賽人少也不會變少 */
  finish: function (o) { var rate = MAPS.list.indexOf(o.t) >= 0 ? this.ITEM : /^hw/.test(o.t) ? this.ROAD : this.RATE; return Math.round(rate * this.min(o.t, o.laps) * this.k(o.t) * this.place(o.p) * (o.net ? 1.2 : this.LV[o.lv]) * (.75 + .06 * (o.net ? 6 : o.n))); },
  clean: function (t, laps) { return Math.round(1100 * this.min(t, laps) * this.k(t)); },
  /* 計時賽每次破自己的紀錄：跑得越接近這台車的實力，拿得越多。故意慢慢跑再一點一點進步划不來 */
  time: function (t, sec, par) { return Math.round(this.RATE * (this.PAR[t] || 90) / 60 * this.k(t) * Math.min(1, Math.max(.08, (par / sec - .7) / .25))); }
};
/* 玩法依車手等級一個一個打開。第一級只有生涯 */
var UNLOCK = { career: 1, item: 1, race: 2, free: 2, sNet: 3, cup: 5, time: 6, road: 7, void: 8 }, UNLOCK_N = { race: 'Quick Race', free: 'Free Drive', sNet: 'Race Friends', item: 'Boost Brawl', cup: 'Championship', time: 'Time Trial', road: 'Highway Rush', void: 'Void Escape' };
/* 每日任務：同一天每次打開都一樣，過了午夜（玩家當地時間）換三個新的 */
var MISSIONS = [
  ['race', 'Finish 3 races', 3, 0], ['pod', 'Finish on the podium twice', 2, 0], ['km', 'Drive 15 km', 15, 0], ['xp', 'Earn 700 XP', 700, 0],
  ['box', 'Open 12 item boxes', 12, 1], ['mini', 'Release 10 drift boosts', 10, 1], ['big', 'Release 3 purple drift boosts', 3, 1], ['ihit', 'Hit 4 rivals with items', 4, 1], ['coin', 'Collect 40 coins', 40, 1], ['trick', 'Land 3 jump tricks', 3, 1], ['iwin', 'Win an item race', 1, 1],
  ['near', 'Get 20 near misses', 20, 2], ['esc', 'Slip away from the void twice', 2, 2], ['vwin', 'Be the last car standing', 1, 2], ['rwin', 'Win a circuit race', 1, 2], ['cp', 'Pass 4 highway checkpoints', 4, 2]
];
var Daily = {
  PAY: 6000, XP: 120, ALL: 10000, up: function (p) { return 1 + .05 * (Prog.at(p.xp || 0).l - 1); }, /* 等級越高，每日任務和集章的獎金跟著變多 */ CARD: { 3: 15000, 7: 40000 },
  key: function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
  /* 還沒解鎖的玩法不出任務（黑洞大逃亡要等級 8，新玩家抽到就永遠做不完）。game.js 會換成真正的判斷，輸入優惠代碼全開的人也算解鎖 */
  NEED: { esc: 'void', vwin: 'void' }, shut: function (p, g) { return (UNLOCK[g] || 1) > Prog.at(p.xp || 0).l; },
  pick: function (key, no) { var h = 2166136261, i; for (i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0; return [0, 1, 2].map(function (g) { var L = MISSIONS.filter(function (m) { return m[3] === g && !(no && no(m[0])); }); h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return L[h % L.length][0]; }); },
  /* 換日：任務重抽；集章只會前進，中間隔幾天沒玩也不會歸零 */
  roll: function (p, d) { var k = this.key(d), D = p.daily, s = this, no = function (id) { return !!s.NEED[id] && s.shut(p, s.NEED[id]); }; if (D && D.d === k && Array.isArray(D.m)) { D.m.forEach(function (m, i) { if (!m[2] && no(m[0])) D.m[i] = [s.pick(k, no)[i], 0, 0]; }); return D; } return p.daily = { d: k, m: this.pick(k, no).map(function (id) { return [id, 0, 0]; }), all: 0, st: D && D.st || 0, on: 0 }; },
  of: function (id) { return MISSIONS.find(function (m) { return m[0] === id; }); },
  /* 記一筆進度，回傳剛完成的項目 [{ n, cr, xp }] */
  add: function (p, d, id, n) {
    var D = this.roll(p, d), out = [], s = this; if (!(n > 0)) return out; D.m.forEach(function (m) { if (m[0] !== id || m[2]) return; var M = s.of(id); m[1] = Math.min(M[2], m[1] + n); if (m[1] >= M[2] - 1e-6) { m[2] = 1; var c = Math.round(s.PAY * s.up(p) / 100) * 100; Box.put(p, { k: 'ms', v: id, n: M[1], cr: c }); out.push({ n: M[1], cr: c, xp: s.XP }); } });
    if (!D.all && D.m.every(function (m) { return m[2]; })) { D.all = 1; var a = Math.round(s.ALL * s.up(p) / 100) * 100; Box.put(p, { k: 'ms', v: 'all', n: 'All three daily missions', cr: a }); out.push({ n: 'All three daily missions', cr: a, xp: 0 }); } return out;
  },
  /* 今天第一次跑完一場：蓋一個章，第 3 和第 7 個有獎金，蓋滿七個換新卡 */
  stamp: function (p, d) { var D = this.roll(p, d); if (D.on) return null; D.on = 1; D.st = D.st % 7 + 1; var c = Math.round((this.CARD[D.st] || 0) * this.up(p) / 100) * 100; if (c) Box.put(p, { k: 'st', v: D.st, cr: c }); return { st: D.st, cr: c }; }
};
