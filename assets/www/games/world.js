/* StreamLive Blocks — ядро мира: модель, физика, триггеры. Чистая логика без DOM/WebGL — тестируется в Node. UMD. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SLWorld = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SOLID = { block: 1, wedge: 1, cyl: 1, sphere: 1, spawn: 1, kill: 1, check: 1, speed: 1, jump: 1, mover: 1 };
  var PLAYER = { radius: 1.0, height: 5.0, step: 1.1, climb: 12 };
  var TYPES = ['block', 'wedge', 'cyl', 'sphere', 'spawn', 'kill', 'check', 'speed', 'jump', 'coin', 'goal', 'mover', 'sign', 'ladder'];
  var MATERIALS = ['plastic', 'wood', 'metal', 'neon', 'ice', 'grass', 'brick', 'glass'];

  function defaultWorld() {
    return {
      v: 1, name: 'Новая игра', sky: 'day',
      settings: { gravity: 100, jump: 36, speed: 16, maxPlayers: 8, baseplate: 1 },
      parts: [
        part('spawn', [0, 0.5, 0], [6, 1, 6], { c: '#ff4d4d', n: 'Спавн' })
      ]
    };
  }
  function part(t, p, s, extra) {
    var o = { t: t, p: p.slice(), s: s.slice(), r: 0, c: '#a3a2a5', m: 'plastic', a: 1 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function defaults(t) {
    switch (t) {
      case 'block': return part(t, [0, 0, 0], [8, 2, 8]);
      case 'wedge': return part(t, [0, 0, 0], [8, 4, 8], { c: '#7aa2ff' });
      case 'cyl': return part(t, [0, 0, 0], [6, 4, 6], { c: '#f6c453' });
      case 'sphere': return part(t, [0, 0, 0], [6, 6, 6], { c: '#6fd6a5' });
      case 'spawn': return part(t, [0, 0, 0], [6, 1, 6], { c: '#ff4d4d' });
      case 'kill': return part(t, [0, 0, 0], [8, 1, 8], { c: '#e03131', m: 'neon' });
      case 'check': return part(t, [0, 0, 0], [6, 1, 6], { c: '#37b24d', m: 'neon' });
      case 'speed': return part(t, [0, 0, 0], [8, 1, 8], { c: '#22b8cf', m: 'neon', k: 2 });
      case 'jump': return part(t, [0, 0, 0], [6, 1, 6], { c: '#fcc419', m: 'neon', k: 2 });
      case 'coin': return part(t, [0, 0, 0], [2, 2, 0.5], { c: '#ffd43b', m: 'neon', k: 1 });
      case 'goal': return part(t, [0, 0, 0], [8, 1, 8], { c: '#be4bdb', m: 'neon' });
      case 'mover': return part(t, [0, 0, 0], [8, 1, 8], { c: '#ff922b', to: [10, 0, 0], dur: 4 });
      case 'sign': return part(t, [0, 0, 0], [8, 4, 0.5], { c: '#ffffff', n: 'Привет!' });
      case 'ladder': return part(t, [0, 0, 0], [3, 12, 1], { c: '#c08457', m: 'wood' });
    }
    return part('block', [0, 0, 0], [4, 1, 4]);
  }

  /* ---- геометрия детали (учёт поворота 0..3 × 90° вокруг Y) ---- */
  function dims(pt) { return (pt.r & 1) ? [pt.s[2], pt.s[1], pt.s[0]] : [pt.s[0], pt.s[1], pt.s[2]]; }
  function posAt(pt, time) {
    if (pt.t !== 'mover' || !pt.to) return pt.p;
    var k = (1 - Math.cos(2 * Math.PI * (time / (pt.dur || 4)))) / 2; // туда-обратно, плавно, детерминированно по времени
    return [pt.p[0] + (pt.to[0] - pt.p[0]) * k, pt.p[1] + (pt.to[1] - pt.p[1]) * k, pt.p[2] + (pt.to[2] - pt.p[2]) * k];
  }
  /** Границы детали в мире. */
  function bounds(pt, time) {
    var p = posAt(pt, time || 0), d = dims(pt);
    return { x0: p[0] - d[0] / 2, x1: p[0] + d[0] / 2, y0: p[1] - d[1] / 2, y1: p[1] + d[1] / 2, z0: p[2] - d[2] / 2, z1: p[2] + d[2] / 2 };
  }
  /** Высота клина (подъём вдоль локальной +Z, затем поворот r): t∈[0,1] → высота над основанием. */
  function wedgeT(pt, x, z, p) {
    var d = dims(pt), lx = x - p[0], lz = z - p[2], r = pt.r & 3, u;
    // локальная ось подъёма: r0 → +z, r1 → +x (т.к. размеры меняются местами), r2 → -z, r3 → -x
    if (r === 0) u = lz / d[2] + 0.5; else if (r === 1) u = lx / d[0] + 0.5; else if (r === 2) u = 0.5 - lz / d[2]; else u = 0.5 - lx / d[0];
    return Math.max(0, Math.min(1, u));
  }
  /** Верхняя поверхность детали в точке (x,z) или null, если точка вне контура. */
  function topAt(pt, x, z, time) {
    var p = posAt(pt, time), b = bounds(pt, time), d = dims(pt);
    if (pt.t === 'cyl') {
      var rx = d[0] / 2, rz = d[2] / 2, dx = (x - p[0]) / rx, dz = (z - p[2]) / rz;
      return dx * dx + dz * dz <= 1 ? b.y1 : null;
    }
    if (pt.t === 'sphere') {
      var R = d[0] / 2, ddx = x - p[0], ddz = z - p[2], q = R * R - ddx * ddx - ddz * ddz;
      return q >= 0 ? p[1] + Math.sqrt(q) * (d[1] / d[0]) : null;
    }
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return null;
    if (pt.t === 'wedge') return b.y0 + (b.y1 - b.y0) * wedgeT(pt, x, z, p);
    return b.y1;
  }
  /** Пересекает ли цилиндр игрока (центр px,pz; низ y, верх y+h) твёрдый объём детали. */
  function overlaps(pt, px, y, pz, time, rad, h) {
    var p = posAt(pt, time), b = bounds(pt, time);
    if (y + h <= b.y0 + 1e-4) return false;
    var top;
    if (pt.t === 'sphere') {
      var d = dims(pt), R = d[0] / 2, cx = Math.max(px - rad, Math.min(p[0], px + rad)), cz = Math.max(pz - rad, Math.min(p[2], pz + rad));
      var dx = cx - p[0], dz = cz - p[2], q = R * R - dx * dx - dz * dz;
      if (q < 0) return false;
      var half = Math.sqrt(q) * (d[1] / d[0]);
      return y < p[1] + half - 1e-4 && y + h > p[1] - half + 1e-4;
    }
    if (px + rad <= b.x0 || px - rad >= b.x1 || pz + rad <= b.z0 || pz - rad >= b.z1) return false;
    if (pt.t === 'cyl') {
      var dd = dims(pt), rx = dd[0] / 2, rz = dd[2] / 2;
      var qx = Math.max(Math.abs(px - p[0]) - rad, 0) / rx, qz = Math.max(Math.abs(pz - p[2]) - rad, 0) / rz;
      if (qx * qx + qz * qz > 1) return false;
      return y < b.y1 - 1e-4;
    }
    if (pt.t === 'wedge') {
      // максимум высоты клина в пределах охвата игрока — на краю с наибольшим t
      var best = 0, xs = [px - rad, px + rad, px], zs = [pz - rad, pz + rad, pz];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        var cx2 = Math.max(b.x0, Math.min(b.x1, xs[i])), cz2 = Math.max(b.z0, Math.min(b.z1, zs[j]));
        var hh = b.y0 + (b.y1 - b.y0) * wedgeT(pt, cx2, cz2, p); if (hh > best || best === 0) best = Math.max(best, hh);
      }
      return y < best - 1e-4;
    }
    return y < b.y1 - 1e-4;
  }

  /* ---- мир ---- */
  function create(data) {
    var w = { data: data, parts: data.parts, set: data.settings || {}, solids: [], triggers: [], coins: [], time: 0 };
    w.set.gravity = w.set.gravity || 100; w.set.jump = w.set.jump || 36; w.set.speed = w.set.speed || 16;
    index(w);
    return w;
  }
  function index(w) {
    w.solids = []; w.triggers = []; w.coins = []; w.spawns = [];
    w.parts.forEach(function (pt, i) {
      pt._i = i;
      if (SOLID[pt.t]) w.solids.push(pt); else w.triggers.push(pt);
      if (pt.t === 'coin') w.coins.push(pt);
      if (pt.t === 'spawn') w.spawns.push(pt);
    });
    w.base = w.set.baseplate ? { t: 'block', p: [0, -0.5, 0], s: [2048, 1, 2048], r: 0, _base: 1 } : null;
  }
  function spawnPoint(w, k) {
    var s = w.spawns.length ? w.spawns[(k || 0) % w.spawns.length] : null;
    if (s) { var b = bounds(s, 0); return { x: s.p[0] + ((k || 0) % 3 - 1) * 1.2, y: b.y1 + 0.05, z: s.p[2] }; }
    return { x: 0, y: 3, z: 0 };
  }
  function newPlayer(w, k) {
    var sp = spawnPoint(w, k);
    return { x: sp.x, y: sp.y, z: sp.z, vx: 0, vy: 0, vz: 0, ry: 0, ground: null, onGround: false, rx: sp.x, ry0: sp.y, rz: sp.z, coins: 0, wins: 0, deaths: 0, speedMul: 1, t0: 0, took: {}, anim: 'idle', climbing: false, dead: 0 };
  }

  function solidsAll(w) { return w.base ? w.solids.concat([w.base]) : w.solids; }
  function hits(w, x, y, z, ignore) {
    var S = solidsAll(w);
    for (var i = 0; i < S.length; i++) if (S[i] !== ignore && overlaps(S[i], x, y, z, w.time, PLAYER.radius, PLAYER.height)) return S[i];
    return null;
  }
  function groundBelow(w, x, z, y) { // самая высокая поверхность не выше y+eps
    var S = solidsAll(w), best = -Infinity, bp = null;
    for (var i = 0; i < S.length; i++) {
      var pts = [[x, z], [x + PLAYER.radius * .7, z], [x - PLAYER.radius * .7, z], [x, z + PLAYER.radius * .7], [x, z - PLAYER.radius * .7]];
      for (var j = 0; j < pts.length; j++) {
        var tp = topAt(S[i], pts[j][0], pts[j][1], w.time);
        if (tp !== null && tp <= y + 0.3 && tp > best) { best = tp; bp = S[i]; }
      }
    }
    return { y: best, part: bp };
  }

  /** Один шаг физики игрока. input: {mx,mz (в мировых осях, нормализованы), jump:bool}. */
  function step(w, p, input, dt) {
    dt = Math.min(dt, 0.05);
    var prevTime = w.time; w.time += dt;
    if (p.dead > 0) { p.dead -= dt; return p; }
    var set = w.set, speed = set.speed * (p.speedMul || 1);
    // платформа-мувер несёт игрока
    if (p.ground && p.ground.t === 'mover') {
      var a = posAt(p.ground, prevTime), b = posAt(p.ground, w.time);
      p.x += b[0] - a[0]; p.y += b[1] - a[1]; p.z += b[2] - a[2];
    }
    var ice = p.ground && p.ground.m === 'ice';
    // лестница
    p.climbing = false;
    for (var li = 0; li < w.triggers.length; li++) {
      var L = w.triggers[li];
      if (L.t === 'ladder' && overlapsBox(L, p, w.time)) { p.climbing = true; break; }
    }
    var tvx = p.climbing ? 0 : (input.mx || 0) * speed, tvz = p.climbing ? 0 : (input.mz || 0) * speed;
    var acc = p.onGround ? (ice ? 3 : 60) : 22;
    var k = p.climbing ? 1 : Math.min(1, acc * dt);
    p.vx += (tvx - p.vx) * k; p.vz += (tvz - p.vz) * k;
    if (!p.onGround === false && !input.mx && !input.mz && !ice) { p.vx *= 0.5; p.vz *= 0.5; }
    // горизонталь: X, затем Z, со ступеньками
    var nx = p.x + p.vx * dt;
    if (hits(w, nx, p.y, p.z)) { if (!hits(w, nx, p.y + PLAYER.step, p.z) && p.onGround) { p.x = nx; p.y += PLAYER.step; } else p.vx = 0; } else p.x = nx;
    var nz = p.z + p.vz * dt;
    if (hits(w, p.x, p.y, nz)) { if (!hits(w, p.x, p.y + PLAYER.step, nz) && p.onGround) { p.z = nz; p.y += PLAYER.step; } else p.vz = 0; } else p.z = nz;
    // вертикаль
    if (p.climbing) { p.vy = (input.mx || input.mz || input.jump) ? PLAYER.climb : 0; }
    else if (input.jump && p.onGround) { p.vy = set.jump; p.onGround = false; p.ground = null; if (p.jumpPad) p.jumpPad = 0; }
    else p.vy -= set.gravity * dt;
    var ny = p.y + p.vy * dt;
    if (p.vy <= 0) {
      var g = groundBelow(w, p.x, p.z, Math.max(p.y, ny) + 0.01);
      if (g.part && ny <= g.y + 0.001 && p.y >= g.y - PLAYER.step * 1.6) { p.y = g.y; p.vy = 0; p.onGround = true; p.ground = g.part; }
      else { p.y = ny; p.onGround = false; p.ground = null; }
    } else {
      var hh = hits(w, p.x, ny, p.z);
      if (hh) { p.vy = 0; } else { p.y = ny; }
      p.onGround = false; p.ground = null;
    }
    // выталкивание из объёма (когда мувер/клин «настиг» игрока)
    if (hits(w, p.x, p.y + 0.01, p.z)) {
      var g2 = groundBelow(w, p.x, p.z, p.y + PLAYER.step * 2);
      if (g2.part) { p.y = g2.y; p.onGround = true; p.ground = g2.part; p.vy = Math.max(0, p.vy); }
    }
    if (p.y < -120) kill(w, p);
    triggers(w, p, input);
    p.speedMul = p.speedMul > 1 ? Math.max(1, p.speedMul - dt * 0.8) : 1;
    var moving = Math.abs(p.vx) + Math.abs(p.vz) > 0.8;
    p.anim = p.climbing ? 'climb' : (!p.onGround ? 'jump' : (moving ? 'walk' : 'idle'));
    if (moving && !p.climbing) p.ry = Math.atan2(p.vx, p.vz);
    return p;
  }
  function overlapsBox(pt, p, time) {
    var b = bounds(pt, time);
    return p.x + PLAYER.radius > b.x0 && p.x - PLAYER.radius < b.x1 && p.z + PLAYER.radius > b.z0 && p.z - PLAYER.radius < b.z1 && p.y + PLAYER.height > b.y0 && p.y < b.y1;
  }
  function kill(w, p) {
    p.deaths++; p.dead = 0.8; p.vx = p.vy = p.vz = 0;
    var c = p.check || spawnPoint(w, 0);
    p.x = c.x; p.y = c.y; p.z = c.z; p.onGround = false; p.ground = null; p.event = 'died';
  }
  function triggers(w, p, input) {
    var i, pt;
    // касание твёрдых «функциональных» деталей: стоим сверху или упираемся
    if (p.ground) {
      pt = p.ground;
      if (pt.t === 'kill') return kill(w, p);
      if (pt.t === 'check') { var b = bounds(pt, w.time); p.check = { x: pt.p[0], y: b.y1 + 0.05, z: pt.p[2] }; if (p.checkId !== pt._i) { p.checkId = pt._i; p.event = 'check'; } }
      if (pt.t === 'speed') p.speedMul = pt.k || 2;
      if (pt.t === 'jump' && p.onGround) { p.vy = w.set.jump * (pt.k || 2); p.onGround = false; p.ground = null; p.event = 'jump'; }
    }
    for (i = 0; i < w.solids.length; i++) { // боковое касание kill-деталей
      pt = w.solids[i];
      if (pt.t === 'kill' && overlaps(pt, p.x, p.y, p.z, w.time, PLAYER.radius + 0.15, PLAYER.height)) return kill(w, p);
    }
    for (i = 0; i < w.triggers.length; i++) {
      pt = w.triggers[i];
      if (pt.t === 'coin') {
        if (p.took[pt._i]) continue;
        var b2 = bounds(pt, w.time), cx = pt.p[0], cy = pt.p[1], cz = pt.p[2], d = Math.hypot(p.x - cx, p.z - cz), dy = (p.y + PLAYER.height / 2) - cy;
        if (d < PLAYER.radius + Math.max(pt.s[0], pt.s[2]) / 2 + 0.4 && Math.abs(dy) < PLAYER.height / 2 + pt.s[1] / 2) { p.took[pt._i] = 1; p.coins += (pt.k || 1); p.event = 'coin'; p.coinIdx = pt._i; }
      } else if (pt.t === 'goal') {
        if (overlapsBox(pt, p, w.time) && !p.won) { p.won = 1; p.wins++; p.event = 'win'; p.winTime = w.time - (p.t0 || 0); }
      }
    }
  }
  function respawn(w, p, k) {
    var sp = p.check || spawnPoint(w, k);
    p.x = sp.x; p.y = sp.y; p.z = sp.z; p.vx = p.vy = p.vz = 0; p.dead = 0; p.won = 0;
  }
  function resetRun(w, p, k) { p.check = null; p.checkId = null; p.took = {}; p.coins = 0; p.won = 0; var sp = spawnPoint(w, k); p.x = sp.x; p.y = sp.y; p.z = sp.z; p.vx = p.vy = p.vz = 0; p.t0 = w.time; }

  /* ---- луч (для редактора): первое пересечение с деталями ---- */
  function raycast(w, o, d, maxT) {
    var best = null, bt = maxT || 1e9, all = w.parts, i;
    for (i = 0; i < all.length; i++) {
      var b = bounds(all[i], 0), t = rayBox(o, d, b);
      if (t !== null && t < bt) { bt = t; best = all[i]; }
    }
    return best ? { part: best, t: bt } : null;
  }
  function rayBox(o, d, b) {
    var tmin = -Infinity, tmax = Infinity, ax = ['x', 'y', 'z'], mn = [b.x0, b.y0, b.z0], mx = [b.x1, b.y1, b.z1];
    for (var i = 0; i < 3; i++) {
      var oi = o[i], di = d[i];
      if (Math.abs(di) < 1e-9) { if (oi < mn[i] || oi > mx[i]) return null; }
      else { var t1 = (mn[i] - oi) / di, t2 = (mx[i] - oi) / di; if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return null; }
    }
    return tmax < 0 ? null : (tmin >= 0 ? tmin : tmax);
  }

  /* ---- сериализация / проверка (зеркало серверного санитайзера) ---- */
  function clamp(v, a, b, d) { v = Number(v); if (!isFinite(v)) return d; return Math.max(a, Math.min(b, v)); }
  function sanitize(data) {
    var out = { v: 1, name: String(data.name || '').slice(0, 80), sky: ['day', 'sunset', 'night', 'space'].indexOf(data.sky) >= 0 ? data.sky : 'day', settings: {}, parts: [] };
    var s = data.settings || {};
    out.settings = { gravity: clamp(s.gravity, 10, 120, 100), jump: clamp(s.jump, 8, 60, 36), speed: clamp(s.speed, 6, 40, 16), maxPlayers: Math.round(clamp(s.maxPlayers, 1, 16, 8)), baseplate: s.baseplate === 0 || s.baseplate === false ? 0 : 1 };
    (data.parts || []).slice(0, 2000).forEach(function (p) {
      if (!p || TYPES.indexOf(p.t) < 0) return;
      var o = { t: p.t, p: [0, 1, 2].map(function (i) { return clamp(p.p && p.p[i], -2000, 2000, 0); }), s: [0, 1, 2].map(function (i) { return clamp(p.s && p.s[i], 0.2, 512, 4); }), r: Math.round(clamp(p.r, 0, 3, 0)), c: /^#[0-9a-f]{6}$/i.test(p.c) ? p.c.toLowerCase() : '#a3a2a5', m: MATERIALS.indexOf(p.m) >= 0 ? p.m : 'plastic', a: p.a === 0 ? 0 : 1 };
      if (p.n != null) o.n = String(p.n).slice(0, 60);
      if (p.t === 'mover') { o.to = [0, 1, 2].map(function (i) { return clamp(p.to && p.to[i], -2000, 2000, o.p[i]); }); o.dur = clamp(p.dur, 0.5, 60, 4); }
      if (p.t === 'speed' || p.t === 'jump') o.k = clamp(p.k, 1.2, p.t === 'speed' ? 4 : 3, 2);
      if (p.t === 'coin') o.k = Math.round(clamp(p.k, 1, 100, 1));
      out.parts.push(o);
    });
    return out;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function snap(v, g) { return g > 0 ? Math.round(v / g) * g : v; }

  /* ---- откат/повтор для редактора ---- */
  function History(limit) { this.limit = limit || 60; this.undo = []; this.redo = []; }
  History.prototype.push = function (snapshot) { this.undo.push(snapshot); if (this.undo.length > this.limit) this.undo.shift(); this.redo = []; };
  History.prototype.back = function (cur) { if (!this.undo.length) return null; this.redo.push(cur); return this.undo.pop(); };
  History.prototype.forward = function (cur) { if (!this.redo.length) return null; this.undo.push(cur); return this.redo.pop(); };

  /* ---- модели: выделенные детали → переносимая группа ---- */
  function toModel(parts) {
    if (!parts.length) return { v: 1, parts: [] };
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    parts.forEach(function (p) { var b = bounds(p, 0); min = [Math.min(min[0], b.x0), Math.min(min[1], b.y0), Math.min(min[2], b.z0)]; max = [Math.max(max[0], b.x1), Math.max(max[1], b.y1), Math.max(max[2], b.z1)]; });
    var c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
    return { v: 1, name: '', sky: 'day', settings: {}, parts: parts.map(function (p) { var q = clone(p); delete q._i; q.p = [p.p[0] - c[0], p.p[1] - c[1], p.p[2] - c[2]]; if (q.to) q.to = [p.to[0] - c[0], p.to[1] - c[1], p.to[2] - c[2]]; return q; }) };
  }
  function insertModel(w, model, at) {
    var added = [];
    model.parts.forEach(function (p) { var q = clone(p); q.p = [q.p[0] + at[0], q.p[1] + at[1], q.p[2] + at[2]]; if (q.to) q.to = [q.to[0] + at[0], q.to[1] + at[1], q.to[2] + at[2]]; w.parts.push(q); added.push(q); });
    index(w); return added;
  }

  return { SOLID: SOLID, PLAYER: PLAYER, TYPES: TYPES, MATERIALS: MATERIALS, defaultWorld: defaultWorld, defaults: defaults, part: part, dims: dims, posAt: posAt, bounds: bounds, topAt: topAt, overlaps: overlaps,
    create: create, index: index, spawnPoint: spawnPoint, newPlayer: newPlayer, step: step, respawn: respawn, resetRun: resetRun, raycast: raycast, sanitize: sanitize, clone: clone, snap: snap, History: History, toModel: toModel, insertModel: insertModel };
});
