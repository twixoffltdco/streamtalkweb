/* StreamLive Blocks — Studio (конструктор), хаб игр с маркетплейсом сервера, редактор аватара, помощь по PeerJS/VPN. */
(function () {
  'use strict';
  var W = window.SLWorld, N = window.SLNet, G = window.SLGame, el = G.el, T = G.T, toast = G.toast, api = G.api;

  /* ───────── i18n (студия/хаб) ───────── */
  var S = {
    ru: { hub: 'Игры', market: 'Маркетплейс', mine: 'Мои проекты', rooms: 'Комнаты', newGame: '+ Новая игра', newModel: '+ Новая модель', all: 'Все', games: 'Игры', models: 'Модели', sortNew: 'Новое', sortPop: 'Популярное', sortTop: 'Лучшее', search: 'Поиск…', play: 'Играть', host: 'Создать комнату', copy: 'Взять копию', copied: 'Копия добавлена в «Мои проекты»', edit: 'Редактор', del: 'Удалить', delAsk: 'Удалить проект безвозвратно?', publish: 'В маркетплейс', unpublish: 'Убрать из маркетплейса', listed: 'Опубликовано', feature: 'В топ', noServer: 'Вступи в сервер, чтобы видеть его маркетплейс. Свои игры можно делать и играть без сервера.', emptyMarket: 'В маркетплейсе сервера пока пусто. Владелец или админ может опубликовать сюда игры и модели.', emptyMine: 'Проектов пока нет — создай первую игру!', noRooms: 'Живых комнат нет. Создай свою в «Мои проекты» или «Маркетплейс».', joinCode: 'Код комнаты', join: 'Войти', plays: 'игр', live: 'live', by: 'от', parts: 'деталей', help: 'Сеть / VPN', netSettings: 'Сервер PeerJS', avatar: 'Аватар', saved: 'Сохранено', saveFail: 'Не сохранилось', loading: 'Загрузка…', err: 'Ошибка',
      studio: 'Студия', save: 'Сохранить', test: '▶ Тест', export: 'Экспорт', import: 'Импорт', saveModel: 'В модель', settings: 'Мир', exitStudio: 'Выйти', parts: 'Детали', toolbox: 'Модели', props: 'Свойства', name: 'Название', pos: 'Позиция', size: 'Размер', color: 'Цвет', mat: 'Материал', rotate: 'Повернуть 90°', dup: 'Дубль', multi: 'Мульти', snap: 'Шаг', undo: 'Отмена', redo: 'Повтор', nothing: 'Выбери деталь кликом по ней или добавь из списка слева', text: 'Текст', target: 'Конечная точка', dur: 'Период, с', boost: 'Множитель', value: 'Ценность', sky: 'Небо', gravity: 'Гравитация', jump: 'Прыжок', speed: 'Скорость', maxP: 'Игроков в комнате', base: 'Основа (пол)', apply: 'Применить', unsaved: 'не сохранено', needSave: 'Сначала сохрани проект', askExit: 'Выйти? Несохранённое пропадёт (черновик останется на устройстве).', titleDef: 'Моя игра', modelSaved: 'Модель сохранена в «Мои проекты»', inserted: 'Модель добавлена', imported: 'Импортировано', badFile: 'Неверный файл', managerOnly: 'Выставить в маркетплейс может владелец/админ сервера', limitParts: 'Достигнут лимит деталей (2000)',
      pickSkin: 'Кожа', pickShirt: 'Футболка', pickPants: 'Штаны', hat: 'Головной убор', none: 'Без', cap: 'Кепка', crown: 'Корона', horns: 'Рога', nick: 'Ник', close: 'Закрыть', reset: 'Сбросить', test2: 'Проверить', ok: 'Работает', fail: 'Недоступно',
      types: { block: 'Блок', wedge: 'Клин', cyl: 'Цилиндр', sphere: 'Шар', spawn: 'Спавн', kill: 'Лава', check: 'Чекпоинт', speed: 'Ускорение', jump: 'Батут', coin: 'Монета', goal: 'Финиш', mover: 'Платформа', sign: 'Табличка', ladder: 'Лестница' },
      mats: { plastic: 'Пластик', wood: 'Дерево', metal: 'Металл', neon: 'Неон', ice: 'Лёд', grass: 'Трава', brick: 'Кирпич', glass: 'Стекло' }, skies: { day: 'День', sunset: 'Закат', night: 'Ночь', space: 'Космос' } },
    en: { hub: 'Games', market: 'Marketplace', mine: 'My projects', rooms: 'Rooms', newGame: '+ New game', newModel: '+ New model', all: 'All', games: 'Games', models: 'Models', sortNew: 'New', sortPop: 'Popular', sortTop: 'Top', search: 'Search…', play: 'Play', host: 'Host room', copy: 'Take a copy', copied: 'Copy added to My projects', edit: 'Edit', del: 'Delete', delAsk: 'Delete this project permanently?', publish: 'List in marketplace', unpublish: 'Remove from marketplace', listed: 'Listed', feature: 'Feature', noServer: 'Join a server to see its marketplace. You can still build and play your own games.', emptyMarket: 'The server marketplace is empty. The owner or an admin can publish games and models here.', emptyMine: 'No projects yet — create your first game!', noRooms: 'No live rooms. Host one from My projects or the Marketplace.', joinCode: 'Room code', join: 'Join', plays: 'plays', live: 'live', by: 'by', parts: 'parts', help: 'Network / VPN', netSettings: 'PeerJS server', avatar: 'Avatar', saved: 'Saved', saveFail: 'Save failed', loading: 'Loading…', err: 'Error',
      studio: 'Studio', save: 'Save', test: '▶ Test', export: 'Export', import: 'Import', saveModel: 'To model', settings: 'World', exitStudio: 'Exit', parts: 'Parts', toolbox: 'Models', props: 'Properties', name: 'Name', pos: 'Position', size: 'Size', color: 'Color', mat: 'Material', rotate: 'Rotate 90°', dup: 'Duplicate', multi: 'Multi', snap: 'Snap', undo: 'Undo', redo: 'Redo', nothing: 'Click a part to select it, or add one from the left', text: 'Text', target: 'Target point', dur: 'Period, s', boost: 'Multiplier', value: 'Value', sky: 'Sky', gravity: 'Gravity', jump: 'Jump', speed: 'Speed', maxP: 'Players per room', base: 'Baseplate', apply: 'Apply', unsaved: 'unsaved', needSave: 'Save the project first', askExit: 'Exit? Unsaved changes are lost (a draft stays on this device).', titleDef: 'My game', modelSaved: 'Model saved to My projects', inserted: 'Model inserted', imported: 'Imported', badFile: 'Invalid file', managerOnly: 'Only the server owner/admin can list items in the marketplace', limitParts: 'Part limit reached (2000)',
      pickSkin: 'Skin', pickShirt: 'Shirt', pickPants: 'Pants', hat: 'Hat', none: 'None', cap: 'Cap', crown: 'Crown', horns: 'Horns', nick: 'Nickname', close: 'Close', reset: 'Reset', test2: 'Test', ok: 'Works', fail: 'Unreachable',
      types: { block: 'Block', wedge: 'Wedge', cyl: 'Cylinder', sphere: 'Sphere', spawn: 'Spawn', kill: 'Lava', check: 'Checkpoint', speed: 'Speed pad', jump: 'Jump pad', coin: 'Coin', goal: 'Goal', mover: 'Moving platform', sign: 'Sign', ladder: 'Ladder' },
      mats: { plastic: 'Plastic', wood: 'Wood', metal: 'Metal', neon: 'Neon', ice: 'Ice', grass: 'Grass', brick: 'Brick', glass: 'Glass' }, skies: { day: 'Day', sunset: 'Sunset', night: 'Night', space: 'Space' } }
  };
  S.uk = Object.assign({}, S.en, { hub: 'Ігри', market: 'Маркетплейс', mine: 'Мої проєкти', rooms: 'Кімнати', newGame: '+ Нова гра', newModel: '+ Нова модель', play: 'Грати', host: 'Створити кімнату', copy: 'Взяти копію', edit: 'Редактор', del: 'Видалити', publish: 'У маркетплейс', unpublish: 'Прибрати з маркетплейсу', help: 'Мережа / VPN', netSettings: 'Сервер PeerJS', avatar: 'Аватар', studio: 'Студія', save: 'Зберегти', test: '▶ Тест', settings: 'Світ', exitStudio: 'Вийти', parts: 'Деталі', props: 'Властивості', joinCode: 'Код кімнати', join: 'Увійти', loading: 'Завантаження…',
    types: { block: 'Блок', wedge: 'Клин', cyl: 'Циліндр', sphere: 'Куля', spawn: 'Спавн', kill: 'Лава', check: 'Чекпоінт', speed: 'Прискорення', jump: 'Батут', coin: 'Монета', goal: 'Фініш', mover: 'Платформа', sign: 'Табличка', ladder: 'Драбина' }, mats: { plastic: 'Пластик', wood: 'Дерево', metal: 'Метал', neon: 'Неон', ice: 'Лід', grass: 'Трава', brick: 'Цегла', glass: 'Скло' }, skies: { day: 'День', sunset: 'Захід', night: 'Ніч', space: 'Космос' } });
  function lg() { try { var l = typeof spaLang === 'function' ? String(spaLang()) : 'ru'; return S[l] ? l : 'en'; } catch (e) { return 'ru'; } }
  function t(k) { var d = S[lg()] || S.en; return d[k] != null ? d[k] : (S.en[k] != null ? S.en[k] : k); }
  function tt(group, k) { var d = (S[lg()] || S.en)[group] || S.en[group]; return d && d[k] != null ? d[k] : k; }

  /* ───────── стили ───────── */
  function injectStyle() {
    if (document.getElementById('sls-style')) return;
    var s = document.createElement('style'); s.id = 'sls-style';
    s.textContent = [
      '.sls-root{position:fixed;inset:0;z-index:2147483000;background:#0d0a18;color:#fff;font-size:13px;user-select:none;-webkit-user-select:none}.sls-view{position:absolute;inset:0;touch-action:none}',
      '.sls-top{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;gap:6px;align-items:center;padding:6px 8px;background:rgba(15,11,28,.92);border-bottom:1px solid rgba(255,255,255,.1);flex-wrap:wrap}',
      '.sls-top input.ttl{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#fff;border-radius:9px;padding:6px 9px;font:inherit;min-width:120px;flex:1;max-width:260px}',
      '.sls-left{position:absolute;left:0;top:46px;bottom:70px;width:152px;z-index:5;background:rgba(15,11,28,.88);border-right:1px solid rgba(255,255,255,.1);overflow-y:auto;padding:6px}',
      '.sls-right{position:absolute;right:0;top:46px;bottom:70px;width:210px;z-index:5;background:rgba(15,11,28,.9);border-left:1px solid rgba(255,255,255,.1);overflow-y:auto;padding:8px}',
      '.sls-bottom{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;gap:6px;align-items:center;padding:7px 8px;background:rgba(15,11,28,.94);border-top:1px solid rgba(255,255,255,.1);flex-wrap:wrap;justify-content:center}',
      '.sls-b{background:rgba(255,255,255,.09);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:9px;padding:6px 10px;font:inherit;cursor:pointer;white-space:nowrap}.sls-b:hover{background:rgba(142,92,255,.5)}.sls-b.on{background:#8e5cff}.sls-b.pri{background:linear-gradient(135deg,#8e5cff,#d24ccf);border-color:transparent}.sls-b.dng{background:rgba(224,49,49,.55)}',
      '.sls-pal{display:grid;grid-template-columns:1fr 1fr;gap:5px}.sls-pal button{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:9px;color:#fff;font:inherit;font-size:12px;padding:7px 3px;cursor:pointer;line-height:1.2}.sls-pal button:hover{background:rgba(142,92,255,.45)}.sls-pal i{display:block;font-style:normal;font-size:18px}',
      '.sls-tabs{display:flex;gap:4px;margin-bottom:6px;overflow-x:auto;white-space:nowrap}.sls-tabs button{flex:0 0 auto;min-width:42px;background:rgba(255,255,255,.07);color:#fff;border:0;border-radius:8px;padding:5px;font:inherit;font-size:12px;cursor:pointer}.sls-tabs button.on{background:#8e5cff}',
      '.sls-f{display:flex;flex-direction:column;gap:3px;margin-bottom:8px}.sls-f label{opacity:.7;font-size:11px}.sls-f .row{display:flex;gap:4px}.sls-f input,.sls-f select{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#fff;border-radius:7px;padding:5px;font:inherit;min-width:0;width:100%;box-sizing:border-box}.sls-f input[type=color]{padding:0;height:30px}',
      '.sls-hint{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);z-index:4;background:rgba(0,0,0,.5);padding:4px 12px;border-radius:12px;font-size:11px;opacity:.8;pointer-events:none;white-space:nowrap}',
      '@media (max-width:760px){.sls-left{width:112px}.sls-right{width:160px}.sls-hint{display:none}}',
      /* хаб */
      '.slh{display:flex;flex-direction:column;gap:10px}.slh-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.slh-tabs{display:flex;gap:6px;flex-wrap:wrap}.slh-tabs button,.slh-pill{border:1px solid rgba(190,160,255,.25);background:rgba(255,255,255,.06);color:inherit;border-radius:14px;padding:8px 13px;font:inherit;font-size:13px;cursor:pointer}.slh-tabs button.on{background:linear-gradient(135deg,#8e5cff,#d24ccf);border-color:transparent;color:#fff}',
      '.slh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.slh-card{border-radius:18px;border:1px solid rgba(190,160,255,.18);background:rgba(255,255,255,.05);padding:12px;display:flex;flex-direction:column;gap:6px}.slh-card h4{margin:0;font-size:15px;display:flex;gap:6px;align-items:center}.slh-card .meta{opacity:.65;font-size:12px}.slh-card .desc{font-size:12px;opacity:.8;max-height:3.6em;overflow:hidden}.slh-thumb{height:78px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:34px}',
      '.slh-act{display:flex;gap:5px;flex-wrap:wrap;margin-top:auto}.slh-act button{border:1px solid rgba(190,160,255,.25);background:rgba(255,255,255,.07);color:inherit;border-radius:10px;padding:5px 9px;font:inherit;font-size:12px;cursor:pointer}.slh-act button.pri{background:linear-gradient(135deg,#8e5cff,#d24ccf);border-color:transparent;color:#fff}.slh-badge{font-size:11px;padding:1px 7px;border-radius:9px;background:#e8590c;color:#fff}.slh-empty{padding:30px 14px;text-align:center;opacity:.75}'
    ].join('\n');
    document.head.appendChild(s);
  }

  var PAL = [['block', '▬'], ['wedge', '◢'], ['cyl', '⬭'], ['sphere', '●'], ['spawn', '⌂'], ['kill', '☠'], ['check', '⚑'], ['speed', '»'], ['jump', '⤒'], ['coin', '◎'], ['goal', '★'], ['mover', '⇄'], ['sign', '✎'], ['ladder', '☰']];
  var SKYS = ['day', 'sunset', 'night', 'space'];

  /* ═════════════════ STUDIO ═════════════════ */
  G.openStudio = function (st) {
    injectStyle(); G.injectStyle();
    st = st || {}; st.data = W.sanitize(st.data || W.defaultWorld()); if (!st.data.parts.length && !st.kind) st.data = W.sanitize(W.defaultWorld());
    st.title = st.title || t('titleDef'); st.kind = st.kind || 'game'; st.desc = st.desc || ''; st.dirty = false;
    var cam = st.cam || { tx: 0, ty: 2, tz: 0, yaw: 0.6, pitch: 0.7, dist: 55 }; st.cam = cam;
    var snapStep = st.snap || 1, selected = [], multi = false, hist = st.hist || new W.History(60), ui = {}, world, sc, root, raf = 0, disposed = false;
    st.hist = hist;
    var keys = {}, dragSel = null, orbit = null, pan = null, pointers = {}, pinch = null;
    var toolboxTab = 'parts', toolboxModels = null;

    var STUDIO_PACKS = [
      {name:'🏠 Modern House', parts:[['block',[0,2,0],[18,4,16],'#e8dfd0','brick'],['block',[0,6,0],[16,4,14],'#d6dbe4','plastic'],['wedge',[0,9,0],[18,5,16],'#454c5a','brick'],['block',[0,0,0],[20,1,18],'#777b82','metal'],['block',[-5,3,8],[3,5,1],'#5c3925','wood'],['block',[5,3,8],[3,5,1],'#5c3925','wood']]},
      {name:'🏢 City Block', parts:[['block',[0,5,0],[14,10,14],'#9da8ba','brick'],['block',[0,15,0],[12,10,12],'#c5d0dc','brick'],['block',[0,25,0],[10,10,10],'#d6dbe4','brick'],['block',[0,0,0],[18,1,18],'#62666c','metal'],['block',[0,31,0],[12,1,12],'#555b66','metal']]},
      {name:'🛣 Road Segment', parts:[['block',[0,0,0],[36,1,18],'#35383d','metal'],['block',[0,0.6,-8],[36,0.2,1],'#f1d45b','neon'],['block',[0,0.6,8],[36,0.2,1],'#f1d45b','neon']]},
      {name:'🌳 Park Tree', parts:[['cyl',[0,4,0],[2,8,2],'#80552f','wood'],['sphere',[0,11,0],[9,9,9],'#31845a','grass'],['sphere',[4,10,1],[6,6,6],'#3b9864','grass'],['sphere',[-4,10,-1],[6,6,6],'#2d7550','grass']]},
      {name:'🛋 Living Room', parts:[['block',[0,1,0],[8,2,4],'#4776b8','plastic'],['block',[-2,3,-1],[2,3,4],'#4776b8','plastic'],['block',[0,1,5],[6,2,2],'#6e4b36','wood'],['block',[0,3,5],[6,1,2],'#6e4b36','wood'],['block',[-3,2,5],[1,2,2],'#6e4b36','wood'],['block',[3,2,5],[1,2,2],'#6e4b36','wood']]},
      {name:'💡 Street Lamp', parts:[['cyl',[0,6,0],[0.6,12,0.6],'#50545b','metal'],['block',[2,11,0],[4,0.5,0.5],'#50545b','metal'],['sphere',[4,11,0],[1.5,1.5,1.5],'#fff1a8','neon']]},
      {name:'🏡 Cottage', parts:[['block',[0,2,0],[14,4,12],'#c5a887','wood'],['wedge',[0,6,0],[16,6,14],'#9a4f42','brick'],['block',[0,0,0],[16,1,14],'#6b706c','grass'],['block',[0,3,6],[3,4,0.6],'#62432c','wood']]},
      {name:'🪑 Bench', parts:[['block',[0,2,0],[8,0.7,2],'#9a6840','wood'],['block',[-3,0.8,0],[0.7,2,2],'#9a6840','wood'],['block',[3,0.8,0],[0.7,2,2],'#9a6840','wood']]},
      {name:'🏬 Shop Front', parts:[['block',[0,3,0],[14,6,10],'#d5c9ad','brick'],['block',[0,0,0],[16,1,12],'#555b64','metal'],['block',[0,3,5],[8,4,0.5],'#76c8e8','glass'],['block',[-5,3,5],[2,4,0.5],'#5a3925','wood'],['block',[5,3,5],[2,4,0.5],'#5a3925','wood'],['block',[0,7,0],[16,1,12],'#42454c','metal']]},
      {name:'🏙 Office Tower', parts:[['block',[0,8,0],[12,16,12],'#91a5ba','glass'],['block',[0,20,0],[10,8,10],'#b9c6d4','glass'],['block',[0,0,0],[16,1,16],'#555b64','metal'],['block',[0,25,0],[12,1,12],'#555b64','metal'],['block',[-7,8,0],[1,16,14],'#b6c4d1','glass'],['block',[7,8,0],[1,16,14],'#b6c4d1','glass']]},
      {name:'🚏 Bus Stop', parts:[['block',[0,2,0],[8,0.6,2],'#454a52','metal'],['block',[-3,2,0],[0.5,4,0.5],'#454a52','metal'],['block',[3,2,0],[0.5,4,0.5],'#454a52','metal'],['block',[0,4,0],[8,0.5,2],'#6ab5d5','glass'],['block',[0,5,0],[8,0.5,2],'#454a52','metal']]},
      {name:'🚧 Road Crossing', parts:[['block',[0,0,0],[36,1,18],'#35383d','metal'],['block',[0,0.6,-8],[36,0.2,1],'#f1d45b','neon'],['block',[0,0.6,8],[36,0.2,1],'#f1d45b','neon'],['block',[0,0.7,0],[12,0.2,5],'#f4f4f4','plastic'],['block',[0,0.7,0],[8,0.2,5],'#f4f4f4','plastic']]},
      {name:'🅿 Parking Lot', parts:[['block',[0,0,0],[40,1,30],'#35383d','metal'],['block',[-14,0.6,-10],[0.3,0.2,8],'#f1f1f1','plastic'],['block',[-7,0.6,-10],[0.3,0.2,8],'#f1f1f1','plastic'],['block',[0,0.6,-10],[0.3,0.2,8],'#f1f1f1','plastic'],['block',[7,0.6,-10],[0.3,0.2,8],'#f1f1f1','plastic'],['block',[14,0.6,-10],[0.3,0.2,8],'#f1f1f1','plastic']]},
      {name:'🛏 Bedroom Set', parts:[['block',[0,1,0],[8,1.5,12],'#8a654a','wood'],['block',[0,2.3,-2],[8,1,8],'#e6d8c9','plastic'],['block',[-3.5,2.7,-2],[1,1,1],'#f0e6db','plastic'],['block',[3.5,2.7,-2],[1,1,1],'#f0e6db','plastic'],['block',[0,1,7],[6,2,2],'#8a654a','wood'],['block',[-5,2,0],[2,4,2],'#b9b1a8','plastic']]},
      {name:'🍳 Kitchen Island', parts:[['block',[0,2,0],[10,3,5],'#d7d2ca','plastic'],['block',[0,3.8,0],[11,0.6,6],'#5b6067','metal'],['block',[-4,1,0],[1,2,4],'#d7d2ca','plastic'],['block',[4,1,0],[1,2,4],'#d7d2ca','plastic'],['cyl',[0,4.7,0],[0.7,0.5,0.7],'#555b64','metal']]},
      {name:'🌲 Pine Tree', parts:[['cyl',[0,5,0],[1.4,10,1.4],'#79512e','wood'],['sphere',[0,10,0],[7,7,7],'#286b47','grass'],['sphere',[0,14,0],[6,6,6],'#317d51','grass'],['sphere',[0,18,0],[4.5,4.5,4.5],'#38885b','grass']]},
      {name:'🌷 Flower Bed', parts:[['block',[0,0.5,0],[10,1,4],'#6d4b32','wood'],['sphere',[-3,1.5,0],[1.4,1.4,1.4],'#e65f9c','grass'],['sphere',[-1,1.5,0],[1.4,1.4,1.4],'#f0d34f','grass'],['sphere',[1,1.5,0],[1.4,1.4,1.4],'#e65f9c','grass'],['sphere',[3,1.5,0],[1.4,1.4,1.4],'#f0d34f','grass']]},
      {name:'🧱 Brick Wall', parts:[['block',[0,4,0],[20,8,1],'#9b5d48','brick'],['block',[0,0,0],[20,1,2],'#696c70','metal'],['block',[-10,4,0],[1,8,2],'#9b5d48','brick'],['block',[10,4,0],[1,8,2],'#9b5d48','brick']]},
      {name:'🎮 Obby Starter', parts:[['spawn',[0,1,0],[4,1,4],'#57b8ff','neon'],['block',[0,0,0],[8,1,8],'#8a8f9b','metal'],['block',[10,3,0],[5,1,5],'#64d98a','grass'],['jump',[10,4,0],[3,1,3],'#a56cff','neon'],['block',[20,6,0],[5,1,5],'#64d98a','grass'],['check',[20,7,0],[3,1,3],'#ffd84d','neon'],['goal',[30,9,0],[5,1,5],'#ff7b56','neon']]},
      {name:'🪙 Coin Trail', parts:[['spawn',[0,1,0],[4,1,4],'#57b8ff','neon'],['block',[0,0,0],[8,1,8],'#8a8f9b','metal'],['coin',[5,3,0],[2,2,2],'#ffd84d','neon'],['coin',[10,3,0],[2,2,2],'#ffd84d','neon'],['coin',[15,3,0],[2,2,2],'#ffd84d','neon'],['coin',[20,3,0],[2,2,2],'#ffd84d','neon'],['goal',[25,2,0],[5,1,5],'#ff7b56','neon']]},
      {name:'🚪 Entry Door', parts:[['block',[0,4,0],[5,8,0.7],'#69472f','wood'],['block',[0,4,0],[0.4,8,1],'#4b5058','metal'],['sphere',[2,4,0.6],[0.5,0.5,0.5],'#d9b75b','metal'],['block',[0,8.5,0],[5.5,1,1],'#4b5058','metal']]}
    ];
    STUDIO_PACKS.push(
      {name:'🚗 Car Garage',parts:[['block',[0,1,0],[12,2,8],'#777b82','metal'],['block',[0,3,0],[10,2,6],'#a9c7e2','glass'],['cyl',[-4,0.8,-3],[1.2,1.6,1.2],'#30343a','metal'],['cyl',[4,0.8,-3],[1.2,1.6,1.2],'#30343a','metal'],['cyl',[-4,0.8,3],[1.2,1.6,1.2],'#30343a','metal'],['cyl',[4,0.8,3],[1.2,1.6,1.2],'#30343a','metal']]},
      {name:'🚌 Bus',parts:[['block',[0,2,0],[18,4,6],'#4c90d8','plastic'],['block',[0,4,0],[16,2,5],'#a9d5f0','glass'],['cyl',[-6,0.8,-3],[1.5,1.5,1.5],'#30343a','metal'],['cyl',[6,0.8,-3],[1.5,1.5,1.5],'#30343a','metal'],['cyl',[-6,0.8,3],[1.5,1.5,1.5],'#30343a','metal'],['cyl',[6,0.8,3],[1.5,1.5,1.5],'#30343a','metal']]},
      {name:'🚦 Traffic Lights',parts:[['cyl',[0,5,0],[0.6,10,0.6],'#51565d','metal'],['block',[1.5,8,0],[3,1,1],'#34383e','metal'],['sphere',[1.5,8.8,0],[0.8,0.8,0.8],'#e84a4a','neon'],['sphere',[1.5,8,0],[0.8,0.8,0.8],'#f0cf47','neon'],['sphere',[1.5,7.2,0],[0.8,0.8,0.8],'#50cc7b','neon']]},
      {name:'🎠 Playground',parts:[['cyl',[0,2,0],[0.5,4,0.5],'#50555c','metal'],['block',[-3,4,0],[6,0.4,0.4],'#d6a45c','wood'],['block',[-3,2,0],[0.5,4,0.5],'#50555c','metal'],['block',[-3,0.5,0],[2,0.5,2],'#db6b9b','plastic'],['block',[3,0.5,0],[2,0.5,2],'#db6b9b','plastic']]},
      {name:'🛝 Slide',parts:[['block',[0,1,0],[6,1,4],'#e7a53d','plastic'],['wedge',[0,3,3],[5,5,6],'#e7a53d','plastic'],['block',[0,5,0],[4,0.5,4],'#4c88d5','plastic'],['block',[-2,2,0],[0.5,4,0.5],'#4c88d5','plastic'],['block',[2,2,0],[0.5,4,0.5],'#4c88d5','plastic']]},
      {name:'🏡 Fence',parts:[['block',[0,1,0],[20,2,0.5],'#9a6840','wood'],['block',[-9,2,0],[0.5,3,0.5],'#9a6840','wood'],['block',[-5,2,0],[0.5,3,0.5],'#9a6840','wood'],['block',[-1,2,0],[0.5,3,0.5],'#9a6840','wood'],['block',[3,2,0],[0.5,3,0.5],'#9a6840','wood'],['block',[7,2,0],[0.5,3,0.5],'#9a6840','wood']]},
      {name:'🪟 Window Wall',parts:[['block',[0,5,0],[14,10,1],'#d8dce3','brick'],['block',[0,5,0],[10,8,0.4],'#78bfe3','glass'],['block',[-5,5,0],[1,10,1],'#c2c8d1','metal'],['block',[5,5,0],[1,10,1],'#c2c8d1','metal'],['block',[0,0,0],[14,1,1],'#c2c8d1','metal'],['block',[0,10,0],[14,1,1],'#c2c8d1','metal']]},
      {name:'🪑 Dining Table',parts:[['block',[0,3,0],[10,0.8,6],'#90633e','wood'],['block',[-4,1,0],[0.6,4,0.6],'#90633e','wood'],['block',[4,1,0],[0.6,4,0.6],'#90633e','wood'],['block',[0,1,-2.5],[0.6,4,0.6],'#90633e','wood'],['block',[0,1,2.5],[0.6,4,0.6],'#90633e','wood']]},
      {name:'🛒 Checkout Counter',parts:[['block',[0,2,0],[8,4,3],'#9a6840','wood'],['block',[0,4,0],[8,0.5,3],'#454a52','metal'],['block',[-2,4.6,0],[2,0.4,2],'#383e45','metal'],['block',[3,4.5,0],[1,0.5,1],'#d4d7dd','plastic']]},
      {name:'🧱 City Sidewalk',parts:[['block',[0,0,0],[36,1,8],'#b9b9b6','brick'],['block',[0,0.5,-3],[36,0.2,0.5],'#ece8e2','plastic'],['block',[0,0.5,3],[36,0.2,0.5],'#ece8e2','plastic']]},
      {name:'⛲ Fountain',parts:[['cyl',[0,0.7,0],[8,1.4,8],'#7b8c98','metal'],['cyl',[0,2,0],[4,2.6,4],'#a6bdce','metal'],['cyl',[0,4,0],[1,4,1],'#8faabf','metal'],['sphere',[0,6,0],[2,2,2],'#71c9e8','glass']]},
      {name:'🌲 Forest Cluster',parts:[[-8,0,0],[0,0,4],[8,0,-2]].map(function(v){return ['block',[v[0],0.5,v[2]],[4,1,4],'#5f4730','wood'];})},
      {name:'🏗 Construction Site',parts:[['block',[0,0,0],[20,1,20],'#555b64','metal'],['block',[0,3,0],[8,6,8],'#9b5d48','brick'],['block',[10,0.8,0],[2,1.6,2],'#e2b744','neon'],['block',[-10,0.8,0],[2,1.6,2],'#e2b744','neon']]},
      {name:'🪜 Stairs',parts:[['block',[0,0.5,0],[6,1,4],'#858a92','metal'],['block',[2,1.5,0],[6,1,4],'#858a92','metal'],['block',[4,2.5,0],[6,1,4],'#858a92','metal'],['block',[6,3.5,0],[6,1,4],'#858a92','metal']]},
      {name:'🎯 Parkour Checkpoint',parts:[['spawn',[0,1,0],[5,1,5],'#57b8ff','neon'],['block',[0,0,0],[8,1,8],'#8a8f9b','metal'],['block',[10,2,0],[5,1,5],'#64d98a','grass'],['block',[20,4,0],[5,1,5],'#64d98a','grass'],['check',[20,5,0],[3,1,3],'#ffd84d','neon'],['goal',[30,6,0],[5,1,5],'#ff7b56','neon']]}
    );


    function snapshot() { return JSON.stringify(world.data); }
    function pushHist() { hist.push(snapshot()); markDirty(); }
    function markDirty() { st.dirty = true; if (ui.dirty) ui.dirty.style.display = 'inline'; try { localStorage.setItem('sl_draft_' + (st.id || 'new'), JSON.stringify({title:st.title,desc:st.desc,kind:st.kind,data:JSON.parse(snapshot()),savedAt:Date.now()})); } catch (e) {} }
    function reload(dataStr) { var d = JSON.parse(dataStr); st.data = d; world = W.create(d); sc.loadWorld(world, { icons: true }); selected = []; refresh(); }
    function doUndo() { var s = hist.back(snapshot()); if (s) { reload(s); markDirty(); } }
    function doRedo() { var s = hist.forward(snapshot()); if (s) { reload(s); markDirty(); } }

    function mount() {
      world = W.create(st.data);
      root = el('div', 'sls-root'); document.body.appendChild(root);
      var view = el('div', 'sls-view'); root.appendChild(view); sc = new G.Scene3D(view); sc.loadWorld(world, { icons: true });
      buildTop(); buildLeft(); buildRight(); buildBottom();
      root.appendChild(el('div', 'sls-hint', 'ЛКМ — выбрать/двигать · тяни пустое — камера · ПКМ/Shift — сдвиг · колесо — масштаб · WASD — полёт'));
      bindInput(view); tick(); refresh();
    }

    function codeStorageKey(){return 'sl_studio_code_v122_'+(st.id||'new');}
    function promptFor(model,task){return `Ты ${model}, опытный game developer, работаешь в StreamLive Game Studio. Создай полноценную игру как самостоятельный HTML/CSS/JavaScript проект. Текущий контекст: редактор запускает HTML/CSS/JS в sandbox iframe с sandbox="allow-scripts"; никакого Node/Electron API, файловой системы, внешних CDN, import/export модулей, серверных запросов, eval/Function и зависимости от интернета. Раздели ответ на три полных блока: HTML (только тело-разметка), CSS (стили), JavaScript (без тегов script). Игра должна реально играться: управление, цель/победа/поражение, меню/перезапуск, адаптивность для ПК и телефона, HUD, обработка ошибок; если подходит — NPC, боты, диалоги, квесты, инвентарь, события. Используй обычные DOM APIs и Canvas при необходимости. Без заглушек и TODO. Задание: ${task||'Сделай интересную оригинальную игру, полностью реализуй механику.'}`;}
    function openCodeEditor(){
      var old=document.getElementById('sl-studio-code-v122');if(old){old.style.display=old.style.display==='none'?'flex':'none';return;}
      var saved={html:'',css:'',js:'',task:''};try{saved=JSON.parse(localStorage.getItem(codeStorageKey())||'{}');}catch(e){}
      var panel=el('div');panel.id='sl-studio-code-v122';panel.style.cssText='position:fixed;inset:0;z-index:2147483601;background:rgba(7,8,14,.98);color:#fff;display:flex;flex-direction:column;padding:12px;gap:8px;font:14px system-ui;overflow:auto;';
      panel.innerHTML='<header style=\"display:flex;align-items:center;gap:8px;flex-wrap:wrap\"><b style=\"font-size:17px\">⌘ Code · HTML / CSS / JS</b><span style=\"flex:1\"></span><button class=\"sls-b\" data-code-close>Закрыть</button></header><textarea data-code-task placeholder=\"Опиши задачу для ChatGPT / Claude / Grok / DeepSeek\" style=\"min-height:62px;resize:vertical\"></textarea><div style=\"display:flex;gap:6px;flex-wrap:wrap\"><button class=\"sls-b\" data-code-ai=\"ChatGPT\">Промпт ChatGPT</button><button class=\"sls-b\" data-code-ai=\"Claude\">Claude</button><button class=\"sls-b\" data-code-ai=\"Grok\">Grok</button><button class=\"sls-b\" data-code-ai=\"DeepSeek\">DeepSeek</button><button class=\"sls-b\" data-code-preview>▶ Запустить</button><button class=\"sls-b pri\" data-code-save>💾 Сохранить код</button></div><div style=\"display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;flex:1;min-height:0\"><label style=\"display:flex;flex-direction:column;gap:4px\">HTML<textarea data-code-html spellcheck=\"false\" style=\"flex:1;min-height:130px;resize:none;font:12px ui-monospace\"></textarea></label><label style=\"display:flex;flex-direction:column;gap:4px\">CSS<textarea data-code-css spellcheck=\"false\" style=\"flex:1;min-height:130px;resize:none;font:12px ui-monospace\"></textarea></label><label style=\"display:flex;flex-direction:column;gap:4px\">JavaScript<textarea data-code-js spellcheck=\"false\" style=\"flex:1;min-height:130px;resize:none;font:12px ui-monospace\"></textarea></label></div><div style=\"font-size:11px;opacity:.65\">Игра запускается в изолированном iframe предпросмотра; код не имеет доступа к Node.js/Electron.</div>';
      panel.querySelector('[data-code-task]').value=saved.task||'';panel.querySelector('[data-code-html]').value=saved.html||'';panel.querySelector('[data-code-css]').value=saved.css||'';panel.querySelector('[data-code-js]').value=saved.js||'';
      panel.querySelectorAll('textarea').forEach(function(ta){ta.style.cssText+='background:#11131a;color:#dfe7ff;border:1px solid #ffffff24;border-radius:9px;padding:9px;box-sizing:border-box;width:100%;';});
      document.body.appendChild(panel);
      function vals(){return {html:panel.querySelector('[data-code-html]').value,css:panel.querySelector('[data-code-css]').value,js:panel.querySelector('[data-code-js]').value,task:panel.querySelector('[data-code-task]').value};}
      function doc(v){return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%;background:#111;color:#fff;font-family:system-ui}'+v.css+'</style></head><body>'+v.html+'<script>try{'+v.js+'}catch(e){document.body.insertAdjacentHTML("beforeend","<pre style=\"color:#ff7373\">"+String(e)+"</pre>")}<\/script></body></html>';}
      panel.querySelector('[data-code-close]').onclick=function(e){if(e){e.preventDefault();e.stopPropagation();}panel.style.display='none';}; panel.addEventListener('click',function(e){e.stopPropagation();});
      panel.querySelectorAll('[data-code-ai]').forEach(function(b){b.onclick=function(){var text=promptFor(b.getAttribute('data-code-ai'),vals().task);var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy');}catch(e){}ta.remove();if(!ok){var dlg=document.createElement('div');dlg.style.cssText='position:fixed;inset:0;z-index:2147483605;background:#090a10;padding:14px;display:flex;flex-direction:column;gap:8px';dlg.innerHTML='<header style="display:flex;justify-content:space-between;color:white"><b>Промпт для '+b.getAttribute('data-code-ai')+'</b><button class="sls-b">Закрыть</button></header><textarea style="flex:1;min-height:180px;background:#12131b;color:white;padding:10px;border:1px solid #444;border-radius:10px"></textarea>';dlg.querySelector('textarea').value=text;dlg.querySelector('button').onclick=function(){dlg.remove();};document.body.appendChild(dlg);}else toast('Промпт для '+b.getAttribute('data-code-ai')+' скопирован','ok');};});
      panel.querySelector('[data-code-preview]').onclick=function(){try{var v=vals(),modal=el('div');modal.style.cssText='position:fixed;inset:0;z-index:2147483602;background:#050609;padding:10px;display:flex;flex-direction:column';modal.innerHTML='<header style="display:flex;justify-content:space-between;color:white;padding:6px"><b>Предпросмотр игры</b><button class="sls-b">Закрыть</button></header>';modal.querySelector('button').onclick=function(){modal.remove();};var frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts');frame.style.cssText='flex:1;width:100%;border:0;border-radius:12px;background:#111';frame.srcdoc=doc(v);modal.appendChild(frame);document.body.appendChild(modal);}catch(err){toast('Ошибка предпросмотра: '+(err.message||err),'err',6000);console.error(err);}};
      panel.querySelector('[data-code-save]').onclick=function(){var v=vals();try{localStorage.setItem(codeStorageKey(),JSON.stringify(v));var key='sl_custom_games_v121',items=[];try{items=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(items))items=[];}catch(_){items=[];}var id='studio-code-'+(st.id||'new');var title=(st.title||'Моя игра').trim().slice(0,80)||'Моя игра';var entry={id:id,title:title,html:v.html,css:v.css,js:v.js,updatedAt:Date.now()};var at=items.findIndex(function(x){return x&&x.id===id;});if(at>=0)items[at]=entry;else items.unshift(entry);localStorage.setItem(key,JSON.stringify(items));toast('Код сохранён в «Мои игры»','ok');}catch(e){toast('Не удалось сохранить: '+(e.message||'ошибка памяти'),'err');}};
    }
    function buildTop() {
      var top = el('div', 'sls-top'); root.appendChild(top);
      var ttl = el('input', 'ttl'); ttl.value = st.title; ttl.maxLength = 80; ttl.placeholder = t('name'); ttl.oninput = function () { st.title = ttl.value; markDirty(); }; top.appendChild(ttl); ui.title = ttl;
      function B(txt, fn, cls) { var b = el('button', 'sls-b' + (cls ? ' ' + cls : ''), txt); b.type = 'button'; b.onclick = fn; top.appendChild(b); return b; }
      B('💾 ' + t('save'), save, 'pri'); ui.dirty = el('span', null, '● ' + t('unsaved')); ui.dirty.style.cssText = 'font-size:11px;opacity:.8;display:none'; top.appendChild(ui.dirty);
      function actionButton(label, action, cls){
        var b=B(label, null, cls);
        // Bind through a native listener, not the onclick property. The app shell
        // may rebind inline handlers during pane refreshes; this listener survives.
        b.onclick=null;
        b.addEventListener('click',function(e){
          e.preventDefault(); e.stopPropagation();
          try{ action(); }catch(err){ console.error('Studio action failed:',label,err); toast(label+' — ошибка: '+(err&&err.message||err),'err',5000); }
        });
        b.style.position='relative'; b.style.zIndex='2147483001'; b.style.pointerEvents='auto'; b.style.touchAction='manipulation'; b.style.minHeight='40px';
        return b;
      }
      // 3D Studio toolbar is intentionally kept minimal: Save only. Code IDE is a separate screen in Game Hub.
      // Test and World settings remain available in the existing code paths but are not surfaced here.
      // Export/import/model/marketplace/world actions removed per final Windows Studio UX.
      var sp = el('span'); sp.style.flex = '1'; top.appendChild(sp);
      B('✕ ' + t('exitStudio'), exitStudio, 'dng');
      var f = el('input'); f.type = 'file'; f.accept = '.json,application/json'; f.style.display = 'none'; f.onchange = importJson; root.appendChild(f); ui.file = f;
    }

    function buildLeft() {
      var left = el('div', 'sls-left'); root.appendChild(left); ui.left = left; drawLeft();
    }
    function drawLeft() {
      var left = ui.left; left.innerHTML = '';
      var tabs = el('div', 'sls-tabs'); [['parts', t('parts')], ['packs', '🏗 Наборы'], ['models', t('toolbox')]].forEach(function (p) { var b = el('button', toolboxTab === p[0] ? 'on' : '', p[1]); b.type = 'button'; b.onclick = function () { toolboxTab = p[0]; drawLeft(); }; tabs.appendChild(b); }); left.appendChild(tabs);
      if (toolboxTab === 'parts') {
        var pal = el('div', 'sls-pal'); PAL.forEach(function (p) { var b = el('button'); b.type = 'button'; var i = el('i', null, p[1]); b.appendChild(i); b.appendChild(document.createTextNode(tt('types', p[0]))); b.onclick = function () { addPart(p[0]); }; pal.appendChild(b); }); left.appendChild(pal);
      } else if (toolboxTab === 'packs') {
        left.appendChild(el('div', 'slh-empty', 'Готовые конструкции: нажми набор, чтобы добавить его в мир.'));
        STUDIO_PACKS.forEach(function (pack) { var b = el('button', 'sls-b', pack.name); b.type = 'button'; b.style.cssText = 'display:block;width:100%;margin-bottom:6px;text-align:left;white-space:normal'; b.onclick = function () { insertPack(pack); }; left.appendChild(b); });
      } else {
        if (!toolboxModels) { left.appendChild(el('div', 'slh-empty', t('loading'))); loadModels(); return; }
        if (!toolboxModels.length) left.appendChild(el('div', 'slh-empty', '—'));
        toolboxModels.forEach(function (m) { var b = el('button', 'sls-b', (m.mine ? '🧩 ' : '🏪 ') + m.title); b.type = 'button'; b.style.cssText = 'display:block;width:100%;margin-bottom:5px;text-align:left;overflow:hidden;text-overflow:ellipsis'; b.onclick = function () { insertModelFrom(m.id); }; left.appendChild(b); });
      }
    }
    function loadModels() {
      Promise.all([api('games_mine'), api('market_list', { params: { kind: 'model', limit: 40 } })]).then(function (r) {
        var out = [], seen = {};
        if (r[0] && r[0].ok) r[0].games.filter(function (g) { return g.kind === 'model'; }).forEach(function (g) { out.push({ id: g.id, title: g.title, mine: true }); seen[g.id] = 1; });
        if (r[1] && r[1].ok) r[1].items.forEach(function (g) { if (!seen[g.id]) out.push({ id: g.id, title: g.title, mine: false }); });
        toolboxModels = out; if (toolboxTab === 'models') drawLeft();
      });
    }
    function insertPack(pack) {
      var f = focusPoint(), ox = W.snap(f.x, snapStep), oz = W.snap(f.z, snapStep);
      if (world.parts.length + pack.parts.length > 2000) { toast(t('limitParts')); return; }
      pushHist(); var added = [];
      pack.parts.forEach(function (spec) { var p = W.defaults(spec[0]); p.p = [ox + spec[1][0], spec[1][1] + topAtXZ(ox, oz), oz + spec[1][2]]; p.s = spec[2].slice(); p.c = spec[3]; p.m = spec[4] || 'plastic'; world.parts.push(p); added.push(p); });
      W.index(world); sc.loadWorld(world, { icons: true }); selected = added; refresh(); toast('✓ ' + pack.name + ' добавлен');
    }

    function insertModelFrom(id) {
      api('game_get', { params: { id: id } }).then(function (r) {
        if (!r || !r.ok) { toast(r && r.error || t('err')); return; }
        var f = focusPoint(); pushHist();
        var model = W.sanitize(r.game.data); if (world.parts.length + model.parts.length > 2000) { toast(t('limitParts')); return; }
        var added = W.insertModel(world, model, [W.snap(f.x, snapStep), f.y, W.snap(f.z, snapStep)]);
        sc.loadWorld(world, { icons: true }); selected = added; refresh(); toast(t('inserted'));
      });
    }

    function buildRight() { var r = el('div', 'sls-right'); root.appendChild(r); ui.right = r; }
    function field(label, inputEl) { var f = el('div', 'sls-f'); f.appendChild(el('label', null, label)); f.appendChild(inputEl); return f; }
    function numRow(vals, onChange, step) {
      var row = el('div', 'row'); vals.forEach(function (v, i) { var inp = el('input'); inp.type = 'number'; inp.step = step || 0.5; inp.value = Math.round(v * 100) / 100; inp.onchange = function () { onChange(i, Number(inp.value)); }; row.appendChild(inp); }); return row;
    }
    function drawProps() {
      var r = ui.right; r.innerHTML = '';
      if (!selected.length) { var n = el('div', 'slh-empty', t('nothing')); n.style.fontSize = '12px'; r.appendChild(n); return; }
      var p = selected[0];
      r.appendChild(el('b', null, tt('types', p.t) + (selected.length > 1 ? ' ×' + selected.length : '')));
      r.appendChild(el('div')).style.height = '6px';
      if (p.t === 'sign' || p.t === 'spawn' || p.n != null) { var ni = el('input'); ni.maxLength = 60; ni.value = p.n || ''; ni.onchange = function () { pushHist(); p.n = ni.value; rebuildPart(p); }; r.appendChild(field(t('text'), ni)); }
      r.appendChild(field(t('pos') + ' X Y Z', numRow(p.p, function (i, v) { pushHist(); var d = v - p.p[i]; selected.forEach(function (q) { q.p[i] = W.snap(q.p[i] + d, 0.01); if (q.to) q.to[i] += d; }); selected.forEach(rebuildPart); drawProps(); })));
      r.appendChild(field(t('size') + ' X Y Z', numRow(p.s, function (i, v) { pushHist(); p.s[i] = Math.max(0.2, Math.min(512, v)); rebuildPart(p); })));
      var ci = el('input'); ci.type = 'color'; ci.value = p.c; ci.onchange = function () { pushHist(); selected.forEach(function (q) { q.c = ci.value; rebuildPart(q); }); }; r.appendChild(field(t('color'), ci));
      var ms = el('select'); W.MATERIALS.forEach(function (m) { var o = el('option', null, tt('mats', m)); o.value = m; if (m === p.m) o.selected = true; ms.appendChild(o); }); ms.onchange = function () { pushHist(); selected.forEach(function (q) { q.m = ms.value; rebuildPart(q); }); }; r.appendChild(field(t('mat'), ms));
      if (p.t === 'mover') { r.appendChild(field(t('target') + ' X Y Z', numRow(p.to || p.p, function (i, v) { pushHist(); p.to = p.to || p.p.slice(); p.to[i] = v; }))); var di = el('input'); di.type = 'number'; di.step = 0.5; di.value = p.dur || 4; di.onchange = function () { pushHist(); p.dur = Math.max(0.5, Math.min(60, Number(di.value) || 4)); }; r.appendChild(field(t('dur'), di)); }
      if (p.t === 'speed' || p.t === 'jump' || p.t === 'coin') { var ki = el('input'); ki.type = 'number'; ki.step = p.t === 'coin' ? 1 : 0.1; ki.value = p.k || (p.t === 'coin' ? 1 : 2); ki.onchange = function () { pushHist(); p.k = Number(ki.value) || 1; }; r.appendChild(field(p.t === 'coin' ? t('value') : t('boost'), ki)); }
    }
    function rebuildPart(p) { var old = sc.partObj.get(p); if (old) { sc.worldGroup.remove(old); } var o = G.buildPart(p, { shadows: sc.shadows, icons: true }); sc.worldGroup.add(o); sc.partObj.set(p, o); sc.movers = sc.movers.filter(function (m) { return m !== old; }); sc.spinners = sc.spinners.filter(function (m) { return m !== old; }); if (p.t === 'mover') sc.movers.push(o); if (o.userData.spin) sc.spinners.push(o); markDirty(); drawSelection(); }

    function drawSelection() {
      (ui.boxes || []).forEach(function (b) { sc.scene.remove(b); }); ui.boxes = [];
      selected.forEach(function (p) {
        var d = W.dims(p), g = new THREE.BoxGeometry(d[0] + 0.12, d[1] + 0.12, d[2] + 0.12), e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xffd43b, depthTest: false })); e.renderOrder = 20;
        var b = W.posAt(p, 0); e.position.set(b[0], b[1], b[2]); sc.scene.add(e); ui.boxes.push(e);
      });
    }
    function refresh() { drawProps(); drawSelection(); }

    function buildBottom() {
      var bar = el('div', 'sls-bottom'); root.appendChild(bar);
      function B(txt, fn, title, cls) { var b = el('button', 'sls-b' + (cls ? ' ' + cls : ''), txt); b.type = 'button'; b.title = title || ''; b.onclick = fn; bar.appendChild(b); return b; }
      B('↶', doUndo, t('undo')); B('↷', doRedo, t('redo')); B('⧉', dupSel, t('dup')); B('↻', rotSel, t('rotate')); B('🗑', delSel, '', 'dng');
      ui.multi = B('☑ ' + t('multi'), function () { multi = !multi; ui.multi.classList.toggle('on', multi); }, t('multi'));
      var ss = el('select', 'sls-b'); [0.25, 0.5, 1, 2, 4, 8].forEach(function (v) { var o = el('option', null, t('snap') + ' ' + v); o.value = v; if (v === snapStep) o.selected = true; ss.appendChild(o); }); ss.onchange = function () { snapStep = Number(ss.value); st.snap = snapStep; }; bar.appendChild(ss);
      [['◀', 'x', -1], ['▶', 'x', 1], ['▲', 'z', -1], ['▼', 'z', 1], ['⤒', 'y', 1], ['⤓', 'y', -1]].forEach(function (a) { B(a[0], function () { nudge(a[1], a[2]); }, a[1].toUpperCase() + (a[2] > 0 ? '+' : '−')); });
    }
    function nudge(axis, dir) {
      if (!selected.length) return; pushHist(); var i = axis === 'x' ? 0 : axis === 'y' ? 1 : 2, d = dir * snapStep;
      selected.forEach(function (p) { p.p[i] = Math.round((p.p[i] + d) * 100) / 100; if (p.to) p.to[i] += d; rebuildPart(p); }); drawProps();
    }
    function dupSel() { if (!selected.length) return; if (world.parts.length + selected.length > 2000) { toast(t('limitParts')); return; } pushHist(); var copies = selected.map(function (p) { var q = W.clone(p); delete q._i; q.p[0] += Math.max(snapStep, 1) * 2; if (q.to) q.to[0] += Math.max(snapStep, 1) * 2; world.parts.push(q); return q; }); W.index(world); sc.loadWorld(world, { icons: true }); selected = copies; refresh(); }
    function rotSel() { if (!selected.length) return; pushHist(); selected.forEach(function (p) { p.r = ((p.r || 0) + 1) & 3; rebuildPart(p); }); }
    function delSel() { if (!selected.length) return; pushHist(); var set = new Set(selected); world.data.parts = world.parts = world.parts.filter(function (p) { return !set.has(p); }); world.data.parts = world.parts; W.index(world); sc.loadWorld(world, { icons: true }); selected = []; refresh(); }

    /* ---- добавление детали ---- */
    function focusPoint() {
      var c = cam, o = camPos(), d = dirFromCam(); // луч из центра экрана → пол
      var t0 = d[1] < -0.01 ? -(o[1]) / d[1] : 40; t0 = Math.max(5, Math.min(300, t0));
      return { x: o[0] + d[0] * t0, y: 0, z: o[2] + d[2] * t0 };
    }
    function topAtXZ(x, z) { var y = 0; world.parts.forEach(function (p) { var tp = W.topAt(p, x, z, 0); if (tp !== null && tp > y && W.SOLID[p.t]) y = tp; }); return y; }
    function addPart(type) {
      if (world.parts.length >= 2000) { toast(t('limitParts')); return; } pushHist();
      var p = W.defaults(type), f = focusPoint(); p.p = [W.snap(f.x, snapStep), 0, W.snap(f.z, snapStep)]; var top = topAtXZ(p.p[0], p.p[2]); p.p[1] = Math.round((top + p.s[1] / 2) * 100) / 100;
      if (type === 'coin') p.p[1] = top + 3; if (type === 'mover') p.to = [p.p[0] + 12, p.p[1], p.p[2]]; if (type === 'ladder') p.p[1] = top + p.s[1] / 2;
      world.parts.push(p); W.index(world); var o = G.buildPart(p, { shadows: sc.shadows, icons: true }); sc.worldGroup.add(o); sc.partObj.set(p, o); if (type === 'mover') sc.movers.push(o); if (o.userData.spin) sc.spinners.push(o);
      selected = [p]; refresh();
    }

    /* ---- камера / ввод ---- */
    function camPos() { var cp = Math.cos(cam.pitch); return [cam.tx + Math.sin(cam.yaw) * cp * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist]; }
    function dirFromCam() { var o = camPos(), x = cam.tx - o[0], y = cam.ty - o[1], z = cam.tz - o[2], l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
    function rayAt(cx, cy, rect) {
      var nx = ((cx - rect.left) / rect.width) * 2 - 1, ny = -((cy - rect.top) / rect.height) * 2 + 1;
      var v = new THREE.Vector3(nx, ny, 0.5).unproject(sc.camera), o = sc.camera.position, d = v.sub(o).normalize();
      return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] };
    }
    function bindInput(view) {
      var rect = function () { return view.getBoundingClientRect(); };
      view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      view.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.sls-top,.sls-left,.sls-right,.sls-bottom')) return;
        view.setPointerCapture(e.pointerId); pointers[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: Date.now(), btn: e.button };
        var n = Object.keys(pointers).length;
        if (n === 2) { var ps = Object.keys(pointers).map(function (k) { return pointers[k]; }); pinch = { d: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), dist: cam.dist }; dragSel = null; orbit = null; return; }
        var ray = rayAt(e.clientX, e.clientY, rect()), hit = W.raycast(world, ray.o, ray.d, 2000);
        if (e.button === 0 && hit && selected.indexOf(hit.part) >= 0) { // тянем выбранное по плоскости
          var pl = selected[0].p[1], t0 = (pl - ray.o[1]) / ray.d[1]; if (isFinite(t0) && t0 > 0) { dragSel = { y: pl, x0: ray.o[0] + ray.d[0] * t0, z0: ray.o[2] + ray.d[2] * t0, base: selected.map(function (p) { return p.p.slice(); }), baseTo: selected.map(function (p) { return p.to ? p.to.slice() : null; }), moved: false }; return; }
        }
        if (e.button === 2 || e.shiftKey || e.button === 1) pan = { x: e.clientX, y: e.clientY }; else orbit = { x: e.clientX, y: e.clientY };
      });
      view.addEventListener('pointermove', function (e) {
        var pt = pointers[e.pointerId]; if (!pt) return; pt.x = e.clientX; pt.y = e.clientY;
        if (pinch && Object.keys(pointers).length >= 2) { var ps = Object.keys(pointers).map(function (k) { return pointers[k]; }); var d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y); cam.dist = Math.max(6, Math.min(400, pinch.dist * pinch.d / Math.max(1, d))); return; }
        if (dragSel) {
          var ray = rayAt(e.clientX, e.clientY, rect()), t0 = (dragSel.y - ray.o[1]) / ray.d[1]; if (!isFinite(t0) || t0 <= 0) return;
          var wx = ray.o[0] + ray.d[0] * t0, wz = ray.o[2] + ray.d[2] * t0, dx = W.snap(wx - dragSel.x0, snapStep), dz = W.snap(wz - dragSel.z0, snapStep);
          if (!dragSel.moved && (dx !== 0 || dz !== 0)) { hist.push(JSON.stringify(Object.assign({}, world.data, { parts: world.parts.map(function (p, i) { var q = W.clone(p); var si = selected.indexOf(p); if (si >= 0) { q.p = dragSel.base[si]; if (dragSel.baseTo[si]) q.to = dragSel.baseTo[si]; } return q; }) }))); dragSel.moved = true; markDirty(); }
          selected.forEach(function (p, i) { p.p[0] = Math.round((dragSel.base[i][0] + dx) * 100) / 100; p.p[2] = Math.round((dragSel.base[i][2] + dz) * 100) / 100; if (p.to && dragSel.baseTo[i]) { p.to[0] = dragSel.baseTo[i][0] + dx; p.to[2] = dragSel.baseTo[i][2] + dz; } var o = sc.partObj.get(p); if (o) o.position.set(p.p[0], p.p[1], p.p[2]); });
          drawSelection(); return;
        }
        if (orbit) { cam.yaw -= (e.clientX - orbit.x) * 0.006; cam.pitch = Math.max(0.05, Math.min(1.5, cam.pitch + (e.clientY - orbit.y) * 0.005)); orbit.x = e.clientX; orbit.y = e.clientY; }
        else if (pan) { var k = cam.dist * 0.0016, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); cam.tx -= ((e.clientX - pan.x) * cy - (e.clientY - pan.y) * sy * Math.cos(0)) * k * 1; cam.tz -= (-(e.clientX - pan.x) * sy - (e.clientY - pan.y) * cy) * k; pan.x = e.clientX; pan.y = e.clientY; }
      });
      function up(e) {
        var pt = pointers[e.pointerId]; delete pointers[e.pointerId]; if (Object.keys(pointers).length < 2) pinch = null;
        if (dragSel) { var moved = dragSel.moved; dragSel = null; if (moved) drawProps(); else if (pt) tap(pt, e); return; }
        if (pt && Math.hypot(pt.x - pt.sx, pt.y - pt.sy) < 6 && Date.now() - pt.t < 400 && pt.btn === 0) tap(pt, e);
        orbit = null; pan = null; if (dragSel) dragSel = null;
      }
      view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
      view.addEventListener('wheel', function (e) { cam.dist = Math.max(6, Math.min(400, cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
      st._kd = function (e) { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = e.type === 'keydown'; if (e.type !== 'keydown') return;
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
        else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { e.preventDefault(); doRedo(); }
        else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') { e.preventDefault(); dupSel(); }
        else if (e.code === 'Delete' || e.code === 'Backspace') { delSel(); }
        else if (e.code === 'KeyR' && !e.ctrlKey) { rotSel(); }
        else if (e.code === 'ArrowLeft') nudge('x', -1); else if (e.code === 'ArrowRight') nudge('x', 1); else if (e.code === 'ArrowUp') { e.preventDefault(); nudge('z', -1); } else if (e.code === 'ArrowDown') { e.preventDefault(); nudge('z', 1); } else if (e.code === 'PageUp') nudge('y', 1); else if (e.code === 'PageDown') nudge('y', -1);
      };
      window.addEventListener('keydown', st._kd); window.addEventListener('keyup', st._kd);
    }
    function tap(pt, e) {
      var ray = rayAt(pt.x, pt.y, root.querySelector('.sls-view').getBoundingClientRect()), hit = W.raycast(world, ray.o, ray.d, 2000);
      if (hit) { var p = hit.part; if (multi || e.ctrlKey || e.metaKey) { var i = selected.indexOf(p); if (i >= 0) selected.splice(i, 1); else selected.push(p); } else selected = [p]; }
      else if (!multi) selected = [];
      refresh();
    }
    function tick() {
      if (disposed) return; raf = requestAnimationFrame(tick);
      var sp = 0.9 * (keys.ShiftLeft ? 2.5 : 1) * Math.max(0.6, cam.dist / 40), fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), fz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
      if (fx || fz) { var s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.tx += (fx * c + fz * s) * sp; cam.tz += (-fx * s + fz * c) * sp; }
      if (keys.KeyE) cam.ty += sp * 0.6; if (keys.KeyQ) cam.ty -= sp * 0.6;
      var o = camPos(); sc.camera.position.set(o[0], o[1], o[2]); sc.camera.lookAt(cam.tx, cam.ty, cam.tz); sc.updateDynamic(world, performance.now() / 1000, 0.016); sc.followSun(cam.tx, cam.tz); sc.render();
    }

    /* ---- файлы/сервер ---- */
    function cleanData() { var d = W.sanitize(world.data); d.name = st.title; return d; }
    function save(cb) {
      var d = cleanData(); st.data = d;
      var payload = { id: st.id || 0, kind: st.kind, title: st.title || t('titleDef'), description: st.desc || '', data: d };
      function localBackup() {
        try {
          if (!window.SLNativeGames || typeof window.SLNativeGames.save !== 'function') return null;
          var saved = window.SLNativeGames.save(payload);
          if (!saved || !saved.id) return null;
          return { ok: true, id: saved.id, parts: (saved.data && saved.data.parts || []).length, localBackup: true };
        } catch (e) { console.error('Studio local save backup failed:', e); return null; }
      }
      function finalize(r) {
        if (r && r.ok) { st.id = r.id; st.dirty = false; if (ui.dirty) ui.dirty.style.display = 'none'; try { localStorage.removeItem('sl_draft_new'); localStorage.removeItem('sl_draft_' + st.id); } catch (e) {} toast('✓ ' + t('saved') + (r.localBackup ? ' · локальная копия' : ' · ' + r.parts)); if (typeof cb === 'function') cb(r); }
        else toast((r && r.error) || t('saveFail'), 3200);
        return r;
      }
      return api('game_save', { method: 'POST', body: { id: st.id || 0, kind: st.kind, title: st.title || t('titleDef'), description: st.desc || '', data: JSON.stringify(d) } }).then(function (r) {
        if (!r || !r.ok) { var backup = localBackup(); if (backup) r = backup; }
        return finalize(r);
      }).catch(function (err) {
        var backup = localBackup();
        if (backup) return finalize(backup);
        toast('Ошибка сохранения: ' + (err && err.message || err), 4000);
        return { ok: false, error: String(err && err.message || err) };
      });
    }
    function exportJson() { var blob = new Blob([JSON.stringify(cleanData(), null, 1)], { type: 'application/json' }), a = el('a'); a.href = URL.createObjectURL(blob); a.download = (st.title || 'game').replace(/[^\wа-яё-]+/gi, '_') + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
    function importJson() {
      var f = ui.file.files && ui.file.files[0]; if (!f) return; var rd = new FileReader();
      rd.onload = function () { try { var d = W.sanitize(JSON.parse(rd.result)); if (!d.parts.length) throw 0; pushHist(); st.data = d; world = W.create(d); sc.loadWorld(world, { icons: true }); selected = []; refresh(); toast(t('imported')); } catch (e) { toast(t('badFile')); } ui.file.value = ''; };
      rd.readAsText(f);
    }
    function saveAsModel() {
      if (!selected.length) { toast(t('nothing')); return; }
      var m = W.toModel(selected); m.name = st.title;
      api('game_save', { method: 'POST', body: { id: 0, kind: 'model', title: (selected.length === 1 ? tt('types', selected[0].t) : st.title) + ' · ' + t('saveModel'), description: '', data: JSON.stringify(m) } }).then(function (r) { if (r && r.ok) { toolboxModels = null; toast('🧩 ' + t('modelSaved')); } else toast((r && r.error) || t('saveFail'), 3200); });
    }
    function publish() {
      if (!st.id) { save(function () { publish(); }); return; }
      api('games_mine').then(function (r) {
        if (!r || !r.ok || !r.can_manage) { toast(t('managerOnly'), 3000); return; }
        var cur = r.games.filter(function (g) { return g.id === st.id; })[0], on = !(cur && cur.listed);
        api('market_publish', { method: 'POST', body: { game_id: st.id, on: on ? 1 : 0 } }).then(function (x) { toast(x && x.ok ? (on ? '🏪 ' + t('listed') : t('unpublish')) : (x && x.error) || t('err'), 2600); });
      });
    }
    function worldSettings() {
      var s = world.data.settings, m = el('div', 'slg-modal'), sec = el('section'); m.appendChild(sec); sec.appendChild(el('h3', null, '⚙ ' + t('settings')));
      function inp(label, val, min, max, step) { var i = el('input'); i.type = 'number'; i.min = min; i.max = max; i.step = step; i.value = val; sec.appendChild(el('label', null, label)); sec.appendChild(i); return i; }
      var sk = el('select'); SKYS.forEach(function (k) { var o = el('option', null, tt('skies', k)); o.value = k; if (k === world.data.sky) o.selected = true; sk.appendChild(o); }); sec.appendChild(el('label', null, t('sky'))); sec.appendChild(sk);
      var g = inp(t('gravity'), s.gravity, 10, 120, 5), j = inp(t('jump'), s.jump, 8, 60, 1), sp = inp(t('speed'), s.speed, 6, 40, 1), mp = inp(t('maxP'), s.maxPlayers, 1, 16, 1);
      var bp = el('select'); [[1, '✓'], [0, '✗']].forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; if (a[0] === (s.baseplate ? 1 : 0)) o.selected = true; bp.appendChild(o); }); sec.appendChild(el('label', null, t('base'))); sec.appendChild(bp);
      var row = el('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px'; var ok = el('button', 'sls-b pri', t('apply')), cl = el('button', 'sls-b', t('close')); ok.type = cl.type = 'button';
      ok.onclick=null; ok.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try{pushHist(); world.data.sky = sk.value; world.data.settings = { gravity: Number(g.value), jump: Number(j.value), speed: Number(sp.value), maxPlayers: Number(mp.value), baseplate: Number(bp.value) }; var d = W.sanitize(world.data); st.data = d; world = W.create(d); sc.loadWorld(world, { icons: true }); selected = []; refresh(); markDirty(); m.remove(); }catch(err){console.error('World apply failed',err);toast('Не удалось применить мир: '+(err.message||err),'err',5000);} });
      cl.onclick=null; cl.addEventListener('click', function(){m.remove();}); row.appendChild(ok); row.appendChild(cl); sec.appendChild(row); document.body.appendChild(m);
    }
    function testPlay() {
      st.data = cleanData(); st.cam = cam; unmount();
      try { st._playing = G.play({ data: st.data, mode: 'solo', gameId: 0, onExit: function () { st._playing = null; mount(); if (st.dirty && ui.dirty) ui.dirty.style.display = 'inline'; } }); }
      catch (err) { console.error('Game preview failed:', err); st._playing = null; try { mount(); } catch (mountErr) { console.error('Studio remount failed:', mountErr); } toast('Ошибка теста: '+(err.message||err),'err',5000); }
    }
    function unmount() { disposed = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', st._kd); window.removeEventListener('keyup', st._kd); var codePanel=document.getElementById('sl-studio-code-v122'); if(codePanel)codePanel.remove(); try { sc.dispose(); } catch (e) {} root.remove(); disposed = false; }
    function exitStudio() {
      if (st.dirty && !confirm(t('askExit'))) return;
      unmount(); disposed = true; if (st.onExit) st.onExit();
    }
    // восстановление черновика
    if (!st.id) { try { var dr = localStorage.getItem('sl_draft_new'); if (dr && !st._fresh) { var draft=JSON.parse(dr); if(draft && draft.data){st.data=W.sanitize(draft.data);st.title=draft.title||st.title;st.desc=draft.desc||st.desc;st.kind=draft.kind||st.kind;} else st.data=W.sanitize(draft); st.dirty=true; } } catch (e) {} }
    mount();
    return { st: st, add: addPart, save: save, world: function () { return world; }, select: function (arr) { selected = arr; refresh(); }, selected: function () { return selected; }, undo: doUndo, redo: doRedo, del: delSel, dup: dupSel, rot: rotSel, nudge: nudge, exit: exitStudio, scene: function () { return sc; }, ui: ui, props: drawProps, testPlay: testPlay, publish: publish, exportData: cleanData };
  };

  /* ═════════════════ ПОМОЩЬ ПО СЕТИ (PeerJS / VPN) ═════════════════ */
  var HELP = {
    ru: { title: 'Не подключается к игре? (PeerJS / VPN)', intro: 'Мультиплеер работает через WebRTC и сервер сигналинга PeerJS. В России и некоторых сетях этот сервер или WebRTC могут блокироваться — тогда комната не создаётся или игроки не подключаются.',
      steps: ['<b>Включи VPN</b> (любой рабочий; подойдёт Cloudflare WARP / 1.1.1.1) — <b>и у хоста, и у всех игроков</b>. Затем обнови страницу и попробуй снова.', 'Проверь, что браузер не блокирует WebRTC: отключи расширения «WebRTC leak blocker / Disable WebRTC», в Brave отключи Shields для сайта, в Firefox <code>media.peerconnection.enabled = true</code>.', 'Попробуй другую сеть: мобильный интернет вместо корпоративного/провайдерского Wi-Fi. Строгий NAT режет прямое соединение — тогда нужен TURN-сервер.', '<b>Свой сервер PeerJS</b> (для владельца сервера, самый надёжный путь без VPN): на любом VPS с Node.js выполни <code>npx peer --port 9000 --path /</code>, поставь перед ним HTTPS (nginx/Caddy) и впиши адрес в «⚙ Сервер PeerJS» в хабе игр. Бесплатный хостинг без Node.js (InfinityFree) для этого не подходит.', 'Для строгих NAT добавь свой TURN (например coturn) в поле «ICE-серверы» в формате JSON.'],
      test: 'Проверка доступности', testRun: 'Проверить сеть PeerJS', note: 'Играть одному, строить и тестировать игры можно без сети и без VPN.' },
    en: { title: 'Can’t connect? (PeerJS / VPN)', intro: 'Multiplayer uses WebRTC and a PeerJS signalling server. In Russia and some networks that server or WebRTC can be blocked, so rooms fail to open or players can’t join.',
      steps: ['<b>Turn on a VPN</b> (any working one, e.g. Cloudflare WARP) — <b>on the host and on every player</b>. Reload the page and try again.', 'Make sure the browser doesn’t block WebRTC: disable “WebRTC leak blocker” extensions, turn off Brave Shields for the site, in Firefox set <code>media.peerconnection.enabled = true</code>.', 'Try another network (mobile data instead of corporate/ISP Wi-Fi). Strict NAT breaks direct connections — then you need a TURN server.', '<b>Run your own PeerJS server</b> (best option without VPN, for the server owner): on any VPS with Node.js run <code>npx peer --port 9000 --path /</code>, put HTTPS in front (nginx/Caddy) and enter it in “⚙ PeerJS server” in the games hub. Free PHP-only hosting (InfinityFree) can’t run it.', 'For strict NATs add your own TURN (e.g. coturn) in the “ICE servers” JSON field.'],
      test: 'Reachability check', testRun: 'Test PeerJS network', note: 'Building, testing and solo play work without network or VPN.' }
  };
  HELP.uk = Object.assign({}, HELP.en, { title: 'Не підключається до гри? (PeerJS / VPN)', intro: 'Мультиплеєр працює через WebRTC і сервер сигналінгу PeerJS. У Росії та деяких мережах цей сервер або WebRTC можуть блокуватись.', note: 'Грати наодинці, будувати й тестувати ігри можна без мережі й VPN.' });
  function netHelp() {
    var h = HELP[lg()] || HELP.en, m = el('div', 'slg-modal'), sec = el('section'); m.appendChild(sec); G.injectStyle();
    sec.appendChild(el('h3', null, '🌐 ' + h.title)); sec.appendChild(el('div', null, h.intro));
    var ol = el('ol'); h.steps.forEach(function (s) { var li = el('li'); li.innerHTML = s; ol.appendChild(li); }); sec.appendChild(ol);
    sec.appendChild(el('div', null, '✔ ' + h.note)).style.cssText = 'margin:8px 0;opacity:.85';
    var res = el('div'); res.style.cssText = 'margin:8px 0;font-weight:700';
    var b1 = el('button', 'slg-btn pri', h.testRun); b1.type = 'button';
    b1.onclick = function () { res.textContent = '…'; testPeerServer(G.peerConfig()).then(function (r) { res.textContent = (r.ok ? '✅ ' + t('ok') : '❌ ' + t('fail')) + ' — ' + r.url + (r.err ? ' (' + r.err + ')' : ''); }); };
    var b2 = el('button', 'slg-btn', '⚙ ' + t('netSettings')); b2.type = 'button'; b2.onclick = function () { m.remove(); netSettings(); };
    var b3 = el('button', 'slg-btn', t('close')); b3.type = 'button'; b3.onclick = function () { m.remove(); };
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap'; row.appendChild(b1); row.appendChild(b2); row.appendChild(b3); sec.appendChild(row); sec.appendChild(res);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); }); document.body.appendChild(m);
  }
  G.showNetHelp = netHelp;
  function testPeerServer(cfg) {
    var host = cfg.host || '0.peerjs.com', port = cfg.host ? (cfg.port || 443) : 443, secure = cfg.host ? cfg.secure !== false : true, path = cfg.host ? (cfg.path || '/') : '/';
    var url = (secure ? 'https://' : 'http://') + host + ':' + port + path.replace(/\/?$/, '/') + 'peerjs/id';
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { ctl && ctl.abort(); }, 8000);
    return fetch(url, { signal: ctl ? ctl.signal : undefined, cache: 'no-store' }).then(function (r) { clearTimeout(to); return { ok: r.ok, url: host, err: r.ok ? '' : 'HTTP ' + r.status }; }).catch(function (e) { clearTimeout(to); return { ok: false, url: host, err: String(e && e.name || e) }; });
  }
  function netSettings() {
    var cfg = G.peerConfig(), m = el('div', 'slg-modal'), sec = el('section'); m.appendChild(sec); G.injectStyle();
    sec.appendChild(el('h3', null, '⚙ ' + t('netSettings')));
    function f(label, val, ph) { sec.appendChild(el('label', null, label)); var i = el('input'); i.value = val || ''; i.placeholder = ph || ''; sec.appendChild(i); return i; }
    var host = f('Host', cfg.host, 'peer.example.com (пусто = облако PeerJS)'), port = f('Port', cfg.port, '443'), path = f('Path', cfg.path, '/');
    var sc2 = el('select'); [['1', 'HTTPS / WSS'], ['0', 'HTTP / WS']].forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; if ((cfg.secure !== false) === (a[0] === '1')) o.selected = true; sc2.appendChild(o); }); sec.appendChild(el('label', null, 'Secure')); sec.appendChild(sc2);
    sec.appendChild(el('label', null, 'ICE servers (JSON, STUN/TURN)')); var ice = el('input'); ice.value = cfg.iceServers ? JSON.stringify(cfg.iceServers) : ''; ice.placeholder = '[{"urls":"turn:turn.example.com:3478","username":"u","credential":"p"}]'; sec.appendChild(ice);
    var res = el('div'); res.style.cssText = 'margin:6px 0;font-weight:700';
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px';
    function read() { var c = {}; if (host.value.trim()) { c.host = host.value.trim(); c.port = Number(port.value) || 443; c.path = path.value.trim() || '/'; c.secure = sc2.value === '1'; } if (ice.value.trim()) { try { c.iceServers = JSON.parse(ice.value); } catch (e) { res.textContent = 'ICE JSON ✗'; return null; } } return c; }
    var bs = el('button', 'slg-btn pri', t('save')), bt = el('button', 'slg-btn', t('test2')), br = el('button', 'slg-btn', t('reset')), bc = el('button', 'slg-btn', t('close')); [bs, bt, br, bc].forEach(function (b) { b.type = 'button'; row.appendChild(b); });
    bs.onclick = function () { var c = read(); if (c) { G.savePeerConfig(c); toast('✓ ' + t('saved')); m.remove(); } };
    bt.onclick = function () { var c = read(); if (!c) return; res.textContent = '…'; testPeerServer(c).then(function (r) { res.textContent = (r.ok ? '✅ ' + t('ok') : '❌ ' + t('fail')) + ' — ' + r.url + (r.err ? ' (' + r.err + ')' : ''); }); };
    br.onclick = function () { G.savePeerConfig({}); m.remove(); toast(t('reset')); }; bc.onclick = function () { m.remove(); };
    sec.appendChild(row); sec.appendChild(res); document.body.appendChild(m);
  }
  G.showNetSettings = netSettings; G._testPeerServer = testPeerServer;

  /* ═════════════════ АВАТАР ═════════════════ */
  function avatarEditor(onSaved) {
    var look = G.myLook(), m = el('div', 'slg-modal'), sec = el('section'); m.appendChild(sec); G.injectStyle();
    sec.appendChild(el('h3', null, '👕 ' + t('avatar')));
    var nick = el('input'); nick.value = localStorage.getItem('sl_name') || G.myName(); nick.maxLength = 20; sec.appendChild(el('label', null, t('nick'))); sec.appendChild(nick);
    function col(label, key) { sec.appendChild(el('label', null, label)); var i = el('input'); i.type = 'color'; i.value = look[key]; i.style.height = '36px'; i.oninput = function () { look[key] = i.value; }; sec.appendChild(i); }
    col(t('pickSkin'), 'skin'); col(t('pickShirt'), 'shirt'); col(t('pickPants'), 'pants');
    sec.appendChild(el('label', null, t('hat'))); var hs = el('select'); [['none', t('none')], ['cap', t('cap')], ['crown', t('crown')], ['horns', t('horns')]].forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; if (look.hat === a[0]) o.selected = true; hs.appendChild(o); }); hs.onchange = function () { look.hat = hs.value; }; sec.appendChild(hs);
    sec.appendChild(el('label', null, 'Аксессуар')); var ac = el('select'); [['none','Без аксессуара'],['glasses','Очки'],['mask','Маска']].forEach(function(a){var o=el('option',null,a[1]);o.value=a[0];if((look.accessory||'none')===a[0])o.selected=true;ac.appendChild(o);}); ac.onchange=function(){look.accessory=ac.value;}; sec.appendChild(ac);
    sec.appendChild(el('label',null,'Локальная картинка / GIF (не загружается на хостинг; передаётся участникам комнаты)'));var avatarUrl=el('input');avatarUrl.type='url';avatarUrl.placeholder='https://… изображение';avatarUrl.value=look.avatarUrl||'';avatarUrl.maxLength=1800;sec.appendChild(avatarUrl);avatarUrl.oninput=function(){look.avatarUrl=avatarUrl.value.trim();};var avatarFile=el('input');avatarFile.type='file';avatarFile.accept='image/png,image/jpeg,image/webp,image/gif';sec.appendChild(avatarFile);avatarFile.onchange=function(){var f=avatarFile.files&&avatarFile.files[0];if(!f)return;if(f.size>90000){toast('Файл слишком большой (максимум 90 КБ для сетевой синхронизации)','err');avatarFile.value='';return;}var rd=new FileReader();rd.onload=function(){look.avatarUrl=String(rd.result||'');avatarUrl.value='';toast('Картинка добавлена в образ персонажа');};rd.onerror=function(){toast('Не удалось прочитать изображение','err');};rd.readAsDataURL(f);};
    var row = el('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px'; var ok = el('button', 'slg-btn pri', t('save')), cl = el('button', 'slg-btn', t('close')); ok.type = cl.type = 'button';
    ok.onclick=null; ok.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();try{G.saveLook(look);localStorage.setItem('sl_name',nick.value.trim().slice(0,20));toast('✓ '+t('saved'));m.remove();if(typeof onSaved==='function')onSaved(G.myLook(),G.myName());}catch(err){console.error('Character save failed',err);toast('Не удалось сохранить персонажа: '+(err.message||err),'err',5000);}}); cl.onclick=null; cl.addEventListener('click',function(){m.remove();});
    row.appendChild(ok); row.appendChild(cl); sec.appendChild(row); document.body.appendChild(m);
  }

  G.openCharacterEditor = avatarEditor;

  /* ═════════════════ ОТДЕЛЬНАЯ HTML/CSS/JS IDE ═════════════════ */
  G.openCodeIDE = function (project) {
    project = project || null;
    var KEY = 'sl_custom_games_v121';
    function readProjects(){try{var v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(e){return [];} }
    function safeWrite(a){localStorage.setItem(KEY,JSON.stringify(a));}
    var p = project ? Object.assign({},project) : {id:'',title:'Новая игра',html:'',css:'',js:'',engine:'streamlive-studio'};
    var overlay=el('div'); overlay.className='slg-modal'; overlay.style.cssText='position:fixed;inset:0;z-index:2147483640;padding:0;background:#090b12;color:#e8eaf2;display:flex;align-items:stretch;justify-content:stretch;';
    var shell=el('div'); shell.style.cssText='width:100%;height:100%;display:flex;flex-direction:column;background:#0b0d14;border:1px solid #252a3b;overflow:hidden;font:13px system-ui;'; overlay.appendChild(shell);
    var top=el('div'); top.style.cssText='display:flex;align-items:center;gap:10px;padding:12px 16px;background:#151925;border-bottom:1px solid #2b3042;flex-wrap:wrap;';
    var title=el('input');title.value=p.title||'Новая игра';title.placeholder='Название игры';title.style.cssText='min-width:180px;flex:1;background:#202535;color:#fff;border:1px solid #394057;border-radius:8px;padding:10px;font-size:15px;';
    var savedLabel=el('span',null,project&&project.id?'Сохранённый проект':'Новый проект');savedLabel.style.cssText='color:#9ba5bd;font-size:12px';
    var saveBtn=el('button',null,'💾 Сохранить игру');saveBtn.type='button';saveBtn.style.cssText='background:#8c55ff;color:white;border:0;border-radius:10px;padding:13px 22px;font-weight:800;font-size:15px;min-height:48px;cursor:pointer;';
    var closeBtn=el('button',null,'✕');closeBtn.type='button';closeBtn.style.cssText='background:#252b3b;color:white;border:1px solid #3b4358;border-radius:9px;padding:10px 14px;cursor:pointer;';
    top.appendChild(title);top.appendChild(savedLabel);top.appendChild(saveBtn);top.appendChild(closeBtn);shell.appendChild(top);
    var tabbar=el('div');tabbar.style.cssText='display:flex;gap:6px;padding:8px 12px;background:#111520;border-bottom:1px solid #272d3c;';
    var work=el('div');work.style.cssText='display:flex;flex:1;min-height:0;';
    var editorWrap=el('div');editorWrap.style.cssText='display:flex;flex:1;min-width:0;overflow:hidden;background:#0b0d14;';
    var gutter=el('div');gutter.style.cssText='flex:0 0 48px;overflow:hidden;padding:18px 10px 18px 0;text-align:right;background:#10131c;color:#64718b;border-right:1px solid #252b3b;font:13px/1.6 Consolas,Monaco,monospace;user-select:none;';
    var editor=el('textarea');editor.spellcheck=false;editor.wrap='off';editor.style.cssText='flex:1;min-width:0;width:100%;resize:none;border:0;outline:none;padding:18px;background:#0b0d14;color:#dce4ff;font:13px/1.6 Consolas,Monaco,monospace;tab-size:2;white-space:pre;overflow:auto;';
    editorWrap.appendChild(gutter);editorWrap.appendChild(editor);
    var previewWrap=el('div');previewWrap.style.cssText='display:none;flex:1;min-width:0;border-left:1px solid #292f40;background:#10131d;flex-direction:column;';
    var previewTitle=el('div',null,'Тест — только после сохранения проекта');previewTitle.style.cssText='padding:10px 12px;color:#b9c3d9;border-bottom:1px solid #292f40;';
    var preview=el('iframe');preview.setAttribute('sandbox','allow-scripts');preview.style.cssText='flex:1;width:100%;border:0;background:#fff;';previewWrap.appendChild(previewTitle);previewWrap.appendChild(preview);
    work.appendChild(editorWrap);work.appendChild(previewWrap);shell.appendChild(work);
    var foot=el('div');foot.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-top:1px solid #292f40;background:#151925;';
    var hint=el('span',null,'HTML · CSS · JavaScript · кодовый проект StreamLive');hint.style.cssText='flex:1;color:#98a3ba;';
    var stats=el('span',null,'Строк: 1 · Символов: 0');stats.style.cssText='color:#8190aa;font:11px Consolas,monospace;white-space:nowrap;';
    var previewBtn=el('button',null,'▶ Тест сохранённой игры');previewBtn.type='button';previewBtn.style.cssText='background:#263247;color:#fff;border:1px solid #40506b;border-radius:9px;padding:10px 14px;cursor:pointer;';previewBtn.disabled=!project||!project.id;
    foot.appendChild(hint);foot.appendChild(stats);foot.appendChild(previewBtn);shell.appendChild(foot);
    var current='html',dirty=false,hasSaved=!!(project&&project.id),previewVisible=false;
    hint.textContent='IDE: HTML/CSS/JS поверх движка Studio. Персонаж: game.setCharacter({style:\'human\'|\'pixel\'|\'robot\'|\'slime\'|\'block\'}) — цвета и шапка игрока сохраняются. Пиксели: {style:\'pixel\',pixels:{w:16,h:24,data:[\'...\']}} где S=кожа T=футболка P=штаны.';
    function refreshEditorStats(){var lines=editor.value.split('\n').length;gutter.innerHTML=Array.from({length:lines},function(_,i){return i+1;}).join('<br>');stats.textContent='Строк: '+lines+' · Символов: '+editor.value.length;gutter.scrollTop=editor.scrollTop;}
    function switchTab(k){current=k;editor.value=p[k]||'';tabbar.querySelectorAll('button').forEach(function(b){b.style.background=b.dataset.tab===k?'#55358d':'#202535';b.style.color='#fff';});refreshEditorStats();editor.focus();}
    [['html','HTML'],['css','CSS'],['js','JavaScript']].forEach(function(a){var b=el('button',null,a[1]);b.type='button';b.dataset.tab=a[0];b.style.cssText='border:0;border-radius:8px;padding:9px 14px;background:#202535;color:white;cursor:pointer;';b.onclick=function(){p[current]=editor.value;switchTab(a[0]);};tabbar.appendChild(b);});
    function sourceDoc(){return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%;font-family:system-ui;background:#111;color:#fff}'+(p.css||'')+'</style></head><body>'+(p.html||'')+'<script>try{'+(p.js||'')+'}catch(e){document.body.insertAdjacentHTML("beforeend","<pre style=\"color:#c00\">"+String(e)+"</pre>")}</scr'+'ipt></body></html>';}
    function saveProject(){p[current]=editor.value;p.title=(title.value.trim()||'Моя игра').slice(0,80);p.html=p.html||'';p.css=p.css||'';p.js=p.js||'';p.updated=Date.now();p.mode=p.mode||'2d';var a=readProjects(),i=p.id?a.findIndex(function(x){return x.id===p.id;}):-1;if(i>=0)a[i]=p;else{p.id='html-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);a.push(p);}try{safeWrite(a);hasSaved=true;previewBtn.disabled=false;savedLabel.textContent='✓ Сохранено локально';savedLabel.style.color='#71d9a1';hint.textContent='Сохранено в «Мои игры». Предпросмотр доступен после сохранения.';dirty=false;return true;}catch(err){savedLabel.textContent='Ошибка сохранения';hint.textContent='Не удалось сохранить: '+(err.message||err);return false;}}
    saveBtn.onclick=function(e){e.preventDefault();e.stopPropagation();if(saveProject())toast('✓ Игра сохранена в «Мои игры»');};
    previewBtn.onclick=function(e){e.preventDefault();e.stopPropagation();if(!hasSaved){toast('Сначала сохрани игру');return;}p[current]=editor.value;var latest=readProjects().find(function(x){return x.id===p.id;});if(!latest){toast('Сначала сохрани игру');return;}previewWrap.style.display='flex';previewVisible=true;preview.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%;font-family:system-ui;background:#111;color:#fff}'+(latest.css||'')+'</style></head><body>'+(latest.html||'')+'<script>try{'+(latest.js||'')+'}catch(e){document.body.insertAdjacentHTML("beforeend","<pre style=\"color:#c00\">"+String(e)+"</pre>")}</scr'+'ipt></body></html>';};
    closeBtn.onclick=function(){p[current]=editor.value;if(dirty&&confirm('Закрыть IDE и потерять несохранённые изменения?'))overlay.remove();else if(!dirty)overlay.remove();};editor.oninput=function(){p[current]=editor.value;dirty=true;refreshEditorStats();if(hasSaved){previewBtn.disabled=false;hint.textContent='Изменения не сохранены. Сохрани проект, чтобы обновить предпросмотр.';}};editor.onscroll=function(){gutter.scrollTop=editor.scrollTop;};editor.onkeydown=function(e){if(e.key==='Tab'){e.preventDefault();var a=editor.selectionStart,b=editor.selectionEnd;editor.setRangeText('  ',a,b,'end');editor.dispatchEvent(new Event('input',{bubbles:true}));}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveBtn.click();}};
    // Тройная песочница HTML | CSS | JS (как VS Code панели)
    try {
      var triple = document.createElement('div');
      triple.className = 'sl-ide-triple';
      triple.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;flex:1;min-height:280px;';
      function makePane(lang, val) {
        var wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;min-height:0;border:1px solid #ffffff18;border-radius:10px;overflow:hidden;background:#0e1018';
        var lab = document.createElement('div');
        lab.textContent = lang.toUpperCase();
        lab.style.cssText = 'padding:6px 10px;font-size:11px;opacity:.75;background:#ffffff08;letter-spacing:.04em';
        var ta = document.createElement('textarea');
        ta.value = val || '';
        ta.spellcheck = false;
        ta.style.cssText = 'flex:1;min-height:220px;resize:none;border:0;outline:none;padding:10px;background:transparent;color:#e8ecff;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
        ta.oninput = function () { p[lang] = ta.value; dirty = true; if (editor && current === lang) editor.value = ta.value; };
        wrap.appendChild(lab); wrap.appendChild(ta); wrap._ta = ta; return wrap;
      }
      var paneHtml = makePane('html', p.html), paneCss = makePane('css', p.css), paneJs = makePane('js', p.js);
      triple.appendChild(paneHtml); triple.appendChild(paneCss); triple.appendChild(paneJs);
      // Prefer triple over single editor if wide enough
      if (editor && editor.parentNode) {
        var parent = editor.parentNode;
        parent.insertBefore(triple, editor);
        // Keep single editor in sync when switching tabs still works
        var syncFromTriple = function () {
          p.html = paneHtml._ta.value; p.css = paneCss._ta.value; p.js = paneJs._ta.value;
          if (current === 'html') editor.value = p.html;
          if (current === 'css') editor.value = p.css;
          if (current === 'js') editor.value = p.js;
        };
        var oldSave = saveBtn.onclick;
        saveBtn.onclick = function (e) { syncFromTriple(); if (oldSave) return oldSave.call(this, e); };
        var oldPrev = previewBtn.onclick;
        previewBtn.onclick = function (e) { syncFromTriple(); if (oldPrev) return oldPrev.call(this, e); };
      }
    } catch (e) { console.warn('IDE triple pane', e); }
    switchTab('html');document.body.appendChild(overlay);editor.focus();
  };

  /* ═════════════════ ХАБ ИГР ═════════════════ */
  var ICON = { game: '🎮', model: '🧩' };
  function thumbBg(id) { var c = ['#8e5cff', '#d24ccf', '#2f8bff', '#12b886', '#f08c00', '#e8590c']; var a = c[id % c.length], b = c[(id * 3 + 1) % c.length]; return 'linear-gradient(135deg,' + a + ',' + b + ')'; }

  function launch(game, mode, extra) {
    api('game_get', { params: { id: game.id } }).then(function (r) {
      if (!r || !r.ok) { toast(r && r.error || t('err')); return; }
      if (G.hubRoot) G.hubRoot.style.display = 'none';
      G.play(Object.assign({ data: r.game.data, gameId: game.id, title: r.game.title, mode: mode, onExit: function () { if (G.hubRoot) G.hubRoot.style.display = ''; if (G.hubRefresh) G.hubRefresh(); } }, extra || {}));
    });
  }

  function hostSetup(game) {
    var modal=el('div','slg-modal'), sec=el('section');modal.appendChild(sec);G.injectStyle();
    var savedMode='public';
    try { savedMode = localStorage.getItem('sl_host_server_mode') || 'public'; } catch (e) {}
    var savedCfg = G.peerConfig ? G.peerConfig() : {};
    sec.appendChild(el('h3',null,'🌐 Настройка комнаты'));
    sec.appendChild(el('p',null,'Выбери, как запускать мультиплеер. Комната использует выбранную игру из Studio.'));
    sec.appendChild(el('label',null,'Режим сервера'));
    var serverMode=el('select');
    [['public','Публичный PeerJS (облако, без своего адреса)'],['custom','Собственный PeerJS-сервер']].forEach(function(a){var o=el('option',null,a[1]);o.value=a[0];if(a[0]===savedMode)o.selected=true;serverMode.appendChild(o);});
    sec.appendChild(serverMode);
    var customInfo=el('div',null,'');customInfo.style.cssText='font-size:12px;opacity:.78;margin:6px 0;line-height:1.4';sec.appendChild(customInfo);
    function refreshInfo(){
      if(serverMode.value==='public'){
        customInfo.textContent='Публичный режим: используется стандартный сигнальный сервер PeerJS. Отдельный backend StreamLive для списка комнат не подключён — комната создаётся по PeerJS ID. Другие игроки подключаются по этому ID (кнопка «Подключиться» в хабе).';
      } else {
        var h = (savedCfg && savedCfg.host) ? (savedCfg.host + (savedCfg.port ? (':' + savedCfg.port) : '')) : '(не настроен)';
        customInfo.textContent='Собственный сервер: ' + h + '. Настрой host/port/path в «Сервер PeerJS». Если сервер недоступен, комната не откроется — будет показана ошибка.';
      }
    }
    refreshInfo();
    serverMode.onchange=function(){ try{localStorage.setItem('sl_host_server_mode', serverMode.value);}catch(e){} refreshInfo(); };
    var cfgBtn=el('button','slg-btn','⚙ Настроить свой PeerJS-сервер');cfgBtn.type='button';cfgBtn.onclick=function(){G.showNetSettings(); setTimeout(function(){ savedCfg = G.peerConfig ? G.peerConfig() : {}; refreshInfo(); }, 400);};sec.appendChild(cfgBtn);
    var testBtn=el('button','slg-btn','🔌 Проверить соединение');testBtn.type='button';
    var testRes=el('div',null,'');testRes.style.cssText='font-size:12px;margin:4px 0;min-height:18px';sec.appendChild(testBtn);sec.appendChild(testRes);
    testBtn.onclick=function(){
      testRes.textContent='Проверка…';
      var cfg = serverMode.value==='public' ? {} : (G.peerConfig ? G.peerConfig() : {});
      if(serverMode.value==='custom' && !(cfg && cfg.host)){ testRes.textContent='❌ Сначала укажи адрес своего сервера'; return; }
      if(typeof G._testPeerServer==='function'){
        G._testPeerServer(cfg).then(function(r){ testRes.textContent=(r.ok?'✅ Сервер доступен':'❌ Недоступен')+' — '+(r.url||'')+(r.err?(' ('+r.err+')'):''); });
      } else { testRes.textContent='Проверка: конфигурация принята (полный тест PeerJS доступен из сетевых настроек).'; }
    };
    sec.appendChild(el('label',null,'Название комнаты'));var name=el('input');name.value=(game.title||'Игра').slice(0,40)+' — комната';name.maxLength=60;sec.appendChild(name);
    sec.appendChild(el('label',null,'Максимум игроков'));var cap=el('select');[2,4,6,8,10,12,16].forEach(function(n){var o=el('option',null,String(n)+' игроков');o.value=n;if(n===8)o.selected=true;cap.appendChild(o);});sec.appendChild(cap);
    sec.appendChild(el('p',null,'После создания комнаты появится PeerJS ID для приглашения. Публичный каталог комнат StreamLive пока не реализован на сервере — используй ID.'));
    var row=el('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:12px';
    var start=el('button','slg-btn pri','🚀 Создать комнату'),cancel=el('button','slg-btn','Отмена');start.type=cancel.type='button';
    row.appendChild(start);row.appendChild(cancel);sec.appendChild(row);
    cancel.onclick=function(){modal.remove();};
    start.onclick=function(){
      var cfg=G.peerConfig?G.peerConfig():{};
      if(serverMode.value==='custom'&&!(cfg&&cfg.host)){toast('Сначала настрой адрес своего PeerJS сервера','err',4000);G.showNetSettings();return;}
      try{localStorage.setItem('sl_host_server_mode', serverMode.value);}catch(e){}
      var opts={hostName:(name.value.trim()||game.title||'Host').slice(0,20),maxPlayers:Math.max(2,Math.min(16,Number(cap.value)||8)),roomName:(name.value.trim()||game.title||'Комната').slice(0,60),peerConfig:serverMode.value==='public'?{}:cfg};
      modal.remove();
      launch(game,'host',opts);
    };
    modal.addEventListener('click',function(e){if(e.target===modal)modal.remove();});
    document.body.appendChild(modal);
  }
  G.hostSetup = hostSetup;
  G.launchGame = launch;
  function openEditor(game) {
    var go = function (data, id, title, desc, kind) { if (G.hubRoot) G.hubRoot.style.display = 'none'; G.openStudio({ id: id, title: title, desc: desc, kind: kind, data: data, onExit: function () { if (G.hubRoot) G.hubRoot.style.display = ''; if (G.hubRefresh) G.hubRefresh(); } }); };
    if (!game) return go(W.defaultWorld(), 0, t('titleDef'), '', 'game');
    if (game.newModel) return go({ v: 1, parts: [W.part('block', [0, 2, 0], [8, 4, 8])], settings: {}, sky: 'day' }, 0, t('titleDef'), '', 'model');
    api('game_get', { params: { id: game.id } }).then(function (r) { if (r && r.ok) go(r.game.data, game.id, r.game.title, r.game.description, r.game.kind); else toast(r && r.error || t('err')); });
  }

  G.openHub = function (tab) {
    injectStyle(); G.injectStyle();
    var host = document.getElementById('pane-body') || document.body;
    var html = '<div class="card" style="padding:12px 14px"><div class="slh" id="slh"></div></div>';
    if (typeof showInPane === 'function') showInPane(html); else host.innerHTML = html;
    var box = document.getElementById('slh'); G.hubRoot = box.parentNode;
    try { setDetailTitle('🎮 ' + t('hub')); } catch (e) {}
    var cur = tab || 'market', kind = '', sort = 'new', q = '';
    function draw() {
      box.innerHTML = '';
      var bar = el('div', 'slh-bar'), quick = el('div'); quick.style.cssText='display:flex;gap:6px;flex-wrap:wrap;width:100%;margin-bottom:5px';
      function hubAction(label, fn){var b=el('button','slh-pill',label);b.type='button';b.style.cssText='min-height:40px;touch-action:manipulation;pointer-events:auto';b.onclick=null;b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();try{fn();}catch(err){console.error('Games hub action failed',err);toast('Не удалось выполнить действие: '+(err.message||err),'err',5000);}});quick.appendChild(b);return b;}
      hubAction('＋ Новая игра',function(){openEditor(null);}); hubAction('🧩 Новая модель',function(){openEditor({newModel:true});}); hubAction('👤 Персонаж',avatarEditor);
      bar.appendChild(quick);
      var tabs = el('div', 'slh-tabs'); bar.appendChild(tabs);
      [['market', '🏪 ' + t('market')], ['mine', '🧱 ' + t('mine')], ['rooms', '🌐 ' + t('rooms')]].forEach(function (p) { var b = el('button', cur === p[0] ? 'on' : '', p[1]); b.type = 'button'; b.style.touchAction='manipulation'; b.onclick = function () { cur = p[0]; draw(); }; tabs.appendChild(b); });
      var sp = el('span'); sp.style.flex = '1'; bar.appendChild(sp);
      [['⚙', t('netSettings'), netSettings], ['❓', t('help'), netHelp]].forEach(function (p) { var b = el('button', 'slh-pill', p[0]); b.title = p[1]; b.type = 'button'; b.onclick = p[2]; bar.appendChild(b); });
      box.appendChild(bar);
      var body = el('div'); box.appendChild(body);
      if (cur === 'market') drawMarket(body); else if (cur === 'mine') drawMine(body); else drawRooms(body);
    }
    G.hubRefresh = draw;

    function drawMarket(body) {
      var bar = el('div', 'slh-bar');
      var ks = el('select', 'slh-pill'); [['', t('all')], ['game', t('games')], ['model', t('models')]].forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; if (kind === a[0]) o.selected = true; ks.appendChild(o); }); ks.onchange = function () { kind = ks.value; draw(); };
      var ss = el('select', 'slh-pill'); [['new', t('sortNew')], ['popular', t('sortPop')], ['top', t('sortTop')]].forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; if (sort === a[0]) o.selected = true; ss.appendChild(o); }); ss.onchange = function () { sort = ss.value; draw(); };
      var qi = el('input'); qi.className = 'slh-pill'; qi.placeholder = t('search'); qi.value = q; qi.style.minWidth = '120px'; qi.onkeydown = function (e) { if (e.key === 'Enter') { q = qi.value.trim(); draw(); } };
      bar.appendChild(ks); bar.appendChild(ss); bar.appendChild(qi); body.appendChild(bar);
      var grid = el('div', 'slh-grid'); body.appendChild(el('div')).style.height = '8px'; body.appendChild(grid); grid.appendChild(el('div', 'slh-empty', t('loading')));
      api('market_list', { params: { kind: kind, sort: sort, q: q, limit: 40 } }).then(function (r) {
        grid.innerHTML = '';
        if (!r || !r.ok) { grid.appendChild(el('div', 'slh-empty', (r && r.error) || t('err'))); return; }
        if (!r.server_id) { grid.appendChild(el('div', 'slh-empty', t('noServer'))); return; }
        if (!r.items.length) { grid.appendChild(el('div', 'slh-empty', t('emptyMarket'))); return; }
        r.items.forEach(function (g) { grid.appendChild(card(g, r.can_manage, true)); });
      });
    }
    function card(g, canManage, inMarket) {
      var c = el('div', 'slh-card'), th = el('div', 'slh-thumb', ICON[g.kind] || '🎮'); th.style.background = thumbBg(g.id); c.appendChild(th);
      var h = el('h4'); h.appendChild(document.createTextNode(g.title)); if (g.featured) h.appendChild(el('span', 'slh-badge', '★')); if (g.live_rooms) h.appendChild(el('span', 'slh-badge', '● ' + g.live_rooms + ' ' + t('live'))); c.appendChild(h);
      c.appendChild(el('div', 'meta', (g.owner ? t('by') + ' ' + g.owner + ' · ' : '') + g.parts + ' ' + t('parts') + ' · ▶ ' + g.plays + ' · ♥ ' + g.likes));
      if (g.description) c.appendChild(el('div', 'desc', g.description));
      var act = el('div', 'slh-act');
      function B(txt, fn, cls) { var b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; act.appendChild(b); return b; }
      if (g.kind === 'game') { B('▶ ' + t('play'), function () { launch(g, 'solo'); }, 'pri'); B('🌐 ' + t('host'), function () { hostSetup(g); }); }
      if (inMarket) { var lb = B((g.liked ? '♥' : '♡') + ' ', function () { api('game_like', { method: 'POST', body: { id: g.id, on: g.liked ? 0 : 1 } }).then(function (r) { if (r && r.ok) { g.liked = r.liked; g.likes = r.likes; draw(); } }); }); }
      B('⧉ ' + t('copy'), function () { api('game_clone', { method: 'POST', body: { id: g.id } }).then(function (r) { toast(r && r.ok ? t('copied') : (r && r.error) || t('err')); }); });
      if (canManage && inMarket) { B('★', function () { api('market_feature', { method: 'POST', body: { game_id: g.id, on: g.featured ? 0 : 1 } }).then(draw); }).title = t('feature'); B('✕', function () { api('market_publish', { method: 'POST', body: { game_id: g.id, on: 0 } }).then(draw); }).title = t('unpublish'); }
      c.appendChild(act); return c;
    }
    function drawMine(body) {
      var grid = el('div', 'slh-grid'); body.appendChild(el('div')).style.height = '8px'; body.appendChild(grid); grid.appendChild(el('div', 'slh-empty', t('loading')));
      api('games_mine').then(function (r) {
        grid.innerHTML = ''; if (!r || !r.ok) { grid.appendChild(el('div', 'slh-empty', (r && r.error) || t('err'))); return; }
        if (!r.games.length) { grid.appendChild(el('div', 'slh-empty', t('emptyMine'))); return; }
        r.games.forEach(function (g) {
          var c = card(g, false, false); var act = c.querySelector('.slh-act');
          function B(txt, fn, cls) { var b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; act.appendChild(b); return b; }
          B('✏ ' + t('edit'), function () { openEditor(g); });
          if (r.can_manage) B(g.listed ? '🏪✓ ' + t('unpublish') : '🏪 ' + t('publish'), function () { api('market_publish', { method: 'POST', body: { game_id: g.id, on: g.listed ? 0 : 1 } }).then(function (x) { toast(x && x.ok ? (g.listed ? t('unpublish') : t('listed')) : (x && x.error) || t('err')); draw(); }); });
          B('🗑', function () { if (confirm(t('delAsk'))) api('game_delete', { method: 'POST', body: { id: g.id } }).then(draw); }, '').title = t('del');
          grid.appendChild(c);
        });
      });
    }
    function drawRooms(body) {
      var bar = el('div', 'slh-bar'), ci = el('input'); ci.className = 'slh-pill'; ci.placeholder = t('joinCode'); ci.maxLength = 8; ci.style.textTransform = 'uppercase'; var jb = el('button', 'slh-pill', t('join')), av = el('button', 'slh-pill', '👤 Персонаж'); jb.type = av.type = 'button'; av.onclick = avatarEditor; av.title = 'Настроить персонажа';
      jb.onclick = function () { var code = ci.value.trim().toUpperCase(); if (code.length >= 4) joinRoom(code); }; ci.onkeydown = function (e) { if (e.key === 'Enter') jb.onclick(); }; bar.appendChild(ci); bar.appendChild(jb); bar.appendChild(av); body.appendChild(bar);
      var grid = el('div', 'slh-grid'); body.appendChild(el('div')).style.height = '8px'; body.appendChild(grid); grid.appendChild(el('div', 'slh-empty', t('loading')));
      api('rooms_list').then(function (r) {
        grid.innerHTML = ''; if (!r || !r.ok || !r.rooms.length) { grid.appendChild(el('div', 'slh-empty', t('noRooms'))); return; }
        r.rooms.forEach(function (rm) {
          var c = el('div', 'slh-card'); c.appendChild(el('h4', null, '🌐 ' + rm.title)); c.appendChild(el('div', 'meta', rm.host + ' · ' + rm.players + '/' + rm.max + ' · ' + rm.code));
          var act = el('div', 'slh-act'), b = el('button', 'pri', '▶ ' + t('join')); b.type = 'button'; b.onclick = function () { joinRoom(rm.code, rm.peer_id); }; act.appendChild(b); c.appendChild(act); grid.appendChild(c);
        });
      });
    }
    function joinRoom(code, peerId) {
      if (G.hubRoot) G.hubRoot.style.display = 'none';
      G.play({ data: W.defaultWorld(), mode: 'join', code: code, peerId: peerId, onExit: function () { if (G.hubRoot) G.hubRoot.style.display = ''; draw(); } });
    }
    draw();
  };
})();
