/* 連線對戰測試：房間流程、髒資料、以及在延遲／抖動／掉包下，對手的車離真實位置多遠。
   執行：jsc physics.js fly.js track.js ai.js pit.js parts.js replay.js wheel.js net.js test-net.js */
var bad = 0; function ok(c, t) { if (!c) { bad++; print('  ✗ ' + t); } }
if (typeof setInterval === 'undefined') { setInterval = function () { return 1; }; clearInterval = function () { }; }
var ids = 0; PadLink.code = function () { return 'player' + String(10 + ids++); };
// 假的房間：訊息直接互送，可以掉包
var hub = [], loss = 0; function linker(host, code, cb) { var L = { id: 'p' + hub.length, cb: cb, send: function (a, f) { var s = JSON.stringify(Object.assign({}, a ? { a: a } : {}, f ? { f: f } : {})); hub.forEach(function (o) { if (o !== L && Math.random() >= loss) o.cb.msg(L.id, JSON.parse(s)); }); }, close: function () { hub.splice(hub.indexOf(L), 1); hub.forEach(function (o) { o.cb.gone(L.id); }); } }; hub.push(L); return L; }
function mk() { return Object.assign({}, Net, { P: [], linker: linker, ev: [], on: function (e, x) { this.ev.push([e, x]); } }); }
var info = function (n) { return { n: n, c: 'gt', p: '#ff0000', r: '', l: '', tm: {}, tg: 'clock' }; }, cfg = { track: 'forest', wx: 'dry', tod: 'day', laps: 2, use: 'long', dmg: 'full', bal: true };
var H = mk(), A = mk(), B = mk(), all = [H, A, B], beat = function (n) { for (var i = 0; i < n; i++) all.forEach(function (x) { if (x.link) x.beat(); }); };
loss = .3; H.open(true, 'abcdefgh', info('Host')); H.set('on'); H.put({ cfg: cfg }); A.open(false, 'abcdefgh', info('<img src=x onerror=1>')); A.set('on'); B.open(false, 'abcdefgh', info('小明')); B.set('on'); beat(60);
ok(H.list().length === 3 && A.list().length === 3 && B.list().length === 3, '三個人都看得到彼此'); ok(H.list().every(function (p) { return !/[<>&"']/.test(p.n); }) || !/</.test(A.list().map(function (p) { return p === A.me ? '' : p.n; }).join('')), '名字已過濾'); ok(H.list()[0].i === H.me.i, '房主排第一'); ok(A.boss().a.cfg.track === 'forest', '收到賽事設定');
ok(H.begin(), '開始'); beat(40); var g = function (x) { return x.ev.filter(function (e) { return e[0] === 'go'; }).length; }; ok(g(H) === 1 && g(A) === 1 && g(B) === 1, '每人只收到一次開始 ' + [g(H), g(A), g(B)]); ok(!A.ready(), '還沒全部載入前不開始'); [H, A].forEach(function (x) { x.loaded(); }); beat(30); H.ready(); beat(20); ok(!A.ready(), '還有一人沒載入'); B.loaded(); beat(30); ok(H.ready(), '房主就緒'); beat(30); ok(A.ready() && B.ready(), '大家一起開始');
B.put({ fin: [83.2, 41.1] }); beat(30); ok(H.P.some(function (p) { return p.a.fin && p.a.fin[0] === 83.2; }), '完賽時間有送到'); B.leave(); beat(10); ok(H.list().length === 2 && A.list().length === 2, '離開後名單更新');
var C = mk(); all.push(C); C.open(false, 'abcdefgh', info('Late')); C.set('on'); beat(40); ok(g(C) === 0, '晚到的人等下一場'); H.begin(); beat(30); ok(g(C) === 1 && g(A) === 2, '第二場有晚到的人');
var D = mk(), E = mk(); all.push(D, E); D.open(false, 'x', info('D')); E.open(false, 'x', info('E')); beat(60); ok(H.me.L.length === 4 && !(D.inside() && E.inside()), '最多四人');
// 道具賽：設定只收得到道具地圖，事件掉包三成也剛好各到一次
var ic = NetSafe.cfg({ md: 'item', track: 'gey', laps: 9 }); ok(ic && ic.md === 'item' && ic.laps === 3, '道具賽設定'); ok(!NetSafe.cfg({ track: 'gey' }) && !NetSafe.cfg({ md: 'item', track: 'forest' }) && !NetSafe.cfg({ md: 'item', track: 'sch' }), '地圖和玩法要對得上');
ok(NetSafe.evts([[1, 'u', 'storm', 5, 2, ''], [2, 'u', 'constructor', 5, 2, ''], [3, 'h', 'bad', '<b>'], [4, 'g', 'x'], 'x', null, [5, 'g', 'abcdefgh:12']]).length === 2, '髒事件被丟掉');
loss = .3; A.ev = []; C.ev = []; H.ld = 0; [H, A, C].forEach(function (x) { x.loaded(); }); beat(30); for (var q0 = 0; q0 < 12; q0++) { H.put({}); Net.ev.call(H, ['u', 'oil', q0, 0, '']); beat(6); } beat(40); [A, C].forEach(function (x, i) { var L = x.ev.filter(function (e) { return e[0] === 'ev'; }).map(function (e) { return e[1].e[3]; }); ok(L.length === 12 && L.every(function (v, j) { return v === j; }), '事件各到一次、順序正確 ' + i + '：' + L); });
// 髒資料
[null, 1, 'x', [], {}, { a: 1 }, { a: { i: 'bad id' } }, { a: { i: 'zzzzzzz1', n: { toString: null }, c: '__proto__', p: 'red;url(x)', L: 'abc', cfg: { track: 'constructor' }, tm: { eng: 1e99 } } }, { f: [1, 2] }, { f: 'x' }].forEach(function (o, i) { try { H.read('evil' + i, o); } catch (e) { ok(false, '髒資料 ' + i + ' ' + e); } }); var ev = H.P.find(function (p) { return p.a.i === 'zzzzzzz1'; }); ok(ev && ev.a.c === 'fr' && ev.a.p === '' && ev.a.cfg === null, '不合理的值被換掉'); ok(NetSafe.fast(new Array(NET.FL + 6).fill(NaN)) === null, 'NaN 擋下');
// 房間裡交換的最佳圈：只收短的、乾淨的字串，而且真的會送到別人那邊
(function () { var rk = function (v) { return NetSafe.slow({ i: 'zzzzzzz1', rk: v }).rk; }; ok(rk('AbC-_9') === 'AbC-_9' && rk('A'.repeat(260)).length === 260, '正常的紀錄收得到'); [null, 5, {}, ['A'], '', 'A'.repeat(261), 'a b', '<img>', '中文', '__proto__\n'].forEach(function (v) { ok(rk(v) === '', '髒紀錄要擋 ' + JSON.stringify(v)); }); loss = .3; H.me.rk = 'LAP-1'; beat(40); ok(A.P.some(function (p) { return p.a.i === H.me.i && p.a.rk === 'LAP-1'; }), '紀錄有送到'); loss = 0; })();
// 動態：一台 AI 車跑，另一端重建
loss = 0; var T = new Track('forest'); function drive(lat, jit, los, slow) {
  var c = new Car(CARS.gt, T, 'dry'), gh = new Car(CARS.gt, T, 'dry'), k = T.n - 5; c.use = USE.off; c.fuel = 40; c.place(T.x[k], T.z[k], T.hd[k]); gh.place(T.x[k], T.z[k], T.hd[k]); c.assist.auto = true; c.fit('med', 80); var out = new Recorder([c]), P = new NetPeer('a', { i: 'a' }), Q = [], t = 0, s = 0, e = [], j = [], px = null, D; out.take(); out.f.length = 0;
  for (var f = 0; f < 60 * 50; f++) { var dt = 1 / 60 + (Math.random() - .5) * .006, n = Math.round(dt / DT); T.drive(c); for (var i = 0; i < n; i++) c.step(); t += n * DT; out.T = t; if ((s += dt) > 1 / NET.HZ) { s %= 1 / NET.HZ; out.take(); var F = Array.prototype.slice.call(out.f.pop()).map(function (x) { return Math.round(x * 1e4) / 1e4; }); if (Math.random() >= los) Q.push([t + lat + Math.random() * jit, [1].concat(F, [0, 0, 0, 0, 0])]); }
    Q = Q.filter(function (q) { if (q[0] > t) return true; if (NetSafe.fast(q[1])) P.push(q[1], t); else ok(false, '自己送的資料要通過檢查'); return false; }); if (P.pose(gh, t, dt, slow) && t > 3) { e.push(Math.hypot(gh.p[0] - c.p[0], gh.p[2] - c.p[2])); var w = c.toBody(c.v), r = [gh.p[0] - c.p[0], gh.p[2] - c.p[2]]; if (px) j.push(Math.hypot(r[0] - px[0], r[1] - px[1])); px = r; var qd = Math.abs(gh.q[0] * c.q[0] + gh.q[1] * c.q[1] + gh.q[2] * c.q[2] + gh.q[3] * c.q[3]); if (qd < .98) ok(false, '車頭方向差太多 ' + qd); } }
  e.sort(function (a, b) { return a - b; }); j.sort(function (a, b) { return a - b; }); var R = function (L, q) { return L[Math.floor(L.length * q)].toFixed(2); }; print('  延遲 ' + lat * 1000 + ' 抖動 ' + jit * 1000 + ' ms 掉包 ' + los * 100 + '%：位置誤差 中位 ' + R(e, .5) + ' m，95% ' + R(e, .95) + ' m；每格跳動 95% ' + R(j, .95) + ' m，最大 ' + R(j, .9999)); return [+R(e, .5), +R(e, .95), +R(j, .95)];
}
var a = drive(.03, .02, 0, false), b = drive(.05, .04, .05, true), z = drive(.12, .08, .15, true); ok(a[1] < 1.2, '近距離連線誤差'); ok(b[1] < 2.2, '一般連線誤差'); ok(z[1] < 6, '很差的連線誤差'); ok(a[2] < .15, '不抖');
// 有人的網頁突然關掉（沒說再見）：太久沒消息就離開名單，回來自動再加入；自己被系統暫停過，不能誤刪別人
(function () {
  hub.length = 0; loss = 0; var ck = 0, X = mk(), Y = mk(), Z = mk(), W = [X, Y, Z], run = function (L, s) { for (var i = 0; i < s * NET.HZ; i++) { ck += 1000 / NET.HZ; L.forEach(function (x) { x.beat(); }); } }, n = function (x) { return x.list().length; };
  W.forEach(function (x, i) { x.now = function () { return ck; }; x.qt = 0; x.open(!i, 'q', info('P' + i)); x.set('on'); }); X.put({ cfg: cfg }); run(W, 3); ok(n(X) === 3 && n(Y) === 3, '三個人在房間'); run([X, Y], 15); ok(n(X) === 3, '短暫沒消息不踢人'); run([X, Y], 8); ok(n(X) === 2 && n(Y) === 2 && Y.P.length === 1, '斷線太久就離開名單 ' + [n(X), n(Y)]);
  run(W, 2); ok(n(X) === 3 && n(Y) === 3 && n(Z) === 3, '回來後自動再加入 ' + [n(X), n(Y), n(Z)]); ck += 60000; run(W, 1); ok(n(X) === 3 && n(Z) === 3, '自己被暫停過不會誤刪別人');
  X.begin(); run(W, 1); X.loaded(); Y.loaded(); run([X, Y], 40); ok(n(X) === 3, '載入比較慢的人多等一下'); run([X, Y], 25); ok(n(X) === 2 && X.ready(), '一直沒載入好就不再等他');
})();
print(bad ? 'net: 有 ' + bad + ' 項沒過' : 'net: 全部通過');
