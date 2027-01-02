/* 匿名使用統計：讓作者知道有多少人在玩。看結果的後台是 stats.html。
   送什麼：一個隨機代號（這台裝置自己產生的金鑰，跟全球榜的身分不是同一把，兩邊對不起來）、裝置類型（手機／平板／電腦）、語言、
          從哪裡點進來（只分社群名稱，不記網址）、今天開了幾次、玩了哪些模式和地圖各幾場、跑完幾場、在比賽裡待了幾分鐘、
          載入花幾秒、平均每秒幾格、畫質級、車手等級、目前用哪台車、有沒有過教學、有沒有兌換過序號、第一次玩的日期、最近十四天哪幾天有玩。
   不送：暱稱、帳號、位置、按了什麼、成績。每人每天只留一筆（新的蓋掉舊的），放在全球榜用的同一批免費公開中繼站（world.js）。
   什麼時候送：只在選單、或頁面被收起來的時候。簽章要算幾十毫秒，比賽中不算。
   不送的情況：設定裡關掉、瀏覽器開了「不要追蹤」、在 Claude 頁面裡玩、不是 https。
   後台讀回來的東西（unpack）都當成陌生人寫的：欄位、範圍全部檢查過才收。這些數字誰都能偽造，只能看趨勢，不能當帳。 */

/* world.js（簽章和連線）只下載一次：全球榜和這裡共用。以前 game.js 自己載，兩邊各載一次的話 World 會被重設 */
var WorldLib = { st: 0, q: [],
  load: function (ok, bad) {
    var s = this; if (this.st === 2) return ok(); this.q.push([ok, bad]); if (this.st === 1) return; this.st = 1;
    var e = document.createElement('script'); e.src = 'world.js';
    e.onload = function () { s.st = 2; s.q.splice(0).forEach(function (f) { f[0](); }); };
    e.onerror = function () { s.st = 0; e.remove(); s.q.splice(0).forEach(function (f) { if (f[1]) f[1](); }); };
    document.body.appendChild(e);
  } };

var Stats = {
  KIND: 34722 /* 跟全球榜同一類（每人每個 d 只留最新一筆）：這一類五台中繼站都實際收過。兩邊用 t 標籤分開，互相讀不到 */, TAG: 'apexrush-st', VER: 52,
  GAP: 90000 /* 兩次送出至少隔這麼久 */, KEEP: 14 /* 記最近幾天有沒有玩 */,
  MODES: ['race', 'time', 'item', 'void', 'road', 'free', 'tut', 'career', 'cup', 'net'], DEVS: ['p', 't', 'd'], LANGS: ['zh', 'en'], TIERS: ['low', 'mid', 'high', 'ultra'],
  SRCS: ['th', 'ig', 'fb', 'ln', 'x', 'yt', 'dc', 'se', 'gh', 'ot', 'di'],
  S: null, dirty: false, last: 0, busy: false, p: 0, fn: 0, ft: 0, pk: '', lt: 0,

  // ── 日期（玩家自己的時區）
  day: function (t) { var d = new Date(t === undefined ? Date.now() : t); return '' + (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); },
  isDay: function (s) { return typeof s === 'string' && /^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(s); },
  /* b 比 a 晚幾天 */
  gap: function (a, b) { var f = function (s) { return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)); }; return Math.round((f(b) - f(a)) / 864e5); },
  int: function (v, lo, hi) { v = Math.round(+v); return v >= lo ? Math.min(v, hi) : lo; },

  // ── 存在這台裝置上的東西。raw 可能是舊的、壞的、被改過的
  blank: function (day) { return { sk: '', f: day, days: [], day: day, s: 0, w: 0, o: '', n: {}, m: {}, e: 0, fn: 0, ft: 0, x: 0 }; },
  load: function (raw, today) {
    var s = this, S = this.blank(today), k; raw = raw && typeof raw === 'object' ? raw : {};
    if (typeof raw.sk === 'string' && /^[0-9a-f]{64}$/.test(raw.sk)) S.sk = raw.sk; if (this.isDay(raw.f) && raw.f <= today) S.f = raw.f; S.x = raw.x ? 1 : 0;
    if (Array.isArray(raw.days)) S.days = raw.days.filter(function (d, i, a) { return s.isDay(d) && d < today && a.indexOf(d) === i; });
    if (this.isDay(raw.day) && raw.day <= today) {
      S.day = raw.day; S.s = this.int(raw.s, 0, 999); S.w = Math.min(600, Math.max(0, +raw.w || 0)); S.o = this.SRCS.indexOf(raw.o) < 0 ? '' : raw.o; S.e = this.int(raw.e, 0, 9999); S.fn = Math.max(0, +raw.fn || 0); S.ft = Math.max(0, +raw.ft || 0);
      for (k in raw.n || {}) if (this.MODES.indexOf(k) >= 0) S.n[k] = this.int(raw.n[k], 0, 9999);
      for (k in raw.m || {}) if (/^[a-z0-9]{2,8}$/.test(k) && Object.keys(S.m).length < 40) S.m[k] = this.int(raw.m[k], 0, 9999);
    }
    return this.roll(S, today);
  },
  /* 換日：昨天的數字收起來，只留「那天有玩」 */
  roll: function (S, today) {
    var s = this; if (S.day !== today) { if (S.s > 0 && S.days.indexOf(S.day) < 0) S.days.push(S.day); var sk = S.sk, f = S.f, d = S.days, x = S.x; S = this.blank(today); S.sk = sk; S.f = f; S.days = d; S.x = x; }
    S.days = S.days.filter(function (d) { var g = s.gap(d, today); return g > 0 && g < s.KEEP; }).sort(); return S;
  },
  /* 最近十四天哪幾天有玩：第 0 位是今天，第 1 位是昨天… */
  mask: function (S) { var s = this, b = 1; S.days.forEach(function (d) { var g = s.gap(d, S.day); if (g > 0 && g < s.KEEP) b |= 1 << g; }); return b; },

  // ── 打包和檢查
  /* G = 現在的設定和進度 { lang, q, lv, tut, cd, car, dev } */
  pack: function (S, G) {
    var m = {}, o; Object.keys(S.m).sort(function (a, b) { return S.m[b] - S.m[a] || (a < b ? -1 : 1); }).slice(0, 6).forEach(function (k) { m[k] = S.m[k]; });
    o = { v: 1, a: this.VER, f: S.f, b: this.mask(S), d: G.dev, l: G.lang, o: S.o || 'di', s: Math.max(1, S.s), t: Math.round(S.ft / 60000), w: Math.round(S.w * 10) / 10, q: G.q, fp: S.ft > 5000 ? Math.round(S.fn / (S.ft / 1000)) : 0, u: G.tut ? 1 : 0, lv: G.lv, cd: G.cd ? 1 : 0, n: S.n, e: S.e, m: m, c: G.car };
    if (S.x) o.x = 1; return JSON.stringify(o);
  },
  unpack: function (t) {
    var s = this, o, r, k, n = 0; if (typeof t !== 'string' || t.length < 2 || t.length > 700) return null; try { o = JSON.parse(t); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || o.v !== 1 || !this.isDay(o.f) || this.DEVS.indexOf(o.d) < 0) return null;
    r = { a: this.int(o.a, 0, 999), f: o.f, b: this.int(o.b, 1, (1 << this.KEEP) - 1) | 1, d: o.d, l: this.LANGS.indexOf(o.l) < 0 ? 'zh' : o.l, o: this.SRCS.indexOf(o.o) < 0 ? 'ot' : o.o, s: this.int(o.s, 1, 200), t: this.int(o.t, 0, 1440), w: Math.min(600, Math.max(0, +o.w || 0)),
      q: this.TIERS.indexOf(o.q) < 0 ? '' : o.q, fp: this.int(o.fp, 0, 240), u: o.u ? 1 : 0, lv: this.int(o.lv, 0, 99), cd: o.cd ? 1 : 0, n: {}, e: this.int(o.e, 0, 999), m: {}, c: typeof o.c === 'string' && /^[a-z0-9]{2,8}$/.test(o.c) ? o.c : '', x: o.x ? 1 : 0 };
    if (o.n && typeof o.n === 'object') for (k in o.n) if (this.MODES.indexOf(k) >= 0) r.n[k] = this.int(o.n[k], 0, 999);
    if (o.m && typeof o.m === 'object') for (k in o.m) if (/^[a-z0-9]{2,8}$/.test(k) && n++ < 8) r.m[k] = this.int(o.m[k], 0, 999);
    return r;
  },

  // ── 這台裝置是什麼、從哪裡來
  dev: function () { var c = matchMedia('(pointer:coarse)').matches, m = Math.min(screen.width, screen.height); return !c ? 'd' : m < 600 ? 'p' : 't'; },
  /* 最準的是連結自己帶的記號：貼文裡的網址加 ?from=th（ig、fb、ln、x、yt、dc 同理），點進來就算那個來源。
     沒帶的話：社群 App 內建瀏覽器會在 userAgent 放自己的名字（Threads 是 Barcelona：只查到第二手資料，未查證），查不到再看是從哪個網站連過來的 */
  src: function (ua, ref, qs) {
    var u = ua === undefined ? navigator.userAgent || '' : ua, r = '', q = /[?&]from=([a-z]{1,2})(&|$)/.exec(qs === undefined ? location.search : qs);
    if (q && q[1] !== 'di' && this.SRCS.indexOf(q[1]) >= 0) return q[1]; try { r = new URL(ref === undefined ? document.referrer : ref).hostname; } catch (e) { }
    return /Barcelona/.test(u) || /(^|\.)threads\.(net|com)$/.test(r) ? 'th' : /Instagram/.test(u) || /(^|\.)instagram\.com$/.test(r) ? 'ig' : /FBAN|FBAV|FB_IAB/.test(u) || /(^|\.)facebook\.com$/.test(r) ? 'fb' : /\bLine\//.test(u) ? 'ln'
      : /^(t\.co|(www\.)?x\.com|(www\.|mobile\.)?twitter\.com)$/.test(r) ? 'x' : /(^|\.)youtube\.com$|^youtu\.be$/.test(r) ? 'yt' : /(^|\.)discord(app)?\.com$/.test(r) ? 'dc' : /(^|\.)(google|bing|duckduckgo|yahoo)\./.test(r) ? 'se' : /(^|\.)github\.(com|io)$/.test(r) && r !== location.hostname ? 'gh' : r && r !== location.hostname ? 'ot' : 'di';
  },

  // ── 遊戲叫的
  /* o = { get(), set(S), mode(), info(), off() } */
  init: function (o) {
    var s = this, q = location.search; this.get = o.get; this.set = o.set; this.mode = o.mode; this.info = o.info; this.off = o.off; this.S = this.load(this.get(), this.day());
    if (/[?&]st=test\b/.test(q)) this.S.x = 1; else if (/[?&]st=real\b/.test(q)) this.S.x = 0; /* 自己的裝置開一次 ?st=test，之後就不算進人數（?st=real 改回來） */
    document.addEventListener('visibilitychange', function () { if (document.hidden) { s.keep(); s.save(); if (s.dirty && Date.now() - s.last > s.GAP) s.sync(true); } });
    return this;
  },
  now: function () { if (!this.S) return null; if (this.S.day !== this.day()) { this.keep(); this.S = this.roll(this.S, this.day()); this.S.s = 1; } return this.S; },
  save: function () { if (this.S && this.set) this.set(this.S); },
  /* 第一次到選單：ms = 從打開網頁算起過了多久 */
  boot: function (ms) { var S = this.now(); if (!S) return; S.s++; if (!S.w) S.w = Math.min(600, Math.max(.1, ms / 1000)); if (!S.o || S.o === 'di') S.o = this.src(); this.dirty = true; this.save(); this.later(6000); },
  start: function (kind, track) { var S = this.now(); if (!S) return; if (this.MODES.indexOf(kind) < 0) kind = 'race'; S.n[kind] = (S.n[kind] || 0) + 1; if (/^[a-z0-9]{2,8}$/.test(track)) S.m[track] = (S.m[track] || 0) + 1; this.dirty = true; },
  end: function () { var S = this.now(); if (!S) return; S.e++; this.dirty = true; this.keep(); this.save(); },
  menu: function () { if (!this.S) return; this.keep(); this.save(); if (this.dirty) this.later(3000); },
  /* 每一格叫一次：racing = 正在比賽、沒暫停、頁面看得到 */
  frame: function (racing) { var n = performance.now(), d = n - this.p; this.p = n; if (racing && d > 0 && d < 1000) { this.fn++; this.ft += d; } },
  keep: function () { if (this.S && this.ft) { this.S.fn += this.fn; this.S.ft += this.ft; this.dirty = true; } this.fn = this.ft = 0; },
  later: function (ms) { var s = this; clearTimeout(this.lt); this.lt = setTimeout(function () { if (!s.dirty) return; if (s.mode() === 'menu' || document.hidden) s.sync(); else s.later(20000); }, ms); },

  // ── 送出
  local: function () { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname); },
  /* 本機測試用：apex.stdev 放一台假的中繼站（只在 localhost 有效，正式網址上不看） */
  devU: function () { try { var u = this.local() && localStorage.getItem('apex.stdev'); return u && /^ws:\/\/127\.0\.0\.1:\d{2,5}$/.test(u) ? u : ''; } catch (e) { return ''; } },
  can: function () {
    if (this.off && this.off()) return false; if (typeof WebSocket !== 'function' || window.claude && window.claude.use) return false;
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return false; return this.local() ? !!this.devU() : location.protocol === 'https:';
  },
  rnd: function () { var B = new Uint8Array(32); crypto.getRandomValues(B); return Schnorr.hex(B); },
  event: function () {
    var S = this.S, G = this.info(), e; G.dev = this.dev(); if (!Schnorr.ok(S.sk)) { do S.sk = this.rnd(); while (!Schnorr.ok(S.sk)); this.pk = ''; this.save(); /* 馬上存：不然送到一半關掉網頁，下次又算成新的一個人 */ } if (!this.pk) this.pk = Schnorr.pub(S.sk);
    e = { pubkey: this.pk, created_at: Math.floor(Date.now() / 1000), kind: this.KIND, tags: [['d', 'st-' + S.day], ['t', this.TAG], ['t', this.TAG + '-' + S.day], ['alt', 'Apex Rush anonymous play stats']], content: this.pack(S, G) };
    e.id = Schnorr.sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); e.sig = Schnorr.sign(e.id, S.sk, this.rnd()); return e;
  },
  sync: function (now) {
    var s = this; if (!this.now() || this.busy || !this.dirty || !this.can()) return; if (!now && Date.now() - this.last < this.GAP) return this.later(this.GAP - (Date.now() - this.last) + 500); this.busy = true; this.keep();
    WorldLib.load(function () {
      var e, L, left, ok = 0, fin = 0, t, end = function () { if (fin) return; fin = 1; clearTimeout(t); L.forEach(function (l) { l.drop(); }); s.busy = false; s.last = Date.now(); if (!ok) s.dirty = true; s.save(); };
      try { e = s.event(); } catch (x) { s.busy = false; s.last = Date.now(); return; }
      L = (s.devU() ? [s.devU()] : World.URLS).map(function (u) { return new WLink(u); }); left = L.length; s.dirty = false; t = setTimeout(end, 9000);
      L.forEach(function (l) { l.put(e, function (g) { if (g) ok++; if (!--left) end(); else if (g && ok === 1 && !fin) { clearTimeout(t); t = setTimeout(end, 2500); } }); }); /* 有一台收下之後，其他的最多再等 2.5 秒 */
    }, function () { s.busy = false; s.last = Date.now(); });
  }
};
