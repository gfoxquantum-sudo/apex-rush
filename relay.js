/* 連線的備援路線。
   兩台裝置平常用 WebRTC 直接互連，最快。但有些情況就是連不到對方：手機用行動網路、Wi-Fi 把裝置彼此隔開、
   電腦沒有開「區域網路」權限……以前靠 PeerJS 附的轉接伺服器，那兩台已經停用了，所以這裡自己準備一條：
   兩邊都連到公開的 MQTT 轉接站，訊息從那裡繞一圈。慢大約四分之一到半秒，但幾乎哪裡都通。
   轉接站是大家共用的，所以每則訊息都用配對代碼算出來的金鑰加密：別人看得到有東西經過，看不到內容，也假造不了。
   用起來和 PeerJS 的連線一樣：c.open、c.send(物件)、c.close()、c.on('open'|'data'|'close', fn)，上層不用管走哪條路。 */
var Relay = (function () {
  /* 都是官方公開給大家試用的轉接站：[網址, 手機晚幾毫秒才去連, 公開帳號, 公開密碼]。誰先回就用誰，哪一家停了也沒關係。
     EMQX 對每秒的則數管得比較嚴，晚一點才試；shiftr 走 443 埠，學校或公司擋掉其他埠的時候還有它 */
  var HUBS = [['wss://broker.hivemq.com:8884/mqtt', 0], ['wss://test.mosquitto.org:8081/mqtt', 0], ['wss://broker.emqx.io:8084/mqtt', 1500], ['wss://public.cloud.shiftr.io/mqtt', 3000, 'public', 'public']], te, td;
  var ok = typeof WebSocket === 'function' && typeof TextEncoder === 'function' && !!(window.crypto && crypto.subtle);
  var rnd = function (n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += (x % 36).toString(36); }); return s; };
  var quiet = function () { };

  /* ── 加密：代碼 → 頻道名稱和金鑰。代碼只有八個字，所以故意算得很慢（十五萬次），沒有人能從頻道名稱一個一個試回來 */
  function keys(id) {
    te = te || new TextEncoder(); td = td || new TextDecoder(); var S = crypto.subtle; return S.importKey('raw', te.encode(id), 'PBKDF2', false, ['deriveBits']).then(function (k) { return S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('apex-rush/relay'), iterations: 150000 }, k, 336); }).then(function (b) {
      return S.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (k) { return { k: k, t: 'apexrush/' + Array.from(new Uint8Array(b, 32, 10), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') }; }); });
  }
  function seal(K, o) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, K.k, te.encode(JSON.stringify(o))).then(function (c) { var b = new Uint8Array(12 + c.byteLength); b.set(iv); b.set(new Uint8Array(c), 12); return b; }); }
  function unseal(K, b) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, K.k, b.slice(12)).then(function (c) { return JSON.parse(td.decode(c)); }); }

  /* ── MQTT 3.1.1 只用到的幾種封包：連線、訂閱、發送（不要求回條）、心跳 */
  function str(s) { var b = te.encode(s), o = new Uint8Array(b.length + 2); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function pack(type, P) { var n = 0, L = [], i; P.forEach(function (p) { n += p.length; }); var m = n; do { var d = m % 128; m = Math.floor(m / 128); L.push(m ? d | 128 : d); } while (m); var o = new Uint8Array(1 + L.length + n); o[0] = type; o.set(L, 1); i = 1 + L.length; P.forEach(function (p) { o.set(p, i); i += p.length; }); return o; }
  /* 一個轉接站：斷線會自己再連，直到 stop() */
  function hub(a, topic, hear, onup, wait) {
    var H = { u: a[0], up: false, dead: false, fails: 0 }, ws = null, buf = new Uint8Array(0), ping = 0, tm = 0, again = 0;
    H.pub = function (t, b) { if (!H.up || ws.bufferedAmount > 16384) return false; try { ws.send(pack(0x30, [str(t), b])); return true; } catch (e) { return false; } };
    H.stop = function () { H.dead = true; H.up = false; clearInterval(ping); clearTimeout(tm); clearTimeout(again); if (ws) { ws.onclose = ws.onmessage = ws.onopen = ws.onerror = null; try { ws.close(); } catch (e) { } } };
    function down() { if (H.dead) return; var was = H.up; H.up = false; H.fails++; clearInterval(ping); clearTimeout(tm); ws = null; if (was && onup) onup(H, false); clearTimeout(again); again = setTimeout(open, Math.min(15000, 1500 * H.fails)); }
    function take(t, d) {
      if (t === 2) { if (d[1]) return ws.close(); ws.send(pack(0x82, [new Uint8Array([0, 1]), str(topic), new Uint8Array([0])])); }
      else if (t === 9) { if (d[2] > 2) return ws.close(); H.up = true; H.fails = 0; clearTimeout(tm); ping = setInterval(function () { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) { } }, 25000); if (onup) onup(H, true); }
      else if (t === 3) { var n = (d[0] << 8 | d[1]) + 2; if (d.length > n) hear(d.slice(n), H); }
    }
    function open() {
      if (H.dead) return; var s; try { s = ws = new WebSocket(a[0], ['mqtt']); } catch (e) { return down(); } s.binaryType = 'arraybuffer'; buf = new Uint8Array(0); clearTimeout(tm); tm = setTimeout(function () { if (ws === s && !H.up) { s.onclose = null; try { s.close(); } catch (e) { } down(); } }, 10000);
      s.onopen = function () { s.send(pack(0x10, [str('MQTT'), new Uint8Array([4, a[2] ? 0xC2 : 2, 0, 60]), str('apex' + rnd(14))].concat(a[2] ? [str(a[2]), str(a[3])] : []))); }; s.onerror = quiet; s.onclose = function () { if (ws === s) down(); };
      s.onmessage = function (e) {
        if (ws !== s) return; var d = new Uint8Array(e.data), b = d; if (buf.length) { b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); }
        for (; ;) { var i = 1, m = 1, l = 0, x = 128; while (x & 128 && i < 5) { if (i >= b.length) { buf = b; return; } x = b[i++]; l += (x & 127) * m; m *= 128; } if (b.length < i + l || l > 65536) { buf = l > 65536 ? new Uint8Array(0) : b; return; } take(b[0] >> 4, b.subarray(i, i + l)); b = b.slice(i + l); if (b.length < 2) { buf = b; return; } }
      };
    }
    if (wait) again = setTimeout(open, wait); else open(); return H;
  }

  /* ── 一條虛擬連線。同一則訊息走兩個轉接站，先到的用、晚到的丟掉：任何一站突然卡住都感覺不到。
        每則訊息有流水號，舊的不會蓋掉新的 */
  function Conn(seal) { this.relay = true; this.open = this.dead = false; this.E = {}; this.at = Date.now(); this.hubs = []; this.seal = seal; this.q = this.r = 0; }
  Conn.prototype = {
    on: function (e, f) { (this.E[e] || (this.E[e] = [])).push(f); return this; }, emit: function (e, x) { (this.E[e] || []).slice().forEach(function (f) { f(x); }); },
    put: function (o) { var s = this; this.seal(o, ++this.q).then(function (x) { s.live().forEach(function (h) { h.pub(s.to, x); }); }).catch(quiet); },
    live: function () { var t = Date.now(); return this.hubs.filter(function (h) { return h.up && (!h.seen || t - h.seen < 6000); }); },
    send: function (o) { if (this.open) this.put(o); },
    close: function () { if (this.dead) return; if (this.open) this.put(0); this.drop(); },
    drop: function () { if (this.dead) return; this.dead = true; var was = this.open; this.open = false; if (this.end) this.end(); if (was) this.emit('close'); }
  };
  /* 開門等人：對方說「我來了」（沒有暗號）就回一組只給他的暗號；之後帶著正確暗號的訊息才收，別人錄下來重送也沒用 */
  function listen(id, onconn, onup) {
    var L = { C: {}, H: [], dead: false, ups: 0 }, K, iv = setInterval(function () { var t = Date.now(); for (var i in L.C) if (t - L.C[i].at > 15000) L.C[i].drop(); }, 3000);
    L.close = function () { if (L.dead) return; L.dead = true; clearInterval(iv); for (var i in L.C) L.C[i].close(); setTimeout(function () { L.H.forEach(function (h) { h.stop(); }); }, 400); };
    keys(id).then(function (k) {
      if (L.dead) return; K = k; L.H = HUBS.map(function (a) { return hub(a, k.t + '/h', function (b, h) { unseal(K, b).then(function (m) { got(m, h); }).catch(quiet); }, function (h, up) { L.ups += up ? 1 : -1; if (onup) onup(L.ups); }); });
    }).catch(quiet);
    function got(m, h) {
      if (L.dead || !Array.isArray(m) || typeof m[0] !== 'string' || !/^[a-z0-9]{10}$/.test(m[0])) return; var s = m[0], c = L.C[s];
      if (!m[1]) { if (!c) { if (Object.keys(L.C).length >= 12) return; var key = rnd(12); c = L.C[s] = new Conn(function (o, q) { return seal(K, [key, o, q]); }); c.key = key; c.to = K.t + '/p/' + s; c.end = function () { delete L.C[s]; }; } seal(K, ['w', c.key]).then(function (x) { h.pub(c.to, x); }).catch(quiet); return; }
      if (!c || m[1] !== c.key) return; c.at = h.seen = Date.now(); if (c.hubs.indexOf(h) < 0) c.hubs.push(h); if (!(m[3] > c.r)) return; c.r = m[3]; if (!c.open) { onconn(c); c.open = true; c.emit('open'); } if (m[2] === 0) return c.drop(); if (m[2] !== 1) c.emit('data', m[2]);
    }
    return L;
  }
  /* 去找人：每個轉接站都喊一聲，最先有回應的兩個就用它們 */
  function dial(id) {
    var me = rnd(10), H = [], K, key = '', c = new Conn(function (o, q) { return seal(K, [me, key, o, q]); }), hello = function (h) { if (c.hubs.indexOf(h) < 0 && h.up) seal(K, [me, '', 0]).then(function (x) { h.pub(c.to, x); }).catch(quiet); };
    c.end = function () { clearInterval(iv); setTimeout(function () { H.forEach(function (h) { h.stop(); }); }, 400); };
    var iv = setInterval(function () { if (c.hubs.length < 2) H.forEach(hello); if (c.open && Date.now() - c.at > 9000) c.drop(); }, 1200);
    keys(id).then(function (k) { if (c.dead) return; K = k; c.to = k.t + '/h'; H = HUBS.map(function (a) { return hub(a, k.t + '/p/' + me, function (b, h) { unseal(K, b).then(function (m) { got(m, h); }).catch(quiet); }, function (h, up) { if (up) return hello(h); var i = c.hubs.indexOf(h); if (i >= 0) { c.hubs.splice(i, 1); if (!c.hubs.length) c.drop(); } }, a[1]); }); }).catch(quiet);
    function got(m, h) {
      if (c.dead || !Array.isArray(m)) return;
      if (m[0] === 'w') { if (typeof m[1] !== 'string' || key && key !== m[1] || c.hubs.length > 1 || c.hubs.indexOf(h) >= 0) return; key = m[1]; h.seen = 0; c.hubs.push(h); c.at = Date.now(); if (c.hubs.length > 1) H = H.filter(function (x) { if (c.hubs.indexOf(x) >= 0) return true; x.stop(); return false; }); if (!c.open) { c.open = true; c.put(1); /* 1 = 收到暗號了 */ c.emit('open'); } return; }
      if (!key || m[0] !== key) return; c.at = Date.now(); if (!(m[2] > c.r)) return; c.r = m[2]; if (m[1] === 0) return c.drop(); c.emit('data', m[1]);
    }
    return c;
  }
  return { ok: ok, HUBS: HUBS, listen: listen, dial: dial };
})();
