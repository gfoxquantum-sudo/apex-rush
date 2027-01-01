/* 紀錄榜的畫面：地圖卡片上的紀錄、旁邊的排行、整頁紀錄榜、超過別人時的小排行、對手的幽靈車。
   排名規則和資料在 records.js；這裡只把資料變成畫面，按鈕要做什麼由 game.js 決定。文字寫英文，畫面顯示前由 lang.js 翻。 */
var RecUI = {
  CROWN: '<svg class="cw" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 17 2.6 7.4l5.3 3.8L12 4l4.1 7.2 5.3-3.8L19.8 17z"/><path d="M5 20.4h14"/></svg>',
  TAG: ['Stock', 'Stage 1', 'Stage 2', 'Stage 3', 'Tuned'],
  fmt: function (t) { t = Math.round(t * 1000) / 1000; return Math.floor(t / 60) + ':' + (t % 60).toFixed(3).padStart(6, '0'); },
  esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); },
  gap: function (d) { return d < .0995 ? d.toFixed(3) : d < 9.995 ? d.toFixed(2) : d.toFixed(1); }, // 差很近才顯示到千分之一秒
  /* 排行的一列。o：{ name 玩家名字, tg 現在要追的那一列, ref 跟誰比差距 } */
  row: function (r, i, o) {
    var d = o.ref && r !== o.ref ? r.t - o.ref.t : null;
    return '<li data-i="' + (i - 1) + '" class="' + (r.me ? 'me' : r === o.tg ? 'tg' : '') + (i === 1 ? ' p1' : '') + '"><b translate="no">' + (i === 1 ? this.CROWN : i) + '</b><span><u translate="no">' + this.esc(r.me ? o.name : r.n) + '</u><em' + (r.fr ? ' class="fr"' : '') + '>' + (r.fr ? 'Friend' : this.TAG[r.lv]) + '</em></span>' + (o.ref ? '<i translate="no">' + (d == null ? '' : (d < 0 ? '−' : '+') + this.gap(Math.abs(d))) + '</i>' : '') + '<time translate="no">' + this.fmt(r.t) + '</time></li>';
  },
  /* 中間跳過的名次畫一條虛線 */
  list: function (L, idx, o) { var s = this, h = '', p = -1; idx.forEach(function (k) { if (k > p + 1) h += '<li class="sk" aria-hidden="true"></li>'; h += s.row(L[k], k + 1, o); p = k; }); if (!L.some(function (r) { return r.me; })) h += (p < L.length - 1 ? '<li class="sk" aria-hidden="true"></li>' : '') + '<li class="me no"><b translate="no">–</b><span><u translate="no">' + this.esc(o.name) + '</u></span><time>No time yet</time></li>'; return h; },
  /* 最下面那句話：還差多少、下一個是誰 */
  goal: function (L) { var me = L.find(function (r) { return r.me; }), n = Rec.next(L, me && me.t); if (!L.length) return ''; if (!me) return n ? 'First target: ' + this.esc(n.n) + ', ' + this.fmt(n.t) : ''; if (n) return this.gap(me.t - n.t) + ' s faster and you pass ' + this.esc(n.n); return L[1] ? 'The record is yours, ' + this.gap(L[1].t - me.t) + ' s clear' : 'The record is yours'; },
  /* 計時賽的地圖卡片：上面是這張地圖的紀錄，下面是自己 */
  tile: function (o) {
    var L = o.L, a = L[0], m = L.findIndex(function (r) { return r.me; });
    return '<button data-v="' + o.k + '" class="' + (m === 0 ? 'own' : '') + '" style="' + o.css + '" aria-pressed="' + o.on + '">' + o.svg + '<span class="tb"><b>' + o.n + '</b><small class="rcd">' + this.CROWN + (a ? '<span translate="no">' + this.fmt(a.t) + '</span> <u translate="no">' + this.esc(a.me ? o.name : a.n) + '</u>' : '–') + '</small><small class="my">' + (m < 0 ? 'No time yet' : m === 0 ? 'You hold this record' : '<span>P' + (m + 1) + '</span> <u translate="no">' + this.fmt(L[m].t) + '</u>') + '</small></span></button>';
  },
  /* 每台車的紀錄保持人：[{ c, name 車名, L }] 依紀錄快慢排 */
  cars: function (A, cur, name) { var s = this; return A.map(function (a) { var m = a.L.findIndex(function (r) { return r.me; }), t = a.L[0]; return '<li><button data-c="' + a.c + '" class="' + (m === 0 ? 'own' : '') + '" aria-pressed="' + (a.c === cur) + '"><span class="cn">' + a.name + '</span><span class="ch">' + s.CROWN + '<u translate="no">' + s.esc(t.me ? name : t.n) + '</u></span><time translate="no">' + s.fmt(t.t) + '</time><em>' + (m < 0 ? '–' : m === 0 ? 'Yours' : 'You: P' + (m + 1)) + '</em></button></li>'; }).join(''); },
  /* 全球榜的列：L 排名、idx 要畫哪幾列。o：{ name 自己的名字, car(c) 車名, ref 跟誰比差距, on 現在打開的那一列, tap 能不能按, go 能不能追, mine 自己那列的小字 } */
  world: function (L, idx, o) {
    var s = this, h = '', p = -1; idx.forEach(function (k) {
      var r = L[k], i = k + 1, d = o.ref && r !== o.ref ? r.t - o.ref.t : null, on = o.on && r.w && o.on === r.w.pk + r.c, c = (r.me ? 'me' : '') + (i === 1 ? ' p1' : '') + (on ? ' on' : ''); if (k > p + 1) h += '<li class="sk" aria-hidden="true"></li>'; p = k;
      var q = '<b translate="no">' + (i === 1 ? s.CROWN : i) + '</b><span><u translate="no">' + s.esc(r.me ? o.name : r.n) + '</u><em>' + (r.me && o.mine ? o.mine : o.car(r.c)) + '</em></span>' + (o.ref ? '<i translate="no">' + (d == null ? '' : (d < 0 ? '−' : '+') + s.gap(Math.abs(d))) + '</i>' : '') + '<time translate="no">' + s.fmt(r.t) + '</time>';
      h += r.w && o.tap ? '<li class="wb"><button class="' + c + '" data-w="' + k + '" aria-expanded="' + !!on + '">' + q + '</button>' + (on ? '<div class="wA">' + (o.go ? '<button data-k="go">Race this lap</button>' : '') + '<button data-k="hide">Hide this player</button></div>' : '') + '</li>' : '<li class="' + c + '">' + q + '</li>';
    }); return h;
  },
  /* 第一次打開：說清楚會公開什麼，選了才連線 */
  join: function (name, err) { return '<div class="wJ"><b>See how fast players everywhere drive this map, and put up your own lap.</b><ul><li>Everyone can see your nickname, your lap time, your car and how you drove that lap, so others can race its ghost. Nothing else about you is sent.</li><li>Laps are kept on free public servers (Nostr relays). You can ask to have yours deleted later, but not every server promises to do it.</li><li>Like any website, those servers can see your internet address.</li></ul><label class="lab" for="wdN">Nickname everyone will see (not your real name)</label><input id="wdN" maxlength="14" autocomplete="off" spellcheck="false" value="' + this.esc(name) + '"><p class="wE" role="status">' + (err ? 'Please pick another name' : '') + '</p><div class="act"><button class="btn" data-k="j1">Only look</button><button class="btn go" data-k="j2">Look, and put up my laps</button></div></div>'; },
  /* 紀錄的過程（ghosts.js，約 0.5 MB）進計時賽才載入 */
  need: function (f) { if (typeof RECG !== 'undefined') return f && f(); (this.wait = this.wait || []).push(f); if (this.ld) return; this.ld = 1; var s = this, e = document.createElement('script'); e.src = 'ghosts.js'; e.async = true; e.onload = function () { s.wait.splice(0).forEach(function (g) { if (g) g(); }); }; e.onerror = function () { s.ld = 0; s.wait = []; e.remove(); }; document.body.appendChild(e); }
};
/* 幽靈車的車身：整台同一個顏色，所以把七十個零件併成一塊，每格少下六十幾次繪圖指令；半透明的車也不需要那麼細，再精簡一次（平板差很多）。h 是停在平地上車身中心離地多高 */
function ghostCar(id, mat, wx) {
  var m = new Car3D(id, { lod: 1, ghost: mat }), c = new Car(CARS[id], { query: function (x, z, o) { return Object.assign(o, { h: 0, nx: 0, ny: 1, nz: 0, mu: 1, crr: .01, surf: 0 }); } }, wx), L = [], v = new THREE.Vector3(), n = 0, t = 0, o = 0, k = 0, i; c.place(0, 0, 0); for (i = 0; i < 400; i++) c.step();
  m.wheels.forEach(function (w, j) { var q = c.wheels[j]; w.g.position.set(q.x, q.y, q.z); }); m.root.updateMatrixWorld(true);
  (function walk(e) { if (!e.visible) return; if (e.isMesh) { var a = e.geometry, p = a.attributes.position; L.push(e); n += p.count; t += (a.index || p).count; } e.children.forEach(walk); })(m.root);
  var P = new Float32Array(n * 3), I = new Uint32Array(t); L.forEach(function (e) {
    var p = e.geometry.attributes.position, x = e.geometry.index, N = (x || p).count, f = e.matrixWorld.determinant() < 0, j; /* 左右對稱的零件是鏡射出來的，三角形要反著排 */
    for (j = 0; j < p.count; j++) v.fromBufferAttribute(p, j).applyMatrix4(e.matrixWorld).toArray(P, (o + j) * 3); for (j = 0; j < N; j++) { var r = f ? j - j % 3 + (3 - j % 3) % 3 : j; I[k++] = o + (x ? x.getX(r) : r); } o += p.count;
  });
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); m.root.clear(); m.root.add(new THREE.Mesh(Car3D.thin(g, .03), mat)); m.wheels = []; m.h = c.p[1]; return m;
}
/* 對手的幽靈車：照那一圈的時間曲線，沿著賽道的理想路線開。看得到、撞不到。 */
function RecGhost(T, scene, id, wx) {
  this.T = T; this.scene = scene; this.id = id; this.mat = new THREE.MeshBasicMaterial({ color: 0xffb13d, transparent: true, opacity: .16, depthWrite: false }); this.m = ghostCar(id, this.mat, wx); this.h = this.m.h; this.root = this.m.root; this.root.visible = false; scene.add(this.root); this.p = [0, 0, 0]; this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.U = new THREE.Vector3(); this.X = new THREE.Matrix4();
}
(function (P) {
  /* 換人追：C 時間曲線、gold 紀錄保持人用金色 */
  P.set = function (C, gold) { this.C = C; this.mat.color.set(gold ? 0xffd34d : 0xffa03a); this.root.visible = false; /* 位置算好才顯示 */ };
  /* 理想路線在 s 公尺處偏離中線多少 */
  P.off = function (s) { var T = this.T, n = T.n, x = ((s / T.ds) % n + n) % n, a = Math.floor(x) % n, f = x - Math.floor(x); return lerp(T.lineAt(a, 0), T.lineAt((a + 1) % n, 0), f); };
  /* t = 這一圈過了幾秒。跑完一圈就接著跑下一圈 */
  P.step = function (t, cam, car) {
    var C = this.C, T = this.T; if (!C) return; var u = t > C.t ? Rec.at(C, (t - C.t) % C.t) : Rec.at(C, t), s = u * T.n * T.ds, a = T.pos(s + 1.3, this.off(s + 1.3)), b = T.pos(s - 1.3, this.off(s - 1.3)), d = this.off(s), l = T.pos(s, d + .8), r = T.pos(s, d - .8), c = T.pos(s, d), A = this.A.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(), B = this.B.set(l[0] - r[0], l[1] - r[1], l[2] - r[2]), U = this.U.crossVectors(A, B).normalize(); B.crossVectors(U, A);
    this.X.makeBasis(B, U, A); this.root.quaternion.setFromRotationMatrix(this.X); this.p = [c[0] + U.x * this.h, c[1] + U.y * this.h, c[2] + U.z * this.h]; this.root.position.set(this.p[0], this.p[1], this.p[2]); this.u = u;
    /* 貼得太近就淡掉，不擋視線 */ var q = Math.hypot(this.p[0] - cam.position.x, this.p[2] - cam.position.z); if (car) q = Math.min(q, 3 + 6 * smooth(1.4, 7, Math.hypot(this.p[0] - car.p[0], this.p[1] - car.p[1], this.p[2] - car.p[2]))); /* 剛好疊在自己車上時不畫：以前起跑線上兩台車混在一起，看起來像破圖 */ this.mat.opacity = .16 * smooth(3, 9, q); this.root.visible = this.mat.opacity > .004;
  };
  P.dispose = function () { this.scene.remove(this.root); this.mat.dispose(); };
})(RecGhost.prototype);
