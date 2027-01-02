/* 載入畫面：有實機照片的地圖放照片（index.html 的 LoadPic）；照片還沒載到或載不到時，依地圖畫出分層的風景，近的走得快、遠的走得慢，前面有一台車在開；下面輪流放開車小知識。
   動畫全用 CSS transform，就算電腦正在忙著蓋賽道，畫面也不會停。 */
var TIPS = [
  // 真的開車也用得到：前四條出自英國 Highway Code 第 119、126、227、231 條；其餘是基本物理
  ['On the road', 'On a fast road, stay at least two seconds behind the car in front. Double it in the rain'],
  ['On the road', 'If the car starts to skid, ease off the pedals and steer the way it is sliding'],
  ['On the road', 'Steering gone light in the rain? Water is lifting the tyres. Ease off and slow down gradually'],
  ['On the road', 'On ice, use a high gear and be very gentle with the throttle and the brake'],
  ['Physics', 'Twice the speed needs about four times the distance to stop. Energy grows with speed squared'],
  ['Physics', 'At 100 km/h a car covers almost 28 metres every second. Look far ahead'],
  ['Physics', 'A tyre has one budget of grip. What you spend on braking is not there for turning'],
  ['Physics', 'Braking pushes weight onto the front wheels, so the nose bites and the tail gets light'],
  ['Physics', 'Take a corner 10% faster and the tyres need 21% more grip'],
  ['Physics', 'Drag grows with speed squared, so the last 20 km/h always takes the longest'],
  ['Racing line', 'Start wide, touch the inside, run out wide. A bigger arc means more speed'],
  ['Racing line', 'Slow in, fast out. A good exit pays you back all the way down the straight'],
  ['Racing line', 'Finish most of your braking before you turn the wheel'],
  ['Racing line', 'Look at where you want to go, not at the wall you want to miss'],
  ['Racecraft', 'Tuck in behind a rival to cut your drag, then pull out and pass before the corner'],
  ['Racecraft', 'Cold tyres slide. Give them half a lap before you push'],
  ['Racecraft', 'Rear sliding? Turn into the slide and be smooth with the throttle'],
  ['Racecraft', 'Front pushing wide? Less throttle and less steering, not more']
];
var TIPS_ITEM = [
  ['Boost Brawl', 'Hold a drift until it turns purple. That is the longest boost'],
  ['Boost Brawl', 'Bounce pads throw you over trouble. Aim the car before you hit one'],
  ['Boost Brawl', 'Vents give a warning puff before they blow. Watch the ring on the road'],
  ['Boost Brawl', 'Last place gets the strongest items. The race is never over'],
  ['Boost Brawl', 'Keep an oil slick behind you to stop a drone'],
  ['Boost Brawl', 'See an arrow sign beside the road? It points into a small shortcut'],
  ['Boost Brawl', 'Tap drift in the air to do a trick and land with a boost']
];
var TIPS_VOID = [
  ['Void Escape', 'The last car in line gets swallowed. You do not have to win, just do not be last'],
  ['Void Escape', 'Being close to the void makes your car faster. Use it, then get away'],
  ['Void Escape', 'Save a boost for the surge']
];
var LoadScene = (function () {
  var LOOK = {
    forest: { s: ['#1d5fa8', '#a8d2e6', '#eef3dc'], h: ['#6d9aa8', '#3f7364', '#1f4a38'], k: 'pine' },
    alpine: { s: ['#17407c', '#8db4dc', '#f3e9e2'], h: ['#b9c9dd', '#6f8bab', '#2c4a5a'], k: 'pine', peak: 1 },
    coast: { s: ['#0f6cb8', '#8fd6ec', '#fdf0cf'], h: ['#7fb9cc', '#2a93b3', '#2f7a5c'], k: 'palm', sea: 1 },
    city: { s: ['#070b26', '#2a2566', '#b0467e'], h: ['#241f55', '#171540', '#0c0b28'], k: 'city', night: 1 },
    sakura: { s: ['#5a7fc4', '#f0bdd0', '#fff0e4'], h: ['#a792be', '#8a6a92', '#4a4a56'], k: 'cherry' },
    desert: { s: ['#c05a2c', '#f2a65a', '#ffe3ae'], h: ['#c97a52', '#a04e30', '#6a2c1e'], k: 'mesa' },
    volcano: { s: ['#1c090d', '#7a2014', '#f08a34'], h: ['#54202a', '#34141a', '#1a0c10'], k: 'spike', night: 1, peak: 1 },
    oval: { s: ['#2a6fb8', '#aad2ea', '#f4efe0'], h: ['#7d9db0', '#4d7a68', '#2f5a3e'], k: 'pine' },
    hwcity: { s: ['#0a0a2a', '#4a2a78', '#f0785c'], h: ['#2c2560', '#1a1746', '#0e0c2c'], k: 'city', night: 1 },
    hwcoast: { s: ['#2a4f9c', '#f0a08a', '#ffe2b8'], h: ['#7a7fae', '#2a7a98', '#2a5a5c'], k: 'palm', sea: 1 },
    gey: { s: ['#0c8ea6', '#9fe8da', '#f4f0cf'], h: ['#7cc4b8', '#3f9a86', '#c0a868'], k: 'geyser' },
    bay: { s: ['#1f78f0', '#9fd8ff', '#ffd6ea'], h: ['#8fd0e8', '#39b4c8', '#f0c878'], k: 'palm', sea: 1 },
    sno: { s: ['#1d56d8', '#a6d8ff', '#ffffff'], h: ['#cfe4f8', '#9cc4ec', '#6a9ad0'], k: 'ice', peak: 1 },
    lav: { s: ['#24070c', '#a02a12', '#ff9a3c'], h: ['#5a1a14', '#30100e', '#160808'], k: 'spike', night: 1, peak: 1 },
    neo: { s: ['#0a0630', '#5a1ea0', '#ff4fc8'], h: ['#34208a', '#1c1260', '#0c0838'], k: 'city', night: 1 },
    drm: { s: ['#241562', '#b04a78', '#ffb06a'], h: ['#7a3f7c', '#4e2a5c', '#2c1a3c'], k: 'lantern', night: 1 },
    sto: { s: ['#10152e', '#40508a', '#9fb0dc'], h: ['#4a5a8c', '#2e3a64', '#1a2242'], k: 'tower', night: 1 }
  };
  LOOK.rok = LOOK.desert; var S = 7; function R() { S = (S * 16807) % 2147483647; return S / 2147483647; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /* 左右接得起來的山稜線 */
  function ridge(g, w, h, y, a, col, peak, sd) { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w; x += 4) { var t = x / w * 6.28318, v = Math.sin(t * 2 + sd) * .45 + Math.sin(t * 5 + sd * 2.1) * .3 + Math.sin(t * 11 + sd * 3) * .14; if (peak) v = Math.abs(Math.sin(t * 3.5 + sd)) * .9 + Math.abs(Math.sin(t * 8 + sd)) * .3 - .5; g.lineTo(x, y - v * a); } g.lineTo(w, h); g.fill(); }
  function wrap(g, w, x, r, f) { [x - w, x, x + w].forEach(function (q) { if (q > -r && q < w + r) { g.save(); g.translate(q, 0); f(); g.restore(); } }); }
  var P = {
    pine: function (g, y, s, c) { g.fillStyle = c; for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, y - s * (1 - i * .06)); g.lineTo(-s * (.1 + i * .06), y - s * (.66 - i * .19)); g.lineTo(s * (.1 + i * .06), y - s * (.66 - i * .19)); g.fill(); } g.fillRect(-s * .025, y - s * .12, s * .05, s * .14); },
    cherry: function (g, y, s, c) { g.fillStyle = c; g.fillRect(-s * .03, y - s * .5, s * .06, s * .5); ['#d97fa8', '#f0a4c4', '#fbd0e0'].forEach(function (q, k) { g.fillStyle = q; for (var i = 0; i < 7; i++) { g.beginPath(); g.arc(Math.cos(i * 1.9 + k) * s * .24, y - s * .66 + Math.sin(i * 2.3 + k) * s * .15 - k * s * .05, s * (.17 - k * .035), 0, 7); g.fill(); } }); },
    palm: function (g, y, s, c) { g.strokeStyle = c; g.lineWidth = s * .045; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * .02, y - s * .5, s * .12, y - s * .8); g.stroke(); g.fillStyle = c; for (var i = 0; i < 7; i++) { var a = -3.4 + i * .62; g.beginPath(); g.moveTo(s * .12, y - s * .8); g.quadraticCurveTo(s * .12 + Math.cos(a) * s * .26, y - s * .94 + Math.sin(a) * s * .12, s * .12 + Math.cos(a) * s * .44, y - s * .72 + Math.sin(a) * s * .16); g.quadraticCurveTo(s * .12 + Math.cos(a) * s * .2, y - s * .84 + Math.sin(a) * s * .1, s * .12, y - s * .8); g.fill(); } },
    city: function (g, y, s, c, n) { var w = s * (.3 + R() * .22), h = s * (.7 + R() * .8); g.fillStyle = c; g.fillRect(-w / 2, y - h, w, h); if (R() < .4) g.fillRect(-2, y - h - s * .18, 4, s * .18); for (var i = 0; i < w / 13 - 1; i++) for (var j = 0; j < h / 19 - 1; j++) if (R() < .42) { g.fillStyle = ['#ffd98a', '#8fd0ff', '#ff9ad0', '#fff2cf'][R() * 4 | 0]; g.globalAlpha = .35 + R() * .5; g.fillRect(-w / 2 + 6 + i * 13, y - h + 8 + j * 19, 6, 9); g.globalAlpha = 1; } },
    mesa: function (g, y, s, c) { g.fillStyle = c; if (R() < .55) { g.beginPath(); g.moveTo(-s * .5, y); g.lineTo(-s * .34, y - s * .5); g.lineTo(-s * .3, y - s * .8); g.lineTo(s * .26, y - s * .8); g.lineTo(s * .32, y - s * .46); g.lineTo(s * .52, y); g.fill(); } else { var w = s * .07; g.beginPath(); g.roundRect(-w / 2, y - s * .62, w, s * .64, w / 2); g.roundRect(-w * 2.2, y - s * .44, w * .8, s * .2, w / 2); g.roundRect(-w * 2.2, y - s * .28, w * 2.2, w * .8, w / 2); g.roundRect(w * 1.4, y - s * .52, w * .8, s * .24, w / 2); g.roundRect(0, y - s * .34, w * 2.2, w * .8, w / 2); g.fill(); } },
    spike: function (g, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(-s * .26, y); g.lineTo(-s * .12, y - s * .5); g.lineTo(-s * .02, y - s * .34); g.lineTo(s * .08, y - s * .86); g.lineTo(s * .3, y); g.fill(); g.strokeStyle = '#ff7a24'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s * .07, y - s * .6); g.lineTo(s * .02, y - s * .38); g.lineTo(s * .1, y - s * .2); g.lineTo(s * .05, y); g.stroke(); },
    ice: function (g, y, s) { [['#8fc8f4', -.2, .5], ['#bfe4ff', .16, .62], ['#e8f8ff', 0, .95]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.moveTo((q[1] - .14) * s, y); g.lineTo((q[1] - .08) * s, y - s * q[2] * .7); g.lineTo(q[1] * s, y - s * q[2]); g.lineTo((q[1] + .1) * s, y - s * q[2] * .6); g.lineTo((q[1] + .15) * s, y); g.fill(); }); },
    geyser: function (g, y, s, c) { if (R() < .5) { var q = g.createLinearGradient(0, y - s * 1.3, 0, y); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.85)'); g.fillStyle = q; g.beginPath(); g.moveTo(-s * .05, y); g.quadraticCurveTo(-s * .04, y - s * .7, -s * .26, y - s * 1.25); g.lineTo(s * .26, y - s * 1.3); g.quadraticCurveTo(s * .04, y - s * .7, s * .05, y); g.fill(); } g.fillStyle = c; g.beginPath(); g.moveTo(-s * .4, y); g.quadraticCurveTo(-s * .1, y - s * .06, -s * .07, y - s * .2); g.lineTo(s * .07, y - s * .2); g.quadraticCurveTo(s * .1, y - s * .06, s * .4, y); g.fill(); },
    lantern: function (g, y, s, c) { g.fillStyle = c; g.fillRect(-s * .025, y - s * .8, s * .05, s * .8); g.fillRect(-s * .22, y - s * .8, s * .44, s * .035); [-.18, .18].forEach(function (x) { var q = g.createRadialGradient(x * s, y - s * .64, 2, x * s, y - s * .64, s * .24); q.addColorStop(0, 'rgba(255,190,90,.75)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect((x - .25) * s, y - s * .9, s * .5, s * .5); g.fillStyle = '#ff6a3a'; g.beginPath(); g.ellipse(x * s, y - s * .64, s * .075, s * .095, 0, 0, 7); g.fill(); g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(x * s, y - s * .64, s * .035, s * .08, 0, 0, 7); g.fill(); }); },
    tower: function (g, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(-s * .12, y); g.lineTo(-s * .03, y - s); g.lineTo(s * .03, y - s); g.lineTo(s * .12, y); g.fill(); g.fillStyle = '#9fc0ff'; g.beginPath(); g.arc(0, y - s, s * .07, 0, 7); g.fill(); if (R() < .4) { g.strokeStyle = '#dbe8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y - s * 1.06); var x = 0, q = y - s * 1.06; while (q > 0) { q -= 22; x += (R() - .5) * 34; g.lineTo(x, q); } g.stroke(); } }
  };
  function layer(cls, c, w, h, sec) { var d = document.createElement('div'); d.className = 'lsl ' + cls; d.style.cssText = 'background-image:url(' + c.toDataURL() + ');background-size:' + w + 'px ' + h + 'px;width:calc(100% + ' + w + 'px);height:' + h + 'px;--w:-' + w + 'px;animation-duration:' + sec + 's'; return d; }
  var CAR = '<svg viewBox="0 0 320 96" aria-hidden="true"><defs><linearGradient id="lsG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><linearGradient id="lsL" x1="0" x2="1"><stop offset="0" stop-color="#fff3c8" stop-opacity=".75"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></linearGradient></defs><ellipse cx="150" cy="87" rx="142" ry="7" fill="#000" opacity=".45"/><path d="M296 58 420 44v44L296 66z" fill="url(#lsL)" class="lsB"/><g class="lsC"><path id="lsP" d="M10 66c-2-12 2-22 14-25l44-6c18-14 40-22 68-22 30 0 50 10 70 24 34 3 66 9 82 19 9 6 9 14 5 20l-10 5H22z"/><path d="M10 66c-2-12 2-22 14-25l44-6c18-14 40-22 68-22 30 0 50 10 70 24 34 3 66 9 82 19 9 6 9 14 5 20l-10 5H22z" fill="url(#lsG)"/><path d="M80 35c16-10 32-15 52-15l2 17zM142 20c20 1 36 8 50 18l-48-1z" fill="#0c1218"/><path d="M4 32h34l4 6H8zM18 38h5v8h-5z" fill="#0c1218"/><path d="M12 52h16v6H11z" fill="#ff3b2a"/><path d="m268 50 22 7-4 4-20-6z" fill="#fff6d8"/><path d="M96 74h108l-6 7H102z" fill="#0b0f14"/></g><g class="lsW" style="transform-origin:66px 72px"><circle cx="66" cy="72" r="20" fill="#0b0d10"/><circle cx="66" cy="72" r="13" fill="#c9d1d9"/><path d="M66 59v26M53 72h26M57 63l18 18M75 63 57 81" stroke="#2a3138" stroke-width="3.4"/></g><g class="lsW" style="transform-origin:236px 72px"><circle cx="236" cy="72" r="20" fill="#0b0d10"/><circle cx="236" cy="72" r="13" fill="#c9d1d9"/><path d="M236 59v26M223 72h26M227 63l18 18M245 63l-18 18" stroke="#2a3138" stroke-width="3.4"/></g></svg>';
  var tip = -1, bag = [];
  return {
    LOOK: LOOK,
    pick: function (kind) { var L = kind === 'void' ? TIPS_VOID.concat(TIPS_ITEM) : kind === 'item' ? TIPS_ITEM.concat(TIPS.slice(0, 5)) : TIPS; bag = bag.filter(function (t) { return L.indexOf(t) >= 0; }); if (!bag.length) { bag = L.slice(); for (var i = bag.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = bag[i]; bag[i] = bag[j]; bag[j] = x; } } return bag.pop(); },
    tip: function (kind) { var t = this.pick(kind), e = document.getElementById('ldP'); if (!e) return; e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = t[0]; e.lastChild.textContent = t[1]; e.className = ''; void e.offsetWidth; e.className = 'on'; },
    /* id 地圖、paint 車色 */
    show: function (id, th, paint, kind) {
      var box = document.getElementById('ldV'), k = LOOK[id] ? id : LOOK[th] ? th : 'forest'; if (!box) return; var pic = false; if (window.LoadPic) { LoadPic.clear(); pic = LoadPic.show(id); } /* 有這張地圖的實機照片、而且已經下載好：直接用照片，不用再畫底下的風景 */ if (!pic && box.dataset.k !== k) {
        box.dataset.k = k; var L = LOOK[k], H = Math.max(320, Math.min(innerHeight, 1100)), i; S = 7 + k.charCodeAt(0) * 31 + k.length; box.innerHTML = ''; box.style.background = 'linear-gradient(' + L.s[0] + ',' + L.s[1] + ' 52%,' + L.s[2] + ' 78%)';
        var W = 1280, far = cv(W, H * .5 | 0), g = far.getContext('2d'); ridge(g, W, far.height, far.height * .5, far.height * .3, L.h[0], L.peak, 1); g.globalAlpha = .9; ridge(g, W, far.height, far.height * .72, far.height * .2, L.h[1], 0, 3); g.globalAlpha = 1; if (L.sea) { g.fillStyle = L.h[1]; g.fillRect(0, far.height * .7, W, far.height); g.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 60; i++) g.fillRect(R() * W, far.height * (.72 + R() * .28), 20 + R() * 60, 2); }
        var mid = cv(W, H * .5 | 0), m = mid.getContext('2d'); ridge(m, W, mid.height, mid.height * .9, mid.height * .06, L.h[2], 0, 5); for (i = 0; i < 15; i++) (function (x, s) { wrap(m, W, x, s, function () { var z = S; P[L.k](m, mid.height * .93, s, L.h[2]); S = z; }); R(); })((i + R() * .6) / 15 * W, mid.height * (.34 + R() * .4));
        var near = cv(640, H * .2 | 0), n = near.getContext('2d'), h = near.height; n.fillStyle = L.h[2]; n.fillRect(0, h * .1, 640, h); n.fillStyle = L.night ? '#15171f' : '#3a3d42'; n.fillRect(0, h * .26, 640, h); n.fillStyle = 'rgba(255,255,255,.85)'; n.fillRect(0, h * .28, 640, 3); for (i = 0; i < 4; i++) n.fillRect(i * 160 + 20, h * .72, 84, 6); for (i = 0; i < 16; i++) { n.fillStyle = i % 2 ? '#e8e8e4' : '#d8402c'; n.fillRect(i * 40, h * .2, 40, h * .06); }
        if (L.night) { var st = document.createElement('div'); st.className = 'lst'; box.appendChild(st); }
        var sun = document.createElement('i'); sun.className = 'lss' + (L.night ? ' n' : ''); box.appendChild(sun); box.appendChild(layer('f', far, W, far.height, 60)); box.appendChild(layer('m', mid, W, mid.height, 17)); box.appendChild(layer('r', near, 640, near.height, 1.5)); var c = document.createElement('div'); c.className = 'lsc'; c.innerHTML = CAR; box.appendChild(c);
        for (i = 0; i < 9; i++) { var q = document.createElement('u'); q.style.cssText = 'top:' + (30 + i * 7) + '%;animation-delay:-' + (i * .37).toFixed(2) + 's;animation-duration:' + (.7 + i % 3 * .25) + 's'; box.appendChild(q); }
      }
      var p = document.getElementById('lsP'); if (p) p.setAttribute('fill', paint || '#e2331f'); this.tip(kind);
    }
  };
})();
