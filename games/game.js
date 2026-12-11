/* StreamLive Blocks — игровой движок (three.js): рендер мира, аватары, управление, режим игры, мультиплеер.
 * Зависит от: THREE, Peer (PeerJS), SLWorld, SLNet. Studio и хаб — в studio.js. Оригинальный движок, не использует ассеты Roblox. */
(function () {
  'use strict';
  var W = window.SLWorld, N = window.SLNet;
  var G = window.SLGame = window.SLGame || {};

  /* ───────── i18n ───────── */
  var TXT = {
    ru: { coins: 'Монеты', deaths: 'Падения', time: 'Время', win: 'Победа!', check: 'Чекпоинт', players: 'Игроки', chat: 'Чат', send: 'Отправить', exit: 'Выйти', room: 'Комната', copy: 'Копировать код', copied: 'Код скопирован', respawn: 'Заново (R)', connecting: 'Подключение…', full: 'Комната заполнена', version: 'Версия игры не совпадает', kicked: 'Тебя исключили', hostClosed: 'Хост закрыл комнату', lost: 'Связь потеряна', nameTag: 'Игрок', hint: 'WASD — ходить · Пробел — прыжок · ЛКМ-тяни — камера · T — чат · R — заново', netFail: 'Не удалось подключиться к сети PeerJS', retry: 'Повторить', solo: 'Играть одному', help: 'Что делать?', online: 'онлайн' },
    en: { coins: 'Coins', deaths: 'Falls', time: 'Time', win: 'You win!', check: 'Checkpoint', players: 'Players', chat: 'Chat', send: 'Send', exit: 'Exit', room: 'Room', copy: 'Copy code', copied: 'Code copied', respawn: 'Respawn (R)', connecting: 'Connecting…', full: 'Room is full', version: 'Game version mismatch', kicked: 'You were kicked', hostClosed: 'Host closed the room', lost: 'Connection lost', nameTag: 'Player', hint: 'WASD move · Space jump · drag to look · T chat · R respawn', netFail: 'Could not connect to PeerJS', retry: 'Retry', solo: 'Play solo', help: 'What now?', online: 'online' },
    uk: { coins: 'Монети', deaths: 'Падіння', time: 'Час', win: 'Перемога!', check: 'Чекпоінт', players: 'Гравці', chat: 'Чат', send: 'Надіслати', exit: 'Вийти', room: 'Кімната', copy: 'Копіювати код', copied: 'Код скопійовано', respawn: 'Знову (R)', connecting: 'Підключення…', full: 'Кімната заповнена', version: 'Версія гри не збігається', kicked: 'Тебе виключили', hostClosed: 'Хост закрив кімнату', lost: 'Зв’язок втрачено', nameTag: 'Гравець', hint: 'WASD — ходити · Пробіл — стрибок · тягни — камера · T — чат · R — знову', netFail: 'Не вдалося підключитись до PeerJS', retry: 'Повторити', solo: 'Грати наодинці', help: 'Що робити?', online: 'онлайн' }
  };
  function lang() { try { var l = typeof spaLang === 'function' ? String(spaLang()) : 'ru'; return TXT[l] ? l : 'en'; } catch (e) { return 'ru'; } }
  function T(k) { var d = TXT[lang()] || TXT.en; return d[k] != null ? d[k] : (TXT.en[k] != null ? TXT.en[k] : k); }
  G.T = T; G.TXT = TXT;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  G.el = el;
  function toast(msg, ms) {
    var n = el('div', 'slg-toast', msg); document.body.appendChild(n);
    setTimeout(function () { n.style.opacity = '0'; setTimeout(function () { n.remove(); }, 300); }, ms || 1800);
  }
  G.toast = toast;
  function apiCall(name, opts) { try { if (window.SLNativeGamesRouter && window.SLNativeGamesRouter.handles(name)) return Promise.resolve(window.SLNativeGamesRouter.call(name, opts || {})); } catch (e) { return Promise.resolve({ ok: false, error: String(e && e.message || e) }); } return api(name, opts).catch(function (e) { return { ok: false, error: String(e && e.message || e) }; }); }
  G.api = apiCall;

  /* ───────── PeerJS: конфигурация (для РФ — свой сервер/VPN) ───────── */
  G.peerConfig = function () {
    var cfg = {}; try { cfg = JSON.parse(localStorage.getItem('sl_peer_cfg') || '{}') || {}; } catch (e) {}
    if (window.SL_PEER_CONFIG) cfg = Object.assign({}, window.SL_PEER_CONFIG, cfg);
    return cfg;
  };
  G.savePeerConfig = function (cfg) { try { localStorage.setItem('sl_peer_cfg', JSON.stringify(cfg || {})); } catch (e) {} };

  /* ───────── процедурные текстуры ───────── */
  var texCache = {};
  function canvasTex(key, size, draw, repeat) {
    if (texCache[key]) return texCache[key];
    var c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    if (repeat) t.repeat.set(repeat, repeat);
    return (texCache[key] = t);
  }
  function studTex() { return canvasTex('stud', 64, function (g, s) { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); var gr = g.createRadialGradient(s / 2 - 4, s / 2 - 4, 2, s / 2, s / 2, s * 0.34); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.75, '#d9d9d9'); gr.addColorStop(1, '#bdbdbd'); g.fillStyle = gr; g.beginPath(); g.arc(s / 2, s / 2, s * 0.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(0,0,0,.08)'; g.strokeRect(0, 0, s, s); }); }
  function woodTex() { return canvasTex('wood', 128, function (g, s) { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (var i = 0; i < 26; i++) { g.strokeStyle = 'rgba(80,45,15,' + (0.08 + Math.random() * 0.16) + ')'; g.lineWidth = 1 + Math.random() * 2; var y = Math.random() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * .3, y + 5 * Math.random(), s * .6, y - 5 * Math.random(), s, y + 3); g.stroke(); } }); }
  function brickTex() { return canvasTex('brick', 128, function (g, s) { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(60,40,30,.55)'; g.lineWidth = 3; for (var r = 0; r < 4; r++) { var y = r * s / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); for (var c = 0; c < 2; c++) { var x = c * s / 2 + (r % 2 ? s / 4 : 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s / 4); g.stroke(); } } }); }
  function grassTex() { return canvasTex('grass', 128, function (g, s) { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (var i = 0; i < 400; i++) { g.fillStyle = 'rgba(0,' + (60 + Math.random() * 60 | 0) + ',0,' + (0.1 + Math.random() * 0.2) + ')'; g.fillRect(Math.random() * s, Math.random() * s, 2, 2 + Math.random() * 3); } }); }
  function gridTex() { return canvasTex('base', 64, function (g, s) { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); var gr = g.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s * .3); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#cfcfcf'); g.fillStyle = gr; g.beginPath(); g.arc(s / 2, s / 2, s * .26, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.stroke(); }); }
  function iconTex(txt, bg) { return canvasTex('ic' + txt + bg, 128, function (g, s) { g.clearRect(0, 0, s, s); g.fillStyle = bg || 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(s / 2, s / 2, s * .42, 0, 7); g.fill(); g.font = (s * .55) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(txt, s / 2, s / 2 + 4); }); }
  function textTex(txt) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var g = c.getContext('2d');
    g.fillStyle = '#fafafa'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#222'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var words = String(txt || '').split(' '), lines = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 470 && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur);
    lines = lines.slice(0, 3); lines.forEach(function (l, i) { g.fillText(l, 256, 128 + (i - (lines.length - 1) / 2) * 62); });
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  /* ───────── материалы деталей ───────── */
  var matCache = {};
  function partMats(pt) {
    var key = pt.c + '|' + pt.m + '|' + (pt.t === 'sign' ? '' : '');
    if (matCache[key]) return matCache[key];
    var col = new THREE.Color(pt.c), side, top;
    switch (pt.m) {
      case 'neon': side = top = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1, roughness: 0.4 }); break;
      case 'metal': side = top = new THREE.MeshStandardMaterial({ color: col, metalness: 0.85, roughness: 0.32 }); break;
      case 'glass': side = top = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0.1 }); break;
      case 'ice': side = top = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.82, roughness: 0.08, metalness: 0.2 }); break;
      case 'wood': side = top = new THREE.MeshStandardMaterial({ color: col, map: woodTex(), roughness: 0.85 }); break;
      case 'brick': side = top = new THREE.MeshStandardMaterial({ color: col, map: brickTex(), roughness: 0.9 }); break;
      case 'grass': side = top = new THREE.MeshStandardMaterial({ color: col, map: grassTex(), roughness: 1 }); break;
      default: side = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }); top = new THREE.MeshStandardMaterial({ color: col, map: studTex(), roughness: 0.55 });
    }
    return (matCache[key] = { side: side, top: top });
  }

  /* ───────── геометрия ───────── */
  var geoCache = {};
  function wedgeGeo(w, h, d) {
    var key = 'w' + w + 'x' + h + 'x' + d; if (geoCache[key]) return geoCache[key];
    var x = w / 2, y = h / 2, z = d / 2;
    var A = [-x, -y, -z], B = [x, -y, -z], C = [x, -y, z], D = [-x, -y, z], E = [-x, y, z], F = [x, y, z];
    var tris = [A, C, B, A, D, C,        // низ
      D, E, F, D, F, C,                   // задняя стенка
      A, B, F, A, F, E,                   // скат
      A, E, D,                            // левая
      B, C, F];                           // правая
    var pos = []; tris.forEach(function (v) { pos.push(v[0], v[1], v[2]); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    var uv = []; for (var i = 0; i < tris.length; i++) uv.push(tris[i][0] / 4, tris[i][2] / 4); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return (geoCache[key] = g);
  }
  function boxGeo(w, h, d) {
    var g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (var f = 0; f < 6; f++) for (var i = 0; i < 4; i++) { var k = f * 4 + i; uv.setXY(k, uv.getX(k) * faces[f][0] / 4, uv.getY(k) * faces[f][1] / 4); }
    return g;
  }

  var ICONS = { spawn: '⌂', kill: '☠', check: '⚑', speed: '»', jump: '⤒', coin: '●', goal: '★', ladder: '' };

  /** Создаёт Object3D для детали (pos/rot из данных; мувер обновляется отдельно). */
  function buildPart(pt, opts) {
    opts = opts || {};
    var g = new THREE.Group(), mats = partMats(pt), mesh, s = pt.s;
    switch (pt.t) {
      case 'wedge': mesh = new THREE.Mesh(wedgeGeo(s[0], s[1], s[2]), mats.side.clone()); mesh.material.side = THREE.DoubleSide; if (pt.m === 'plastic' || !pt.m) mesh.material.map = null; break;
      case 'cyl': mesh = new THREE.Mesh(new THREE.CylinderGeometry(s[0] / 2, s[0] / 2, s[1], 32), [mats.side, mats.top, mats.side]); mesh.scale.z = s[2] / s[0]; break;
      case 'sphere': mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), mats.side); mesh.scale.set(s[0], s[1], s[2]); break;
      case 'coin': { var cm = new THREE.MeshStandardMaterial({ color: pt.c, emissive: pt.c, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.25 }); mesh = new THREE.Mesh(new THREE.CylinderGeometry(s[0] / 2, s[0] / 2, 0.35, 28), cm); mesh.rotation.x = Math.PI / 2; g.userData.spin = true; break; }
      case 'ladder': { var wm = mats.side; mesh = new THREE.Group(); var h = s[1], r1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), wm), r2 = r1.clone(); r1.position.x = -s[0] / 2 + 0.15; r2.position.x = s[0] / 2 - 0.15; mesh.add(r1); mesh.add(r2); for (var y = -h / 2 + 0.6; y < h / 2; y += 1.2) { var rg = new THREE.Mesh(new THREE.BoxGeometry(s[0] - 0.2, 0.22, 0.22), wm); rg.position.y = y; mesh.add(rg); } break; }
      case 'sign': { var gm = boxGeo(s[0], s[1], s[2]); var face = new THREE.MeshStandardMaterial({ map: textTex(pt.n), roughness: 0.7 }); var edge = new THREE.MeshStandardMaterial({ color: '#8d6e63', roughness: 0.9 }); mesh = new THREE.Mesh(gm, [edge, edge, edge, edge, face, face]); break; }
      case 'goal': case 'check': case 'kill': case 'speed': case 'jump': case 'spawn': case 'block': case 'mover': default:
        mesh = new THREE.Mesh(boxGeo(s[0], s[1], s[2]), [mats.side, mats.side, mats.top, mats.side, mats.side, mats.side]);
    }
    if (opts.shadows && mesh.isMesh) { mesh.castShadow = pt.m !== 'glass'; mesh.receiveShadow = true; }
    g.add(mesh);
    if (ICONS[pt.t] && pt.t !== 'ladder' && (opts.icons || pt.t === 'goal' || pt.t === 'check')) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(ICONS[pt.t], 'rgba(0,0,0,.45)'), transparent: true, depthWrite: false }));
      sp.scale.set(2.2, 2.2, 1); sp.position.y = (pt.t === 'coin' ? 0 : pt.s[1] / 2 + 1.6); if (pt.t === 'coin') sp.visible = false; g.add(sp);
    }
    g.rotation.y = (pt.r || 0) * Math.PI / 2;
    var p = pt.p; g.position.set(p[0], p[1], p[2]);
    g.userData.part = pt; g.userData.mesh = mesh;
    return g;
  }
  G.buildPart = buildPart;

  /* ───────── аватар (гладкие скруглённые формы, не кубы) ───────── */
  function faceTex(skin) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    g.fillStyle = skin; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1b1b';
    g.beginPath(); g.ellipse(46, 56, 7, 10, 0, 0, 7); g.ellipse(82, 56, 7, 10, 0, 0, 7); g.fill();
    g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(64, 70, 24, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function createAvatar(look, name) {
    look = N.sanitizeLook(look);
    var root = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.6 }), shirt = new THREE.MeshStandardMaterial({ color: look.shirt, roughness: 0.7 }), pants = new THREE.MeshStandardMaterial({ color: look.pants, roughness: 0.7 });
    var body = new THREE.Group(); root.add(body);
    var torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 0.9, 6, 18), shirt); torso.scale.set(1.05, 1, 0.62); torso.position.y = 3.05; body.add(torso);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 20), [skin]); head.scale.set(1, 1.05, 1); head.position.y = 4.55; body.add(head);
    var faceMap=faceTex(look.skin);var faceMat=new THREE.MeshBasicMaterial({map:faceMap});var face = new THREE.Mesh(new THREE.CircleGeometry(0.56, 24), faceMat); face.position.set(0, 4.55, 0.72); head.userData.face = face; body.add(face); if(look.avatarUrl){try{var loader=new THREE.TextureLoader();loader.setCrossOrigin('anonymous');loader.load(look.avatarUrl,function(tex){if(!root.parent)return;tex.encoding=THREE.sRGBEncoding;faceMat.map=tex;faceMat.needsUpdate=true;},undefined,function(){console.warn('Avatar image could not be loaded');});}catch(e){console.warn('Avatar image load failed',e);}}
    function limb(w, len, mat, x, y, pivotUp) { var gp = new THREE.Group(); gp.position.set(x, y, 0); var m = new THREE.Mesh(new THREE.CapsuleGeometry(w, len, 5, 12), mat); m.position.y = -(len / 2 + w) * (pivotUp ? 1 : 1); gp.add(m); body.add(gp); return gp; }
    var armL = limb(0.38, 1.0, skin, -1.45, 3.75), armR = limb(0.38, 1.0, skin, 1.45, 3.75);
    var legL = limb(0.46, 1.1, pants, -0.5, 2.0), legR = limb(0.46, 1.1, pants, 0.5, 2.0);
    if (look.hat === 'cap') { var cap = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 12, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e03131' })); cap.position.y = 4.7; body.add(cap); var br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#c92a2a' })); br.position.set(0, 4.75, 0.7); br.scale.z = 0.6; body.add(br); }
    if (look.hat === 'crown') { var cm = new THREE.MeshStandardMaterial({ color: '#ffd43b', metalness: 0.8, roughness: 0.25 }); for (var i = 0; i < 5; i++) { var cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), cm); var a = i / 5 * Math.PI * 2; cone.position.set(Math.sin(a) * 0.5, 5.35, Math.cos(a) * 0.5); body.add(cone); } var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.25, 20), cm); ring.position.y = 5.15; body.add(ring); }
    if (look.hat === 'horns') { var hm = new THREE.MeshStandardMaterial({ color: '#e8e1c9' }); [-1, 1].forEach(function (s) { var h = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.8, 8), hm); h.position.set(s * 0.45, 5.2, 0); h.rotation.z = -s * 0.4; body.add(h); }); }
    if (look.accessory === 'glasses') { var gm = new THREE.MeshStandardMaterial({ color: '#20242b', metalness: 0.55, roughness: 0.25 }); var lens = new THREE.MeshStandardMaterial({ color: '#9de3ff', transparent: true, opacity: 0.38, roughness: 0.12 }); [-1,1].forEach(function(s){ var frame = new THREE.Mesh(new THREE.TorusGeometry(0.24,0.055,8,20),gm); frame.position.set(s*0.28,4.58,0.68); body.add(frame); var glass = new THREE.Mesh(new THREE.CircleGeometry(0.21,20),lens); glass.position.set(s*0.28,4.58,0.7); body.add(glass); }); var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.06,0.08),gm); bridge.position.set(0,4.58,0.7); body.add(bridge); }
    if (look.accessory === 'mask') { var mm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }); var mask = new THREE.Mesh(new THREE.BoxGeometry(0.72,0.28,0.1),mm); mask.position.set(0,4.3,0.7); body.add(mask); }
    var tag = null;
    if (name) { tag = makeNameTag(name); tag.position.y = 6.3; root.add(tag); }
    var av = { root: root, parts: { armL: armL, armR: armR, legL: legL, legR: legR, body: body, head: head }, t: 0, tag: tag,
      update: function (anim, dt, speedFactor) {
        this.t += dt * (anim === 'walk' ? 11 * Math.max(0.5, speedFactor || 1) : 3);
        var P = this.parts, sw = Math.sin(this.t);
        if (anim === 'walk') { P.armL.rotation.x = sw * 0.95; P.armR.rotation.x = -sw * 0.95; P.legL.rotation.x = -sw * 0.9; P.legR.rotation.x = sw * 0.9; P.body.position.y = Math.abs(Math.sin(this.t)) * 0.12; }
        else if (anim === 'jump') { P.armL.rotation.x = -2.6; P.armR.rotation.x = -2.6; P.legL.rotation.x = 0.35; P.legR.rotation.x = -0.35; P.body.position.y = 0; }
        else if (anim === 'climb') { P.armL.rotation.x = -2.2 + sw * 0.5; P.armR.rotation.x = -2.2 - sw * 0.5; P.legL.rotation.x = sw * 0.6; P.legR.rotation.x = -sw * 0.6; }
        else { P.armL.rotation.x *= 0.85; P.armR.rotation.x *= 0.85; P.legL.rotation.x *= 0.8; P.legR.rotation.x *= 0.8; P.body.position.y = Math.sin(this.t) * 0.04; P.armL.rotation.z = -0.05 + Math.sin(this.t) * 0.03; P.armR.rotation.z = 0.05 - Math.sin(this.t) * 0.03; }
      }, dispose: function () { root.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
    };
    return av;
  }
  function makeNameTag(name) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; var tw = Math.min(240, g.measureText(name).width + 28);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect ? g.roundRect(128 - tw / 2, 8, tw, 48, 14) : g.rect(128 - tw / 2, 8, tw, 48); g.fill(); g.fillStyle = '#fff'; g.fillText(name, 128, 33, 230);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sp.scale.set(4.2, 1.05, 1); sp.renderOrder = 10; return sp;
  }
  function createAvatarSafe(look, name) {
    try { var a = createAvatar(look, name); if (a && a.root) return a; } catch (err) { console.error('Detailed avatar construction failed; using safe avatar:', err); }
    look = N.sanitizeLook(look || {});
    var root = new THREE.Group(), matSkin = new THREE.MeshStandardMaterial({color:look.skin}), matShirt = new THREE.MeshStandardMaterial({color:look.shirt}), matPants = new THREE.MeshStandardMaterial({color:look.pants});
    function box(w,h,d,mat,x,y,z){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);root.add(m);return m;}
    box(1.05,1.35,.72,matShirt,0,3.05,0); var head=new THREE.Mesh(new THREE.SphereGeometry(.65,12,8),matSkin);head.position.set(0,4.35,0);root.add(head);
    box(.34,1.05,.34,matSkin,-.72,3.55,0);box(.34,1.05,.34,matSkin,.72,3.55,0);box(.42,1.2,.42,matPants,-.32,1.85,0);box(.42,1.2,.42,matPants,.32,1.85,0);
    if(name){try{var tag=makeNameTag(name);tag.position.y=5.8;root.add(tag);}catch(e){}}
    return {root:root,parts:{},update:function(){},dispose:function(){root.traverse(function(o){if(o.geometry)o.geometry.dispose();});}};
  }

  /**
   * Персонаж автора: форма/пиксели могут быть любыми.
   * Цвета кожи/одежды и шапка из look игрока сохраняются, если автор не переопределил.
   * styleDef:
   *   { style:'default' } — стандартный
   *   { style:'human'|'robot'|'slime'|'block' }
   *   { style:'pixel', pixels:{ w,h, scale?, layers?:{skin,shirt,pants} } } или pixels.data = [][]
   *   { build:function(ctx){...} } — ctx: {THREE,look,name,mats:{skin,shirt,pants},root,body,faceTex}
   */
  function createAvatarStyled(look, name, styleDef) {
    look = N.sanitizeLook(look || {});
    if (!styleDef || styleDef.style === 'default' || (!styleDef.style && !styleDef.build && !styleDef.pixels)) {
      return createAvatarSafe(look, name);
    }
    try {
      var root = new THREE.Group(), body = new THREE.Group(); root.add(body);
      var mats = {
        skin: new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.6 }),
        shirt: new THREE.MeshStandardMaterial({ color: look.shirt, roughness: 0.7 }),
        pants: new THREE.MeshStandardMaterial({ color: look.pants, roughness: 0.7 })
      };
      var armL, armR, legL, legR, head, torso, face;
      var style = String(styleDef.style || (styleDef.pixels ? 'pixel' : 'custom'));

      function attachHat() {
        if (look.hat === 'cap') {
          var cap = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 12, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e03131' }));
          cap.position.y = 4.7; body.add(cap);
          var br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#c92a2a' }));
          br.position.set(0, 4.75, 0.7); br.scale.z = 0.6; body.add(br);
        } else if (look.hat === 'crown') {
          var cm = new THREE.MeshStandardMaterial({ color: '#ffd43b', metalness: 0.8, roughness: 0.25 });
          for (var i = 0; i < 5; i++) {
            var cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), cm);
            var a = i / 5 * Math.PI * 2;
            cone.position.set(Math.sin(a) * 0.5, 5.35, Math.cos(a) * 0.5); body.add(cone);
          }
        }
      }

      if (typeof styleDef.build === 'function') {
        var ctx = { THREE: THREE, look: look, name: name, mats: mats, root: root, body: body, faceTex: faceTex };
        var built = styleDef.build(ctx);
        if (built && built.isObject3D) body.add(built);
        armL = body.userData.armL; armR = body.userData.armR; legL = body.userData.legL; legR = body.userData.legR;
      } else if (style === 'pixel' || styleDef.pixels) {
        var px = styleDef.pixels || {};
        var w = Math.max(4, Math.min(64, px.w || px.width || 16));
        var h = Math.max(4, Math.min(64, px.h || px.height || 24));
        var scale = px.scale || 0.22;
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var ctx2 = c.getContext('2d');
        // base silhouette using player colors
        ctx2.fillStyle = look.pants; ctx2.fillRect(Math.floor(w*0.25), Math.floor(h*0.55), Math.floor(w*0.2), Math.floor(h*0.4));
        ctx2.fillRect(Math.floor(w*0.55), Math.floor(h*0.55), Math.floor(w*0.2), Math.floor(h*0.4));
        ctx2.fillStyle = look.shirt; ctx2.fillRect(Math.floor(w*0.28), Math.floor(h*0.28), Math.floor(w*0.44), Math.floor(h*0.32));
        ctx2.fillStyle = look.skin; ctx2.fillRect(Math.floor(w*0.34), Math.floor(h*0.06), Math.floor(w*0.32), Math.floor(h*0.24));
        // optional author pixels: array of {x,y,color} or 2d array of colors / roles
        if (Array.isArray(px.data)) {
          for (var y = 0; y < px.data.length && y < h; y++) {
            var row = px.data[y];
            if (typeof row === 'string') {
              for (var x = 0; x < row.length && x < w; x++) {
                var ch = row[x];
                if (ch === '.' || ch === ' ') continue;
                ctx2.fillStyle = ch === 'S' || ch === 's' ? look.skin : ch === 'T' || ch === 't' ? look.shirt : ch === 'P' || ch === 'p' ? look.pants : ch === '#' ? '#1b1b1b' : ch === '1' ? look.skin : ('#' + ch.length === 1 ? look.shirt : String(ch));
                if (ch === 'S' || ch === 's') ctx2.fillStyle = look.skin;
                else if (ch === 'T' || ch === 't') ctx2.fillStyle = look.shirt;
                else if (ch === 'P' || ch === 'p') ctx2.fillStyle = look.pants;
                else if (ch === '#' || ch === 'X') ctx2.fillStyle = '#1a1a1a';
                else if (ch === 'W') ctx2.fillStyle = '#ffffff';
                else if (ch === 'R') ctx2.fillStyle = '#e03131';
                else if (ch.length >= 3 && ch[0] !== '.') ctx2.fillStyle = ch;
                else continue;
                ctx2.fillRect(x, y, 1, 1);
              }
            } else if (Array.isArray(row)) {
              for (var x2 = 0; x2 < row.length && x2 < w; x2++) {
                var cell = row[x2];
                if (!cell || cell === 0 || cell === '.') continue;
                if (cell === 1 || cell === 'skin') ctx2.fillStyle = look.skin;
                else if (cell === 2 || cell === 'shirt') ctx2.fillStyle = look.shirt;
                else if (cell === 3 || cell === 'pants') ctx2.fillStyle = look.pants;
                else ctx2.fillStyle = String(cell);
                ctx2.fillRect(x2, y, 1, 1);
              }
            }
          }
        }
        var tex = new THREE.CanvasTexture(c);
        tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
        tex.encoding = THREE.sRGBEncoding;
        var plane = new THREE.Mesh(
          new THREE.PlaneGeometry(w * scale, h * scale),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })
        );
        plane.position.y = (h * scale) / 2;
        body.add(plane);
        // dummy limbs for animation compatibility
        armL = new THREE.Group(); armR = new THREE.Group(); legL = new THREE.Group(); legR = new THREE.Group();
        body.add(armL); body.add(armR); body.add(legL); body.add(legR);
        attachHat();
      } else if (style === 'human') {
        torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.2, 6, 16), mats.shirt); torso.position.y = 3.1; body.add(torso);
        head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), mats.skin); head.position.y = 4.45; body.add(head);
        face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ map: faceTex(look.skin) })); face.position.set(0, 4.45, 0.55); body.add(face);
        function limbH(w, len, mat, x, y) { var gp = new THREE.Group(); gp.position.set(x, y, 0); var m = new THREE.Mesh(new THREE.CapsuleGeometry(w, len, 5, 12), mat); m.position.y = -(len / 2 + w); gp.add(m); body.add(gp); return gp; }
        armL = limbH(0.28, 1.15, mats.skin, -1.05, 3.7); armR = limbH(0.28, 1.15, mats.skin, 1.05, 3.7);
        legL = limbH(0.34, 1.35, mats.pants, -0.4, 2.05); legR = limbH(0.34, 1.35, mats.pants, 0.4, 2.05);
        attachHat();
      } else if (style === 'robot') {
        torso = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.0), mats.shirt); torso.position.y = 3.0; body.add(torso);
        head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.0), mats.skin); head.position.y = 4.5; body.add(head);
        var eyeM = new THREE.MeshStandardMaterial({ color: '#5ac8ff', emissive: '#2a7cff', emissiveIntensity: 0.6 });
        var e1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.1), eyeM); e1.position.set(-0.28, 4.55, 0.55); body.add(e1);
        var e2 = e1.clone(); e2.position.x = 0.28; body.add(e2);
        function limbR(w, h, d, mat, x, y) { var gp = new THREE.Group(); gp.position.set(x, y, 0); var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.y = -h / 2; gp.add(m); body.add(gp); return gp; }
        armL = limbR(0.4, 1.4, 0.4, mats.skin, -1.2, 3.7); armR = limbR(0.4, 1.4, 0.4, mats.skin, 1.2, 3.7);
        legL = limbR(0.5, 1.5, 0.5, mats.pants, -0.45, 2.1); legR = limbR(0.5, 1.5, 0.5, mats.pants, 0.45, 2.1);
        attachHat();
      } else if (style === 'slime') {
        var slime = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 18), new THREE.MeshStandardMaterial({ color: look.shirt, transparent: true, opacity: 0.85, roughness: 0.2 }));
        slime.position.y = 1.6; slime.scale.y = 1.15; body.add(slime);
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshStandardMaterial({ color: '#111' }));
        eye.position.set(-0.4, 2.1, 1.0); body.add(eye);
        var eye2 = eye.clone(); eye2.position.x = 0.4; body.add(eye2);
        armL = new THREE.Group(); armR = new THREE.Group(); legL = new THREE.Group(); legR = new THREE.Group();
        body.add(armL); body.add(armR); body.add(legL); body.add(legR);
      } else if (style === 'block') {
        torso = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), mats.shirt); torso.position.y = 2.8; body.add(torso);
        head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), mats.skin); head.position.y = 4.3; body.add(head);
        face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: faceTex(look.skin) })); face.position.set(0, 4.3, 0.62); body.add(face);
        function limbB(s, mat, x, y) { var gp = new THREE.Group(); gp.position.set(x, y, 0); var m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.6, s), mat); m.position.y = -s * 0.8; gp.add(m); body.add(gp); return gp; }
        armL = limbB(0.5, mats.skin, -1.2, 3.3); armR = limbB(0.5, mats.skin, 1.2, 3.3);
        legL = limbB(0.55, mats.pants, -0.45, 2.1); legR = limbB(0.55, mats.pants, 0.45, 2.1);
        attachHat();
      } else {
        return createAvatarSafe(look, name);
      }

      // name tag
      try {
        var canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
        var cg = canvas.getContext('2d'); cg.fillStyle = 'rgba(0,0,0,0.45)'; cg.fillRect(0, 0, 256, 64);
        cg.fillStyle = '#fff'; cg.font = 'bold 28px system-ui,sans-serif'; cg.textAlign = 'center'; cg.fillText(String(name || 'Player').slice(0, 16), 128, 42);
        var nt = new THREE.CanvasTexture(canvas); nt.encoding = THREE.sRGBEncoding;
        var nm = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: nt, transparent: true }));
        nm.position.y = 5.6; root.add(nm);
        root.userData.nameSprite = nm;
      } catch (e) {}

      function update(anim, dt, spd) {
        try {
          if (root.userData.nameSprite) root.userData.nameSprite.quaternion.copy(root.parent ? root.parent.quaternion : root.quaternion);
        } catch (e) {}
        var t = performance.now() / 1000, swing = Math.sin(t * 8 * (spd || 1)) * 0.5 * Math.min(1, (spd || 0) + 0.15);
        if (armL && armL.rotation) armL.rotation.x = swing;
        if (armR && armR.rotation) armR.rotation.x = -swing;
        if (legL && legL.rotation) legL.rotation.x = -swing * 0.9;
        if (legR && legR.rotation) legR.rotation.x = swing * 0.9;
      }
      function dispose() {
        root.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
            else { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
          }
        });
      }
      return { root: root, body: body, update: update, dispose: dispose, look: look, style: style };
    } catch (err) {
      console.error('createAvatarStyled failed, fallback default', err);
      return createAvatarSafe(look, name);
    }
  }
  G.createAvatarStyled = createAvatarStyled;

  G.createAvatar = createAvatar;
  G.createAvatarSafe = createAvatarSafe;
  G.myLook = function () { try { return N.sanitizeLook(JSON.parse(localStorage.getItem('sl_look') || '{}')); } catch (e) { return N.sanitizeLook({}); } };
  G.saveLook = function (l) { try { localStorage.setItem('sl_look', JSON.stringify(N.sanitizeLook(l))); } catch (e) {} };
  G.myName = function () { try { var n = (window.state && state.user && state.user.username) || localStorage.getItem('sl_name') || T('nameTag'); return String(n).slice(0, 20); } catch (e) { return T('nameTag'); } };

  /* ───────── сцена ───────── */
  var SKY = { day: { bg: '#8ecbff', fog: '#bfe3ff', hemi: ['#cfe8ff', '#6b8e5a', 0.95], sun: 1.0, stars: 0 }, sunset: { bg: '#ff9a5a', fog: '#ffc79a', hemi: ['#ffd5b0', '#5a4a6a', 0.8], sun: 0.8, stars: 0 }, night: { bg: '#0b1030', fog: '#101640', hemi: ['#4a5a9a', '#101020', 0.55], sun: 0.25, stars: 1 }, space: { bg: '#02030a', fog: '#02030a', hemi: ['#7080c0', '#05060f', 0.6], sun: 0.5, stars: 1 } };

  function Scene3D(canvasHost) {
    var self = this;
    this.host = canvasHost;
    this.renderer = new THREE.WebGLRenderer({ antialias: !/Mobi|Android/i.test(navigator.userAgent), powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.canvas = this.renderer.domElement; this.canvas.className = 'slg-canvas'; canvasHost.appendChild(this.canvas);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(65, 1, 0.3, 1500);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.position.set(80, 140, 60); this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.worldGroup = new THREE.Group(); this.scene.add(this.worldGroup);
    this.base = null; this.stars = null; this.meshes = []; this.movers = []; this.spinners = []; this.shadows = false;
    this.resize = function () { var w = canvasHost.clientWidth || window.innerWidth, h = canvasHost.clientHeight || window.innerHeight; self.renderer.setSize(w, h, false); self.canvas.style.width = '100%'; self.canvas.style.height = '100%'; self.camera.aspect = w / h; self.camera.updateProjectionMatrix(); };
    window.addEventListener('resize', this.resize); this.resize();
  }
  Scene3D.prototype.setSky = function (name) {
    var s = SKY[name] || SKY.day; this.scene.background = new THREE.Color(s.bg); this.scene.fog = new THREE.Fog(s.fog, 120, 700);
    this.hemi.color.set(s.hemi[0]); this.hemi.groundColor.set(s.hemi[1]); this.hemi.intensity = s.hemi[2]; this.sun.intensity = s.sun;
    if (this.stars) { this.scene.remove(this.stars); this.stars = null; }
    if (s.stars) { var pos = []; for (var i = 0; i < 700; i++) { var a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), r = 900; pos.push(r * Math.sin(b) * Math.cos(a), Math.abs(r * Math.cos(b)) + 20, r * Math.sin(b) * Math.sin(a)); } var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.stars = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })); this.scene.add(this.stars); }
  };
  Scene3D.prototype.loadWorld = function (w, opts) {
    opts = opts || {};
    var self = this; while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    this.meshes = []; this.movers = []; this.spinners = []; this.partObj = new Map();
    this.shadows = !/Mobi|Android/i.test(navigator.userAgent) && w.parts.length < 700; this.renderer.shadowMap.enabled = this.shadows;
    this.sun.castShadow = this.shadows; if (this.shadows) { var sc = this.sun.shadow.camera; sc.left = sc.bottom = -90; sc.right = sc.top = 90; sc.far = 400; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0005; }
    this.setSky(w.data.sky);
    if (w.set.baseplate) {
      var tex = gridTex().clone(); tex.needsUpdate = true; tex.repeat.set(1024, 1024);
      var bp = new THREE.Mesh(new THREE.PlaneGeometry(2048, 2048), new THREE.MeshStandardMaterial({ color: '#5b8f3a', map: tex, roughness: 0.95 })); bp.rotation.x = -Math.PI / 2; bp.receiveShadow = this.shadows; this.worldGroup.add(bp); this.base = bp;
    }
    w.parts.forEach(function (pt) { var o = buildPart(pt, { shadows: self.shadows, icons: opts.icons }); self.worldGroup.add(o); self.partObj.set(pt, o); if (pt.t === 'mover') self.movers.push(o); if (o.userData.spin) self.spinners.push(o); });
  };
  Scene3D.prototype.updateDynamic = function (w, time, dt) {
    for (var i = 0; i < this.movers.length; i++) { var o = this.movers[i], p = W.posAt(o.userData.part, time); o.position.set(p[0], p[1], p[2]); }
    for (var j = 0; j < this.spinners.length; j++) { this.spinners[j].rotation.y += dt * 2.4; }
  };
  Scene3D.prototype.render = function () { this.renderer.render(this.scene, this.camera); };
  Scene3D.prototype.followSun = function (x, z) { if (!this.shadows) return; this.sun.position.set(x + 80, 140, z + 60); this.sun.target.position.set(x, 0, z); };
  Scene3D.prototype.dispose = function () { window.removeEventListener('resize', this.resize); try { this.renderer.dispose(); } catch (e) {} if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas); };
  G.Scene3D = Scene3D;

  /* ───────── ввод (клавиатура / мышь / тач) ───────── */
  function Input(host) {
    var self = this; this.keys = {}; this.yaw = 0; this.pitch = 0.35; this.dist = 16; this.jumpHeld = false; this.joy = { x: 0, y: 0 }; this.touchJump = false; this.jumpLatch = false; this.enabled = true; this.chatFocus = false;
    this.onKey = function (e) { if (!self.enabled || self.chatFocus) return; var d = e.type === 'keydown'; self.keys[e.code] = d; if (d && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault(); if (d && self.onPress) self.onPress(e.code, e); };
    window.addEventListener('keydown', this.onKey); window.addEventListener('keyup', this.onKey);
    this.clearKeys = function () { self.keys = {}; self.joy = { x: 0, y: 0 }; self.touchJump = false; self.jumpLatch = false; };
    window.addEventListener('blur', this.clearKeys); window.addEventListener('pagehide', this.clearKeys); this.onVisibility = function () { if (document.hidden) self.clearKeys(); }; document.addEventListener('visibilitychange', this.onVisibility);
    var drag = null;
    this.down = function (e) { if (!self.enabled || e.target.closest('.slg-ui, .slg-touch')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { host.setPointerCapture(e.pointerId); } catch (x) {} };
    this.move = function (e) { if (!drag || drag.id !== e.pointerId) return; self.yaw -= (e.clientX - drag.x) * 0.006; self.pitch = Math.max(-0.2, Math.min(1.4, self.pitch + (e.clientY - drag.y) * 0.005)); drag.x = e.clientX; drag.y = e.clientY; };
    this.up = function (e) { if (drag && drag.id === e.pointerId) drag = null; };
    this.wheel = function (e) { if (!self.enabled) return; self.dist = Math.max(4, Math.min(40, self.dist + e.deltaY * 0.02)); };
    host.addEventListener('pointerdown', this.down); host.addEventListener('pointermove', this.move); host.addEventListener('pointerup', this.up); host.addEventListener('pointercancel', this.up); host.addEventListener('wheel', this.wheel, { passive: true });
    this.host = host;
  }
  Input.prototype.vector = function () {
    var k = this.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    x += this.joy.x; z += -this.joy.y; var l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    return { x: x, z: z };
  };
  Input.prototype.jump = function () { var down = !!(this.keys.Space || this.touchJump), edge = down && !this.jumpLatch; this.jumpLatch = down; return edge; };
  /** Движение относительно камеры → мировые оси. */
  Input.prototype.worldMove = function () {
    var v = this.vector(), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    // камера смотрит вдоль -z локально, повёрнута на yaw: вперёд = (-sin, -cos)
    return { mx: v.x * c + v.z * -s, mz: v.x * -s + v.z * -c, any: v.x !== 0 || v.z !== 0 };
  };
  Input.prototype.dispose = function () { if (this.clearKeys) { window.removeEventListener('blur', this.clearKeys); window.removeEventListener('pagehide', this.clearKeys); document.removeEventListener('visibilitychange', this.onVisibility); this.clearKeys(); } window.removeEventListener('keydown', this.onKey); window.removeEventListener('keyup', this.onKey); this.host.removeEventListener('pointerdown', this.down); this.host.removeEventListener('pointermove', this.move); this.host.removeEventListener('pointerup', this.up); this.host.removeEventListener('pointercancel', this.up); this.host.removeEventListener('wheel', this.wheel); };
  G.Input = Input;

  function mountTouch(host, input) {
    if (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return null;
    var box = el('div', 'slg-touch'), base = el('div', 'slg-joy'), knob = el('div', 'slg-knob'); base.appendChild(knob); box.appendChild(base);
    var jb = el('button', 'slg-jump', '⤒'); jb.type = 'button'; box.appendChild(jb);
    var act = null;
    base.addEventListener('pointerdown', function (e) { act = e.pointerId; base.setPointerCapture(e.pointerId); upd(e); });
    base.addEventListener('pointermove', function (e) { if (act === e.pointerId) upd(e); });
    function end(e) { if (act === e.pointerId) { act = null; input.joy = { x: 0, y: 0 }; knob.style.transform = 'translate(0,0)'; } }
    base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
    function upd(e) { var r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, m = r.width / 2, l = Math.hypot(dx, dy); if (l > m) { dx = dx / l * m; dy = dy / l * m; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; input.joy = { x: dx / m, y: dy / m }; }
    jb.addEventListener('pointerdown', function (e) { input.touchJump = true; e.preventDefault(); }); jb.addEventListener('pointerup', function () { input.touchJump = false; }); jb.addEventListener('pointercancel', function () { input.touchJump = false; });
    host.appendChild(box); return box;
  }
  G.mountTouch = mountTouch;

  /* ───────── стили игры ───────── */
  G.injectStyle = function () {
    if (document.getElementById('slg-style')) return;
    var s = document.createElement('style'); s.id = 'slg-style';
    s.textContent = [
      '.slg-root{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;font-family:inherit;touch-action:none;user-select:none;-webkit-user-select:none}',
      '.slg-canvas{display:block;width:100%;height:100%}',
      '.slg-ui{position:absolute;z-index:5}.slg-hud{left:10px;top:10px;display:flex;flex-direction:column;gap:6px;pointer-events:none}',
      '.slg-chip{background:rgba(10,8,20,.62);border:1px solid rgba(255,255,255,.14);padding:5px 11px;border-radius:12px;font-size:13px;backdrop-filter:blur(6px)}',
      '.slg-top-r{right:10px;top:10px;display:flex;gap:6px;align-items:flex-start}.slg-btn{background:rgba(10,8,20,.7);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}.slg-btn:hover{background:rgba(142,92,255,.55)}.slg-btn.pri{background:linear-gradient(135deg,#8e5cff,#d24ccf);border-color:transparent}',
      '.slg-lb{right:10px;top:54px;min-width:150px;max-width:210px;pointer-events:none}.slg-lb div{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:2px 0}',
      '.slg-chat{left:10px;bottom:14px;width:min(340px,70vw)}.slg-chat-log{max-height:130px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;font-size:13px;text-shadow:0 1px 2px #000;pointer-events:none}.slg-chat input{width:100%;box-sizing:border-box;margin-top:4px;background:rgba(10,8,20,.7);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:7px 10px;font:inherit;font-size:13px;display:none}.slg-chat.on input{display:block}',
      '.slg-center{left:50%;top:22%;transform:translateX(-50%);font-size:34px;font-weight:800;text-shadow:0 3px 12px rgba(0,0,0,.7);pointer-events:none;transition:opacity .4s;text-align:center}',
      '.slg-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#241b3b;color:#fff;padding:9px 16px;border-radius:14px;z-index:2147483600;font-size:13px;transition:opacity .3s;max-width:86vw;text-align:center}',
      '.slg-touch{position:absolute;inset:auto 0 0 0;height:0;z-index:6}.slg-joy{position:absolute;left:26px;bottom:34px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.25)}.slg-knob{position:absolute;left:35px;top:35px;width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,.4)}.slg-jump{position:absolute;right:30px;bottom:50px;width:84px;height:84px;border-radius:50%;background:rgba(142,92,255,.55);border:2px solid rgba(255,255,255,.4);color:#fff;font-size:34px}',
      '.slg-modal{position:fixed;inset:0;z-index:2147483300;background:rgba(5,4,10,.78);display:flex;align-items:center;justify-content:center;padding:14px}.slg-modal>section{width:min(560px,100%);max-height:88dvh;overflow:auto;border-radius:22px;padding:20px;background:linear-gradient(145deg,#241b3b,#150f26);border:1px solid rgba(190,160,255,.25);color:#fff;line-height:1.5;font-size:14px}.slg-modal h3{margin:0 0 8px}.slg-modal ol,.slg-modal ul{padding-left:20px;margin:6px 0}.slg-modal code{background:rgba(0,0,0,.4);padding:1px 6px;border-radius:6px;font-size:12px;word-break:break-all}.slg-modal input,.slg-modal select{background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:7px 9px;font:inherit;width:100%;box-sizing:border-box;margin:3px 0 8px}'
    ].join('\n');
    document.head.appendChild(s);
  };

  /* ═════════════════ РЕЖИМ ИГРЫ ═════════════════ */
  /** Запускает игру. opts: {data, gameId, title, mode:'solo'|'host'|'join', code, peerId, onExit, testPlay} */
  G.play = function (opts) {
    G.injectStyle();
    var worldData = W.sanitize(opts.data), world = W.create(worldData), disposed = false;
    var root = el('div', 'slg-root'); document.body.appendChild(root);
    var sc = new Scene3D(root); sc.loadWorld(world);
    var input = new Input(root); mountTouch(root, input);
    var me = W.newPlayer(world, 0); me.t0 = 0;
    var look = G.myLook(), myName = G.myName();
    var avatar = createAvatarSafe(look, myName); sc.scene.add(avatar.root);
    var remotes = {};     // id -> {av, tx, ty, tz, tr, anim}
    var net = null, role = opts.mode || 'solo', roomCode = null, hbTimer = null, clockStart = performance.now() / 1000, netTime = null;
    var lb = [], chatLines = [];

    /* HUD */
    var hud = el('div', 'slg-ui slg-hud'), chipCoins = el('div', 'slg-chip'), chipTime = el('div', 'slg-chip'), chipDeaths = el('div', 'slg-chip'), chipRoom = el('div', 'slg-chip');
    chipRoom.style.display = 'none'; chipRoom.style.pointerEvents = 'auto'; chipRoom.style.cursor = 'pointer';
    [chipCoins, chipTime, chipDeaths, chipRoom].forEach(function (c) { hud.appendChild(c); }); root.appendChild(hud);
    var topR = el('div', 'slg-ui slg-top-r');
    var bRes = el('button', 'slg-btn', T('respawn')); bRes.type = 'button'; var bCharacter = el('button', 'slg-btn', '👤 Персонаж'); bCharacter.type='button'; var bExit = el('button', 'slg-btn pri', '✕ ' + T('exit')); bExit.type = 'button'; topR.appendChild(bRes); topR.appendChild(bCharacter); topR.appendChild(bExit); root.appendChild(topR);
    var lbBox = el('div', 'slg-ui slg-chip slg-lb'); lbBox.style.display = 'none'; root.appendChild(lbBox);
    var chatBox = el('div', 'slg-ui slg-chat'), chatLog = el('div', 'slg-chat-log'), chatIn = el('input'); chatIn.maxLength = 200; chatIn.placeholder = T('chat'); chatBox.appendChild(chatLog); chatBox.appendChild(chatIn); root.appendChild(chatBox);
    var center = el('div', 'slg-ui slg-center'); root.appendChild(center);
    var hint = el('div', 'slg-ui slg-chip', T('hint')); hint.style.cssText = 'left:50%;bottom:10px;transform:translateX(-50%);font-size:11px;opacity:.8;pointer-events:none'; if ('ontouchstart' in window) hint.style.display = 'none'; root.appendChild(hint);
    setTimeout(function () { hint.style.transition = 'opacity 1s'; hint.style.opacity = '0'; }, 7000);
    function say(txt, ms) { center.textContent = txt; center.style.opacity = '1'; clearTimeout(say.t); say.t = setTimeout(function () { center.style.opacity = '0'; }, ms || 1800); }
    function addChat(name, msg) { chatLines.push([name, msg, Date.now()]); if (chatLines.length > 40) chatLines.shift(); drawChat(); }
    function drawChat() {
      chatLog.innerHTML = ''; var now = Date.now(), shown = chatLines.filter(function (l) { return chatBox.classList.contains('on') || now - l[2] < 9000; }).slice(-7);
      shown.forEach(function (l) { var d = el('div'); var b = el('b', null, l[0] + ': '); b.style.color = '#c9a8ff'; d.appendChild(b); d.appendChild(document.createTextNode(l[1])); chatLog.appendChild(d); });
    }
    setInterval(function () { if (!disposed) drawChat(); }, 1500);
    function drawLb() {
      if (!lb.length) { lbBox.style.display = 'none'; return; } lbBox.style.display = 'block'; lbBox.innerHTML = '';
      lb.slice(0, 8).forEach(function (r) { var d = el('div'); d.appendChild(el('span', null, (r[0] === (net && net.id != null ? net.id : 0) ? '▶ ' : '') + r[1])); d.appendChild(el('span', null, '★' + r[3] + ' ●' + r[2])); lbBox.appendChild(d); });
    }

    /* чат */
    input.onPress = function (code, e) {
      if (code === 'KeyR') { W.respawn(world, me, 0); }
      if (code === 'KeyT' || code === 'Enter') { if (net) { e.preventDefault(); openChat(); } }
    };
    function openChat() { input.clearKeys(); chatBox.classList.add('on'); input.chatFocus = true; chatIn.focus(); drawChat(); }
    function closeChat() { chatBox.classList.remove('on'); input.chatFocus = false; chatIn.blur(); drawChat(); }
    chatIn.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { var v = chatIn.value.trim(); chatIn.value = ''; if (v) sendChat(v); closeChat(); }
      else if (e.key === 'Escape') closeChat();
    });
    function sendChat(v) { if (role === 'host' && net) { net.hostChat(v); } else if (net && net.sendChat) net.sendChat(v); }
    if (net === null && role !== 'solo') { /* показано после подключения */ }

    bRes.onclick = function () { W.respawn(world, me, 0); };
    bCharacter.onclick=function(){if(G.openCharacterEditor)G.openCharacterEditor(function(newLook,newName){var pos=avatar.root.position.clone(),rot=avatar.root.rotation.y;sc.scene.remove(avatar.root);try{avatar.dispose();}catch(e){} avatar=createAvatarSafe(newLook,newName);avatar.root.position.copy(pos);avatar.root.rotation.y=rot;sc.scene.add(avatar.root);myName=newName;look=newLook;});};
    bExit.onclick = function () { exit(); };
    chipRoom.onclick = function () { if (roomCode && navigator.clipboard) navigator.clipboard.writeText(roomCode).then(function () { toast(T('copied')); }); };

    function worldTime() { return netTime ? netTime() : (performance.now() / 1000 - clockStart); }

    /* сеть */
    function showNetError(err) {
      var info = N.explainError(err); setBusy(false);
      var m = el('div', 'slg-modal'), s = el('section'); m.appendChild(s); s.appendChild(el('h3', null, '⚠ ' + T('netFail')));
      s.appendChild(el('div', null, info.message || ((err && (err.type || err.message)) ? String(err.type || err.message) : ''))); if(err&&err.type)s.appendChild(el('small',null,'Технический код: '+String(err.type)));
      var row = el('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px';
      var rb = el('button', 'slg-btn pri', T('retry')), sb = el('button', 'slg-btn', T('solo')), hb = el('button', 'slg-btn', T('help'));
      rb.onclick = function () { m.remove(); startNet(); }; sb.onclick = function () { m.remove(); stopNet(); role = 'solo'; netTime = null; }; hb.onclick = function () { if (G.showNetHelp) G.showNetHelp(); };
      row.appendChild(rb); row.appendChild(sb); row.appendChild(hb); s.appendChild(row); document.body.appendChild(m);
    }
    function setBusy(b) { center.textContent = b ? T('connecting') : ''; center.style.opacity = b ? '1' : '0'; }
    function addRemote(p) {
      if (remotes[p.id]) return; var av = createAvatarSafe(p.look, p.name); sc.scene.add(av.root);
      var st = p.state || { x: 0, y: 0, z: 0, r: 0, a: 'idle' }; av.root.position.set(st.x, st.y, st.z);
      remotes[p.id] = { av: av, tx: st.x, ty: st.y, tz: st.z, tr: st.r, anim: st.a, name: p.name };
    }
    function removeRemote(id) { var r = remotes[id]; if (r) { sc.scene.remove(r.av.root); r.av.dispose(); delete remotes[id]; } }
    function wire(netObj) {
      netObj.on('chat', function (m) { addChat(m.name, m.m); });
      netObj.on('lb', function (l) { lb = l; drawLb(); });
      netObj.on('ev', function (e) { });
    }
    function startNet() {
      setBusy(true); var cfg = opts.peerConfig || G.peerConfig();
      if (role === 'host') {
        // Native desktop host mode: no SPA room API dependency. Share the PeerJS ID as the room code.
        var peerId = opts.peerId || ('sl-room-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8));
        roomCode = peerId;
        try { net = new N.Host(window.Peer, peerId, worldData, { max: opts.maxPlayers || worldData.settings.maxPlayers || 8, name: opts.hostName || myName, look: look, peerConfig: cfg }); }
        catch (hostStartError) { showNetError(hostStartError); return; }
          net.on('open', function (openedId) { roomCode = openedId || peerId; setBusy(false); chipRoom.style.display = 'block'; chipRoom.textContent = '🌐 ' + (opts.roomName ? opts.roomName+' · ' : '') + T('room') + ': ' + roomCode + ' · ' + T('copy'); netTime = function () { return net.time(); }; clockStart = 0; toast(T('room') + ' ' + roomCode); });
          net.on('error', function (e) { if (!net.opened) { net.opened = false; } showNetError(e); });
          net.on('join', function (p) { addRemote(p); addChat('·', p.name + ' ' + (lang() === 'en' ? 'joined' : 'зашёл(а)')); });
          net.on('leave', function (id) { var n = remotes[id] && remotes[id].name; removeRemote(id); if (n) addChat('·', n + ' ' + (lang() === 'en' ? 'left' : 'вышел(а)')); });
          wire(net);
          // Room heartbeat is peer-to-peer; no remote room registry is required.
      } else if (role === 'join') {
        var go = function (peerId) {
          net = new N.Client(window.Peer, peerId, { name: myName, look: look }, { peerConfig: cfg, timeoutMs: 22000 });
          net.on('error', function (e) { showNetError(e); });
          net.on('rejected', function (why) { setBusy(false); toast(why === 'full' ? T('full') : T('version')); exit(); });
          net.on('welcome', function (m) {
            setBusy(false); netTime = function () { return net.hostTime(); }; roomCode = opts.code;
            var nd = W.sanitize(m.world); world = W.create(nd); worldData = nd; sc.loadWorld(world); me = W.newPlayer(world, net.id); me.t0 = netTime();
            Object.keys(net.players).forEach(function (id) { addRemote(net.players[id]); });
            chipRoom.style.display = 'block'; chipRoom.textContent = '🌐 ' + T('room') + ': ' + (opts.code || '') + ' · ' + T('online');
          });
          net.on('join', function (p) { addRemote(p); addChat('·', p.name + ' ' + (lang() === 'en' ? 'joined' : 'зашёл(а)')); });
          net.on('leave', function (id) { removeRemote(id); });
          net.on('kicked', function () { toast(T('kicked')); exit(); });
          net.on('closed', function () { toast(T('hostClosed')); exit(); });
          net.on('disconnected', function () { toast(T('lost')); exit(); });
          wire(net);
        };
        if (opts.peerId) go(opts.peerId);
        else apiCall('room_lookup', { params: { code: opts.code } }).then(function (r) { if (!r || !r.ok) { setBusy(false); toast(r && r.error || T('netFail')); exit(); return; } go(r.room.peer_id); });
      }
    }
    function stopNet() { clearInterval(hbTimer); if (net) { try { net.close(); } catch (e) {} }  net = null; Object.keys(remotes).forEach(removeRemote); chipRoom.style.display = 'none'; lbBox.style.display = 'none'; }
    if (role !== 'solo') startNet();
    
    /* Кастомизация из IDE (HTML/CSS/JS поверх движка Studio) */
    function applyCustomLayers() {
      try {
        if (opts.customCss) {
          var st = document.createElement('style');
          st.setAttribute('data-sl-custom', '1');
          st.textContent = String(opts.customCss);
          root.appendChild(st);
        }
        var overlay = null;
        if (opts.customHtml && String(opts.customHtml).trim()) {
          overlay = document.createElement('div');
          overlay.className = 'slg-custom-overlay';
          overlay.setAttribute('data-sl-custom', '1');
          overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:40;';
          overlay.innerHTML = String(opts.customHtml);
          // interactive children get pointer events
          Array.prototype.forEach.call(overlay.querySelectorAll('a,button,input,textarea,select,[data-interactive]'), function (n) {
            n.style.pointerEvents = 'auto';
          });
          root.appendChild(overlay);
        }
        if (opts.customJs && String(opts.customJs).trim()) {
          var api = {
            root: root,
            overlay: overlay,
            world: world,
            worldData: worldData,
            me: me,
            scene: sc,
            avatar: avatar,
            input: input,
            role: role,
            mode: role,
            title: opts.title || '',
            look: look,
            name: myName,
            say: typeof say === 'function' ? say : function () {},
            toast: G.toast || function () {},
            el: el,
            THREE: window.THREE || null,
            setHint: function (t) { try { hint.textContent = t; hint.style.opacity = '1'; } catch (e) {} },
            exit: function () { try { exit(); } catch (e) {} },
            /** Заменить фигуру персонажа. Цвета skin/shirt/pants и hat игрока сохраняются. */
            setCharacter: function (styleDef) {
              try {
                var pos = avatar.root.position.clone();
                var rot = avatar.root.rotation.y;
                sc.scene.remove(avatar.root);
                try { avatar.dispose(); } catch (e) {}
                avatar = createAvatarStyled(look, myName, styleDef || { style: 'default' });
                avatar.root.position.copy(pos);
                avatar.root.rotation.y = rot;
                sc.scene.add(avatar.root);
                api.avatar = avatar;
                return avatar;
              } catch (e) {
                console.error('setCharacter', e);
                try { (G.toast || function () {})('Ошибка персонажа: ' + (e && e.message || e), 'err', 5000); } catch (x) {}
                return null;
              }
            },
            /** Только цвета/шапка — фигура как задал автор (или дефолт). */
            setLook: function (partial) {
              look = N.sanitizeLook(Object.assign({}, look, partial || {}));
              api.look = look;
              return api.setCharacter(api._charStyle || { style: 'default' });
            },
            _charStyle: null
          };
          api.setCharacter = (function (orig) {
            return function (styleDef) {
              api._charStyle = styleDef || { style: 'default' };
              return orig(styleDef);
            };
          })(api.setCharacter);
          try {
            var fn = new Function('game', 'api', String(opts.customJs));
            fn(api, api);
          } catch (err) {
            console.error('SL custom JS error', err);
            try { (G.toast || function () {})('Ошибка JS кастомизации: ' + (err && err.message || err), 'err', 6000); } catch (e) {}
          }
        }
      } catch (err) { console.error('applyCustomLayers', err); }
    }
    applyCustomLayers();

    if (opts.gameId) apiCall('game_play', { method: 'POST', body: { id: opts.gameId } });

    /* игровой цикл */
    var last = performance.now(), acc = 0, sendAcc = 0, camPos = new THREE.Vector3(), camInit = false, raf = 0, shownWin = false;
    function frame(now) {
      if (disposed) return; raf = requestAnimationFrame(frame);
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      var mv = input.worldMove(); var inp = { mx: mv.mx, mz: mv.mz, jump: input.jump() };
      if (!me.dead) { acc += dt; var stepDt = 1 / 120; while (acc >= stepDt) { if (netTime) world.time = netTime(); W.step(world, me, inp, stepDt); if (netTime) world.time = netTime(); acc -= stepDt; } }
      else { W.step(world, me, inp, dt); }
      if (!netTime) world.time = worldTime();
      if (me.event) {
        var ev = me.event; me.event = null;
        if (ev === 'coin') { say('+' + 1, 600); if (net) (role === 'host' ? net.hostEvent : net.sendEvent).call(net, 'coin', me.coinIdx || 0); }
        if (ev === 'check') { say('⚑ ' + T('check'), 1400); }
        if (ev === 'win') { say('🏆 ' + T('win') + ' ' + me.winTime.toFixed(1) + 's', 3500); if (net) (role === 'host' ? net.hostEvent : net.sendEvent).call(net, 'win', 0); setTimeout(function () { if (!disposed) { W.resetRun(world, me, 0); } }, 4200); }
        if (ev === 'died') { if (net) (role === 'host' ? net.hostEvent : net.sendEvent).call(net, 'died', 0); }
      }
      sc.updateDynamic(world, world.time, dt);
      // аватар + камера
      avatar.root.position.set(me.x, me.y, me.z); avatar.root.rotation.y += angDiff(me.ry, avatar.root.rotation.y) * Math.min(1, dt * 14);
      avatar.root.visible = me.dead <= 0; avatar.update(me.anim, dt, Math.hypot(me.vx, me.vz) / (worldData.settings.speed || 16));
      var tx = me.x, ty = me.y + 3.4, tz = me.z;
      var cp = Math.cos(input.pitch), sp = Math.sin(input.pitch);
      var want = new THREE.Vector3(tx + Math.sin(input.yaw) * cp * input.dist, ty + sp * input.dist, tz + Math.cos(input.yaw) * cp * input.dist);
      if (want.y < 0.6) want.y = 0.6;
      if (!camInit) { camPos.copy(want); camInit = true; } else camPos.lerp(want, Math.min(1, dt * 12));
      sc.camera.position.copy(camPos); sc.camera.lookAt(tx, ty, tz); sc.followSun(me.x, me.z);
      // удалённые игроки: интерполяция
      var k = Math.min(1, dt * 12);
      Object.keys(remotes).forEach(function (id) {
        var r = remotes[id], src = net && (role === 'host' ? net.players[id] : net.players[id]); var st = src && src.state;
        if (st) { r.tx = st.x; r.ty = st.y; r.tz = st.z; r.tr = st.r; r.anim = st.a; }
        var p = r.av.root.position; p.x += (r.tx - p.x) * k; p.y += (r.ty - p.y) * k; p.z += (r.tz - p.z) * k; r.av.root.rotation.y += angDiff(r.tr, r.av.root.rotation.y) * k; r.av.update(r.anim, dt, 1);
      });
      // сеть: отправка позиции 15 Гц
      sendAcc += dt; if (net && sendAcc >= 1 / 15) {
        sendAcc = 0; var s = { x: me.x, y: me.y, z: me.z, r: me.ry, a: me.anim, c: me.coins, w: me.wins };
        if (role === 'host') net.setHostState(s); else if (net.connected) net.sendState(s);
      }
      // HUD
      chipCoins.textContent = '● ' + T('coins') + ': ' + me.coins; chipDeaths.textContent = '☠ ' + T('deaths') + ': ' + me.deaths; chipTime.textContent = '⏱ ' + (world.time - (me.t0 || 0)).toFixed(1) + ' s';
      sc.render();
    }
    function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
    raf = requestAnimationFrame(frame);

    function exit() {
      if (disposed) return; disposed = true; cancelAnimationFrame(raf); stopNet(); input.dispose(); avatar.dispose(); sc.dispose(); try { root.querySelectorAll('[data-sl-custom]').forEach(function(n){n.remove();}); } catch(e) {} root.remove(); document.querySelectorAll('.slg-modal').forEach(function (m) { m.remove(); });
      if (opts.onExit) opts.onExit();
    }
    return { exit: exit, world: function () { return world; }, me: function () { return me; }, scene: sc, input: input, _net: function () { return net; } };
  };
})();
