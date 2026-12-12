'use strict';
/* StreamTalk v2 — расширения: настройки, 3 аккаунта, сервисы, аутентификатор, форум, музыка, игры,
   истории/запись видео/оригинальный звук, новый чат, эмодзи, индикатор связи. */
(function(){
if(!window.ST)return;
const {S,DB,ls,rq,esc,abs,fmt,ic,toast,sheet,authSheet,pushPage,popPage,head,openExternal,setTab,pickMirror,MIRRORS,prefs,paintIcons}=ST;
const E=ST.ext;const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const sl=window.sl||{};const stage=()=>ST.stage();
const API='/api/native_streamtalk.php';
const norm=r=>{if(r.network)return{ok:false,network:true,error:r.error||'Нет соединения'};if(r.notJson)return{ok:false,error:'Сервер вернул не JSON',status:r.status};
  const d=r.data,ok=!!(r.ok&&d&&d.ok!==false);return{ok,data:d,status:r.status,error:ok?null:(d&&d.error)||'Ошибка '+r.status}};
const toB64=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(new Error('Не удалось прочитать файл'));r.readAsDataURL(f)});
async function upload(path,query,fields,file){
  if(sl.upload){const b64=await toB64(file);return norm(await sl.upload({base:S.base,path,query,fields,apiKey:S.key,file:{name:file.name||'media',type:file.type,b64}}))}
  try{const fd=new FormData();for(const k in fields)fd.append(k,fields[k]);fd.append('media',file,file.name||'media');const u=new URL(path,S.base);for(const k in(query||{}))u.searchParams.set(k,query[k]);
    const res=await fetch(u,{method:'POST',body:fd,credentials:'include',headers:S.key?{'X-API-KEY':S.key}:{}});const d=await res.json();const ok=res.ok&&d&&d.ok!==false;return{ok,data:d,error:ok?null:(d&&d.error)||'Ошибка '+res.status}}catch(e){return{ok:false,network:true,error:'Нет соединения'}}}
const page=(title,build)=>pushPage(root=>{root.innerHTML=head(title,true)+'<div class="pbody"></div>';$('[data-back]',root).onclick=popPage;return build($('.pbody',root),root)});

/* ===== Индикатор связи (как в TikTok) ===== */
const net={fails:0,slow:0,state:'ok',bar:null,t:0};
function bar(){if(!net.bar){net.bar=document.createElement('div');net.bar.id='netbar';net.bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:90;text-align:center;font-size:13px;padding:calc(6px + env(safe-area-inset-top)) 10px 6px;transition:transform .25s;transform:translateY(-110%);cursor:pointer';document.body.appendChild(net.bar);net.bar.onclick=()=>{ST.setTab(ST.S.tab)}}return net.bar}
function show(txt,bg){const b=bar();b.textContent=txt;b.style.background=bg;b.style.transform='translateY(0)'}
function hide(){if(net.bar)net.bar.style.transform='translateY(-110%)'}
net.ok=ms=>{const was=net.state;net.fails=0;if(ms>4500){net.slow++}else net.slow=Math.max(0,net.slow-1);
  if(net.slow>=2){net.state='weak';show('Плохое соединение — возможны обрывы','#b36b00')}
  else{net.state='ok';if(was==='off'||was==='weak'){show('Соединение восстановлено','#1a8f4c');clearTimeout(net.t);net.t=setTimeout(hide,2200)}else hide()}};
net.fail=()=>{net.fails++;if(net.fails>=2||!navigator.onLine){net.state='off';show('Нет соединения с интернетом · нажмите, чтобы повторить','#a8142f')}else{net.state='weak';show('Плохое соединение — повторяем…','#b36b00')}};
window.addEventListener('offline',()=>{net.state='off';show('Нет соединения с интернетом · нажмите, чтобы повторить','#a8142f')});
window.addEventListener('online',()=>{net.fails=0;net.slow=0;net.state='off';show('Соединение восстановлено','#1a8f4c');clearTimeout(net.t);net.t=setTimeout(hide,2200);ST.pollUnread()});
E.net=net;

/* ===== Аккаунты (до 3) ===== */
const accounts=()=>ls.get('accounts',[]);
E.accountSaved=d=>{if(!d||!d.user)return;let a=accounts().filter(x=>+x.id!==+d.user.id);
  a.unshift({id:d.user.id,username:d.user.username,key:d.api_key||'',sid:d.session_id||'',sname:d.session_name||'',avatar:d.user.avatar_url||''});ls.set('accounts',a.slice(0,3))};
E.addAccount=()=>{if(accounts().length>=3)return toast('Максимум 3 аккаунта — удалите один');authSheet()};
async function switchTo(id){const a=accounts().find(x=>+x.id===+id);if(!a)return;
  if(sl.clearCookies)await sl.clearCookies(S.base);if(a.sid&&a.sname&&sl.persistSession)await sl.persistSession(S.base,a.sname,a.sid);
  S.user={id:a.id,username:a.username,avatar_url:a.avatar};S.key=a.key;ls.set('user',S.user);ls.set('key',S.key);
  toast('Аккаунт: '+a.username);E.afterLogin();ST.pollUnread();while($('.page[data-pg]',stage()))popPage();setTab('home')}
async function removeAcc(id){const cur=S.user&&+S.user.id===+id;ls.set('accounts',accounts().filter(x=>+x.id!==+id));
  if(cur){await ST.logout();const n=accounts()[0];if(n)switchTo(n.id)}}
E.afterLogin=async()=>{if(!S.user)return;E.claimDaily();const r=await rq(API,{method:'POST',body:{action:'heartbeat'}});
  if(r.ok&&r.data){if(r.data.restored)toast('Аккаунт восстановлен — с возвращением!');if(r.data.username&&S.user.username!==r.data.username){S.user.username=r.data.username;ls.set('user',S.user)}}};

/* ===== Настройки ===== */
async function pingBase(b){const t0=Date.now();try{if(sl.allowMirror)await sl.allowMirror(b);
  if(sl.fetch){const r=await sl.fetch({base:b,path:'/api/native_ping.php',timeout:8000});return r.network?-1:(r.ok||r.data?Date.now()-t0:-1)}
  const res=await fetch(b+'/api/native_ping.php',{cache:'no-store'});return res.ok?Date.now()-t0:-1}catch(_){return -1}}
E.settings=()=>page('Настройки',(body)=>{
  const draw=()=>{const mode=ls.get('mirrorMode','auto');const custom=ls.get('mirrorsCustom',[]);const mirrors=MIRRORS.concat(custom);const acc=accounts();
    const polMonths=E._pol&&E._pol.inactive_months||0;
    body.innerHTML='<div class="set">'+
    '<h3>Аккаунты ('+acc.length+'/3)</h3>'+
    (S.user?acc.map(a=>'<div class="it'+(S.user&&+S.user.id===+a.id?' on':'')+'" data-acc="'+a.id+'"><span class="dot"></span><div><b>@'+esc(a.username)+'</b><small>'+(S.user&&+S.user.id===+a.id?'Текущий':'Нажмите, чтобы переключиться')+'</small></div><span data-rm="'+a.id+'" style="color:#fe2c55;padding:6px">'+ic('x')+'</span></div>').join(''):'<div class="it" data-login><div><b>Войти</b></div></div>')+
    (S.user||acc.length?'<div class="it" data-addacc><div><b>+ Добавить аккаунт</b><small>до трёх аккаунтов на устройстве</small></div></div>':'')+
    (S.user?'<h3>Неактивность аккаунта (для всех)</h3><div class="it'+(polMonths!==12?' on':'')+'" data-pol="6"><span class="dot"></span><div><b>6 месяцев без входа</b></div></div><div class="it'+(polMonths===12?' on':'')+'" data-pol="12"><span class="dot"></span><div><b>12 месяцев без входа</b><small>Затем 3 дня на возврат, после чего аккаунт помечается «удалённым», имя освобождается. Данные остаются в базе, вход по email восстановит аккаунт. Админов и модераторов это не касается.</small></div></div>':'')+
    '<h3>Зеркало сервера</h3><div class="it'+(mode==='auto'?' on':'')+'" data-mir="auto"><span class="dot"></span><div><b>Автоматически</b><small>Самое быстрое из доступных</small></div></div>'+
    mirrors.map(m=>'<div class="it'+(mode==='manual'&&S.base===m?' on':'')+'" data-mir="'+esc(m)+'"><span class="dot"></span><div><b>'+esc(m.replace(/^https?:\/\//,''))+'</b><small class="pg" data-p="'+esc(m)+'">проверяем…</small></div>'+(custom.includes(m)?'<span data-delm="'+esc(m)+'" style="color:#fe2c55;padding:6px">'+ic('x')+'</span>':'')+'</div>').join('')+
    '<input class="field" id="cm" placeholder="Своё зеркало: https://example.com"><div class="it" data-addm><div><b>Добавить зеркало</b></div></div>'+
    '<h3>Внешний вид</h3><div class="it" data-glass><div><b>Жидкое стекло</b><small>Размытое стекло в интерфейсе</small></div><span class="sw'+(prefs.glass?' on':'')+'"></span></div>'+
    '<h3>Эфиры (PeerJS)</h3><input class="field" id="pc" placeholder="Свой PeerJS-сервер host:port (пусто — по умолчанию)" value="'+esc(ls.get('peerCfg',''))+'"><div class="it" data-pcs><div><b>Сохранить сервер</b></div></div>'+
    '<h3>Воспроизведение</h3><div class="it" data-snd><div><b>Звук в ленте по умолчанию</b></div><span class="sw'+(prefs.sound?' on':'')+'"></span></div>'+
    '<h3>Рекомендации</h3><div class="it" data-onb><div><b>Настроить интересы</b><small>Подберём ленту под вас</small></div></div>'+((S.user&&(S.user.role==='admin'||S.user.is_admin))?'<h3>Администратор</h3><div class="it" data-rkn><div><b>РКН: номера регистрации каналов</b><small>Привязка и импорт списком</small></div></div>':'')+'<h3>Данные</h3><div class="it" data-reset><div><b>Сбросить рекомендации</b><small>Забыть интересы и просмотренное</small></div></div>'+
    '<h3>Сообщество</h3><div class="it" data-cmhub><div><b>Сервер и маркетплейс</b><small>Ссылка / QR / чат / игры</small></div></div>'+
    '<h3>О приложении</h3><div class="it"><div><b>StreamTalk '+esc(window.APP_VERSION||"2.2.0")+'</b><small>OinkTech · Twixoff</small></div></div>'+
    (S.user?'<div class="it" data-lo><div><b style="color:#fe2c55">Выйти из аккаунта</b></div></div>':'')+'</div>';
    $$('.pg',body).forEach(async el=>{const ms=await pingBase(el.dataset.p);el.textContent=ms<0?'недоступно':ms+' мс';el.style.color=ms<0?'#fe2c55':ms<1200?'#4cd07d':'#e0a030'})};
  draw();
  if(S.user)rq(API,{query:{action:'policy_get'}}).then(r=>{if(r.ok&&r.data&&r.data.policy){E._pol=r.data.policy;if(r.data.protected)E._pol.prot=1;draw()}});
  body.addEventListener('click',async e=>{const t=e.target;const g=s=>t.closest(s);
    let x;
    if(x=g('[data-rm]')){e.stopPropagation();return removeAcc(x.dataset.rm).then(draw)}
    if(x=g('[data-acc]'))return switchTo(x.dataset.acc);
    if(g('[data-addacc]'))return E.addAccount();if(g('[data-login]'))return authSheet();
    if(x=g('[data-pol]')){const m=+x.dataset.pol;const r=await rq(API,{method:'POST',body:{action:'policy_set',months:m}});if(!r.ok)return toast(r.error||'Не удалось (сервер не обновлён?)');E._pol={inactive_months:m};toast(m?'Готово: '+m+' мес.':'Выключено');return draw()}
    if(x=g('[data-delm]')){e.stopPropagation();ls.set('mirrorsCustom',ls.get('mirrorsCustom',[]).filter(m=>m!==x.dataset.delm));return draw()}
    if(g('[data-cmhub]')){if(window.ST&&ST.ext&&ST.ext.serverHub)ST.ext.serverHub();return}
    if(x=g('[data-mir]')){const m=x.dataset.mir;if(m==='auto'){ls.set('mirrorMode','auto');await pickMirror();toast('Зеркало: авто → '+S.base)}else{if(sl.allowMirror)await sl.allowMirror(m);S.base=m;ls.set('base',m);ls.set('mirrorMode','manual');toast('Зеркало: '+m.replace(/^https?:\/\//,''))}return draw()}
    if(g('[data-addm]')){let v=($('#cm',body).value||'').trim().replace(/\/+$/,'');if(!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?$/i.test(v))return toast('Нужен адрес вида https://example.com');
      const c=ls.get('mirrorsCustom',[]);if(!c.includes(v)&&!MIRRORS.includes(v))c.push(v);ls.set('mirrorsCustom',c);if(sl.allowMirror)await sl.allowMirror(v);return draw()}
    if(g('[data-onb]'))return E.onboarding(true);if(g('[data-rkn]'))return E.rknAdmin();
    if(g('[data-glass]')){prefs.glass=!prefs.glass;ls.set('prefs',prefs);E.applyGlass();return draw()}
    if(g('[data-pcs]')){ls.set('peerCfg',($('#pc',body).value||'').trim());return toast('Сохранено')}
    if(g('[data-snd]')){prefs.sound=!prefs.sound;ls.set('prefs',prefs);return draw()}
    if(g('[data-reset]')){DB.aff={ch:{},tok:{}};DB.seen={};DB.save();return toast('Рекомендации сброшены')}
    if(g('[data-lo]')){await ST.logout();popPage()}});
});

/* ===== Сервисы (хаб): форум, аутентификатор, музыка, игры, браузер, сайты ===== */
const DEF_SVC=[{id:'vk',title:'ВКонтакте',url:'https://vk.com'},{id:'yt',title:'YouTube',url:'https://www.youtube.com'},{id:'tg',title:'Telegram Web',url:'https://web.telegram.org'},{id:'gh',title:'GitHub',url:'https://github.com'}];
const svcs=()=>{const a=ls.get('services',null);if(a)return a;ls.set('services',DEF_SVC);return DEF_SVC};
const fav=u=>{try{return'https://www.google.com/s2/favicons?domain='+encodeURIComponent(new URL(u).hostname)+'&sz=128'}catch(_){return''}};
function openSvc(url,title){url=String(url||'').trim();if(!url)return;
  if(!/^https?:\/\//i.test(url)){url=/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(url)?'https://'+url:'https://yandex.ru/search/?text='+encodeURIComponent(url)}
  if(sl.openService)return sl.openService({id:url,url,title:title||url});window.open(url,'_blank')}
E.openSvc=openSvc;
E.services=()=>page('Сервисы',(body)=>{let edit=false;
  const draw=()=>{const L=svcs();body.innerHTML='<div style="padding:12px 16px"><input class="field" id="br" placeholder="Браузер: адрес сайта или поиск"></div>'+
    '<div class="svc"><div class="s" data-go="forum"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#5b6cff,#a04bff);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">'+ic('message-square')+'</div>Форум</div>'+
    '<div class="s" data-go="authn"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#1db97a,#0b7a52);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">'+ic('key-round')+'</div>Аутентификатор</div>'+
    '<div class="s" data-go="music"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#fe2c55,#ff8a3d);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">'+ic('music')+'</div>Музыка</div>'+
    '<div class="s" data-go="games"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#25f4ee,#2a6bff);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">'+ic('gamepad-2')+'</div>Игры</div>'+
    '<div class="s" data-go="hist"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#666,#333);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">'+ic('clock')+'</div>История</div>'+
    '<div class="s" data-go="ach"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#ffd60a,#ff9f1c);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">🏆</div>Награды</div>'+
    '<div class="s" data-go="dl"><div style="width:56px;height:56px;border-radius:14px;background:#2a2a2a;margin:0 auto 6px;display:grid;place-items:center">⬇</div>Загрузки</div>'+
    '<div class="s" data-go="ng"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#7b2cfe,#fe2c55);margin:0 auto 6px;display:grid;place-items:center;font-size:14px;color:#fff;font-weight:800">NG</div>Next Gen</div>'+
    '<div class="s" data-go="chal"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#ff006e,#8338ec);margin:0 auto 6px;display:grid;place-items:center;font-size:28px;color:#fff">#</div>Челленджи</div></div>'+
    '<div class="set"><h3>Сайты</h3></div><div class="svc'+(edit?' edit':'')+'">'+L.map(s=>'<div class="s" data-u="'+esc(s.url)+'" data-t="'+esc(s.title)+'"><u data-del="'+esc(s.id)+'">'+ic('x')+'</u><img src="'+esc(fav(s.url))+'" alt="">'+esc(s.title)+'</div>').join('')+'<div class="s" data-add><div style="width:56px;height:56px;border-radius:14px;background:#1c1c1c;margin:0 auto 6px;display:grid;place-items:center;font-size:28px">+</div>Добавить</div></div>'+
    '<p style="text-align:center;color:#666;font-size:12px"><span data-edit style="cursor:pointer">'+(edit?'Готово':'Изменить список')+'</span></p>';
    const br=$('#br',body);br.onkeydown=e=>{if(e.key==='Enter')openSvc(br.value)}};
  draw();
  body.addEventListener('click',e=>{const t=e.target;let x;
    if(x=t.closest('[data-del]')){e.stopPropagation();ls.set('services',svcs().filter(s=>s.id!==x.dataset.del));return draw()}
    if(x=t.closest('[data-go]')){const k=x.dataset.go;const map={authn:'authn',music:'music',games:'games',forum:'forum',hist:'history',ach:'achievements',chal:'challenges',ng:'nextgenHub',dl:'downloads'};const fn=E[map[k]||k]||(ST.ext&&ST.ext[map[k]||k]);if(fn)return fn()}
    if(t.closest('[data-edit]')){edit=!edit;return draw()}
    if(t.closest('[data-add]')){return sheet('Добавить сайт','<div class="modal"><input class="field" id="sn" placeholder="Название"><input class="field" id="su" placeholder="https://…"><button class="btn big" id="sok" style="margin-top:8px">Добавить</button></div>',(el,close)=>{$('#sok',el).onclick=()=>{let u=$('#su',el).value.trim();const n=$('#sn',el).value.trim();if(!u)return;if(!/^https?:\/\//i.test(u))u='https://'+u;const L=svcs();L.push({id:'c'+Date.now(),title:n||u.replace(/^https?:\/\//,''),url:u});ls.set('services',L);close();draw()}})}
    if(x=t.closest('.s[data-u]')&&!edit?t.closest('.s[data-u]'):null)openSvc(x.dataset.u,x.dataset.t)})});

/* ===== Форум (внутри приложения) ===== */
const F=(q)=>rq('/api/native_forum.php',{query:q});
  const cats=()=>page('Форум',async body=>{body.innerHTML='<div class="spin"></div>';const r=await F({action:'categories'});
    if(!r.ok){body.innerHTML='<div class="empty">'+esc(r.error||'Форум недоступен')+'</div>';return}
    const L=r.data.categories||[];body.innerHTML='<div class="set">'+(L.map(c=>'<div class="it" data-c="'+c.id+'" data-t="'+esc(c.title)+'"><div><b>'+esc(c.title)+'</b><small>'+esc(c.description||'')+' · тем: '+(c.threads_count||0)+'</small></div></div>').join('')||'<div class="empty">Разделов пока нет</div>')+'</div>';
    body.onclick=e=>{const x=e.target.closest('[data-c]');if(x)threads(+x.dataset.c,x.dataset.t)}});
  const threads=(cid,title)=>page(title,async body=>{body.innerHTML='<div class="spin"></div>';const draw=async()=>{const r=await F({action:'threads',category_id:cid,limit:40});
      const L=(r.ok&&r.data.threads)||[];body.innerHTML='<div style="padding:12px 16px"><button class="btn big" id="nt">Новая тема</button></div><div class="set">'+(L.map(t=>'<div class="it" data-th="'+t.id+'" data-t="'+esc(t.title)+'"><div><b>'+esc(t.title)+'</b><small>@'+esc(t.author)+' · ответов: '+(t.replies||0)+'</small></div></div>').join('')||'<div class="empty">Тем пока нет</div>')+'</div>';
      $('#nt',body).onclick=()=>{if(ST.needAuth())return;sheet('Новая тема','<div class="modal"><input class="field" id="tt" placeholder="Заголовок"><textarea class="field" id="tm" rows="5" placeholder="Текст" style="border-radius:12px;resize:none"></textarea><button class="btn big" id="tok">Создать</button></div>',(el,close)=>{$('#tok',el).onclick=async()=>{const rr=await rq('/api/native_forum.php',{method:'POST',body:{action:'new_thread',category_id:cid,title:$('#tt',el).value,message:$('#tm',el).value}});if(!rr.ok)return toast(rr.error||'Ошибка');close();toast(rr.data.pending?'Тема отправлена на модерацию':'Тема создана');draw()}})};
      body.onclick=e=>{const x=e.target.closest('[data-th]');if(x)thread(+x.dataset.th,x.dataset.t)}};draw()});
  const thread=(id,title)=>page(title,async body=>{const draw=async()=>{const r=await F({action:'thread',id});if(!r.ok){body.innerHTML='<div class="empty">'+esc(r.error||'Тема недоступна')+'</div>';return}
      const P=r.data.posts||[];body.innerHTML='<div style="padding:8px 14px 80px">'+P.map(p=>'<div class="cm"><div class="a">'+esc((p.author||'?')[0].toUpperCase())+'</div><div style="min-width:0;user-select:text"><small>@'+esc(p.author)+' · '+esc(String(p.created_at||'').slice(0,16))+'</small><div style="white-space:pre-wrap;word-break:break-word">'+ST.fmtMsg(p.message)+'</div></div></div>').join('')+'</div>'+(r.data.thread.is_locked?'<div class="empty">Тема закрыта</div>':'<div class="inp" style="position:sticky;bottom:0"><input id="rp" placeholder="Ответить…"><button class="btn" id="rs">'+ic('send')+'</button></div>');
      const go=async()=>{if(ST.needAuth())return;const v=$('#rp',body).value.trim();if(!v)return;$('#rp',body).value='';const rr=await rq('/api/native_forum.php',{method:'POST',body:{action:'reply',thread_id:id,message:v}});if(!rr.ok)return toast(rr.error||'Ошибка');if(rr.data.pending)toast('Ответ отправлен на модерацию');draw()};
      const b=$('#rs',body);if(b){b.onclick=go;$('#rp',body).onkeydown=e=>{if(e.key==='Enter')go()}}};draw()});
E.forum=()=>cats();E.forumThread=thread;

/* ===== Аутентификатор (TOTP) ===== */
function sha1(bytes){const rol=(n,s)=>(n<<s)|(n>>>(32-s));const l=bytes.length;const w=[];const ml=l*8;const arr=Array.from(bytes);arr.push(0x80);while(arr.length%64!==56)arr.push(0);
  for(let i=7;i>=0;i--)arr.push(i>=4?0:(ml>>>(i*8))&255);
  let h0=0x67452301,h1=0xEFCDAB89,h2=0x98BADCFE,h3=0x10325476,h4=0xC3D2E1F0;
  for(let o=0;o<arr.length;o+=64){const W=new Array(80);for(let i=0;i<16;i++)W[i]=(arr[o+i*4]<<24)|(arr[o+i*4+1]<<16)|(arr[o+i*4+2]<<8)|arr[o+i*4+3];
    for(let i=16;i<80;i++)W[i]=rol(W[i-3]^W[i-8]^W[i-14]^W[i-16],1);let a=h0,b=h1,c=h2,d=h3,e=h4;
    for(let i=0;i<80;i++){let f,k;if(i<20){f=(b&c)|(~b&d);k=0x5A827999}else if(i<40){f=b^c^d;k=0x6ED9EBA1}else if(i<60){f=(b&c)|(b&d)|(c&d);k=0x8F1BBCDC}else{f=b^c^d;k=0xCA62C1D6}
      const t=(rol(a,5)+f+e+k+W[i])|0;e=d;d=c;c=rol(b,30);b=a;a=t}
    h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0}
  const out=[];[h0,h1,h2,h3,h4].forEach(h=>{out.push((h>>>24)&255,(h>>>16)&255,(h>>>8)&255,h&255)});return out}
function hmacSha1(key,msg){let k=Array.from(key);if(k.length>64)k=sha1(k);while(k.length<64)k.push(0);const ip=k.map(b=>b^0x36),op=k.map(b=>b^0x5c);return sha1(op.concat(sha1(ip.concat(Array.from(msg)))))}
function b32(s){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';s=String(s).toUpperCase().replace(/[^A-Z2-7]/g,'');let bits='',out=[];for(const c of s)bits+=A.indexOf(c).toString(2).padStart(5,'0');for(let i=0;i+8<=bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8),2));return out}
function totp(secret,period,digits,now){period=period||30;digits=digits||6;const c=Math.floor((now||Date.now())/1000/period);const msg=[0,0,0,0,(c>>>24)&255,(c>>>16)&255,(c>>>8)&255,c&255];
  const h=hmacSha1(b32(secret),msg);const o=h[19]&15;const bin=((h[o]&0x7f)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3];return String(bin%Math.pow(10,digits)).padStart(digits,'0')}
E._totp=totp;
E.authn=()=>page('Аутентификатор',(body)=>{let timer=0;const L=()=>ls.get('authn',[]);
  const draw=()=>{const a=L();body.innerHTML='<div style="padding:12px 16px"><button class="btn big" id="ad">+ Добавить аккаунт</button></div><div id="codes">'+(a.map(x=>'<div class="conv" data-id="'+x.id+'"><div class="a" style="display:grid;place-items:center;font-size:22px">'+ic('key-round')+'</div><div><b>'+esc(x.issuer||x.account)+'</b><small>'+esc(x.issuer?x.account:'')+'</small></div><div style="text-align:right"><div class="code" style="font-size:24px;font-weight:700;letter-spacing:2px;font-variant-numeric:tabular-nums"></div><small class="left"></small></div><span data-rm="'+x.id+'" style="color:#fe2c55;padding:6px">'+ic('x')+'</span></div>').join('')||'<div class="empty">Добавьте секретный ключ или ссылку otpauth://</div>')+'</div>';
    $('#ad',body).onclick=()=>sheet('Добавить','<div class="modal"><input class="field" id="an" placeholder="Название (например GitHub)"><input class="field" id="ak" placeholder="Секретный ключ или otpauth://…"><button class="btn big" id="aok" style="margin-top:8px">Добавить</button></div>',(el,close)=>{$('#aok',el).onclick=()=>{let key=$('#ak',el).value.trim(),name=$('#an',el).value.trim(),issuer='',period=30,digits=6;
      if(/^otpauth:\/\//i.test(key)){try{const u=new URL(key);const lab=decodeURIComponent(u.pathname.replace(/^\/+/,''));issuer=u.searchParams.get('issuer')||(lab.includes(':')?lab.split(':')[0]:'');name=name||(lab.includes(':')?lab.split(':').slice(1).join(':'):lab);period=+u.searchParams.get('period')||30;digits=+u.searchParams.get('digits')||6;key=u.searchParams.get('secret')||''}catch(_){return toast('Неверная ссылка')}}
      if(b32(key).length<8)return toast('Неверный секретный ключ');const arr=L();arr.push({id:'a'+Date.now(),issuer:issuer||name,account:name,secret:key,period,digits});ls.set('authn',arr);close();draw();tick()}});
    tick()};
  const tick=()=>{const now=Date.now();$$('.conv[data-id]',body).forEach(el=>{const x=L().find(v=>v.id===el.dataset.id);if(!x)return;const p=x.period||30;let c='';try{c=totp(x.secret,p,x.digits,now)}catch(_){c='------'}
    $('.code',el).textContent=c.slice(0,Math.ceil(c.length/2))+' '+c.slice(Math.ceil(c.length/2));const left=p-Math.floor(now/1000)%p;const l=$('.left',el);l.textContent=left+' с';l.style.color=left<=5?'#fe2c55':'#888'})};
  draw();timer=setInterval(()=>{if(!document.body.contains(body)){clearInterval(timer);return}tick()},1000);
  body.addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r){e.stopPropagation();ls.set('authn',L().filter(x=>x.id!==r.dataset.rm));return draw()}
    const c=e.target.closest('.conv[data-id]');if(c){const code=($('.code',c).textContent||'').replace(/\s/g,'');try{navigator.clipboard.writeText(code);toast('Код скопирован')}catch(_){}}});
  return()=>clearInterval(timer)});

/* ===== Музыка ===== */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('stmusic',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbAll=async()=>{try{const d=await idb();return await new Promise(res=>{const q=d.transaction('t').objectStore('t').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})}catch(_){return[]}};
const idbPut=async v=>{try{const d=await idb();d.transaction('t','readwrite').objectStore('t').put(v)}catch(_){}};
const idbDel=async id=>{try{const d=await idb();d.transaction('t','readwrite').objectStore('t').delete(id)}catch(_){}};
const id3Text=(buf)=>{
  if(!buf||!buf.length)return '';
  const enc=buf[0],a=buf.slice(1);
  try{
    if(enc===0)return new TextDecoder('windows-1252').decode(a).replace(/\0/g,' ').trim();
    if(enc===3)return new TextDecoder('utf-8').decode(a).replace(/\0/g,' ').trim();
    if(enc===1||enc===2){
      let b=a;
      if(enc===2){b=new Uint8Array(a.length+(a.length%2));for(let i=0;i<a.length;i+=2){b[i]=a[i+1]||0;b[i+1]=a[i]||0}}
      else if(b[0]===0xfe&&b[1]===0xff){const q=new Uint8Array(b.length-2);for(let i=2;i+1<b.length;i+=2){q[i-2]=b[i+1];q[i-1]=b[i]}b=q}
      else if(b[0]===0xff&&b[1]===0xfe)b=b.slice(2);
      return new TextDecoder('utf-16le').decode(b).replace(/\0/g,' ').trim();
    }
  }catch(_){}
  return '';
};
const blobDataUrl=b=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>resolve('');r.readAsDataURL(b)});
async function readLocalAudioTags(file){
  const out={title:'',artist:'',album:'',art:''};
  try{
    const b=new Uint8Array(await file.slice(0,Math.min(file.size,2*1024*1024+10)).arrayBuffer());
    if(b.length<10||String.fromCharCode(b[0],b[1],b[2])!=='ID3')return out;
    const ver=b[3],flags=b[5],size=((b[6]&127)<<21)|((b[7]&127)<<14)|((b[8]&127)<<7)|(b[9]&127);
    let off=10,limit=Math.min(b.length,10+size);
    if(flags&64){if(ver>=4)off+=((b[10]&127)<<21)|((b[11]&127)<<14)|((b[12]&127)<<7)|(b[13]&127);else off+=4+((b[10]<<24)|(b[11]<<16)|(b[12]<<8)|b[13])}
    while(off+10<=limit){
      const id=String.fromCharCode(b[off],b[off+1],b[off+2],b[off+3]);
      if(!/^[A-Z0-9]{4}$/.test(id))break;
      const fs=ver>=4?((b[off+4]&127)<<21)|((b[off+5]&127)<<14)|((b[off+6]&127)<<7)|(b[off+7]&127):((b[off+4]<<24)|(b[off+5]<<16)|(b[off+6]<<8)|b[off+7]);
      if(fs<=0||off+10+fs>limit)break;
      const d=b.slice(off+10,off+10+fs);
      if(id==='TIT2')out.title=id3Text(d);
      else if(id==='TPE1')out.artist=id3Text(d);
      else if(id==='TALB')out.album=id3Text(d);
      else if(id==='APIC'&&!out.art){
        const enc=d[0];let p=1;while(p<d.length&&d[p]!==0)p++;
        const mime=String.fromCharCode(...d.slice(1,p))||'image/jpeg';p+=1; p+=1;
        if(enc===0||enc===3){while(p<d.length&&d[p]!==0)p++;p++}
        else{while(p+1<d.length&&(d[p]!==0||d[p+1]!==0))p+=2;p+=2}
        if(p<d.length){const blob=new Blob([d.slice(p)],{type:mime});if(blob.size<512*1024)out.art=await blobDataUrl(blob)}
      }
      off+=10+fs;
    }
  }catch(_){}
  return out;
}

const audio=new Audio();audio.preload='auto';let queue=[],qi=-1;

E.music=()=>page('Музыка',async(body)=>{
  let tab='lib',cur=null,qi=0,queue=[],shuffle=false,searchResults={itunes:[],deezer:[]};
  const audio=window.__stAudio||(window.__stAudio=new Audio());
  const fmtT=s=>{s=Math.max(0,s|0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const play=i=>{qi=i;const t=queue[i];if(!t)return;try{audio.src=t.url||(t.blob?URL.createObjectURL(t.blob):'');audio.play().catch(()=>{})}catch(_){}
    if('mediaSession'in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist||'',artwork:t.art?[{src:t.art}]:[]})}catch(_){}
    paintNow();
  };
  audio.onended=()=>{if(shuffle&&queue.length)play(Math.floor(Math.random()*queue.length));else if(qi+1<queue.length)play(qi+1)};
  const paintNow=()=>{
    const n=$('#now',body);if(!n)return;const t=queue[qi];
    if(!t){n.innerHTML='<small style="color:#777">Выберите трек</small>';return}
    const dur=audio.duration||0,cur=audio.currentTime||0,pct=dur?Math.min(100,(cur/dur)*100):0;
    n.innerHTML='<div class="mp-full" style="width:100%"><div style="display:flex;gap:10px;align-items:center"><div class="a" style="width:56px;height:56px;border-radius:10px;flex-shrink:0;'+(t.art?'background-image:url('+esc(t.art)+');background-size:cover':'display:grid;place-items:center')+'">'+(t.art?'':ic('music'))+'</div><div style="flex:1;min-width:0"><b>'+esc(t.title)+'</b><small style="color:#999;display:block">'+esc(t.artist||'')+'</small></div></div><input type="range" data-seek min="0" max="1000" value="'+(pct*10)+'" style="width:100%;margin:8px 0 4px"><div style="display:flex;justify-content:space-between;font-size:11px;color:#888"><span>'+fmtT(cur)+'</span><span>'+fmtT(dur)+'</span></div><div style="display:flex;gap:8px;justify-content:center;margin-top:6px"><button class="btn gh" data-pv>'+ic('skip-back')+'</button><button class="btn" data-pp>'+ic(audio.paused?'play':'pause')+'</button><button class="btn gh" data-nx>'+ic('skip-forward')+'</button><button class="btn gh" data-sh">'+(shuffle?'🔀':'➡️')+'</button></div></div>';
  };
  audio.onplay=()=>{paintNow();try{if(window.sl&&sl.keepAlive)sl.keepAlive(true,(queue[qi]||{}).title)}catch(_){}};
  audio.onpause=()=>{paintNow();try{if(window.sl&&sl.keepAlive)sl.keepAlive(false)}catch(_){}};
  audio.ontimeupdate=()=>{const s=body.querySelector('[data-seek]');if(s&&!s._drag&&audio.duration)s.value=Math.floor((audio.currentTime/audio.duration)*1000)};
  const trackRow=(t,i,preview)=>'<div class="conv" data-i="'+i+'" data-preview="'+(preview?1:0)+'"><div class="a" style="'+(t.art?'background-image:url('+esc(t.art)+');background-size:cover':'display:grid;place-items:center')+'">'+(t.art?'':ic('music'))+'</div><div><b>'+esc(t.title)+'</b><small>'+esc(t.artist||'')+(preview?' · 30с превью':'')+'</small></div></div>';
  const searchOnline=async()=>{
    const q=($('#sq',body)&&$('#sq',body).value||'').trim();if(q.length<2)return toast('Введите запрос');
    toast('Ищем…');
    try{
      const [it,dz]=await Promise.all([
        fetch('https://itunes.apple.com/search?media=music&limit=30&term='+encodeURIComponent(q)).then(r=>r.json()).catch(()=>({results:[]})),
        fetch('https://api.deezer.com/search?limit=30&q='+encodeURIComponent(q)).then(r=>r.json()).catch(()=>({data:[]}))
      ]);
      searchResults.itunes=(it.results||[]).filter(x=>x.previewUrl).map(x=>({id:'i'+x.trackId,title:x.trackName,artist:x.artistName,url:x.previewUrl,art:x.artworkUrl100,preview:1}));
      searchResults.deezer=(dz.data||[]).filter(x=>x.preview).map(x=>({id:'d'+x.id,title:x.title,artist:(x.artist&&x.artist.name)||'',url:x.preview,art:(x.album&&x.album.cover_medium)||'',preview:1}));
      tab='srch';draw();
    }catch(e){toast('Поиск недоступен')}
  };
  const draw=async()=>{
    body.innerHTML='<div class="tabs"><div data-t="lib" class="'+(tab==='lib'?'on':'')+'">Моя музыка</div><div data-t="srch" class="'+(tab==='srch'?'on':'')+'">Поиск</div><div data-t="fav" class="'+(tab==='fav'?'on':'')+'">Избранное</div></div><div id="mc"></div><div id="now" style="position:sticky;bottom:0;background:#111;padding:10px 14px;border-top:1px solid #222;z-index:5"></div>';
    paintNow();const mc=$('#mc',body);
    if(tab==='lib'){
      let L=await idbAll();
      if(window.sl&&sl.music&&sl.music.list){try{const dl=await sl.music.list();if(dl&&dl.length){for(const t of dl){if(!L.find(x=>x.id===t.id)){const row={id:t.id,title:t.title,artist:t.artist,url:t.url,art:t.cover||t.art||''};await idbPut(row);L.push(row)}}}}catch(_){}}
      queue=L;
      mc.innerHTML='<div style="padding:12px 16px"><button class="btn big" id="am">+ Добавить аудио</button><input type="file" id="fi" accept="audio/*" multiple hidden></div>'+(L.map((t,i)=>trackRow(t,i,false)+'').join('')||'<div class="empty">Добавьте треки с устройства</div>');
      $('#am',mc).onclick=async()=>{if(window.sl&&sl.music&&sl.music.import){try{const r=await sl.music.import();if(r&&r.length){for(const t of r)await idbPut({id:t.id||('d'+Date.now()),title:t.title,artist:t.artist,url:t.url,art:t.cover||''});return draw()}}catch(_){ }}$('#fi',mc).click()};
      $('#fi',mc).onchange=async e=>{for(const f of e.target.files){const nm=f.name.replace(/\.[^.]+$/,'');const p=nm.split(' - ');const meta=await readLocalAudioTags(f);const blob=f;await idbPut({id:'t'+Date.now()+Math.random().toString(36).slice(2,6),title:meta.title||(p.length>1?p.slice(1).join(' - '):nm),artist:meta.artist||(p.length>1?p[0]:''),art:meta.art||'',blob:blob,url:URL.createObjectURL(blob)})}draw()};
      mc.onclick=e=>{const rm=e.target.closest('[data-rm]');if(rm){idbDel(rm.dataset.rm);return draw()}const row=e.target.closest('[data-i]');if(row)play(+row.dataset.i)};
    }else if(tab==='srch'){
      const all=[...searchResults.itunes,...searchResults.deezer];
      queue=all;
      mc.innerHTML='<div style="padding:12px 16px;display:flex;gap:8px"><input class="field" id="sq" placeholder="Трек или артист" style="flex:1"><button class="btn" id="sg">Найти</button></div>'+(all.length?all.map((t,i)=>trackRow(t,i,true)).join(''):'<div class="empty">Поиск iTunes / Deezer · 30с превью</div>');
      $('#sg',mc).onclick=searchOnline;$('#sq',mc).onkeydown=e=>{if(e.key==='Enter')searchOnline()};
      mc.onclick=e=>{const row=e.target.closest('[data-i]');if(row)play(+row.dataset.i)};
    }else{
      const fav=JSON.parse(localStorage.getItem('st_music_fav')||'[]');
      queue=fav;mc.innerHTML=fav.length?fav.map((t,i)=>trackRow(t,i,false)).join(''):'<div class="empty">Добавляйте треки в избранное из поиска (долгое нажатие)</div>';
      mc.onclick=e=>{const row=e.target.closest('[data-i]');if(row)play(+row.dataset.i)};
    }
  };
  body.oninput=e=>{const sk=e.target.closest('[data-seek]');if(!sk||!audio.duration)return;sk._drag=1;audio.currentTime=(+sk.value/1000)*audio.duration};
  body.onchange=e=>{const sk=e.target.closest('[data-seek]');if(sk)sk._drag=0};
  body.onclick=e=>{
    const b=e.target.closest('[data-t],[data-pp],[data-pv],[data-nx],[data-sh]');if(!b)return;
    if(b.dataset.t){tab=b.dataset.t;return draw()}
    if(b.dataset.sh){shuffle=!shuffle;return paintNow()}
    if(b.dataset.pp){if(audio.paused)audio.play();else audio.pause();return paintNow()}
    if(b.dataset.pv){if(qi>0)play(qi-1);return}
    if(b.dataset.nx){if(qi+1<queue.length)play(qi+1);else if(shuffle)play(Math.floor(Math.random()*queue.length));return}
  };
  draw();
});


/* load game scripts sequentially */
function loadScripts(urls){
  const run=u=>new Promise((res,rej)=>{
    const s=document.createElement('script');
    s.src=u;s.async=false;
    s.onload=()=>res();
    s.onerror=()=>rej(new Error('Не загрузился: '+u));
    document.head.appendChild(s);
  });
  return urls.reduce((p,u)=>p.then(()=>run(u)),Promise.resolve());
}

E.games=()=>page('Игры',async(body,root)=>{body.innerHTML='<div class="spin"></div>';
  const code=(ST.ext&&ST.ext.community&&ST.ext.community.CM&&ST.ext.community.CM.code)||(ST.ls&&ST.ls.get('cm_server',''))||'';
  const getMkt=(ST.ext&&ST.ext.community&&ST.ext.community.localMarketGet)||(function(c){try{return JSON.parse(localStorage.getItem('cm_market_'+c)||'[]')}catch(_){return[]}});
  const localKey='cm_market_'+(code||'none');
  let serverGames=[];
  try{
    if(code){
      const r=await ST.rq('/api/native_community.php',{query:{action:'market_list',code},quiet:true});
      if(r.ok&&r.data&&r.data.items) serverGames=r.data.items.slice();
    }
  }catch(_){}
  try{
    const loc=(ST.ls&&ST.ls.get(localKey,[]))||[];
    const ids={}; serverGames.forEach(it=>ids[it.id]=1);
    (loc||[]).forEach(it=>{if(it&&!ids[it.id])serverGames.push(it)});
  }catch(_){}
  const headSrv=serverGames.length
    ?('<div class="cm-mkt-head" style="max-width:none"><b>Игры сервера '+esc(code)+'</b><button class="btn gh" id="cm-open-hub">Все игры</button></div><div class="cm-mkt" style="max-width:none;padding-bottom:8px">'+
      serverGames.map(it=>'<div class="cm-item"><div class="cm-item-top"><b>'+esc(it.title||'Игра')+'</b><span>'+esc(it.author||'')+'</span></div>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+(it.game_id?'<small>ID: '+esc(it.game_id)+'</small>':'')+'</div>').join('')+
      '</div>')
    :(code?('<div class="empty" style="padding:16px">На сервере '+esc(code)+' пока нет игр. Опубликуйте в «Сервер и маркетплейс».</div>'):('<div class="empty" style="padding:16px">Вступите в сервер (Настройки → Сервер и маркетплейс), чтобы видеть игры сервера. Ниже — общий хаб.</div>'));
  try{window.api=window.api||function(){return Promise.resolve({ok:false,error:'offline'})};window.toast=window.toast||((m)=>ST.toast(String(m)));window.setDetailTitle=window.setDetailTitle||function(){};
    try{
      if(!window.THREE)await loadScripts(['games/vendor/three.min.js']);
      if(!window.Peer)await loadScripts(['games/vendor/peerjs.min.js']);
      await loadScripts(['games/world.js','games/net.js','games/game.js','games/studio.js','games/native_store.js']);
    }catch(loadErr){body.innerHTML='<div class="empty">Не удалось загрузить игры:<br>'+esc(String(loadErr.message||loadErr))+'</div>';return}
    body.innerHTML=headSrv+'<div id="pane-body"></div>';
    const go=body.querySelector('#cm-open-hub');
    if(go)go.onclick=()=>{const p=body.querySelector('#pane-body');if(p)p.scrollIntoView({behavior:'smooth'})};
    if(window.SLGame&&SLGame.openHub)SLGame.openHub('market');else body.querySelector('#pane-body').innerHTML='<div class="empty">Игровой движок не запустился</div>'}
  catch(e){body.innerHTML=headSrv+'<div class="empty">Игры не загрузились: '+esc(e.message||e)+'</div>'}});

/* ===== Эмодзи вместо стикеров ===== */
const EMO='😀 😁 😂 🤣 😊 😍 😘 😎 🤩 🥳 😇 🙂 😉 🤔 😅 😭 😢 😡 🥺 😴 🤯 😱 🙏 👍 👎 👏 🙌 💪 🔥 ✨ 💯 ❤️ 🧡 💛 💚 💙 💜 🖤 💔 🎉 🎵 🎮 📺 🍿 ⭐ 🚀 👀 🤝 😏 🙈'.split(' ');
const STK=['🔥','😂','😍','🥰','😭','😎','🤩','🥳','😱','🤯','🙏','👍','👏','💪','💯','❤️','💔','🎉','👀','🤝','😴','😡','🥺','🤔'];
const LOT=['fire','game','hi','live','love','ok','sad','wow'];
E.emoji=f=>{try{if(!f||f._emo)return;f._emo=1;const inp=$('input',f);const send=$('button:last-of-type',f);if(!inp||!send)return;f.style.position='relative';
  const b=document.createElement('button');b.type='button';b.className='btn gh';b.innerHTML=ic('smile');b.style.padding='8px 10px';f.insertBefore(b,send);
  const pn=document.createElement('div');pn.className='hide emo-pn';f.appendChild(pn);let tab='e';
  const draw=()=>{pn.innerHTML='<div class="emo-tabs"><span data-t="e" class="'+(tab==='e'?'on':'')+'">Смайлы</span><span data-t="s" class="'+(tab==='s'?'on':'')+'">Стикеры</span><span data-t="l" class="'+(tab==='l'?'on':'')+'">Анимации</span></div><div class="emo-g '+tab+'">'+
    (tab==='e'?EMO.map(e=>'<span data-e="'+e+'">'+e+'</span>').join(''):tab==='s'?STK.map(e=>'<span data-s="'+e+'">'+e+'</span>').join(''):LOT.map(l=>'<span data-lt="'+l+'"><i class="lt" data-l="'+l+'"></i></span>').join(''))+'</div>';if(tab==='l')ST.hydrate(pn)};
  const sendCode=c=>{inp.value=c;pn.classList.add('hide');send.click()};
  b.onclick=()=>{pn.classList.toggle('hide');if(!pn.classList.contains('hide'))draw()};
  pn.onclick=e=>{const x=e.target.closest('[data-t],[data-e],[data-s],[data-lt]');if(!x)return;if(x.dataset.t){tab=x.dataset.t;return draw()}
    if(x.dataset.e){inp.value+=x.dataset.e;inp.focus();return}if(x.dataset.s)return sendCode('[[sticker:'+x.dataset.s+']]');if(x.dataset.lt)return sendCode('[[lottie:'+x.dataset.lt+']]')}}catch(_){}};

/* ===== Новый чат (поиск людей) ===== */
E.newChat=()=>{if(ST.needAuth())return;sheet('Новое сообщение','<div class="modal"><input class="field" id="uq" placeholder="Имя пользователя" autofocus><div id="ur"></div></div>',el=>{let tm=0;
  const run=async()=>{const q=$('#uq',el).value.trim();if(q.length<2){$('#ur',el).innerHTML='';return}
    let r=await rq(API,{query:{action:'user_search',q}});let L=(r.ok&&r.data.users)||[];
    if(!L.length){const r2=await rq('/api/native_messenger.php',{query:{action:'search',q,username:q}});const d=r2.ok&&r2.data;L=(d&&(d.users||d.results||d.items))||[]}
    $('#ur',el).innerHTML=L.map(u=>'<div class="conv" data-id="'+(u.id||u.user_id)+'" data-n="'+esc(u.username||u.name)+'"><div class="a" style="background-image:url('+esc(abs(u.avatar_url||u.avatar))+')"></div><div><b>@'+esc(u.username||u.name)+'</b></div></div>').join('')||('<div class="empty" style="padding:20px">'+(r.ok?'Никого не нашли':esc(r.error||'Поиск недоступен — обновите сервер'))+'</div>')};
  $('#uq',el).oninput=()=>{clearTimeout(tm);tm=setTimeout(run,350)};
  $('#ur',el).onclick=async e=>{const c=e.target.closest('.conv');if(!c)return;const r=await rq('/api/native_messenger.php',{method:'POST',body:{action:'start',user_id:+c.dataset.id}});if(!r.ok)return toast(r.error||'Не удалось');el.remove();pushPage((wrap)=>ST.chatView({id:r.data.conversation_id,title:c.dataset.n,peer_id:+c.dataset.id},wrap))}})};

/* ===== Создать / Истории / Запись ===== */
E.createMenu=()=>sheet('Создать','<div class="modal"><button class="btn big" id="c1" style="margin-bottom:10px">'+ic('video')+' Снять видео</button><button class="btn big gh" id="c2" style="margin-bottom:10px">'+ic('image')+' История из файла</button><button class="btn big gh" id="c3" style="margin-bottom:10px">'+ic('settings')+' Студия</button><button class="btn big gh" id="c4" style="margin-bottom:10px">Черновики</button><button class="btn big gh" id="c5">Remix Studio</button></div>',(el,close)=>{
  $('#c1',el).onclick=()=>{close();E.record()};$('#c2',el).onclick=()=>{close();E.studio('story')};$('#c4',el)&&($('#c4',el).onclick=()=>{close();E.drafts&&E.drafts()});$('#c5',el)&&($('#c5',el).onclick=()=>{close();E.remixStudio&&E.remixStudio()});$('#c3',el).onclick=()=>{close();E.inAppStudio&&E.inAppStudio()}});
E.studio=(kind)=>{if(ST.needAuth())return;const fi=document.createElement('input');fi.type='file';fi.accept='image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm';
  fi.onchange=()=>{const f=fi.files[0];if(f)publishStory(f)};fi.click()};
function publishStory(file,caption,done){if(file.size>25*1024*1024)return toast('Максимум 25 МБ');
  sheet('Новая история','<div class="modal"><div id="pv" style="text-align:center;margin-bottom:8px"></div><input class="field" id="cap" maxlength="500" placeholder="Подпись (необязательно)"><button class="btn big" id="pub">Опубликовать (24 часа)</button><p style="color:#888;font-size:12px;text-align:center">Одна история в сутки · видна взаимным контактам</p></div>',(el,close)=>{
    const u=URL.createObjectURL(file);$('#pv',el).innerHTML=file.type.startsWith('video')?'<video src="'+u+'" controls playsinline style="max-width:100%;max-height:34vh;border-radius:10px"></video>':'<img src="'+u+'" style="max-width:100%;max-height:34vh;border-radius:10px">';
    $('#pub',el).onclick=async()=>{const b=$('#pub',el);b.disabled=true;b.textContent='Загрузка…';const r=await upload('/api/native_stories.php',{action:'upload'},{caption:$('#cap',el).value},file);
      if(!r.ok){b.disabled=false;b.textContent='Опубликовать (24 часа)';return toast(r.error||'Не удалось')}close();toast('История опубликована');if(done)done();if(ST.S.tab==='inbox')setTab('inbox')}})}
E.record=(opts)=>{if(ST.needAuth())return;opts=opts||{};if(!navigator.mediaDevices||!window.MediaRecorder)return toast('Запись видео не поддерживается на этом устройстве');
  const wrap=document.createElement('div');wrap.className='rec';document.body.appendChild(wrap);wrap.style.position='fixed';let stream=null,rec=null,chunks=[],facing='user',t0=0,tmr=0,mixCtx=null,sAudio=null;
  const stop=()=>{clearInterval(tmr);try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(_){}try{mixCtx&&mixCtx.close()}catch(_){}try{sAudio&&sAudio.pause()}catch(_){}};
  const close=()=>{stop();wrap.remove()};
  async function start(){stop();try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:720},height:{ideal:1280}},audio:true})}catch(e){toast('Нет доступа к камере/микрофону');close();return}
    wrap.innerHTML='<video id="cv" autoplay muted playsinline'+(facing==='user'?' style="transform:scaleX(-1)"':'')+'></video><span class="x">'+ic('x')+'</span><div class="tm" id="tm">0:00</div>'+'<div class="snd" id="snd">'+ic('music')+' <span>'+esc(opts.soundTitle||'Выбрать звук')+'</span></div>'+'<div class="ctl"><button class="tb" id="fl">'+ic('rotate-ccw')+'</button><button class="rb" id="rb"></button><button class="tb" id="msk">✨</button></div>';
    $('#cv',wrap).srcObject=stream;$('.x',wrap).onclick=close;$('#snd',wrap).onclick=()=>E.pickSound(s=>{opts.soundUrl=s?s.url:'';opts.soundTitle=s?s.title:'';$('#snd span',wrap).textContent=opts.soundTitle||'Выбрать звук'});$('#fl',wrap).onclick=()=>{facing=facing==='user'?'environment':'user';start()};$('#rb',wrap).onclick=toggle;let arMask=null;const msk=$('#msk',wrap);if(msk)msk.onclick=()=>{if(!E.openMaskPicker)return toast('Маски не готовы');E.openMaskPicker(async(t)=>{try{const v=$('#cv',wrap);if(t==='off'){if(arMask&&arMask.stop)arMask.stop();arMask=null;if(stream)v.srcObject=stream;return}if(!ST.AR)return toast('AR-модуль не загружен');toast('Маска…');if(arMask&&arMask.setStyle)arMask.setStyle(t);else{arMask=await ST.AR.start(v,stream,t);if(arMask&&arMask.stream)v.srcObject=arMask.stream}toast('Ок')}catch(err){toast(String(err.message||err))}})}}
  async function toggle(){const rb=$('#rb',wrap);if(rec&&rec.state==='recording'){rec.stop();return}
    chunks=[];let rs=stream;
    if(opts.soundUrl){try{mixCtx=new(window.AudioContext||window.webkitAudioContext)();sAudio=new Audio();sAudio.crossOrigin='anonymous';sAudio.src=opts.soundUrl;await sAudio.play();const src=mixCtx.createMediaElementSource(sAudio);const dest=mixCtx.createMediaStreamDestination();src.connect(dest);const mic=mixCtx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));const g=mixCtx.createGain();g.gain.value=.6;mic.connect(g);g.connect(dest);rs=new MediaStream([...stream.getVideoTracks(),...dest.stream.getAudioTracks()])}
      catch(_){try{sAudio=new Audio(opts.soundUrl);sAudio.play().catch(()=>{});toast('Звук звучит из динамика — снимайте без наушников')}catch(__){}}}
    const mt=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m))||'';
    try{rec=new MediaRecorder(rs,mt?{mimeType:mt,videoBitsPerSecond:1400000,audioBitsPerSecond:96000}:{})}catch(e){return toast('Запись недоступна')}
    rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{clearInterval(tmr);try{sAudio&&sAudio.pause()}catch(_){}const blob=new Blob(chunks,{type:(rec.mimeType||'video/webm').split(';')[0]});review(blob)};
    rec.start(500);t0=Date.now();rb.classList.add('on');tmr=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$('#tm',wrap).textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s>=60)rec.stop()},500)}
  function review(blob){stop();const u=URL.createObjectURL(blob);const ext=blob.type.includes('mp4')?'mp4':'webm';wrap.innerHTML='<video src="'+u+'" controls autoplay loop playsinline style="flex:1;min-height:0"></video><div class="rv"><div class="row2"><button class="btn gh" id="rt" style="flex:1">Переснять</button><button class="btn gh" id="sv" style="flex:1">Сохранить</button></div><button class="btn big" id="ps">В историю (24 часа)</button></div><span class="x">'+ic('x')+'</span>';
    $('.x',wrap).onclick=close;$('#rt',wrap).onclick=()=>start();
    $('#sv',wrap).onclick=async()=>{if(sl.saveFile){const r=await sl.saveFile('streamtalk-'+Date.now()+'.'+ext,blob.type,await toB64(blob));toast(r&&r.ok?'Сохранено в «Загрузки»':'Не удалось сохранить');return}const a=document.createElement('a');a.href=u;a.download='streamtalk-'+Date.now()+'.'+ext;document.body.appendChild(a);a.click();a.remove();toast('Сохранено в загрузки')};
    $('#ps',wrap).onclick=()=>{const f=new File([blob],'streamtalk-'+Date.now()+'.'+ext,{type:blob.type});if(f.size>25*1024*1024)return toast('Слишком большой файл (макс. 25 МБ) — запишите короче');publishStory(f,'',close)}}
  start()};

/* ===== Оригинальный звук, избранные звуки ===== */
const favSounds=()=>ls.get('favSounds',[]);
const soundOf=(v,vd)=>{const o=ST.optsVideo(vd||v);const direct=o.url&&/\.(mp4|webm|m4v|mp3|m4a|ogg|aac)(\?|#|$)/i.test(o.url)?o.url:'';return{id:'v'+v.id,title:'оригинальный звук — '+(v.channel_title||''),author:v.channel_title||'',url:direct,thumb:v.thumbnail_url||''}};
E.soundPage=(v,vd)=>page('Звук',(body)=>{const s=soundOf(v,vd);let aud=null;const isFav=()=>favSounds().some(x=>x.id===s.id);
  const favBtn=()=>'<button class="btn gh" id="fv">'+ic('star')+' '+(isFav()?'В избранном':'В избранное')+'</button>';
  body.innerHTML='<div class="prof"><div class="pa" style="background-image:url('+esc(abs(s.thumb))+')"></div><h2>'+esc(s.title)+'</h2><p style="color:#aaa;margin:4px 0 12px">'+esc(v.title)+'</p><div class="row2" style="justify-content:center"><button class="btn" id="pl">'+ic('play')+' Слушать</button>'+favBtn()+'</div><button class="btn big" id="mk" style="margin-top:12px">'+ic('video')+' Снять видео с этим звуком</button>'+(s.url?'':'<p style="color:#888;font-size:12px;margin-top:8px">Звук этого видео недоступен как файл — запись пойдёт с вашим микрофоном.</p>')+'</div><div class="tabs"><div class="on">Видео автора</div></div><div id="sg" class="grid"><div class="spin" style="grid-column:1/-1"></div></div>';
  $('#pl',body).onclick=()=>{if(!s.url)return toast('Прослушивание недоступно для этого источника');if(!aud){aud=new Audio(s.url);aud.onended=()=>{$('#pl',body).innerHTML=ic('play')+' Слушать'}}if(aud.paused){aud.play().catch(()=>toast('Не удалось воспроизвести'));$('#pl',body).innerHTML=ic('pause')+' Пауза'}else{aud.pause();$('#pl',body).innerHTML=ic('play')+' Слушать'}};
  const toggleFav=()=>{let a=favSounds();if(isFav())a=a.filter(x=>x.id!==s.id);else a.unshift(s);ls.set('favSounds',a.slice(0,50));$('#fv',body).outerHTML=favBtn();$('#fv',body).onclick=toggleFav;toast(isFav()?'Звук добавлен в избранное':'Убрано из избранного')};$('#fv',body).onclick=toggleFav;
  $('#mk',body).onclick=()=>E.record({soundUrl:s.url,soundTitle:s.title});
  rq('/api/native_videos.php',{query:{action:'list',limit:60}}).then(r=>{const L=((r.ok&&r.data.videos)||[]).filter(x=>x.channel_title===v.channel_title);const g=$('#sg',body);if(!g)return;g.innerHTML=L.map(x=>'<div class="g" data-s="'+esc(x.slug)+'" style="background-image:url('+esc(abs(x.thumbnail_url))+')"><span>'+fmt(x.views_count)+'</span></div>').join('')||'<div class="empty" style="grid-column:1/-1">Пока нет</div>';
    g.onclick=ev=>{const c=ev.target.closest('.g');if(c)ST.playOne(L.find(x=>x.slug===c.dataset.s))}});
  return()=>{if(aud)aud.pause()}});
E.pickSound=cb=>sheet('Выбор звука','<div class="set"><div class="it" data-none><div><b>Без звука</b><small>Только микрофон</small></div></div><h3>Избранные</h3><div id="fs"></div><h3>Моя музыка</h3><div id="ms"></div></div>',async(el,close)=>{
  const fav=favSounds();$('#fs',el).innerHTML=fav.map((s,i)=>'<div class="it" data-f="'+i+'"><div class="a ico">'+ic('star')+'</div><div><b>'+esc(s.title)+'</b><small>'+(s.url?'Из видео':'Без файла')+'</small></div></div>').join('')||'<div class="empty" style="padding:14px">Нажмите «В избранное» на странице звука</div>';
  const my=await idbAll();$('#ms',el).innerHTML=my.map((s,i)=>'<div class="it" data-m="'+i+'"><div class="a ico"'+(s.art?' style="background-image:url('+esc(s.art)+');background-size:cover;background-position:center"':'')+'>'+(s.art?'':ic('music'))+'</div><div><b>'+esc(s.title)+'</b><small>'+esc(s.artist||'')+'</small></div></div>').join('')||'<div class="empty" style="padding:14px">Добавьте треки в разделе «Музыка»</div>';
  el.addEventListener('click',e=>{const x=e.target.closest('.it');if(!x)return;let r=null;if(x.hasAttribute('data-none'))r=null;else if(x.dataset.f!==undefined){const s=fav[+x.dataset.f];if(!s.url)toast('У этого звука нет файла — будет только микрофон');r={url:s.url,title:s.title}}else if(x.dataset.m!==undefined){const s=my[+x.dataset.m];r={url:URL.createObjectURL(s.blob),title:s.title}}else return;close();cb(r)})});

/* ===== Коллабы ===== */
E.collabSheet=(v,list)=>sheet('Соавторы · '+esc(v.title||''),'<div id="cl">'+list.map((a,i)=>'<div class="conv" data-i="'+i+'"><div class="a"'+(a.avatar_url?' style="background-image:url('+esc(abs(a.avatar_url))+')"':'')+'>'+(a.avatar_url?'':esc((a.username||'?')[0].toUpperCase()))+'</div><div><b>@'+esc(a.username)+'</b><small>'+(a.role==='owner'?'Автор':'Соавтор')+'</small></div><button class="btn '+(DB.isFol('u:'+a.username)?'gh':'')+'" data-f="'+i+'">'+(DB.isFol('u:'+a.username)?'Вы подписаны':'Подписаться')+'</button></div>').join('')+'</div><div style="padding:10px 4px"><button class="btn big gh" id="inv">'+ic('user-plus')+' Пригласить соавтора</button></div>',(el,close)=>{
  $('#cl',el).onclick=e=>{const f=e.target.closest('[data-f]');if(f){const a=list[+f.dataset.f];const on=DB.toggleFol({key:'u:'+a.username,type:'user',title:a.username});f.textContent=on?'Вы подписаны':'Подписаться';f.classList.toggle('gh',on);return}
    const c=e.target.closest('.conv');if(c){const a=list[+c.dataset.i];close();pushPage(()=>ST.profileView({kind:'user',username:a.username}))}};
  $('#inv',el).onclick=()=>{close();E.collabInvite(v)}});
E.collabInvite=v=>{if(ST.needAuth())return;sheet('Пригласить соавтора','<div class="modal"><p style="color:#aaa;margin:0 0 8px;font-size:13px">Коллаб — видео двух авторов. Пригласить может владелец канала. Приглашённый увидит запрос во «Входящих».</p><input class="field" id="cu" placeholder="Имя пользователя"><button class="btn big" id="cok" style="margin-top:8px">Отправить приглашение</button></div>',(el,close)=>{
  $('#cok',el).onclick=async()=>{const u=$('#cu',el).value.trim().replace(/^@/,'');if(!u)return;const r=await rq(API,{method:'POST',body:{action:'collab_invite',video_id:v.id,username:u}});if(!r.ok)return toast(r.error||'Не удалось');close();toast('Приглашение отправлено')}})};
E.collabInvites=async el=>{if(!el||!S.user)return;const r=await rq(API,{query:{action:'collab_pending'},quiet:true});const L=(r.ok&&r.data.invites)||[];if(!L.length)return;
  el.innerHTML='<div class="set"><h3>Приглашения в коллаб</h3>'+L.map(i=>'<div class="it" data-v="'+i.video_id+'"><span class="a ico" style="width:40px;height:40px">'+ic('handshake')+'</span><div><b>@'+esc(i.inviter)+'</b><small>'+esc(i.title)+'</small></div><button class="btn" data-ok>Принять</button><button class="btn gh" data-no>Нет</button></div>').join('')+'</div>';
  el.onclick=async e=>{const x=e.target.closest('[data-ok],[data-no]');if(!x)return;const it=x.closest('[data-v]');const rr=await rq(API,{method:'POST',body:{action:'collab_respond',video_id:+it.dataset.v,accept:x.hasAttribute('data-ok')}});toast(rr.ok?(x.hasAttribute('data-ok')?'Коллаб принят':'Отклонено'):(rr.error||'Ошибка'));it.remove()}};

/* ===== Настройка рекомендаций (первый запуск) ===== */
const TOPICS=[['Игры','gamepad-2',['игр','game','gta','minecraft','pubg','стрим']],['Музыка','music',['музык','песн','клип','трек','remix','концерт']],['Фильмы','film',['фильм','сериал','кино','трейлер','мульт']],['Юмор','smile',['смех','юмор','прикол','шутк','мем','fail']],['Новости','radio',['новост','news','события','сводк']],['Спорт','trophy',['спорт','футбол','матч','хоккей','ufc','баскетбол']],['ТВ и эфиры','tv',['канал','эфир','live','тв']],['Технологии','sliders-horizontal',['технолог','iphone','android','обзор','гаджет','ии']],['Авто','car-front',['авто','машин','гонк','мотор']],['Животные','paw-print',['кот','кошк','собак','животн','питомц']],['Еда','coffee',['рецепт','еда','кулинар','готов','кухн']],['Путешествия','globe',['путешеств','travel','тур','город','страна']],['Творчество','palette',['рисун','арт','дизайн','handmade','diy']],['Образование','lightbulb',['урок','учим','наука','факт','истори']]];
E.onboarding=force=>{if(!force&&ls.get('onboarded',0))return;const sel=new Set(ls.get('topics',[]));const wrap=document.createElement('div');wrap.className='onb';document.body.appendChild(wrap);
  const draw=()=>{wrap.innerHTML='<div class="onb-in"><h2>Что вам интересно?</h2><p>Выберите темы — лента подстроится под вас. Дальше она учится сама: по просмотрам, лайкам и «Не интересно».</p><div class="onb-g">'+TOPICS.map((x,i)=>'<button class="onb-t'+(sel.has(i)?' on':'')+'" data-i="'+i+'">'+ic(x[1])+'<span>'+x[0]+'</span></button>').join('')+'</div><button class="btn big" id="onb-ok" '+(sel.size?'':'disabled')+'>Продолжить'+(sel.size?' ('+sel.size+')':'')+'</button><span class="onb-skip">Пропустить</span></div>'};
  draw();wrap.onclick=e=>{const b=e.target.closest('.onb-t');if(b){const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);return draw()}
    if(e.target.closest('.onb-skip')){ls.set('onboarded',1);wrap.remove();return}
    if(e.target.closest('#onb-ok')&&sel.size){TOPICS.forEach((x,i)=>{if(sel.has(i))x[2].forEach(k=>{DB.aff.tok[k]=Math.max(DB.aff.tok[k]||0,6)})});DB.save();ls.set('topics',[...sel]);ls.set('onboarded',1);wrap.remove();toast('Лента настроена');if(S.tab==='home')setTab('home')}}};

/* ===== Монеты ===== */
E.claimDaily=async()=>{if(!S.user)return;const r=await rq(API,{method:'POST',body:{action:'daily_claim'},quiet:true});if(r.ok){E.coins=r.data.coins;if(r.data.claimed)toast('Ежедневный бонус: +2 монеты')}};

/* ===== РКН: администратор ===== */
E.rknAdmin=()=>sheet('РКН · сведения о канале','<div class="modal"><p style="color:#aaa;font-size:13px">Официальный перечень: проверяйте запись на портале РКН. Пока открытый API поиска не подтверждён, ручные сведения не будут помечаться как официально проверенные.</p><button class="btn gh" id="rkn-open" style="margin-bottom:10px">Открыть официальный реестр</button><input class="field" id="rs" placeholder="slug канала"><input class="field" id="rn" placeholder="Номер заявления / записи"><input class="field" id="ru" placeholder="Уникальная ссылка на запись в реестре"><button class="btn big" id="rok" style="margin:6px 0 14px">Сохранить</button><textarea class="field" id="rb" rows="4" placeholder="Импорт списком, по строке: slug;номер;ссылка" style="border-radius:12px;resize:none"></textarea><button class="btn big gh" id="rim" style="margin-top:6px">Импортировать</button></div>',(el,close)=>{
  $('#rkn-open',el).onclick=()=>openExternal('https://knd.gov.ru/licenses-registry');
  $('#rok',el).onclick=async()=>{const r=await rq(API,{method:'POST',body:{action:'rkn_set',slug:$('#rs',el).value.trim(),number:$('#rn',el).value.trim(),url:$('#ru',el).value.trim()}});toast(r.ok?'Сохранено':(r.error||'Ошибка'))};
  $('#rim',el).onclick=async()=>{const rows=$('#rb',el).value.split('\n').map(l=>l.split(';').map(s=>s.trim())).filter(a=>a[0]&&a[1]).map(a=>({slug:a[0],number:a[1],url:a[2]||''}));if(!rows.length)return toast('Пусто');const r=await rq(API,{method:'POST',body:{action:'rkn_import',rows}});toast(r.ok?('Импортировано: '+r.data.imported+(r.data.skipped.length?' · пропущено: '+r.data.skipped.length:'')):(r.error||'Ошибка'))}});


/* ===== ПК: клавиши и стрелки как в TikTok Web ===== */
{const arrows=document.createElement('div');arrows.className='nav-arrows';arrows.innerHTML='<button data-d="-1">'+ic('chevron-left')+'</button><button data-d="1">'+ic('chevron-right')+'</button>';arrows.querySelectorAll('svg').forEach(s=>s.style.transform='rotate(90deg)');document.body.appendChild(arrows);
  const feed=()=>$('.feed');const go=d=>{const f=feed();if(!f)return;f.scrollBy({top:d*f.clientHeight,behavior:'smooth'})};
  const toggleArrows=()=>{const onFeed=!!feed()&&!document.querySelector('.page[data-pg],.page-full,.pbody');arrows.style.display=onFeed?'':'none'};
  setInterval(toggleArrows,400);toggleArrows();
  arrows.onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.d)};
  document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test((e.target.tagName||'')))return;
    if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();go(1)}else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();go(-1)}
    else if(e.key===' '){const f=feed();if(!f)return;e.preventDefault();const c=[...f.children].find(x=>Math.abs(x.offsetTop-f.scrollTop)<f.clientHeight/2);const v=c&&c.querySelector('video');if(v){v.paused?v.play():v.pause()}}
    else if(e.key==='l'||e.key==='L'){const f=feed();const c=f&&[...f.children].find(x=>Math.abs(x.offsetTop-f.scrollTop)<f.clientHeight/2);const b=c&&c.querySelector('[data-a=like]');if(b)b.click()}
    else if(e.key==='m'||e.key==='M'){const v=$('.feed video');if(v)v.muted=!v.muted}})}

/* ===== Старт ===== */
(async()=>{if(S.user&&!accounts().length){const a=[{id:S.user.id,username:S.user.username,key:S.key,sid:'',sname:'',avatar:S.user.avatar_url||''}];ls.set('accounts',a)}
  setTimeout(()=>E.onboarding(false),1700);
  if(S.user)setTimeout(()=>E.afterLogin(),2500);setInterval(()=>{if(S.user&&!document.hidden)E.afterLogin()},6*3600*1000);
  for(const m of ls.get('mirrorsCustom',[]))if(sl.allowMirror)try{await sl.allowMirror(m)}catch(_){}})();
})();

/* AR masks in create / story */
E.openMaskPicker=function(onPick){
  const types=[['off','Выкл'],['cat','Кошка'],['dog','Собака'],['glasses','Очки'],['sunglasses','Очки 😎'],['crown','Корона'],['hearts','Сердечки'],['moustache','Усы'],['blush','Румянец'],['beauty','Beauty'],['glow','Свечение']];
  sheet('Маски','',function(el,close){
    const body=el.querySelector('.body')||el;
    const box=document.createElement('div');box.className='modal';
    box.innerHTML='<div class="row2">'+types.map(function(t){return '<button class="btn'+(t[0]==='off'?' gh':'')+'" data-m="'+t[0]+'" style="margin:4px">'+t[1]+'</button>'}).join('')+'</div><p style="color:#888;font-size:12px;margin-top:10px">AR MediaPipe или CSS-фильтр</p>';
    if(body.appendChild) body.appendChild(box); else body.innerHTML=box.innerHTML;
    (body.onclick?body:el).onclick=function(ev){const b=ev.target.closest('[data-m]');if(!b)return;close();if(onPick)onPick(b.dataset.m)};
  });
};
E.inAppStudio=function(){
  if(ST.needAuth())return;
  sheet('Студия','<div class="modal"><p style="color:#aaa;font-size:13px;margin:0 0 10px">Публикация внутри приложения</p>'+
    '<button class="btn big" id="uv" style="margin-bottom:8px">'+ic('video')+' Видео с устройства</button>'+
    '<button class="btn big gh" id="us" style="margin-bottom:8px">'+ic('image')+' История / фото</button>'+
    '<button class="btn big gh" id="ul">'+ic('radio')+' Эфир (LIVE)</button></div>',function(el,close){
    var uv=el.querySelector('#uv'),us=el.querySelector('#us'),ul=el.querySelector('#ul');
    if(uv)uv.onclick=function(){close();E.studioUpload('video')};
    if(us)us.onclick=function(){close();E.studio('story')};
    if(ul)ul.onclick=function(){close();if(window.Live&&Live.openHost)Live.openHost();else toast('Откройте LIVE')};
  });
};
E.studioUpload=function(kind){
  if(ST.needAuth())return;
  var fi=document.createElement('input');fi.type='file';fi.accept=kind==='video'?'video/*':'image/*,video/*';
  fi.onchange=async function(){
    var file=fi.files&&fi.files[0];if(!file)return;
    var title=prompt('Название',file.name.replace(/\.[^.]+$/,''))||file.name;
    toast('Загрузка…');
    var r=await upload('/api/native_streamtalk.php',{action:'upload'},{title:title,kind:kind||'video'},file);
    if(r.ok)toast('Опубликовано');else toast(r.error||'Ошибка загрузки');
  };
  fi.click();
};


/* ===== История просмотров ===== */
E.history=()=>page('История',(body)=>{
  const H=(ST.DB&&ST.DB.history)||[];
  body.innerHTML=H.length?('<div class="set">'+H.map(v=>'<div class="it" data-s="'+ST.esc(v.slug||'')+'"><div class="a" style="background-image:url('+ST.esc(ST.abs(v.thumbnail_url||''))+')"></div><div><b>'+ST.esc(v.title||'')+'</b><small>'+ST.esc(v.channel_title||'')+' · '+new Date(v.ts||0).toLocaleString()+'</small></div></div>').join('')+'</div>'):'<div class="empty">Пока пусто — смотрите ленту</div>';
  body.onclick=e=>{const it=e.target.closest('[data-s]');if(!it||!it.dataset.s)return;const v=H.find(x=>x.slug===it.dataset.s);if(v&&ST.playOne)ST.playOne(v)};
});

/* ===== Достижения (локальные) ===== */
E.achievements=()=>page('Награды StreamTalk',(body)=>{
  const D=ST.DB||{};
  const nFol=(D.follows||[]).length, nLike=Object.keys(D.likes||{}).length, nSave=Object.keys(D.saved||{}).length, nHist=(D.history||[]).length;
  const unlocked=ls.get('st_rewards',{})||{};
  const list=[
    {id:'first_like',t:'Первый лайк',d:'Поставьте лайк в ленте',ok:nLike>=1},
    {id:'fan10',t:'Фанат',d:'10 лайков',ok:nLike>=10},
    {id:'sub1',t:'Подписчик',d:'Подпишитесь на канал',ok:nFol>=1},
    {id:'sub5',t:'Клуб',d:'5 подписок',ok:nFol>=5},
    {id:'save1',t:'Коллекционер',d:'Сохраните видео',ok:nSave>=1},
    {id:'watch20',t:'Киноман',d:'20 просмотров в истории',ok:nHist>=20},
    {id:'watch100',t:'Марафонец',d:'100 просмотров',ok:nHist>=100},
  ];
  let newly=0;
  list.forEach(a=>{if(a.ok&&!unlocked[a.id]){unlocked[a.id]={at:Date.now()};newly++}});
  ls.set('st_rewards',unlocked);
  body.innerHTML='<div class="set">'+list.map(a=>{
    const got=!!unlocked[a.id];
    const prog=a.id.startsWith('fan')?nLike+'/10':a.id.startsWith('sub5')?nFol+'/5':a.id.startsWith('watch20')?nHist+'/20':a.id.startsWith('watch100')?nHist+'/100':'';
    return '<div class="it"><div><b>'+(got?'✅ ':'🔒 ')+esc(a.t)+'</b><small>'+esc(a.d)+(prog&&!got?' · '+prog:'')+'</small></div><span>'+(got?'Получено':'—')+'</span></div>';
  }).join('')+'</div>'+(newly?'<p style="padding:12px;color:#fe2c55">Новых наград: '+newly+'</p>':'');
});

/* ===== Челленджи ===== */
E.challenges=()=>page('Челленджи',(body)=>{
  const CH=[
    {id:'dance',tag:'#StreamTalkDance',t:'Танцуй в StreamTalk',d:'Снимите короткий ролик под музыку'},
    {id:'live',tag:'#МойЭфир',t:'Мой эфир',d:'Выйдите в LIVE'},
    {id:'mask',tag:'#МаскаДня',t:'Маска дня',d:'Запись с маской'},
    {id:'react',tag:'#Реакция',t:'Реакция',d:'Стикер в LIVE-чате'},
  ];
  const joined=ls.get('st_challenges',{})||{};
  const draw=()=>{
    body.innerHTML='<div class="set">'+CH.map(c=>{
      const j=joined[c.id];const n=(j&&j.count)|0;
      return '<div class="it" data-id="'+c.id+'"><div><b>'+esc(c.t)+'</b><small>'+esc(c.tag)+' · '+esc(c.d)+(n?' · ваших участий: '+n:'')+'</small></div><button class="btn '+(n?'':'gh')+'" data-tag="'+esc(c.tag)+'" data-cid="'+c.id+'">'+(n?'Ещё ролик':'Участвовать')+'</button></div>';
    }).join('')+'</div><p style="padding:12px;color:#888;font-size:12px">Участие сохраняется на устройстве; при публикации укажите хештег в описании.</p>';
  };
  draw();
  body.onclick=e=>{
    const b=e.target.closest('[data-cid]');if(!b)return;
    const id=b.dataset.cid;const tag=b.dataset.tag;
    joined[id]=joined[id]||{count:0,tag};joined[id].count=(joined[id].count|0)+1;joined[id].at=Date.now();
    ls.set('st_challenges',joined);
    try{navigator.clipboard.writeText(tag)}catch(_){}
    toast('Хештег '+tag+' · снимите видео');
    try{DB.unlock&&DB.unlock('chal_'+id)}catch(_){}
    if(E.record)E.record({soundTitle:tag});else E.createMenu&&E.createMenu();
  };
});
