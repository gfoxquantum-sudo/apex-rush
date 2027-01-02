/* 匿名人數統計的規則測試：jsc world.js stats.js test-stats.js
   只測規則（換日、打包、檢查、簽章），不連線。 */
var bad = 0; function ck(n, ok, x) { print((ok ? '  OK  ' : '  壞  ') + n + (x === undefined ? '' : '：' + x)); if (!ok) bad++; }
var seed = 11, crypto = { getRandomValues: function (B) { for (var i = 0; i < B.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1 | 0; B[i] = seed >>> 11; } return B; } };
function URL(u) { var m = /^https?:\/\/([^\/:?#]+)/.exec(u); if (!m) throw new TypeError('bad'); this.hostname = m[1]; }
var window = this, WebSocket = function () { }; var location = { hostname: 'gfoxquantum-sudo.github.io', protocol: 'https:', search: '' }, navigator = { userAgent: '' }, document = { referrer: '' };
var G = { lang: 'zh', q: 'mid', lv: 3, tut: true, cd: false, car: 'kei', dev: 'p' }, S, o, e, i;

print('== 日期');
ck('日期寫成八位數', Stats.day(new Date(2027, 0, 2, 23, 59).getTime()) === '20270102' && Stats.day(new Date(2027, 11, 31).getTime()) === '20271231');
ck('只收合理的日期', Stats.isDay('20270102') && !Stats.isDay('20271302') && !Stats.isDay('20270132') && !Stats.isDay('2027012') && !Stats.isDay(20270102) && !Stats.isDay('19990101'));
ck('隔幾天：跨月、跨年都對', Stats.gap('20270102', '20270103') === 1 && Stats.gap('20261231', '20270102') === 2 && Stats.gap('20270131', '20270301') === 29 && Stats.gap('20270105', '20270102') === -3);

print('== 存檔');
S = Stats.load(null, '20270102'); ck('第一次：今天是第一天，全部是零', S.f === '20270102' && S.day === '20270102' && S.s === 0 && S.days.length === 0 && S.e === 0 && !S.sk);
S.s = 2; S.w = 6.4; S.o = 'th'; S.n = { race: 3, item: 1 }; S.m = { forest: 3, gey: 1 }; S.e = 2; S.fn = 6000; S.ft = 120000; S.sk = 'a'.repeat(64);
var T = Stats.load(JSON.parse(JSON.stringify(S)), '20270102'); ck('同一天再打開：數字都還在', T.s === 2 && T.w === 6.4 && T.o === 'th' && T.n.race === 3 && T.m.gey === 1 && T.e === 2 && T.ft === 120000 && T.sk === S.sk);
T = Stats.load(JSON.parse(JSON.stringify(S)), '20270103'); ck('隔天打開：昨天收進「有玩的日子」，今天從零開始，代號和第一天不變', T.day === '20270103' && T.s === 0 && T.e === 0 && !T.n.race && T.days.join() === '20270102' && T.f === '20270102' && T.sk === S.sk);
T.s = 1; T = Stats.load(JSON.parse(JSON.stringify(T)), '20270110'); ck('再過一週：兩天都記著', T.days.join() === '20270102,20270103' && T.day === '20270110');
ck('最近十四天的記號：今天、7 天前、8 天前', Stats.mask(T) === (1 | 1 << 7 | 1 << 8), Stats.mask(T));
T.s = 1; T = Stats.load(JSON.parse(JSON.stringify(T)), '20270116'); ck('超過十四天的日子丟掉', T.days.join() === '20270103,20270110', T.days.join());
T = Stats.load({ sk: 'zz', f: '20990101', day: '20270102', s: -5, w: 1e9, o: '<b>', e: 'x', n: { race: 1e9, hack: 3 }, m: { 'a b': 1, ok1: 2 }, days: ['20270101', '20270101', 'x', '20270102', '20280101'] }, '20270102');
ck('壞掉、被改過的存檔：每一欄都拉回合理範圍', T.sk === '' && T.f === '20270102' && T.s === 0 && T.w === 600 && T.o === '' && T.e === 0 && T.n.race === 9999 && !('hack' in T.n) && !('a b' in T.m) && T.m.ok1 === 2 && T.days.join() === '20270101', JSON.stringify(T));
S = Stats.load({ day: '20270101', s: 0, f: '20270101' }, '20270102'); ck('昨天只打開、沒到選單：不算有玩', S.days.length === 0);

print('== 打包和檢查');
S = Stats.load(null, '20270102'); S.s = 2; S.w = 6.44; S.o = 'th'; S.n = { race: 3, item: 1 }; S.e = 2; S.fn = 6000; S.ft = 120000; S.days = ['20270101']; S.m = { a1: 1, b2: 9, c3: 3, d4: 4, e5: 5, f6: 6, g7: 7, h8: 8 };
var c = Stats.pack(S, G); o = Stats.unpack(c);
ck('打包再讀回來一樣', o && o.f === '20270102' && o.b === 3 && o.d === 'p' && o.l === 'zh' && o.o === 'th' && o.s === 2 && o.t === 2 && o.w === 6.4 && o.q === 'mid' && o.fp === 50 && o.u === 1 && o.lv === 3 && o.cd === 0 && o.n.race === 3 && o.n.item === 1 && o.e === 2 && o.c === 'kei' && o.x === 0, c);
ck('地圖只送玩最多的六張', Object.keys(o.m).length === 6 && o.m.b2 === 9 && !('a1' in o.m) && !('c3' in o.m));
ck('一筆不超過 400 個字', c.length < 400, c.length);
ck('沒有名字、時間、網址這類欄位', Object.keys(JSON.parse(c)).sort().join() === 'a,b,c,cd,d,e,f,fp,l,lv,m,n,o,q,s,t,u,v,w');
S.x = 1; ck('自己的測試裝置有記號', Stats.unpack(Stats.pack(S, G)).x === 1); S.x = 0;
S.ft = 3000; S.fn = 10; ck('跑不到五秒不報每秒幾格', Stats.unpack(Stats.pack(S, G)).fp === 0);
ck('亂寫的不收', Stats.unpack('') === null && Stats.unpack('{') === null && Stats.unpack('[]') === null && Stats.unpack('{"v":2,"f":"20270102","d":"p"}') === null && Stats.unpack('{"v":1,"f":"2027","d":"p"}') === null && Stats.unpack('{"v":1,"f":"20270102","d":"watch"}') === null && Stats.unpack(12) === null && Stats.unpack('{"v":1,"f":"20270102","d":"p","pad":"' + 'x'.repeat(700) + '"}') === null);
o = Stats.unpack('{"v":1,"f":"20270102","d":"t","l":"<script>","o":"evil","s":1e9,"t":-4,"w":"9e9","q":"max","fp":9999,"lv":"x","n":{"race":-3,"time":1e9,"__proto__x":1},"m":{"<img>":1,"forest":2},"e":1e9,"c":"<x>","b":99999999}');
ck('範圍外的數字和字串都拉回來', o && o.l === 'zh' && o.o === 'ot' && o.s === 200 && o.t === 0 && o.w === 600 && o.q === '' && o.fp === 240 && o.lv === 0 && o.n.race === 0 && o.n.time === 999 && Object.keys(o.n).length === 2 && Object.keys(o.m).join() === 'forest' && o.e === 999 && o.c === '' && o.b === (1 << 14) - 1, JSON.stringify(o));

print('== 從哪裡來');
ck('Threads App 裡打開', Stats.src('Mozilla/5.0 (iPhone) Barcelona 300.0', '') === 'th'); ck('Instagram App 裡打開', Stats.src('Mozilla/5.0 Instagram 300.0', '') === 'ig'); ck('LINE 裡打開', Stats.src('Mozilla/5.0 Safari Line/13.1', '') === 'ln');
ck('從 Threads 網站連過來', Stats.src('', 'https://www.threads.com/@x/post/1') === 'th' && Stats.src('', 'https://l.threads.com/') === 'th');
ck('搜尋、YouTube、其他網站', Stats.src('', 'https://www.google.com/') === 'se' && Stats.src('', 'https://www.youtube.com/watch') === 'yt' && Stats.src('', 'https://example.org/a') === 'ot');
ck('直接打網址、站內重新整理算直接', Stats.src('', '') === 'di' && Stats.src('', 'https://gfoxquantum-sudo.github.io/apex-rush/') === 'di');
ck('連結帶 ?from= 的最優先，亂寫的不理', Stats.src('', '', '?from=th') === 'th' && Stats.src('Instagram', 'https://www.google.com/', '?st=test&from=yt') === 'yt' && Stats.src('', '', '?from=zz') === 'di' && Stats.src('', '', '?from=di') === 'di' && Stats.src('Instagram', '', '?from=<b>') === 'ig' && Stats.src('', '', '?xfrom=th') === 'di' && Stats.src('', '', '?from=thx') === 'di');
ck('不會把假的相似網域算進去', Stats.src('', 'https://notthreads.com/') === 'ot' && Stats.src('', 'https://x.com.evil.tw/') === 'ot');

print('== 計數');
var box = null, md = 'menu'; Stats.day = function () { return '20270102'; }; document.addEventListener = function () { }; var matchMedia = function () { return { matches: true }; }, screen = { width: 390, height: 844 }, setTimeout = function () { return 1; }, clearTimeout = function () { }, performance = { t: 0, now: function () { return this.t; } }, localStorage = { getItem: function () { return null; } };
Stats.init({ get: function () { return box; }, set: function (s) { box = JSON.parse(JSON.stringify(s)); }, mode: function () { return md; }, off: function () { return false; }, info: function () { return { lang: 'zh', q: 'mid', lv: 3, tut: true, cd: true, car: 'kei' }; } });
navigator.userAgent = 'Barcelona'; Stats.boot(7300); ck('到選單：開啟一次、記下載入秒數和來源、存起來', box && box.s === 1 && box.w === 7.3 && box.o === 'th');
Stats.boot(2000); ck('同一天再開一次：次數加一，載入秒數留第一次的', box.s === 2 && box.w === 7.3);
Stats.start('race', 'forest'); Stats.start('race', 'forest'); Stats.start('career', 'city'); Stats.start('weird', 'x y'); for (i = 0; i < 601; i++) { performance.t += 1000 / 60; Stats.frame(i > 0); } performance.t += 5000; Stats.frame(true); Stats.end();
ck('開始三種比賽、跑完一場', box.n.race === 3 && box.n.career === 1 && box.m.forest === 2 && box.m.city === 1 && !('x y' in box.m) && box.e === 1, JSON.stringify(box));
ck('比賽中的格數有算進去，卡住超過一秒的那一格不算', box.fn === 600 && Math.abs(box.ft - 10000) < 1, box.fn + ' ' + box.ft);
Stats.day = function () { return '20270103'; }; Stats.start('time', 'oval'); Stats.menu(); ck('玩到過午夜：換成新的一天', box.day === '20270103' && box.s === 1 && box.n.time === 1 && !box.n.race && box.days.join() === '20270102');

print('== 簽章');
e = Stats.event(); ck('代號是這台裝置自己產生的金鑰，而且馬上存起來', Schnorr.ok(box.sk) && e.pubkey === Schnorr.pub(box.sk));
ck('簽章驗得過', e.id === Schnorr.sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])) && Schnorr.check(e.id, e.pubkey, e.sig));
ck('標籤：這一天一筆、整體和當天各一個', e.kind === 34722 && e.tags[0].join() === 'd,st-20270103' && e.tags[1].join() === 't,apexrush-st' && e.tags[2].join() === 't,apexrush-st-20270103');
o = Stats.unpack(e.content); ck('內容讀得回來：手機、有兌換、昨天也有玩', o && o.d === 'p' && o.cd === 1 && o.b === 3 && o.n.time === 1 && o.f === '20270102');
var e2 = Stats.event(); ck('同一台裝置每次都是同一個代號', e2.pubkey === e.pubkey);
ck('全球榜讀不到這種紀錄（標籤不同、格式不同）', typeof World === 'object' && World.TAG + 'forest-dry' !== e.tags[1][1]);
location.hostname = 'localhost'; ck('本機沒設測試站就不送', Stats.can() === false); location.hostname = 'gfoxquantum-sudo.github.io';
ck('正式網址會送', Stats.can() === true); navigator.doNotTrack = '1'; ck('瀏覽器開了不要追蹤就不送', Stats.can() === false); navigator.doNotTrack = null;
Stats.off = function () { return true; }; ck('設定關掉就不送', Stats.can() === false); Stats.off = function () { return false; };
this.claude = { use: 1 }; ck('在 Claude 頁面裡不送', Stats.can() === false);
print(bad ? bad + ' 項失敗' : '全部通過');
