/* 領取獎勵的動畫：金幣從按鈕噴出來、飛進錢包，餘額跟著往上跳；火焰和稱號有揭曉卡片。
   只有畫面，錢和獎勵在動畫開始前就已經存好了，動畫中途關掉也不會少拿。沒在播的時候完全不佔效能。 */
var ClaimFX = {
  P: [], open: false, raf: 0, last: 0, jet: null, cnt: null, tm: 0,
  still: function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; },
  init: function () {
    if (this.c) return; var s = this, e = document.createElement('div'); e.id = 'clmF'; e.hidden = true;
    e.innerHTML = '<div id="clmD"><i class="ry"></i></div><canvas aria-hidden="true"></canvas><div id="clmC" role="dialog" aria-modal="true" aria-labelledby="clmN"><small id="clmK"></small><div id="clmI"></div><b id="clmN"></b><div id="clmL"></div><div class="act"><button class="btn go" id="clmU">Use it now</button><button class="btn" id="clmO">Nice</button></div></div>';
    document.body.appendChild(e); this.el = e; this.c = e.querySelector('canvas'); this.x = this.c.getContext('2d');
    document.getElementById('clmO').onclick = function () { s.close(); }; document.getElementById('clmU').onclick = function () { var f = s.use; s.close(); if (f) f(); };
    document.getElementById('clmD').onclick = function () { s.close(); };
  },
  size: function () { var d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.d = d; },
  wake: function () { this.init(); this.el.hidden = false; this.size(); if (!this.raf) { this.last = performance.now(); var s = this; this.raf = requestAnimationFrame(function f(t) { s.raf = 0; if (s.step(t)) s.raf = requestAnimationFrame(f); else { s.x.clearRect(0, 0, s.c.width, s.c.height); s.el.hidden = true; } }); } },
  /* 目前看得到的錢包；捲出畫面時就飛到最近的邊緣 */
  purse: function () { var L = [].slice.call(document.querySelectorAll('.cr')).filter(function (e) { return e.offsetParent; }), e = L[0]; if (!e) return { x: innerWidth / 2, y: -30 }; var r = e.getBoundingClientRect(); return { x: clamp(r.left + r.width / 2, 20, innerWidth - 20), y: clamp(r.top + r.height / 2, 14, innerHeight - 14) }; },
  /* 從 (x,y) 噴 n 枚金幣，散開一下再飛進錢包 */
  coins: function (x, y, n, wait) {
    if (this.still()) return; var i, a, v, to = this.purse(); for (i = 0; i < n; i++) { a = Math.random() * 6.283; v = 40 + Math.random() * 120; this.P.push({ k: 'c', x0: x, y0: y, bx: x + Math.cos(a) * v, by: y + Math.sin(a) * v * .7 - 40, to: to, t: -(wait || 0) - i * .022, T: .62 + Math.random() * .22, s: 9 + Math.random() * 5, r: Math.random() * 6, w: 9 + Math.random() * 9, i: i }); }
    if (this.P.length > 160) this.P.splice(0, this.P.length - 160); this.wake();
  },
  sparks: function (x, y, n, col, v) { if (this.still()) return; for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, q = (v || 220) * (.3 + Math.random()); this.P.push({ k: 's', x: x, y: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, T: .35 + Math.random() * .45, c: col[i % col.length], s: 1.5 + Math.random() * 2.5 }); } this.wake(); },
  /* 「+15,000」從按鈕上浮起來 */
  plus: function (x, y, text) { this.P.push({ k: 't', x: clamp(x, 70, innerWidth - 70), y: y, t: 0, T: 1.15, c: text }); this.wake(); },
  /* 錢包數字從 a 跳到 b */
  count: function (a, b, wait) { var c = this.cnt; if (this.still()) return; this.cnt = { a: c ? c.v : a, v: c ? c.v : a, b: b, t: -(wait || 0), T: .75 }; this.wallet(this.cnt.v); this.wake(); },
  wallet: function (v) { var s = Math.round(v).toLocaleString('en-US'); document.querySelectorAll('.cr').forEach(function (e) { if (e.textContent !== s) e.textContent = s; }); },
  bump: function () { document.querySelectorAll('.cr').forEach(function (e) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }); },
  /* 揭曉卡片。o：{ k 小字, n 名稱, kind: trail/title/sum, col 顏色, list 其他拿到的, use 馬上使用, sum 總金額 } */
  card: function (o) {
    this.init(); var g = function (i) { return document.getElementById(i); }, s = this; clearTimeout(this.tm); this.back = document.activeElement; this.open = true; this.use = o.use || null; this.jet = o.kind === 'trail' ? { c: o.col, t: 0 } : null; this.sum = o.kind === 'sum' ? { b: o.sum, t: 0 } : null;
    g('clmK').textContent = o.k; g('clmN').textContent = o.kind === 'sum' ? '+' + (this.still() ? o.sum : 0).toLocaleString('en-US') : o.n; g('clmN').translate = o.kind !== 'sum'; g('clmL').innerHTML = o.list || ''; g('clmI').innerHTML = o.kind === 'title' ? '<svg class="i" aria-hidden="true"><use href="#i-cup"/></svg>' : o.kind === 'sum' ? '<i class="cbig"></i>' : o.svg || ''; g('clmU').textContent = o.useT || 'Use it now'; g('clmU').hidden = !o.use; g('clmO').className = o.use ? 'btn' : 'btn go';
    this.el.className = 'on ' + o.kind; this.el.style.setProperty('--c1', o.col ? o.col[0] : '#ffc52e'); this.el.style.setProperty('--c2', o.col ? o.col[1] : '#ff8a2e'); this.wake(); (o.use ? g('clmU') : g('clmO')).focus({ preventScroll: true });
    if (o.kind !== 'trail') this.sparks(innerWidth / 2, innerHeight * .42, 46, ['#ffe08a', '#ffc52e', '#fff'], 420);
  },
  close: function () {
    if (!this.open) return; this.open = false; this.el.className = 'off'; this.jet = null; var s = this, b = this.back; if (this.sum) { this.sum = null; } this.tm = setTimeout(function () { if (!s.open) s.el.className = ''; }, 240); this.wake(); if (this.done) { var f = this.done; this.done = null; f(); }
    if (!b || !b.isConnected || !b.offsetParent || b.disabled) b = document.querySelector('.scr:not([hidden]) .clm:not(:disabled),.scr:not([hidden]) .clb:not(:disabled),.scr:not([hidden]) [data-back]') || document.getElementById('rRe'); if (b) b.focus({ preventScroll: true });
  },
  /* 鍵盤和手把：左右換按鈕、確定、其他鍵關掉 */
  key: function (c) { var u = document.getElementById('clmU'), o = document.getElementById('clmO'), a = document.activeElement; if (/^Arrow/.test(c)) return (a === o && !u.hidden ? u : o).focus(); if (c === 'Enter' || c === 'Space') return (a === u && !u.hidden ? u : o).click(); if (c === 'Tab') return (a === o && !u.hidden ? u : o).focus(); if (c === 'Escape') this.close(); },
  step: function (now) {
    var dt = Math.min(.05, (now - this.last) / 1000), x = this.x, s = this, W = innerWidth, H = innerHeight; this.last = now; this.size(); x.setTransform(this.d, 0, 0, this.d, 0, 0); x.clearRect(0, 0, W, H);
    var c = this.cnt; if (c) { c.t += dt; if (c.t >= 0) { var u = Math.min(1, c.t / c.T); c.v = c.a + (c.b - c.a) * (1 - Math.pow(1 - u, 3)); if (u >= 1) this.cnt = null; } this.wallet(c.v); }
    if (this.sum && this.sum.t < 1) { var q = this.sum; q.t = Math.min(1, q.t + dt / .9); document.getElementById('clmN').textContent = '+' + Math.round(q.b * (1 - Math.pow(1 - q.t, 3))).toLocaleString('en-US'); }
    if (this.jet && !this.still()) this.flame(dt, W, H);
    var P = this.P, n = 0, i, p, k; for (i = 0; i < P.length; i++) { p = P[i]; p.t += dt; if (p.t >= p.T) { if (p.k === 'c') { if (p.i % 2 === 0) this.sparks(p.to.x, p.to.y, 3, ['#ffe08a', '#ffc52e'], 120); if (p.i % 3 === 0) { this.bump(); if (typeof Sound !== 'undefined') Sound.play('coin1', p.i / 2); } } continue; } P[n++] = p; if (p.t < 0) continue; this.draw(x, p); }
    /* sparks() 會在迴圈裡往後加，所以上面用 P.length 走到底 */ P.length = n;
    return !!(P.length || this.cnt || this.open || this.el.className);
  },
  draw: function (x, p) {
    var u = p.t / p.T, k; if (p.k === 'c') { var a = Math.min(1, u / .32), b = Math.max(0, (u - .26) / .74); a = 1 - (1 - a) * (1 - a); b = b * b * (3 - 2 * b) * (.55 + .45 * b); var ax = p.x0 + (p.bx - p.x0) * a, ay = p.y0 + (p.by - p.y0) * a, X = ax + (p.to.x - ax) * b, Y = ay + (p.to.y - ay) * b - Math.sin(b * 3.14159) * 46, s = p.s * (1 - .35 * b); k = Math.cos(p.r + p.t * p.w); var w = Math.max(.14, Math.abs(k));
      x.save(); x.translate(X, Y); x.fillStyle = '#8a5a08'; x.beginPath(); x.ellipse(k > 0 ? 1.6 : -1.6, 1, s * w, s, 0, 0, 6.284); x.fill(); x.fillStyle = '#ffc52e'; x.beginPath(); x.ellipse(0, 0, s * w, s, 0, 0, 6.284); x.fill(); x.strokeStyle = '#fff0b8'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(0, 0, s * w * .7, s * .7, 0, 0, 6.284); x.stroke(); if (w > .86) { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-s * .3, -s * .35, s * .24, s * .14, -.7, 0, 6.284); x.fill(); } x.restore(); }
    else if (p.k === 's') { p.vy += 5; p.vx *= .965; p.vy *= .965; p.x += p.vx * .0167; p.y += p.vy * .0167; x.globalAlpha = 1 - u; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s * (1 - u * .6), 0, 6.284); x.fill(); x.globalAlpha = 1; }
    else if (p.k === 'f') { p.x += p.vx * .0167; p.y += p.vy * .0167; x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, u * 10) * (1 - u) * .34; x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x, p.y, p.s * (2.6 - u * .8), p.s * (.45 + u * 1.1) * (1 - u * .4), 0, 0, 6.284); x.fill(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    else { k = u < .16 ? u / .16 : 1; x.globalAlpha = u > .7 ? (1 - u) / .3 : 1; x.font = 'italic 800 ' + Math.round(34 * (.6 + .4 * k)) + 'px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,14,0,.8)'; x.strokeText(p.c, p.x, p.y - 16 - u * 44); x.fillStyle = '#ffd96a'; x.fillText(p.c, p.x, p.y - 16 - u * 44); x.globalAlpha = 1; }
  },
  /* 火焰樣式的示範：兩支排氣管往左噴，就是比賽裡的顏色 */
  flame: function (dt, W, H) {
    var j = this.jet, r = document.getElementById('clmI').getBoundingClientRect(), i; j.t += dt; var n = Math.min(8, Math.round(dt * 420)); for (i = 0; i < n; i++) { var y = r.top + r.height * (i % 2 ? .36 : .64), hot = Math.random() < .4, c = j.c === 'hue' ? 'hsl(' + (j.t * 220 + Math.random() * 60) % 360 + ',100%,62%)' : j.c[hot ? 0 : 1]; this.P.push({ k: 'f', x: r.right - 18, y: y + (Math.random() - .5) * 8, vx: -(330 + Math.random() * 260) * Math.min(1, r.width / 380), vy: (Math.random() - .5) * 46, t: 0, T: .4 + Math.random() * .45, c: c, s: 8 + Math.random() * 12 }); }
    if (this.P.length > 420) this.P.splice(0, this.P.length - 420);
  }
};
