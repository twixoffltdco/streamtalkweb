'use strict';
/* StreamTalk community — chat API + local sync, market→games */
(function () {
  function boot() {
    if (!window.ST || !ST.rq || !ST.sheet) { setTimeout(boot, 60); return; }
    const { S, ls, rq, esc, toast, sheet, needAuth, pushPage, popPage, head } = ST;
    const API = '/api/native_community.php';
    const CM = {
      get code() { return ls.get('cm_server', '') || ''; },
      set code(v) { ls.set('cm_server', v || ''); },
      get server() { return ls.get('cm_server_meta', null); },
      set server(v) { ls.set('cm_server_meta', v); },
    };
    function localMarketKey(code) { return 'cm_market_' + (code || 'none'); }
    function localMarketGet(code) { return ls.get(localMarketKey(code), []) || []; }
    function localMarketAdd(code, item) {
      const a = localMarketGet(code);
      a.unshift(item);
      ls.set(localMarketKey(code), a.slice(0, 150));
    }
    function chatKey(code) { return 'cm_chat_' + (code || 'none'); }
    function localChatGet(code) { return ls.get(chatKey(code), []) || []; }
    function localChatAdd(code, msg) {
      const a = localChatGet(code);
      if (a.some(function (x) { return x && +x.id === +msg.id; })) return;
      a.push(msg);
      ls.set(chatKey(code), a.slice(-300));
      try { localStorage.setItem('cm_chat_bus', JSON.stringify({ code: code, id: msg.id, t: Date.now() })); } catch (_) {}
    }
    function parseJoinCode(raw) {
      if (!raw) return '';
      const s = String(raw).trim();
      let m = s.match(/streamtalk:\/\/join\/([A-Za-z0-9]+)/i);
      if (m) return m[1].toUpperCase();
      m = s.match(/\/join\/([A-Za-z0-9]+)/i);
      if (m) return m[1].toUpperCase();
      m = s.match(/[?&](?:code|server|join)=([A-Za-z0-9]+)/i);
      if (m) return m[1].toUpperCase();
      if (/^[A-Za-z0-9]{6,12}$/.test(s)) return s.toUpperCase();
      return '';
    }
    async function api(action, body, query) {
      const o = { quiet: true, timeout: 20000 };
      if (body) { o.method = 'POST'; o.body = Object.assign({ action: action }, body); }
      else { o.query = Object.assign({ action: action }, query || {}); }
      let r = await rq(API, o);
      // retry once without quiet for debugging status
      if (!r.ok && r.status === 404) {
        r = Object.assign({}, r, { error: (r.error || '404') + ' — залейте api/native_community.php на зеркало' });
      }
      return r;
    }
    async function joinCode(code, silent) {
      code = parseJoinCode(code);
      if (!code) { if (!silent) toast('Неверный код'); return false; }
      if (needAuth()) return false;
      const info = await api('server_info', null, { code: code });
      if (info.ok) {
        const r = await api('server_join', { code: code });
        if (!r.ok) { if (!silent) toast(r.error || 'Не удалось вступить'); return false; }
        CM.code = code;
        CM.server = (r.data && r.data.server) || (info.data && info.data.server);
      } else {
        CM.code = code;
        CM.server = { code: code, name: 'Сервер ' + code, local: true };
        if (!silent) toast('Локальный сервер (API community не ответил)');
      }
      if (!silent && CM.server && !CM.server.local) toast('Вы в сервере «' + (CM.server.name || code) + '»');
      return true;
    }
    function leave() {
      const code = CM.code;
      if (code) api('server_leave', { code: code });
      CM.code = ''; CM.server = null; toast('Вы вышли из сервера');
    }
    function askFields(title, fields, onOk) {
      sheet(title, '', function (el, close) {
        const body = el.querySelector('.body');
        body.innerHTML = '<div class="cm-form">' +
          fields.map(function (f) {
            return '<label>' + esc(f.label) + '</label><input class="field" id="' + f.id + '" placeholder="' + esc(f.ph || '') + '" value="' + esc(f.value || '') + '">';
          }).join('') +
          '<p class="cm-err" id="cm-err"></p>' +
          '<div class="cm-actions"><button class="btn big" id="cm-ok">Готово</button><button class="btn gh" id="cm-cancel">Отмена</button></div></div>';
        body.querySelector('#cm-cancel').onclick = close;
        body.querySelector('#cm-ok').onclick = async function () {
          const vals = {};
          fields.forEach(function (f) { vals[f.id] = (body.querySelector('#' + f.id).value || '').trim(); });
          const err = body.querySelector('#cm-err');
          err.textContent = '';
          const res = await onOk(vals, err);
          if (res !== false) close();
        };
      });
    }
    function meName() {
      try { return (S.user && (S.user.username || S.user.name)) || 'Вы'; } catch (_) { return 'Вы'; }
    }
    function serverHub() {
      pushPage(function (root) {
        const cur = CM.server;
        const mirror = (S.base || '').replace(/^https?:\/\//, '');
        root.innerHTML = head('Сообщество', true) +
          '<div class="cm-wrap">' +
          '<div class="cm-hero"><div class="cm-hero-t">Сервер · чат · маркет игр</div>' +
          '<div class="cm-hero-s">Зеркало: ' + esc(mirror || '—') + '</div></div>' +
          (cur
            ? '<div class="cm-card glass">' +
              '<div class="cm-badge">' + (cur.local ? 'Локально' : 'Онлайн') + '</div>' +
              '<div class="cm-title">' + esc(cur.name || CM.code) + '</div>' +
              '<div class="cm-code">Код <b>' + esc(CM.code) + '</b></div>' +
              '<div class="cm-grid">' +
              '<button class="cm-tile" id="cm-mkt"><span>🛒</span><b>Маркет игр</b><small>От А до Я</small></button>' +
              '<button class="cm-tile" id="cm-chat"><span>💬</span><b>Чат</b><small>Сервер</small></button>' +
              '<button class="cm-tile" id="cm-games"><span>🎮</span><b>Игры</b><small>Хаб</small></button>' +
              '<button class="cm-tile" id="cm-inv"><span>🔗</span><b>Пригласить</b><small>Ссылка / QR</small></button>' +
              '<button class="cm-tile dim" id="cm-out"><span>🚪</span><b>Выйти</b><small>Покинуть</small></button>' +
              '</div></div>'
            : '<div class="cm-card glass">' +
              '<div class="cm-title">Вступить или создать</div>' +
              '<p class="cm-desc">Чат и маркетплейс игр — после вступления. Для общего чата на всех нужен <code>native_community.php</code> на зеркале.</p>' +
              '<input class="field cm-input" id="cm-code" placeholder="Код сервера">' +
              '<div class="cm-actions">' +
              '<button class="btn big" id="cm-join">Вступить</button>' +
              '<button class="btn gh" id="cm-create">Создать сервер</button>' +
              '<button class="btn gh" id="cm-qr">Ссылка / код</button>' +
              '</div></div>') +
          '</div>';
        const back = root.querySelector('[data-back]'); if (back) back.onclick = popPage;
        if (cur) {
          root.querySelector('#cm-chat').onclick = function () { serverChat(CM.code); };
          root.querySelector('#cm-mkt').onclick = function () { marketView(CM.code); };
          root.querySelector('#cm-games').onclick = function () { if (ST.ext && ST.ext.games) ST.ext.games(); else toast('Откройте Игры из LIVE'); };
          root.querySelector('#cm-inv').onclick = function () { inviteSheet(CM.code, cur); };
          root.querySelector('#cm-out').onclick = function () { leave(); popPage(); };
        } else {
          root.querySelector('#cm-join').onclick = async function () {
            if (await joinCode(root.querySelector('#cm-code').value)) { popPage(); serverHub(); }
          };
          root.querySelector('#cm-create').onclick = function () {
            if (needAuth()) return;
            askFields('Создать сервер', [{ id: 'name', label: 'Название', ph: 'Мой сервер', value: 'Мой сервер' }], async function (vals, err) {
              if (!vals.name) { err.textContent = 'Введите название'; return false; }
              const r = await api('server_create', { name: vals.name });
              if (r.ok && r.data && r.data.code) {
                CM.code = r.data.code; CM.server = r.data.server;
              } else {
                const code = Math.random().toString(36).slice(2, 10).toUpperCase();
                CM.code = code;
                CM.server = { code: code, name: vals.name, local: true };
                toast('Сервер локально: ' + code + (r.error ? ' (' + r.error + ')' : ''));
              }
              popPage(); serverHub(); inviteSheet(CM.code, CM.server);
            });
          };
          root.querySelector('#cm-qr').onclick = function () {
            askFields('Код или ссылка', [{ id: 'raw', label: 'Код / streamtalk://join/…', ph: 'AB12CD34' }], async function (vals, err) {
              if (!vals.raw) { err.textContent = 'Пусто'; return false; }
              if (!(await joinCode(vals.raw))) { err.textContent = 'Не удалось'; return false; }
              popPage(); serverHub();
            });
          };
        }
      });
    }
    function inviteSheet(code, srv) {
      const deep = 'streamtalk://join/' + code;
      const web = (S.base || '').replace(/\/$/, '') + '/join/' + code;
      sheet('Приглашение', '', function (el) {
        const body = el.querySelector('.body');
        body.innerHTML = '<div class="cm-inv">' +
          '<div class="cm-title">' + esc((srv && srv.name) || code) + '</div>' +
          '<label>Ссылка</label><input class="field" readonly value="' + esc(web) + '">' +
          '<label>Код</label><input class="field" readonly value="' + esc(code) + '">' +
          '<img class="cm-qrimg" width="180" height="180" alt="QR" src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent(deep) + '">' +
          '<button class="btn big" id="cm-copy">Копировать ссылку</button></div>';
        body.querySelector('#cm-copy').onclick = async function () {
          try { await navigator.clipboard.writeText(web); toast('Скопировано'); } catch (_) { toast(web); }
        };
      });
    }
    function serverChat(code) {
      if (!code) return toast('Нет сервера');
      pushPage(function (root) {
        root.innerHTML = head('Чат сервера', true) +
          '<div class="cm-chat" id="cm-msgs"></div>' +
          '<div class="cm-compose"><input id="cm-mi" class="field" placeholder="Сообщение или стикер…" maxlength="500"><button class="btn gh" id="cm-stk">☺</button><button class="btn" id="cm-send">➤</button></div>' +
          '<p class="cm-hint" id="cm-hint" style="text-align:center;color:#888;font-size:12px;padding:4px">Синхронизация…</p>';
        const back = root.querySelector('[data-back]'); if (back) back.onclick = popPage;
        const box = root.querySelector('#cm-msgs');
        const hint = root.querySelector('#cm-hint');
        let last = 0;
        const seen = {};
        const add = function (m) {
          if (!m) return;
          const id = +m.id || 0;
          if (id && seen[id]) return;
          if (id) { seen[id] = 1; last = Math.max(last, id); }
          const d = document.createElement('div'); d.className = 'cm-line';
          const text = m.message || m.text || '';
          d.innerHTML = '<b>' + esc(m.username || m.name || '?') + '</b><span>' + (ST.fmtMsg ? ST.fmtMsg(text) : esc(text)) + '</span>';
          box.appendChild(d); box.scrollTop = 9e9;
        };
        // seed local
        localChatGet(code).forEach(add);
        const pull = async function () {
          const r = await api('server_chat_list', null, { code: code, after: last });
          if (r.ok) {
            if (hint) hint.textContent = 'Онлайн · сервер ' + code;
            (r.data.messages || r.data.list || []).forEach(function (m) {
              localChatAdd(code, m);
              add(m);
            });
          } else {
            if (hint) hint.textContent = 'Локальный чат · ' + (r.error || 'нет API') + ' · сообщения на этом устройстве';
          }
        };
        pull();
        const t = setInterval(pull, 2200);
        const onBus = function (e) {
          if (e.key === 'cm_chat_bus') {
            try {
              const j = JSON.parse(e.newValue || '{}');
              if (j.code === code) localChatGet(code).forEach(add);
            } catch (_) {}
          }
        };
        window.addEventListener('storage', onBus);
        async function sendText(v) {
          v = String(v || '').trim();
          if (!v) return;
          if (needAuth()) return;
          const localMsg = {
            id: Date.now(),
            username: meName(),
            message: v,
            created_at: new Date().toISOString()
          };
          localChatAdd(code, localMsg);
          add(localMsg);
          const r = await api('server_chat_send', { code: code, message: v, text: v, body: v });
          if (r.ok) {
            if (hint) hint.textContent = 'Отправлено всем';
            if (r.data && r.data.message) {
              localChatAdd(code, r.data.message);
              add(r.data.message);
            } else pull();
          } else {
            if (hint) hint.textContent = 'Сохранено локально · ' + (r.error || 'API недоступен');
            toast('Чат: локально. Залейте native_community.php для общего чата');
          }
        }
        root.querySelector('#cm-send').onclick = function () {
          const i = root.querySelector('#cm-mi');
          const v = i.value; i.value = '';
          sendText(v);
        };
        root.querySelector('#cm-mi').onkeydown = function (e) {
          if (e.key === 'Enter') { e.preventDefault(); root.querySelector('#cm-send').click(); }
        };
        root.querySelector('#cm-stk').onclick = function () {
          if (!ST.stickerPanelHTML) return toast('Стикеры не загружены');
          sheet('Стикер в чат сервера', '', function (el, close) {
            const body = el.querySelector('.body');
            body.innerHTML = '<div class="chat-stk-panel show">' + ST.stickerPanelHTML('srv') + '</div>';
            ST.bindStickerPanel(body, function (s) {
              close();
              sendText('[[sticker:' + s + ']]');
            });
          });
        };
        return function () { clearInterval(t); window.removeEventListener('storage', onBus); };
      });
    }
    function marketView(code) {
      if (!code) return toast('Сначала вступите в сервер');
      pushPage(async function (root) {
        root.innerHTML = head('Маркетплейс игр', true) +
          '<div class="cm-mkt-head"><b>Игры сервера ' + esc(code) + '</b>' +
          '<div style="display:flex;gap:8px"><button class="btn gh" id="cm-az">А–Я</button><button class="btn" id="cm-pub">+ Игра</button></div></div>' +
          '<div class="cm-mkt" id="cm-list"><div class="spin"></div></div>';
        const back = root.querySelector('[data-back]'); if (back) back.onclick = popPage;
        const box = root.querySelector('#cm-list');
        let items = [];
        const r = await api('market_list', null, { code: code });
        if (r.ok && r.data && Array.isArray(r.data.items)) items = r.data.items.slice();
        const loc = localMarketGet(code);
        const ids = {};
        items.forEach(function (it) { ids[it.id] = 1; });
        loc.forEach(function (it) { if (it && !ids[it.id]) items.push(it); });
        let sortAZ = false;
        function render() {
          let list = items.slice();
          if (sortAZ) list.sort(function (a, b) { return String(a.title || '').localeCompare(String(b.title || ''), 'ru'); });
          if (!list.length) {
            box.innerHTML = '<div class="cm-empty"><div class="cm-empty-ico">🎮</div><b>Пока пусто</b><p>Опубликуйте игру — она появится в «Игры» и здесь</p></div>';
            return;
          }
          box.innerHTML = list.map(function (it) {
            return '<div class="cm-item" data-gid="' + esc(it.game_id || it.id || '') + '">' +
              '<div class="cm-item-top"><b>' + esc(it.title) + '</b><span>' + esc(it.author || '') + '</span></div>' +
              (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') +
              (it.game_id ? '<small>ID игры: ' + esc(it.game_id) + '</small>' : '') +
              '</div>';
          }).join('');
        }
        render();
        root.querySelector('#cm-az').onclick = function () { sortAZ = !sortAZ; render(); toast(sortAZ ? 'А–Я' : 'Новые сверху'); };
        root.querySelector('#cm-pub').onclick = function () {
          if (needAuth()) return;
          askFields('Опубликовать игру', [
            { id: 'title', label: 'Название', ph: 'Игра' },
            { id: 'desc', label: 'Описание', ph: '' },
            { id: 'game_id', label: 'ID / ключ игры (из хаба)', ph: 'studio-…' }
          ], async function (vals, err) {
            if (!vals.title) { err.textContent = 'Нужно название'; return false; }
            const payload = {
              id: 'local_' + Date.now(),
              title: vals.title,
              desc: vals.desc,
              game_id: vals.game_id,
              author: meName(),
              created_at: new Date().toISOString()
            };
            const pr = await api('market_publish', {
              code: code, title: vals.title, desc: vals.desc, game_id: vals.game_id,
              payload: JSON.stringify({ kind: 'game', game_id: vals.game_id })
            });
            if (pr.ok && pr.data && pr.data.item) {
              localMarketAdd(code, pr.data.item);
              toast('В маркете сервера');
            } else {
              localMarketAdd(code, payload);
              toast('Сохранено локально (залейте community API для общего маркета)');
            }
            popPage(); marketView(code);
          });
        };
      });
    }
    function bootJoin() {
      try {
        const q = new URLSearchParams(location.search || '');
        const code = parseJoinCode(q.get('join') || q.get('server') || '');
        if (code) setTimeout(function () { joinCode(code, true); }, 600);
      } catch (_) {}
      window.addEventListener('streamtalk-join', function (e) { if (e.detail) joinCode(e.detail); });
    }
    ST.ext = ST.ext || {};
    ST.ext.community = {
      joinCode: joinCode, leave: leave, serverHub: serverHub, marketView: marketView,
      parseJoinCode: parseJoinCode, CM: CM, localMarketGet: localMarketGet
    };
    ST.ext.serverHub = serverHub;
    bootJoin();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
