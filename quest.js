/* 兩台飛行車的任務。只有規則：先達成三個條件 → 收集品才會出現在小捷徑上 → 集滿八個 → 贏一場對決 → 自己領車。
   收集過的記在存檔裡，之後那條路上就不會再放。 */
var QUEST = {
  sky: { key: 'shard', at: ['gey', 'bay', 'rok', 'sno', 'lav', 'neo', 'drm', 'sto'], item: 1, tasks: [['lv', 'Reach driver level 10', 10], ['iw', 'Win 6 item races', 6], ['lp', 'Jump 20 broken roads', 20]] },
  vapor: { key: 'frost', at: ['forest', 'coast', 'alpine', 'city', 'sakura', 'desert', 'volcano', 'oval'], item: 0, tasks: [['sky', 'Own the Skyray X4', 1], ['rw', 'Win 10 circuit races', 10], ['ch', 'Finish 3 career chapters', 3]] }
};
var Quest = {
  got: function (p, id) { var L = p[QUEST[id].key]; return L && typeof L === 'object' ? L : {}; },
  n: function (p, id) { var L = this.got(p, id); return QUEST[id].at.filter(function (k) { return L[k]; }).length; },
  /* 目前進度；沒有另外記的（等級、擁有的車、生涯章節）直接從存檔算 */
  val: function (p, t) { var q = p.q || {}; return t === 'lv' ? Prog.at(p.xp || 0).l : t === 'sky' ? (p.own && p.own.sky ? 1 : 0) : t === 'ch' ? this.chapters(p) : q[t] || 0; },
  chapters: function (p) { var S = p.car && p.car.star || {}; return typeof CAREER === 'undefined' ? 0 : CAREER.filter(function (c, i) { var L = c.E || c.L || []; return S[i + '.' + (L.length - 1)] > 0; }).length; },
  tasks: function (p, id) { var s = this; return QUEST[id].tasks.map(function (t) { var v = Math.min(t[2], s.val(p, t[0])); return { n: t[1], v: v, of: t[2], ok: v >= t[2] }; }); },
  /* 舊存檔已經撿過的人不用再補條件 */
  open: function (p, id) { return this.n(p, id) > 0 || this.tasks(p, id).every(function (t) { return t.ok; }); },
  /* 0 條件還沒達成、1 收集中、2 可以對決、3 贏了等著領、4 已經是你的 */
  stage: function (p, id) { return p.own && p.own[id] ? 4 : Box.find(p, 'car', id) ? 3 : this.n(p, id) >= 8 ? 2 : this.open(p, id) ? 1 : 0; },
  add: function (p, t, n) { var q = p.q || (p.q = {}); q[t] = (q[t] || 0) + (n || 1); },
  /* 這張地圖現在該不該放收集品：回傳車的 id 或空字串 */
  here: function (p, track, item) { for (var id in QUEST) { var Q = QUEST[id]; if (!Q.item === !item && Q.at.indexOf(track) >= 0 && !(p.own && p.own[id]) && !this.got(p, id)[track] && this.open(p, id)) return id; } return ''; },
  take: function (p, id, track) { var k = QUEST[id].key, L = p[k] = this.got(p, id); if (L[track]) return 0; L[track] = 1; return this.n(p, id); }
};
