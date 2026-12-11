/* StreamLive Blocks — сеть на PeerJS. Хост держит комнату (мир + список игроков), клиенты подключаются по peer_id.
 * Peer-конструктор подставляется снаружи (window.Peer в браузере, обёртка в тестах). UMD. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SLNet = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PROTO = 1;
  var STATE_HZ = 15;

  /** Конфигурация PeerJS. Для РФ и сетей, где облако PeerJS недоступно, можно указать свой сервер (host/port/path/secure)
   *  и свои STUN/TURN. Хранится в localStorage 'sl_peer_cfg' или в window.SL_PEER_CONFIG. */
  function peerOptions(cfg) {
    cfg = cfg || {};
    var o = { debug: 0, config: { iceServers: cfg.iceServers || [
      { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:global.stun.twilio.com:3478' }
    ], iceCandidatePoolSize: 4 } };
    if (cfg.host) { o.host = cfg.host; o.port = cfg.port || 443; o.path = cfg.path || '/'; o.secure = cfg.secure !== false; }
    if (cfg.key) o.key = cfg.key;
    return o;
  }

  function Emitter() { this._h = {}; }
  Emitter.prototype.on = function (e, f) { (this._h[e] = this._h[e] || []).push(f); return this; };
  Emitter.prototype.emit = function (e, a, b) { (this._h[e] || []).slice().forEach(function (f) { try { f(a, b); } catch (x) { if (typeof console !== 'undefined') console.error('SLNet handler', e, x); } }); };

  /* ══════════ ХОСТ ══════════ */
  function Host(PeerCtor, peerId, world, opts) {
    Emitter.call(this);
    var self = this; opts = opts || {};
    this.world = world; this.max = Math.max(1, Math.min(16, opts.max || 8));
    this.players = {};       // id -> {id,name,look,state,conn,coins,wins,t}
    this.nextId = 1; this.closed = false; this.hostName = opts.name || 'Host'; this.hostLook = opts.look || {};
    this.t0 = Date.now();
    this.hostId = 0;
    this.players[0] = { id: 0, name: this.hostName, look: this.hostLook, state: null, conn: null, coins: 0, wins: 0 };
    this.peer = new PeerCtor(peerId, peerOptions(opts.peerConfig));
    this.peer.on('open', function (id) { self.emit('open', id); });
    this.peer.on('error', function (e) { self.emit('error', e); });
    this.peer.on('connection', function (conn) { self._accept(conn); });
    this._tick = setInterval(function () { self._broadcastStates(); }, 1000 / STATE_HZ);
    this._lb = setInterval(function () { self._broadcastLeaderboard(); }, 2000);
  }
  Host.prototype = Object.create(Emitter.prototype);
  Host.prototype.time = function () { return (Date.now() - this.t0) / 1000; };
  Host.prototype.count = function () { return Object.keys(this.players).length; };
  Host.prototype._accept = function (conn) {
    var self = this, id = null;
    conn.on('data', function (m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') {
        if (id !== null) return;
        if (m.v !== PROTO) { self._send(conn, { t: 'reject', why: 'version' }); setTimeout(function () { try { conn.close(); } catch (e) {} }, 100); return; }
        if (self.count() >= self.max) { self._send(conn, { t: 'reject', why: 'full' }); setTimeout(function () { try { conn.close(); } catch (e) {} }, 100); return; }
        id = self.nextId++;
        var name = String(m.name || 'Player').replace(/[\u0000-\u001f<>]/g, '').slice(0, 20) || 'Player';
        var pl = { id: id, name: name, look: sanitizeLook(m.look), state: null, conn: conn, coins: 0, wins: 0, lastMsg: Date.now(), chatAt: 0 };
        self.players[id] = pl;
        self._send(conn, { t: 'welcome', id: id, v: PROTO, world: self.world, time: self.time(), max: self.max, players: self._publicList() });
        self._broadcast({ t: 'join', id: id, name: name, look: pl.look }, id);
        self.emit('join', pl);
      } else if (id === null) { return; }
      else self._onMsg(id, m);
    });
    function gone() { if (id !== null && self.players[id]) { delete self.players[id]; self._broadcast({ t: 'leave', id: id }); self.emit('leave', id); } }
    conn.on('close', gone); conn.on('error', gone);
  };
  Host.prototype._onMsg = function (id, m) {
    var pl = this.players[id]; if (!pl) return; pl.lastMsg = Date.now();
    switch (m.t) {
      case 'st': {
        var s = cleanState(m); if (s) { pl.state = s; pl.coins = s.c; pl.wins = s.w; }
        break;
      }
      case 'chat': {
        var now = Date.now(); if (now - pl.chatAt < 600) return; pl.chatAt = now;
        var txt = String(m.m || '').replace(/[\u0000-\u001f]/g, '').slice(0, 200); if (!txt) return;
        this._broadcast({ t: 'chat', id: id, name: pl.name, m: txt }); this.emit('chat', { id: id, name: pl.name, m: txt });
        break;
      }
      case 'ping': { if (pl.conn) this._send(pl.conn, { t: 'pong', c: m.c, h: this.time() }); break; }
      case 'ev': { // событие (монета/победа/смерть) — рассылаем остальным для эффектов
        var ev = String(m.e || ''); if (['coin', 'win', 'died', 'check'].indexOf(ev) < 0) return;
        this._broadcast({ t: 'ev', id: id, e: ev, i: m.i | 0 }, id); this.emit('ev', { id: id, e: ev, i: m.i | 0 });
        break;
      }
    }
  };
  Host.prototype.setHostState = function (s) { var c = cleanState(s); if (c) { this.players[0].state = c; this.players[0].coins = c.c; this.players[0].wins = c.w; } };
  Host.prototype.hostChat = function (txt) { txt = String(txt || '').slice(0, 200); if (!txt) return; this._broadcast({ t: 'chat', id: 0, name: this.hostName, m: txt }); this.emit('chat', { id: 0, name: this.hostName, m: txt }); };
  Host.prototype.hostEvent = function (e, i) { this._broadcast({ t: 'ev', id: 0, e: e, i: i | 0 }); };
  Host.prototype._publicList = function () {
    var out = []; for (var k in this.players) { var p = this.players[k]; out.push({ id: p.id, name: p.name, look: p.look, state: p.state }); } return out;
  };
  Host.prototype._broadcastStates = function () {
    var list = [], k, p;
    for (k in this.players) { p = this.players[k]; if (p.state) list.push([p.id, p.state.x, p.state.y, p.state.z, p.state.r, p.state.a]); }
    if (list.length) this._broadcast({ t: 'sts', l: list, h: this.time() });
    // отключаем «замолчавших» (закрытая вкладка без close)
    var now = Date.now();
    for (k in this.players) { p = this.players[k]; if (p.conn && now - p.lastMsg > 15000) { try { p.conn.close(); } catch (e) {} delete this.players[k]; this._broadcast({ t: 'leave', id: p.id }); this.emit('leave', p.id); } }
  };
  Host.prototype._broadcastLeaderboard = function () {
    var l = []; for (var k in this.players) { var p = this.players[k]; l.push([p.id, p.name, p.coins | 0, p.wins | 0]); }
    l.sort(function (a, b) { return b[3] - a[3] || b[2] - a[2]; });
    this._broadcast({ t: 'lb', l: l }); this.emit('lb', l);
  };
  Host.prototype._send = function (conn, m) { try { conn.send(m); } catch (e) {} };
  Host.prototype._broadcast = function (m, except) {
    for (var k in this.players) { var p = this.players[k]; if (p.conn && p.id !== except) this._send(p.conn, m); }
  };
  Host.prototype.kick = function (id) { var p = this.players[id]; if (p && p.conn) { this._send(p.conn, { t: 'kick' }); try { p.conn.close(); } catch (e) {} } };
  Host.prototype.close = function () {
    this.closed = true; clearInterval(this._tick); clearInterval(this._lb);
    this._broadcast({ t: 'closed' });
    try { this.peer.destroy(); } catch (e) {}
  };

  /* ══════════ КЛИЕНТ ══════════ */
  function Client(PeerCtor, hostPeerId, hello, opts) {
    Emitter.call(this);
    var self = this; opts = opts || {};
    this.id = null; this.world = null; this.players = {}; this.timeOffset = 0; this.rtt = 0; this.connected = false; this.closedByHost = false;
    this.peer = new PeerCtor(undefined, peerOptions(opts.peerConfig));
    var timeout = setTimeout(function () { if (!self.connected) { self.emit('error', { type: 'timeout' }); self.close(); } }, opts.timeoutMs || 20000);
    this.peer.on('error', function (e) { clearTimeout(timeout); self.emit('error', e); });
    this.peer.on('open', function () {
      var conn = self.conn = self.peer.connect(hostPeerId, { reliable: false, serialization: 'json' });
      conn.on('open', function () { conn.send({ t: 'hello', v: PROTO, name: hello.name, look: hello.look }); });
      conn.on('data', function (m) { self._onMsg(m, timeout); });
      conn.on('close', function () { self.connected = false; self.emit(self.closedByHost ? 'closed' : 'disconnected'); });
      conn.on('error', function (e) { self.emit('error', e); });
    });
    this._ping = setInterval(function () { if (self.connected) self._send({ t: 'ping', c: Date.now() }); }, 3000);
  }
  Client.prototype = Object.create(Emitter.prototype);
  Client.prototype.hostTime = function () { return (Date.now() / 1000) + this.timeOffset; };
  Client.prototype._send = function (m) { try { this.conn.send(m); } catch (e) {} };
  Client.prototype._onMsg = function (m, timeout) {
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'welcome':
        clearTimeout(timeout); this.connected = true; this.id = m.id; this.world = m.world; this.max = m.max; this.timeOffset = m.time - Date.now() / 1000;
        this.players = {}; var self = this; (m.players || []).forEach(function (p) { if (p.id !== self.id) self.players[p.id] = { id: p.id, name: p.name, look: p.look, state: p.state }; });
        this.emit('welcome', m); break;
      case 'reject': this.emit('rejected', m.why); break;
      case 'join': this.players[m.id] = { id: m.id, name: m.name, look: m.look, state: null }; this.emit('join', this.players[m.id]); break;
      case 'leave': delete this.players[m.id]; this.emit('leave', m.id); break;
      case 'sts': {
        for (var i = 0; i < m.l.length; i++) { var r = m.l[i], p = this.players[r[0]]; if (p && r[0] !== this.id) { p.prev = p.state; p.state = { x: r[1], y: r[2], z: r[3], r: r[4], a: r[5] }; p.at = Date.now(); } }
        this.emit('states', m); break;
      }
      case 'pong': this.rtt = Date.now() - m.c; this.timeOffset = m.h + this.rtt / 2000 - Date.now() / 1000; break;
      case 'chat': this.emit('chat', m); break;
      case 'ev': this.emit('ev', m); break;
      case 'lb': this.emit('lb', m.l); break;
      case 'kick': this.closedByHost = true; this.emit('kicked'); break;
      case 'closed': this.closedByHost = true; break;
    }
  };
  Client.prototype.sendState = function (s) { this._send({ t: 'st', x: s.x, y: s.y, z: s.z, r: s.r, a: s.a, c: s.c, w: s.w }); };
  Client.prototype.sendChat = function (txt) { this._send({ t: 'chat', m: txt }); };
  Client.prototype.sendEvent = function (e, i) { this._send({ t: 'ev', e: e, i: i | 0 }); };
  Client.prototype.close = function () { clearInterval(this._ping); this.connected = false; try { this.conn && this.conn.close(); } catch (e) {} try { this.peer.destroy(); } catch (e) {} };

  /* ---- проверка входящих данных (недоверенный ввод) ---- */
  function num(v, lim) { v = Number(v); return isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0; }
  function cleanState(s) {
    if (!s || typeof s !== 'object') return null;
    var a = ['idle', 'walk', 'jump', 'climb'].indexOf(s.a) >= 0 ? s.a : 'idle';
    return { x: num(s.x, 5000), y: num(s.y, 5000), z: num(s.z, 5000), r: num(s.r, 7), a: a, c: Math.max(0, Math.min(1e6, s.c | 0)), w: Math.max(0, Math.min(1e5, s.w | 0)) };
  }
  function sanitizeLook(l) {
    function col(c, d) { return /^#[0-9a-f]{6}$/i.test(c) ? c : d; }
    l = l || {}; var img=typeof l.avatarUrl==='string'?l.avatarUrl.trim():''; if(img.length>120000)img=''; if(img && !(/^(https?:\/\/[^\s]+|data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+)$/i.test(img)))img=''; return { skin: col(l.skin, '#f1c27d'), shirt: col(l.shirt, '#3b82f6'), pants: col(l.pants, '#1f2937'), hat: ['none', 'cap', 'crown', 'horns'].indexOf(l.hat) >= 0 ? l.hat : 'none', accessory: ['none', 'glasses', 'mask'].indexOf(l.accessory) >= 0 ? l.accessory : 'none', avatarUrl:img };
  }

  /* ---- Диагностика PeerJS для понятных ошибок (RU) ---- */
  function explainError(e) {
    var t = e && (e.type || e.message || String(e)) || '';
    if (/timeout/i.test(t)) return { code: 'timeout', hint: 'vpn', message: 'Не удалось подключиться за отведённое время. Проверь ID хоста, сеть и повтори попытку.' };
    if (/network|socket-error|socket-closed|server-error/i.test(t)) return { code: 'signaling', hint: 'vpn', message: 'Ошибка сервера PeerJS/сигналинга. Попробуй другую сеть или настрой свой PeerJS сервер.' };
    if (/peer-unavailable/i.test(t)) return { code: 'no-room', hint: 'room', message: 'Хост не найден. ID мог измениться, либо хозяин не создал комнату.' };
    if (/unavailable-id|id-taken/i.test(t)) return { code: 'id-taken', hint: 'retry', message: 'Этот ID уже занят. Создай комнату заново.' };
    if (/webrtc/i.test(t)) return { code: 'webrtc', hint: 'vpn', message: 'WebRTC заблокирован браузером, сетью или VPN.' };
    return { code: 'unknown', hint: 'vpn', message: 'Проверь PeerJS ID, интернет-соединение и настройки WebRTC.' };
  }

  return { PROTO: PROTO, Host: Host, Client: Client, peerOptions: peerOptions, cleanState: cleanState, sanitizeLook: sanitizeLook, explainError: explainError };
});
