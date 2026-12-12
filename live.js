'use strict';
/* StreamTalk — LIVE как в TikTok: каналы + P2P-эфиры (PeerJS), подарки за монеты, коллаб и батлы, вход по ID,
   «Друзья», репосты, «Поделиться», заставка и жидкое стекло. */
(function(){
if(!window.ST||!ST.ext)return;
const {S,DB,ls,rq,esc,abs,fmt,ic,toast,sheet,popPage,head,openExternal,setTab,prefs,dn}=ST;const E=ST.ext;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const API='/api/native_streamtalk.php';
const APP_VER='2.4.2-web';
window.APP_VERSION=APP_VER;
const avs=u=>u?' style="background-image:url('+esc(abs(u))+');background-size:cover;color:transparent"':'';
const safeAva=a=>{a=String(a||'');return(/^\/[^/]/.test(a)||a.startsWith(S.base+'/'))?a:''};
const cleanChat=d=>({t:'chat',name:String(d&&d.name||'').slice(0,40),text:String(d&&d.text||'').slice(0,200),avatar:safeAva(d&&d.avatar)});
const cleanUser=u=>({name:String(u&&u.name||'').slice(0,40),user_id:(u&&+u.user_id)||0,avatar:safeAva(u&&u.avatar)});
const initial=n=>esc((String(n||'?')[0]||'?').toUpperCase());
const meName=()=>S.user&&S.user.username||'Гость';
const meAva=()=>S.user&&(S.user.avatar_url||S.user.avatar)||'';
const meId=()=>S.user&&+S.user.id||0;

/* ---------- 30 часов после установки/обновления ---------- */
{const i=ls.get('install',null);if(!i||i.v!==APP_VER)ls.set('install',{v:APP_VER,t:Date.now()})}
const gateLeft=()=>{const i=ls.get('install',{t:Date.now()});return Math.max(0,30*3600e3-(Date.now()-i.t))};

/* ---------- PeerJS ---------- */
const peerCfg=()=>{const c=String(ls.get('peerCfg','')||'').trim();if(!c)return undefined;const m=c.replace(/^https?:\/\//,'').replace(/\/+$/,'').split(':');return{host:m[0],port:+m[1]||443,path:'/',secure:true}};
async function ensurePeer(){if(window.Peer)return;await E._load(['games/vendor/peerjs.min.js']);if(!window.Peer)throw new Error('PeerJS не загрузился')}
const newPeer=()=>{const c=peerCfg();return c?new Peer(undefined,c):new Peer()};
const BAD_PEER=['network','server-error','socket-error','socket-closed','browser-incompatible'];
let noticeShown=0;
E.peerNotice=()=>{if(Date.now()-noticeShown<60000)return;noticeShown=Date.now();
  sheet('PeerJS не работает','<div class="modal"><div class="warn-ic">'+ic('triangle-alert')+'</div><p class="warn-t"><b>В РФ PeerJS не работает.</b></p><p style="color:#aaa;text-align:center">Эфиры из региона, где PeerJS недоступен, вести нельзя.</p><button class="btn big gh" id="pn1" style="margin-top:12px">Указать свой PeerJS-сервер</button></div>',(el,close)=>{$('#pn1',el).onclick=()=>{close();E.settings()}})};
let peerOk=null;
async function checkPeer(){if(peerOk&&Date.now()-peerOk.t<300000)return peerOk.ok;
  try{await ensurePeer()}catch(_){peerOk={ok:false,t:Date.now()};return false}
  const ok=await new Promise(res=>{let p;const to=setTimeout(()=>{try{p&&p.destroy()}catch(_){}res(false)},9000);try{p=newPeer();p.on('open',()=>{clearTimeout(to);try{p.destroy()}catch(_){}res(true)});p.on('error',()=>{clearTimeout(to);try{p.destroy()}catch(_){}res(false)})}catch(_){clearTimeout(to);res(false)}});
  peerOk={ok,t:Date.now()};return ok}

/* ---------- подарки ---------- */
const FB=[['rose','flower-2','Роза',1,'#ff4d6d'],['heart','heart','Сердце',1,'#ff2d55'],['icecream','ice-cream-cone','Мороженое',1,'#ff9ec4'],['like','thumbs-up','Класс',1,'#ffc233'],['coffee','coffee','Кофе',1,'#b5835a'],['candy','candy','Конфета',1,'#ff6b9d'],['star','star','Звезда',1,'#ffd60a'],['donut','donut','Пончик',2,'#ff8fd0'],['fire','flame','Огонь',2,'#ff7a1a'],['paw','paw-print','Лапка',2,'#c28e5c'],['balloon','balloon','Шарик',2,'#ff5da2'],['kiss','sparkles','Поцелуй',2,'#ff4d6d'],['party','party-popper','Праздник',3,'#ffd23f'],['pizza','pizza','Пицца',3,'#ff9f43'],['guitar','guitar','Гитара',3,'#c1763a'],['rainbow','rainbow','Радуга',3,'#4cc9f0'],['lion','cat','Лев',3,'#f4a261'],['crown','crown','Корона',5,'#ffcc00'],['cup','trophy','Кубок',5,'#ffd166'],['bird','bird','Колибри',5,'#4dabf7'],['mic','mic','Микрофон',5,'#9b5de5'],['dragon','flame','Дракон',5,'#e63946'],['rocket','rocket','Ракета',10,'#4895ef'],['magic','sparkles','Магия',10,'#c77dff'],['car','car-front','Спорткар',10,'#ef233c'],['yacht','ship','Яхта',15,'#00b4d8'],['ghost','ghost','Призрак',20,'#8d99ae'],['diamond','gem','Алмаз',20,'#22d3ee'],['castle','castle','Замок',50,'#b08968'],['galaxy','orbit','Галактика',99,'#7b2cbf'],['universe','sparkles','Вселенная',199,'#f72585']].map(a=>({id:a[0],icon:a[1],title:a[2],cost:a[3],color:a[4]}));
let CAT=null;
E.catalog=async()=>{if(CAT)return CAT;const r=await rq(API,{query:{action:'gift_catalog'},quiet:true});CAT=(r.ok&&r.data.gifts&&r.data.gifts.length)?r.data.gifts:FB;return CAT};
const gdef=id=>(CAT||FB).find(g=>g.id===id)||FB[0];
const gico=(g,big)=>'<i class="gico'+(big?' big':'')+'" style="--c:'+esc(g.color)+'">'+ic(g.icon)+'</i>';
E.sendGift=async(id,target,done)=>{if(ST.needAuth())return;await E.catalog();const g=gdef(id);const r=await rq(API,{method:'POST',body:Object.assign({action:'gift_send',gift:id},target||{})});
  if(!r.ok){toast(r.status===402?'Не хватает монет — заходите каждый день: +2':(r.error||'Не удалось отправить'));return null}
  E.coins=r.data.coins;if(done)done(g,r.data);return r.data};
E.gifts=async o=>{o=o||{};const cat=await E.catalog();
  sheet('Подарки','<div class="gp-head"><span class="gp-bal">'+ic('coins')+'<b id="gb">…</b></span><button class="btn gh" id="gcl" style="display:none">Забрать +2</button></div><div class="gp-grid">'+cat.map(g=>'<div class="gp-i" data-g="'+g.id+'">'+gico(g)+'<b>'+esc(g.title)+'</b><small>'+ic('coins')+g.cost+'</small></div>').join('')+'</div><div class="gp-foot"><button class="btn big" id="gsend" disabled>'+(o.browse?'Откройте эфир, чтобы дарить':'Выберите подарок')+'</button><p>+2 монеты за вход каждый день. Подарок видит автор эфира.</p></div>',(el,close)=>{
    let sel=null;const bal=n=>{$('#gb',el).textContent=n};
    if(S.user)rq(API,{query:{action:'wallet'},quiet:true}).then(r=>{if(!r.ok)return;E.coins=r.data.coins;bal(r.data.coins);if(r.data.can_claim)$('#gcl',el).style.display=''});else bal('—');
    $('#gcl',el).onclick=async()=>{const r=await rq(API,{method:'POST',body:{action:'daily_claim'}});if(r.ok){bal(r.data.coins);$('#gcl',el).style.display='none';toast(r.data.claimed?'+2 монеты':'Сегодня уже забрали')}};
    $('.gp-grid',el).onclick=e=>{const x=e.target.closest('[data-g]');if(!x)return;sel=gdef(x.dataset.g);$$('.gp-i',el).forEach(i=>i.classList.toggle('on',i===x));const b=$('#gsend',el);if(o.browse){b.textContent='Откройте эфир, чтобы дарить';return}b.disabled=false;b.textContent='Отправить «'+sel.title+'» · '+sel.cost};
    $('#gsend',el).onclick=async()=>{if(!sel||o.browse)return;const b=$('#gsend',el);b.disabled=true;const r=await E.sendGift(sel.id,o.target,(g,d)=>{bal(d.coins);if(o.onSent)o.onSent(g,d)});b.disabled=false;if(!r&&!S.user)close()}})};

/* ---------- чат / эффекты ---------- */
function chatLine(box,m){if(!box)return;const d=document.createElement('div');d.className='lv-l'+(m.sys?' sys':'');
  if(m.sys){const g=m.gift?gdef(m.gift):null;const body=(ST.fmtMsg?ST.fmtMsg(m.text||''):esc(m.text||''));d.innerHTML='<i class="lv-ic">'+(g?gico(g):ic(m.icon||'user-plus'))+'</i><span><b>'+esc(dn(m.name||''))+'</b> '+body+'</span>'}
  else d.innerHTML='<i class="lv-av"'+avs(m.avatar)+'>'+(m.avatar?'':initial(m.name))+'</i><span><small>'+esc(dn(m.name||''))+(m.host?' <em>Ведущий</em>':'')+'</small>'+ST.fmtMsg(m.text||'')+'</span>';
  box.appendChild(d);while(box.children.length>60)box.firstChild.remove();box.scrollTop=9e9;ST.hydrate(d)}
function floatHeart(card){const h=document.createElement('div');h.className='fh';h.innerHTML=ic('heart');h.style.right=(16+Math.random()*34)+'px';h.style.fontSize=(24+Math.random()*16)+'px';card.appendChild(h);setTimeout(()=>h.remove(),1700)}
function bigGift(card,g){const e=document.createElement('div');e.className='bg-gift';e.style.setProperty('--c',g.color);e.innerHTML=ic(g.icon);card.appendChild(e);setTimeout(()=>e.remove(),1800)}

/* ---------- карточка эфира ---------- */
function liveCard(it){const c=document.createElement('section');c.className='card lv';c._it=it;
  const boxed=it.kind==='ch'||it.screen;const name=it.kind==='ch'?it.ch.title:it.username;const ava=it.kind==='ch'?it.ch.logo_url:it.avatar_url;const fol=(it.kind==='ch'?'c:':'u:')+name;
  const collab=it.cohost_user_id?'<i class="lv-a b"'+avs(it.cohost_avatar)+'></i>':'';
  c.innerHTML='<div class="bg" style="background-image:url('+esc(abs(ava))+')"></div><div class="shade"></div>'+
  '<div class="lv-media '+(boxed?'boxed':'full')+'"><div class="lv-ph"></div>'+(boxed?'<button class="lv-fs" data-a="fs" title="На весь экран">'+ic('maximize')+'</button>':'')+'</div>'+
  '<div class="lv-top"><span class="lv-ava"><i class="lv-a"'+avs(ava)+' data-a="prof"></i>'+collab+'</span><div class="lv-n"><b>'+esc(dn(name))+(it.cohost_name?' × '+esc(it.cohost_name):'')+'</b><small>'+ic('heart')+' <span class="lk">'+fmt(it.likes||0)+'</span></small></div><button class="lv-fol" data-a="fol">'+(DB.isFol(fol)?'Вы подписаны':'+ Подписаться')+'</button><span class="sp"></span><span class="lv-eye">'+ic('eye')+' <span class="vw">'+fmt(it.viewers||(it.ch&&it.ch.views)||0)+'</span></span><span class="lv-x" data-a="close">'+ic('x')+'</span></div>'+
  '<div class="lv-chips"><span data-a="c1">'+ic('gamepad-2')+' Рейтинг игр</span><span data-a="c2">'+ic('flame')+' Популярные LIVE</span><span data-a="c3">'+ic('orbit')+' См. другое '+ic('chevron-right')+'</span></div>'+
  '<div class="lv-goal hide"><b></b><div><i></i></div><small></small></div>'+
  '<div class="lv-chat '+(boxed?'b':'f')+'"></div>'+
  '<div class="lv-bar lv-bar-tt"><button type="button" class="lv-stk-btn" data-a="stickers" title="Стикеры">☺</button><input class="lv-input" placeholder="Добавить комментарий…" maxlength="200"><button type="button" class="lv-ico" data-a="rose" title="Роза">'+gico(gdef('rose'))+'</button><button type="button" class="lv-ico" data-a="gifts" title="Подарки">'+ic('gift')+'</button><button type="button" class="lv-ico" data-a="share" title="Поделиться">'+ic('share-2')+'</button></div>'+
  '<button class="lv-heart" data-a="heart">'+ic('heart')+'</button>';
  return c}

/* ---------- канал (HLS/embed) ---------- */
function startChannel(c,it,box,chat){const ch=it.ch;let pl=null,last=0,tm=0,alive=true;
  (async()=>{const r=await rq('/api/native_channel.php',{query:{slug:ch.slug}});if(!alive)return;
    if(!r.ok){const ph=$('.lv-ph',box);if(ph)ph.textContent=r.error||'Эфир недоступен';return}
    let o=ST.optsChannel(r.data,ch);if(!o.url&&!o.embed){const pr=await rq('/api/native_play.php',{query:{slug:ch.slug,id:ch.id},timeout:10000});if(pr.ok&&pr.data){const s2=pr.data.source||pr.data;o.url=s2.url||s2.stream||s2.hls||s2.play_url||'';o.kind=s2.type||s2.kind||o.kind;o.embed=o.embed||pr.data.embed_url||''}}
    if(!alive)return;const ph=$('.lv-ph',box);if(ph)ph.remove();pl=ST.mountPlayer(box,o,{})})();
  const pull=async()=>{if(!alive)return;const r=await rq('/api/native_comments.php',{query:{channel_id:ch.id,after:last},quiet:true});if(!alive||!r.ok)return;(r.data.messages||r.data.comments||[]).forEach(m=>{last=Math.max(last,+m.id||0);const tx=m.message||m.body||'';chatLine(chat,{name:m.username||m.author,text:tx,avatar:m.avatar_url});const sm=String(tx).match(/\[\[sticker:(.+?)\]\]/i);if(sm){const fl=document.createElement('div');fl.className='lv-sticker-float';fl.textContent=sm[1];c.appendChild(fl);setTimeout(()=>fl.remove(),1200)}})};
  pull();tm=setInterval(pull,4000);c._send=async t=>{if(ST.needAuth())return false;const r=await rq('/api/native_comments.php',{method:'POST',body:{action:'send',channel_id:ch.id,message:t}});if(!r.ok){toast(r.error||'Ошибка');return false}pull();return true};
  c._target={channel_id:ch.id};
  return()=>{alive=false;clearInterval(tm);if(pl)pl.destroy();$$('video,iframe,.pl-ov,.pl-chip,.pl-buf',box).forEach(x=>x.remove())}}
/* ---------- P2P зритель ---------- */
function startViewer(c,it,box,chat){let peer=null,conn=null,alive=true,vid=null,tmo=0;const ph=$('.lv-ph',box);if(ph)ph.textContent='Подключение к эфиру…';
  const fail=txt=>{const p=$('.lv-ph',box)||document.createElement('div');p.className='lv-ph';p.textContent=txt;if(!p.parentNode)box.appendChild(p)};
  (async()=>{try{await ensurePeer()}catch(e){fail(String(e.message||e));E.peerNotice();return}if(!alive)return;
    try{peer=newPeer()}catch(e){fail('Ошибка PeerJS');E.peerNotice();return}
    peer.on('call',call=>{call.answer();call.on('stream',s=>{if(!alive)return;clearTimeout(tmo);const p=$('.lv-ph',box);if(p)p.remove();if(!vid){vid=document.createElement('video');vid.playsInline=true;vid.autoplay=true;vid.muted=!prefs.sound;box.insertBefore(vid,box.firstChild)}vid.srcObject=s;vid.play().catch(()=>{vid.muted=true;vid.play().catch(()=>{})})})});
    peer.on('open',()=>{conn=peer.connect(it.peer_id,{reliable:true});
      conn.on('open',()=>{conn.send({t:'join',name:meName(),avatar:meAva()})});
      conn.on('data',d=>{if(!alive||!d)return;
        if(d.t==='chat')chatLine(chat,{name:d.name,text:d.text,avatar:d.avatar,host:d.host});
        else if(d.t==='join')chatLine(chat,{sys:1,name:d.name,text:'вошёл(а)'});
        else if(d.t==='like')floatHeart(c);
        else if(d.t==='sticker'){const fl=document.createElement('div');fl.className='lv-sticker-float';fl.textContent=d.s||'';c.appendChild(fl);setTimeout(()=>fl.remove(),900);chatLine(chat,{sys:1,name:d.name,text:d.s||''})}
        else if(d.t==='gift'){chatLine(chat,{sys:1,gift:d.gift,name:d.name,text:'отправил(а) «'+(d.label||'')+'»'});bigGift(c,gdef(d.gift))}
        else if(d.t==='stats'){$('.vw',c).textContent=fmt(d.viewers);$('.lk',c).textContent=fmt(d.likes);goalSet(c,d.goal,d.likes)}
        else if(d.t==='goal')goalSet(c,d,+$('.lk',c).dataset.n||0)
        else if(d.t==='bye')fail('Эфир завершён')});
      conn.on('close',()=>{if(alive)fail('Связь с эфиром потеряна')})});
    peer.on('error',err=>{fail('Не удалось подключиться ('+(err&&err.type||'ошибка')+')');if(err&&BAD_PEER.indexOf(err.type)>=0)E.peerNotice()});
    tmo=setTimeout(()=>{fail('Эфир не отвечает — возможно, ведущий оффлайн или PeerJS недоступен');E.peerNotice()},15000)})();
  c._send=t=>{if(ST.needAuth())return false;if(conn&&conn.open){const m={t:'chat',name:meName(),text:t,avatar:meAva()};conn.send(m);chatLine(chat,m);return true}toast('Нет связи с эфиром');return false};
  c._like=()=>{try{conn&&conn.open&&conn.send({t:'like'})}catch(_){}};c._gift=()=>{};
  c._target={live_id:it.id};
  return()=>{alive=false;clearTimeout(tmo);try{conn&&conn.close()}catch(_){}try{peer&&peer.destroy()}catch(_){}$$('video',box).forEach(v=>{v.srcObject=null;v.remove()})}}
function goalSet(c,g,likes){const el=$('.lv-goal',c);if(!el)return;if(!g||!g.target){el.classList.add('hide');return}el.classList.remove('hide');$('b',el).textContent=g.title||'Цель';const n=Math.min(+likes||0,g.target);$('i',el).style.width=(n/g.target*100)+'%';$('small',el).textContent=fmt(n)+' / '+fmt(g.target)}

/* ---------- события карточки (общие для ленты и страницы) ---------- */
function bindLive(root,getCards){
  root.addEventListener('click',async e=>{const c=e.target.closest('.card.lv');const a=e.target.closest('[data-a]');if(!c||!a)return;e.stopPropagation();const it=c._it,k=a.dataset.a;const name=it.kind==='ch'?it.ch.title:it.username;
    if(k==='close'){if(root._close)return root._close();return setTab('home')}
    if(k==='fs'){const m=$('.lv-media',c);m.classList.toggle('fs');a.innerHTML=ic(m.classList.contains('fs')?'x':'maximize');return}
    if(k==='prof')return it.kind==='ch'?ST.openChannelByName(it.ch.title,it.ch.slug,it.ch.id):ST.pushPage(()=>ST.profileView({kind:'user',username:it.username}));
    if(k==='fol'){const on=DB.toggleFol({key:(it.kind==='ch'?'c:':'u:')+name,type:it.kind==='ch'?'channel':'user',title:name});a.textContent=on?'Вы подписаны':'+ Подписаться';return}
    if(k==='c1')return E.games();if(k==='c2'){const f=getCards&&getCards();if(f&&f.scrollTo)f.scrollTo({top:0,behavior:'smooth'});return}if(k==='c3')return E.liveMore();
    if(k==='heart'){floatHeart(c);if(c._like)c._like();const l=$('.lk',c);if(l){it.likes=(it.likes||0)+1;l.textContent=fmt(it.likes);l.dataset.n=it.likes}return}
    const shown=(g)=>{chatLine($('.lv-chat',c),{sys:1,gift:g.id,name:meName(),text:'отправил(а) «'+g.title+'»'});bigGift(c,g);if(c._gift)c._gift(g)};
    if(k==='rose'){await E.catalog();return E.sendGift('rose',c._target,shown)}
    if(k==='gifts')return E.gifts({target:c._target,onSent:shown});
    if(k==='stickers'){
      let panel=c.querySelector('.lv-sticker-panel');
      if(!panel){
        panel=document.createElement('div');panel.className='lv-sticker-panel';
        panel.innerHTML=(window.ST&&ST.stickerPanelHTML)?ST.stickerPanelHTML('live'):'';
        if(!panel.innerHTML){
          const pack=['🔥','❤️','😂','👏','🎉','💜','🚀','😎','😭','👍','💯','✨','🐱','👑','⚡','🎵'];
          panel.innerHTML='<div class="lv-sticker-grid">'+pack.map(s=>'<button type="button" data-stk="'+s+'">'+s+'</button>').join('')+'</div>';
        }
        c.appendChild(panel);
        const pick=async s=>{
          const msg='[[sticker:'+s+']]';
          const fl=document.createElement('div');fl.className='lv-sticker-float';fl.textContent=s;c.appendChild(fl);setTimeout(()=>fl.remove(),1200);
          chatLine($('.lv-chat',c),{name:meName(),text:msg,avatar:null});
          // всем через comments API (канал) или P2P
          let ok=false;
          try{if(c._send){ok=await c._send(msg)}}catch(_){}
          try{if(c._conn&&c._conn.open){c._conn.send({t:'sticker',s:s,name:meName()});ok=true}}catch(_){}
          if(!ok) toast('Стикер только у вас — нет связи с чатом');
          panel.classList.remove('show');
        };
        if(window.ST&&ST.bindStickerPanel)ST.bindStickerPanel(panel,pick);
        else panel.onclick=ev=>{const b=ev.target.closest('[data-stk]');if(b)pick(b.dataset.stk)};
      }
      panel.classList.toggle('show');
      return;
    }
    if(k==='share'){const u=it.kind==='ch'?(S.base+'/channel/'+encodeURIComponent(it.ch.slug||'')):(it.peer_id?('StreamTalk LIVE ID '+it.peer_id):S.base);if(ST.shareSocial)ST.shareSocial({title:it.kind==='ch'?it.ch.title:'LIVE',channel_title:name,slug:it.ch&&it.ch.slug},u);else{try{await navigator.clipboard.writeText(u);toast('Скопировано')}catch(_){toast(u)}}return}});
  root.addEventListener('keydown',async e=>{if(e.key!=='Enter')return;const c=e.target.closest('.card.lv');if(!c||e.target.tagName!=='INPUT')return;const t=e.target.value.trim();if(!t||!c._send)return;const ok=await c._send(t);if(ok!==false)e.target.value=''})}
function activate(c){if(c._on)return;c._on=1;const it=c._it;const box=$('.lv-media',c),chat=$('.lv-chat',c);chat.innerHTML='';
  chatLine(chat,{sys:1,icon:'info',name:'',text:'Соблюдайте правила сообщества — будьте вежливы.'});
  if(S.user)chatLine(chat,{sys:1,icon:'user-plus',name:meName(),text:'вошёл(а)'});
  c._stop=it.kind==='ch'?startChannel(c,it,box,chat):startViewer(c,it,box,chat)}
function deactivate(c){if(!c._on)return;c._on=0;try{c._stop&&c._stop()}catch(_){}c._stop=null}

function liveView(root){
  root.innerHTML='<div class="feed" id="lf"><div class="spin"></div></div>';const feed=$('#lf',root);let io=null,dead=false;const cards=[];
  (async()=>{
    try{await E.catalog()}catch(_){}
    const [l,a,b]=await Promise.all([
      rq(API,{query:{action:'live_list'},quiet:true}).catch(()=>({ok:false})),
      rq('/api/native_home.php',{query:{type:'channels',limit:100,type_filter:'tv'},quiet:true}).catch(()=>({ok:false})),
      rq('/api/native_home.php',{query:{type:'channels',limit:100,type_filter:'radio'},quiet:true}).catch(()=>({ok:false}))
    ]);
    if(dead)return;
    const p2p=((l&&l.ok&&l.data&&l.data.lives)||[]).map(x=>Object.assign({kind:'p2p',screen:x.kind==='screen'},x));
    let chs=[...((a&&a.ok&&a.data&&a.data.channels)||[]),...((b&&b.ok&&b.data&&b.data.channels)||[])];
    chs.sort((x,y)=>(y.views||0)-(x.views||0)+(Math.random()-.5)*400);
    const items=[...p2p,...chs.map(ch=>({kind:'ch',ch,viewers:ch.views,likes:0}))];
    if(!items.length){
      const errMsg=(a&&a.error&&!/не JSON/i.test(a.error))?a.error:'Сейчас нет эфиров';
      feed.innerHTML='<div class="empty">'+esc(errMsg)+'<br><br><button class="btn" id="gl0">Начать эфир</button> <button class="btn gh" id="gl1">Войти по ID</button></div>';
      $('#gl0',feed).onclick=E.goLive;$('#gl1',feed).onclick=E.joinById;return
    }
    feed.innerHTML='';items.forEach(it=>{const c=liveCard(it);feed.appendChild(c);cards.push(c)});
    io=new IntersectionObserver(es=>es.forEach(en=>{const c=en.target;if(en.isIntersecting&&en.intersectionRatio>.7){cards.forEach(x=>{if(x!==c)deactivate(x)});activate(c)}else if(!en.isIntersecting)deactivate(c)}),{root:feed,threshold:[0,.7]});cards.forEach(c=>io.observe(c))})();
  bindLive(feed,()=>feed);
  return()=>{dead=true;io&&io.disconnect();cards.forEach(deactivate)}}
E.liveView=liveView;

/* ---------- вход по ID / меню ---------- */
E.watchById=id=>{id=String(id||'').trim().replace(/[^A-Za-z0-9_-]/g,'');if(!id)return toast('Введите ID эфира');
  ST.pushPage(root=>{root.style.background='#000';const it={kind:'p2p',peer_id:id,username:'Эфир '+id.slice(0,6),avatar_url:'',screen:true,viewers:0,likes:0};const c=liveCard(it);c.style.height='100%';root.appendChild(c);root._close=popPage;bindLive(root);setTimeout(()=>activate(c),30);return()=>deactivate(c)})};
E.joinById=()=>sheet('Войти в эфир по ID','<div class="modal"><p style="color:#aaa;margin:0 0 8px;font-size:13px">ID эфира показывается у ведущего (в StreamTalk, StreamLive на Android и в Windows-версии).</p><input class="field" id="pid" placeholder="ID эфира (PeerJS)"><button class="btn big" id="pgo" style="margin-top:8px">Смотреть</button></div>',(el,close)=>{$('#pgo',el).onclick=()=>{const v=$('#pid',el).value;close();E.watchById(v)}});
E.liveMore=()=>sheet('LIVE','<div class="set"><div class="it" data-g="go"><div class="a ico">'+ic('radio')+'</div><div><b>Начать эфир</b><small>Камера или экран, коллаб и батлы</small></div></div><div class="it" data-g="id"><div class="a ico">'+ic('link')+'</div><div><b>Войти по ID</b><small>Эфир из StreamLive / StreamTalk</small></div></div><div class="it" data-g="games"><div class="a ico">'+ic('gamepad-2')+'</div><div><b>Игры по сети</b><small>Мультиплеер, как в StreamLive</small></div></div></div>',(el,close)=>{el.addEventListener('click',e=>{const x=e.target.closest('[data-g]');if(!x)return;close();const k=x.dataset.g;if(k==='go')E.goLive();else if(k==='id')E.joinById();else E.games()})});

/* ---------- Начать эфир ---------- */
E.goLive=async()=>{if(ST.needAuth())return;
  const left=gateLeft();if(left>0){const h=Math.ceil(left/3600e3);return sheet('Эфир пока недоступен','<div class="modal"><div class="warn-ic">'+ic('timer')+'</div><p class="warn-t"><b>Эфиры откроются через '+h+' ч</b></p><p style="color:#aaa;text-align:center">Нужно 30 часов с момента установки или обновления приложения (и с момента регистрации аккаунта).</p></div>')}
  const canScreen=(window.AndroidBridge&&window.sl&&window.sl.screenStream)||(!window.AndroidBridge&&navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
  sheet('Начать прямой эфир','<div class="modal"><input class="field" id="lt" maxlength="100" placeholder="Название эфира"><button class="btn big" id="l1" style="margin-top:6px">'+ic('camera')+' Камера</button>'+(canScreen?'<button class="btn big gh" id="l2" style="margin-top:8px">'+ic('monitor')+' Экран (стрим игры)</button>':'<p style="color:#888;font-size:12px;margin:10px 0 0">Трансляция экрана телефона в этой версии недоступна.</p>')+'<p style="color:#888;font-size:12px;margin-top:10px">Эфир идёт напрямую от вас зрителям (P2P, PeerJS). Пока он идёт — держите приложение открытым. На Android экран захватывается системным разрешением; звук микрофона передаётся, системный звук устройства пока нет.</p></div>',(el,close)=>{
    const go=async kind=>{const title=$('#lt',el).value.trim()||('Эфир '+meName());close();toast('Проверяем PeerJS…');
      if(!(await checkPeer())){E.peerNotice();return}
      let stream;try{stream=kind==='screen'?(window.AndroidBridge&&window.sl?await window.sl.screenStream():await navigator.mediaDevices.getDisplayMedia({video:true,audio:true})):await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:true})}catch(e){return toast('Нет доступа к камере/экрану')}
      hostRoom(stream,title,kind)};
    $('#l1',el).onclick=()=>go('camera');const b=$('#l2',el);if(b)b.onclick=()=>go('screen')})};

function hostRoom(stream,title,kind){const wrap=document.createElement('div');wrap.className='hostroom';document.body.appendChild(wrap);
  wrap.innerHTML='<video autoplay muted playsinline'+(kind==='camera'?' style="transform:scaleX(-1)"':'')+'></video><canvas class="hr-cv hide"></canvas><div class="shade"></div><div class="lv-top"><i class="lv-a"'+avs(meAva())+'></i><div class="lv-n"><b>'+esc(meName())+'</b><small>'+ic('heart')+' <span class="lk">0</span></small></div><span class="lv-live"><i class="dot"></i> LIVE</span><span class="sp"></span><span class="lv-eye">'+ic('eye')+' <span class="vw">0</span></span><span class="lv-x end" data-end>Завершить</span></div><div class="hr-id" data-id>ID: <b>…</b> '+ic('copy')+'</div><div class="lv-goal hide"><b></b><div><i></i></div><small></small></div><div class="lv-chat f"></div><div class="lv-bar"><input placeholder="Написать в чат…" maxlength="200"><button data-collab>'+ic('handshake')+'<small>Коллаб</small></button><button data-battle>'+ic('swords')+'<small>Батл</small></button><button data-mask>'+ic('sparkles')+'<small>Маски</small></button><button data-goal>'+ic('trophy')+'<small>Цель</small></button><button data-heart>'+ic('heart')+'<small>Сердце</small></button></div>';
  const v=$('video',wrap),cv=$('canvas',wrap),chat=$('.lv-chat',wrap);v.srcObject=stream;
  let likes=0,peer=null,liveId=0,ping=0,gpoll=0,giftLast=0,ended=false,goal=null,sendStream=stream,partner=null,arMask=null,fx={raf:0,ctx:null,mix:null,stream:null,t0:0,mode:'',my:0,opp:0,end:0};
  const conns=new Map(),calls=new Map();
  const bc=m=>{conns.forEach(c=>{try{c.open&&c.send(m)}catch(_){}})};
  const stats=()=>{$('.vw',wrap).textContent=conns.size;$('.lk',wrap).textContent=fmt(likes);goalSet(wrap,goal,likes);bc({t:'stats',viewers:conns.size,likes,goal})};
  const callAll=s=>{conns.forEach((c,id)=>{try{const old=calls.get(id);if(old)try{old.close()}catch(_){}calls.set(id,peer.call(id,s))}catch(_){}})};
  const end=async()=>{if(ended)return;ended=true;clearInterval(ping);clearInterval(gpoll);cancelAnimationFrame(fx.raf);bc({t:'bye'});try{partner&&partner.conn&&partner.conn.send({t:'collab-end'})}catch(_){}try{stream.getTracks().forEach(t=>t.stop())}catch(_){}if(kind==='screen'&&window.sl&&window.sl.stopScreenCapture)try{window.sl.stopScreenCapture()}catch(_){}try{peer&&peer.destroy()}catch(_){}try{fx.ctx&&fx.ctx.close()}catch(_){}try{arMask&&arMask.stop()}catch(_){}await rq(API,{method:'POST',body:{action:'live_stop'}});wrap.remove();toast('Эфир завершён')};
  stream.getVideoTracks().forEach(t=>{t.onended=end});
  try{peer=newPeer()}catch(e){toast('Ошибка PeerJS');wrap.remove();E.peerNotice();return}
  peer.on('open',async id=>{$('.hr-id b',wrap).textContent=id;
    const r=await rq(API,{method:'POST',body:{action:'live_start',peer_id:id,title,kind}});if(!r.ok){if(r.data&&r.data.locked){toast(r.error);end();return}toast(r.error||'Эфир не зарегистрирован на сервере — зрители подключаются по ID')}else liveId=r.data.id;
    chatLine(chat,{sys:1,icon:'radio',name:'',text:'Эфир «'+title+'» начался'});
    ping=setInterval(()=>{if(liveId)rq(API,{method:'POST',body:{action:'live_ping',id:liveId,viewers:conns.size,likes},quiet:true})},15000);
    gpoll=setInterval(async()=>{if(!liveId)return;const r=await rq(API,{query:{action:'gift_feed',after:giftLast},quiet:true});if(!r.ok)return;giftLast=r.data.last||giftLast;(r.data.gifts||[]).forEach(onGift)},2500)});
  /* подарки подтверждает ТОЛЬКО сервер (gift_feed): P2P-сообщения от зрителей про подарки игнорируются */
  const onGift=x=>{const g=gdef(x.gift);chatLine(chat,{sys:1,gift:x.gift,name:x.username,text:'отправил(а) «'+g.title+'»'});bigGift(wrap,g);bc({t:'gift',gift:x.gift,label:g.title,name:x.username});if(fx.mode==='battle'){fx.my+=g.cost;try{partner&&partner.conn.send({t:'score',v:fx.my})}catch(_){}}};
  /* --- коллаб / батл --- */
  const drawFx=()=>{const ctx=cv.getContext('2d');const W=cv.width,H=cv.height,hw=W/2;
    const put=(el,x)=>{const vw=el.videoWidth||hw,vh=el.videoHeight||H;const sc=Math.max(hw/vw,H/vh);const w=vw*sc,h=vh*sc;ctx.save();ctx.beginPath();ctx.rect(x,0,hw,H);ctx.clip();ctx.drawImage(el,x+(hw-w)/2,(H-h)/2,w,h);ctx.restore()};
    ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);put(v,0);if(fx.remote)put(fx.remote,hw);
    ctx.fillStyle='#fff';ctx.fillRect(hw-1,0,2,H);
    if(fx.mode==='battle'){const left=Math.max(0,fx.end-Date.now());const tot=fx.my+fx.opp||1;const p=fx.my/tot;
      ctx.fillStyle='#0008';ctx.fillRect(0,0,W,34);ctx.fillStyle='#fe2c55';ctx.fillRect(0,0,W*(fx.my+fx.opp?p:.5),34);ctx.fillStyle='#25a7ff';ctx.fillRect(W*(fx.my+fx.opp?p:.5),0,W-W*(fx.my+fx.opp?p:.5),34);
      ctx.fillStyle='#fff';ctx.font='bold 20px sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(String(fx.my),10,17);ctx.textAlign='right';ctx.fillText(String(fx.opp),W-10,17);ctx.textAlign='center';ctx.fillText(Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0'),W/2,17);
      if(left<=0&&!fx.done){fx.done=1;const win=fx.my>fx.opp?'ПОБЕДА':fx.my<fx.opp?'ПОРАЖЕНИЕ':'НИЧЬЯ';fx.result=win;setTimeout(stopFx,6000)}
      if(fx.result){ctx.fillStyle='#000a';ctx.fillRect(0,H/2-30,W,60);ctx.fillStyle='#fff';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.fillText(fx.result,W/2,H/2)}}
    fx.raf=requestAnimationFrame(drawFx)};
  const startFx=(mode,remoteStream,t0,pu)=>{if(fx.mode)return;fx.mode=mode;fx.my=0;fx.opp=0;fx.done=0;fx.result='';fx.end=(t0||Date.now())+(mode==='battle'?180000:1e12);
    cv.width=640;cv.height=360;fx.remote=document.createElement('video');fx.remote.srcObject=remoteStream;fx.remote.muted=true;fx.remote.playsInline=true;fx.remote.play().catch(()=>{});
    try{fx.ctx=new(window.AudioContext||window.webkitAudioContext)();const dest=fx.ctx.createMediaStreamDestination();
      [stream,remoteStream].forEach(s=>{if(s.getAudioTracks().length)fx.ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(dest)});
      fx.stream=new MediaStream([...cv.captureStream(24).getVideoTracks(),...dest.stream.getAudioTracks()])}catch(_){fx.stream=cv.captureStream(24)}
    cv.classList.remove('hide');v.classList.add('hide');drawFx();callAll(fx.stream);sendStream=fx.stream;
    chatLine(chat,{sys:1,icon:mode==='battle'?'swords':'handshake',name:pu&&pu.name||'',text:mode==='battle'?'— батл начался!':'— коллаб начался'});
    if(liveId&&pu&&pu.user_id)rq(API,{method:'POST',body:{action:'live_collab',id:liveId,cohost_user_id:pu.user_id},quiet:true})};
  function stopFx(){if(!fx.mode)return;cancelAnimationFrame(fx.raf);fx.mode='';cv.classList.add('hide');v.classList.remove('hide');try{fx.remote.srcObject=null}catch(_){}try{fx.ctx&&fx.ctx.close()}catch(_){}fx.remote=null;sendStream=arMask?arMask.stream:stream;callAll(sendStream);
    try{partner&&partner.conn&&partner.conn.send({t:'collab-end'})}catch(_){}partner=null;if(liveId)rq(API,{method:'POST',body:{action:'live_collab',id:liveId,cohost_user_id:0},quiet:true});chatLine(chat,{sys:1,icon:'info',name:'',text:'Совместный эфир завершён'})}
  const meInfo=()=>({name:meName(),user_id:meId(),avatar:meAva()});
  const onPartner=(conn,mode,info,t0)=>{partner={conn,info,mode};conn.on('data',d=>{if(!d)return;if(d.t==='score'){fx.opp=d.v|0}else if(d.t==='collab-end'){stopFx()}})};
  const invite=(mode,pid)=>{const conn=peer.connect(pid,{reliable:true});let answered=false;
    conn.on('open',()=>{conn.send({t:'collab-invite',mode,from:meInfo()});toast('Приглашение отправлено — ждём ответ')});
    conn.on('data',d=>{if(!d)return;if(d.t==='collab-accept'&&!answered){answered=true;const t0=Date.now();const pu=cleanUser(d.user);onPartner(conn,mode,pu,t0);conn.send({t:'collab-go',t0});
        const call=peer.call(pid,stream);call.on('stream',rs=>startFx(mode,rs,t0,pu))}else if(d.t==='collab-decline'){toast('Ведущий отклонил приглашение')}});
    setTimeout(()=>{if(!answered&&!fx.mode)toast('Нет ответа на приглашение')},20000)};
  peer.on('call',call=>{ // входящий звонок: либо партнёр коллаба, либо ошибка
    call.answer(stream);call.on('stream',rs=>{if(partner&&!fx.mode)startFx(partner.mode,rs,partner.t0||Date.now(),partner.info)})});
  peer.on('connection',c=>{
    c.on('open',()=>{});
    c.on('data',d=>{if(!d)return;
      if(d.t==='join'){d.name=String(d.name||'').slice(0,40);conns.set(c.peer,c);try{c.send({t:'stats',viewers:conns.size,likes,goal})}catch(_){}try{calls.set(c.peer,peer.call(c.peer,sendStream))}catch(_){}stats();chatLine(chat,{sys:1,name:d.name,text:'вошёл(а)'});bc({t:'join',name:d.name})}
      else if(d.t==='chat'){const m=cleanChat(d);if(m.text){chatLine(chat,m);bc(m)}}
      else if(d.t==='like'){likes++;floatHeart(wrap);stats();bc({t:'like'})}
      else if(d.t==='sticker'){const fl=document.createElement('div');fl.className='lv-sticker-float';fl.textContent=d.s||'';c.appendChild(fl);setTimeout(()=>fl.remove(),900);chatLine(chat,{sys:1,name:d.name,text:d.s||''})}
        else if(d.t==='gift'){/* игнор: см. onGift */}
      else if(d.t==='collab-invite'){d.from=cleanUser(d.from);d.mode=d.mode==='battle'?'battle':'collab';sheet('Приглашение в эфир','<div class="modal"><p style="text-align:center;margin:0 0 10px"><b>@'+esc(d.from.name)+'</b> зовёт вас в '+(d.mode==='battle'?'батл (3 мин)':'коллаб')+'</p><div class="row2"><button class="btn big" id="ya">Принять</button><button class="btn big gh" id="na">Отклонить</button></div></div>',(el,close)=>{
          $('#ya',el).onclick=()=>{close();partner={conn:c,info:d.from,mode:d.mode,t0:0};onPartner(c,d.mode,d.from,0);c.send({t:'collab-accept',user:meInfo()})};$('#na',el).onclick=()=>{close();c.send({t:'collab-decline'})}})}
      else if(d.t==='collab-go'){if(partner)partner.t0=d.t0}
      else if(d.t==='score'||d.t==='collab-end'){/* обрабатывается в onPartner */}});
    c.on('close',()=>{conns.delete(c.peer);calls.delete(c.peer);stats()})});
  peer.on('error',err=>{toast('PeerJS: '+(err&&err.type||'ошибка'));if(err&&BAD_PEER.indexOf(err.type)>=0)E.peerNotice()});
  peer.on('disconnected',()=>{try{peer.reconnect()}catch(_){}});
  wrap.addEventListener('click',e=>{
    if(e.target.closest('[data-end]'))return end();
    if(e.target.closest('[data-heart]')){likes++;floatHeart(wrap);stats();return}
    if(e.target.closest('[data-mask]')){if(kind!=='camera')return toast('Маски работают в режиме камеры');if(!window.ST.AR)return toast('AR-модуль не загружен');sheet('AR-маски','<div class="modal"><p style="color:#aaa;font-size:13px;margin:0 0 10px">Маски как в TikTok: лицо через MediaPipe. Нужен интернет при первой загрузке.</p><div class="row2"><button class="btn" data-mask-type="cat">Кошка</button><button class="btn" data-mask-type="dog">Собака</button></div><div class="row2" style="margin-top:8px"><button class="btn" data-mask-type="glasses">Очки</button><button class="btn" data-mask-type="sunglasses">Очки 😎</button></div><div class="row2" style="margin-top:8px"><button class="btn" data-mask-type="crown">Корона</button><button class="btn" data-mask-type="hearts">Сердечки</button></div><div class="row2" style="margin-top:8px"><button class="btn" data-mask-type="moustache">Усы</button><button class="btn" data-mask-type="blush">Румянец</button></div><button class="btn gh" data-mask-type="off" style="margin-top:8px;width:100%">Выключить</button></div>',(el,close)=>{el.addEventListener('click',async ev=>{const b=ev.target.closest('[data-mask-type]');if(!b)return;const t=b.dataset.maskType;close();if(t==='off'){if(arMask){arMask.stop();arMask=null;sendStream=stream;callAll(sendStream)}return}try{if(arMask){arMask.setStyle(t)}else{toast('Загружаем распознавание лица…');arMask=await ST.AR.start(v,stream,t);sendStream=arMask.stream;callAll(sendStream)}toast('Маска включена')}catch(err){arMask=null;toast('Не удалось загрузить AR-маски. Проверьте интернет и повторите.')}})});return}
    if(e.target.closest('[data-id]')){const id=$('.hr-id b',wrap).textContent;try{navigator.clipboard.writeText(id);toast('ID скопирован')}catch(_){toast(id)}return}
    const co=e.target.closest('[data-collab],[data-battle]');if(co){const mode=co.hasAttribute('data-battle')?'battle':'collab';if(fx.mode)return toast('Совместный эфир уже идёт');
      sheet(mode==='battle'?'Батл':'Коллаб','<div class="modal"><p style="color:#aaa;margin:0 0 8px;font-size:13px">Введите ID эфира второго ведущего — он виден у него вверху экрана. '+(mode==='battle'?'Побеждает тот, кто получит больше подарков за 3 минуты.':'Зрители увидят вас обоих.')+'</p><input class="field" id="op" placeholder="ID второго ведущего"><button class="btn big" id="ok" style="margin-top:8px">Пригласить</button></div>',(el,close)=>{$('#ok',el).onclick=()=>{const id=$('#op',el).value.trim().replace(/[^A-Za-z0-9_-]/g,'');if(!id)return;close();invite(mode,id)}});return}
    if(e.target.closest('[data-goal]')){sheet('Цель эфира','<div class="modal"><input class="field" id="gt" maxlength="40" placeholder="Название цели"><input class="field" id="gn" type="number" placeholder="Сколько сердец"><button class="btn big" id="gok" style="margin-top:8px">Показать зрителям</button></div>',(el,close)=>{$('#gok',el).onclick=()=>{const n=+$('#gn',el).value;if(!(n>0))return;goal={title:$('#gt',el).value.trim()||'Цель',target:n};close();stats();bc(Object.assign({t:'goal'},goal))}});return}});
  $('input',wrap).onkeydown=e=>{if(e.key==='Enter'){const t=e.target.value.trim();if(!t)return;e.target.value='';const m={t:'chat',name:meName(),text:t,avatar:meAva(),host:true};chatLine(chat,m);bc(m)}}}

/* ---------- Друзья: истории + репосты + коллабы ---------- */
E.friendsView=root=>{root.innerHTML='<div class="page">'+head('Друзья')+'<div class="stories" id="fst"></div><div id="frp"><div class="spin"></div></div></div>';const pg=$('.page',root);
  if(!S.user){$('#frp',pg).innerHTML='<div class="empty">Войдите, чтобы видеть истории и репосты друзей<br><br><button class="btn" id="li">Войти</button></div>';$('#li',pg).onclick=ST.authSheet;$('#fst',pg).remove();return}
  (async()=>{const [st,rp,cf]=await Promise.all([rq('/api/native_stories.php',{query:{action:'feed'}}),rq(API,{query:{action:'reposts_feed'}}),rq(API,{query:{action:'collab_feed'},quiet:true})]);
    const groups=(st.ok&&st.data.stories)||[];const me=groups.find(g=>g.is_me),others=groups.filter(g=>!g.is_me);
    $('#fst',pg).innerHTML='<div class="s me" data-add="1"><i><b style="display:grid;place-items:center;font-size:28px;background-image:url('+esc(abs(me&&me.avatar))+')">'+(me?'':ic('plus'))+'</b></i>'+(me?'Моя':'Добавить')+'</div>'+others.map(g=>'<div class="s" data-u="'+g.user_id+'"><i class="'+(g.stories.every(s=>s.seen)?'seen':'')+'"><b style="background-image:url('+esc(abs(g.avatar))+')"></b></i>'+esc(g.username)+'</div>').join('');
    $('#fst',pg).onclick=e=>{const s=e.target.closest('.s');if(!s)return;if(s.dataset.add)return me?ST.storyViewer(me):E.studio('story');ST.storyViewer(groups.find(g=>g.user_id==s.dataset.u))};
    const seen=new Set();const L=[...((rp.ok&&rp.data.videos)||[]),...((cf&&cf.ok&&cf.data.videos)||[])].filter(v=>!seen.has(v.id)&&seen.add(v.id));
    $('#frp',pg).innerHTML=L.length?'<div class="grid">'+L.map(v=>'<div class="g" data-s="'+esc(v.slug)+'" style="background-image:url('+esc(abs(v.thumbnail_url))+')"><span>'+ic(v.reposted_by==='коллаб'?'handshake':'repeat-2')+' '+esc(v.reposted_by)+'</span></div>').join('')+'</div>':'<div class="empty">Здесь появятся репосты и коллабы ваших взаимных контактов.<br>Репост видят только они.</div>';
    $('#frp',pg).onclick=e=>{const g=e.target.closest('.g');if(g)ST.playOne(L.find(v=>v.slug===g.dataset.s))}})()};

/* ---------- Поделиться ---------- */
E.shareSheet=(v,card)=>{const url=S.base+(v.watch_url||('/video.php?slug='+encodeURIComponent(v.slug)));
  sheet('Поделиться','<div class="set"><div class="it" data-r><div class="a ico">'+ic('repeat-2')+'</div><div><b id="rt">Репост</b><small>Увидят только ваши взаимные контакты</small></div></div><div class="it" data-c><div class="a ico">'+ic('link')+'</div><div><b>Копировать ссылку</b></div></div><div class="it" data-f><div class="a ico">'+ic('send')+'</div><div><b>Отправить другу</b><small>Личным сообщением</small></div></div><div class="it" data-k><div class="a ico">'+ic('handshake')+'</div><div><b>Пригласить соавтора</b><small>Коллаб — видео двух авторов</small></div></div><div class="it" data-n><div class="a ico">'+ic('ban')+'</div><div><b>Не интересно</b><small>Показывать меньше такого</small></div></div></div>',(el,close)=>{
    if(S.user)rq(API,{query:{action:'repost_state',ids:v.id},quiet:true}).then(r=>{if(r.ok&&r.data.state&&r.data.state[v.id]&&r.data.state[v.id].mine)$('#rt',el).textContent='Убрать репост'});
    el.addEventListener('click',async e=>{const x=e.target.closest('.it');if(!x)return;
      if(x.hasAttribute('data-r')){if(ST.needAuth())return;const r=await rq(API,{method:'POST',body:{action:'repost_toggle',video_id:v.id}});if(!r.ok)return toast(r.error||'Не удалось');DB.bump(v,3);toast(r.data.reposted?'Репост сделан — видят взаимные контакты':'Репост убран');close()}
      else if(x.hasAttribute('data-c')){try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}catch(_){toast(url)}close()}
      else if(x.hasAttribute('data-k')){close();E.collabInvite(v)}
      else if(x.hasAttribute('data-n')){DB.bump(v,-6);toast('Будем показывать меньше такого');close();if(card&&card.nextElementSibling)card.nextElementSibling.scrollIntoView({behavior:'smooth'})}
      else if(x.hasAttribute('data-f')){if(ST.needAuth())return;close();const r=await rq('/api/native_messenger.php',{query:{action:'conversations'}});const L=(r.ok&&r.data.conversations)||[];
        sheet('Отправить другу','<div id="cl">'+(L.map(c=>'<div class="conv" data-id="'+c.id+'"><div class="a"'+avs(c.avatar)+'></div><div><b>'+esc(c.title)+'</b></div></div>').join('')||'<div class="empty">Диалогов пока нет</div>')+'</div>',(e2,cl2)=>{$('#cl',e2).onclick=async ev=>{const c=ev.target.closest('.conv');if(!c)return;const rr=await rq('/api/native_messenger.php',{method:'POST',body:{action:'send',conversation_id:+c.dataset.id,message:v.title+' '+url}});toast(rr.ok?'Отправлено':(rr.error||'Ошибка'));cl2()}})}})})};

/* ---------- Заставка и «жидкое стекло» ---------- */
E.applyGlass=()=>document.body.classList.toggle('glass',!!prefs.glass);
E.applyGlass();
const sp=$('#splash');if(sp){setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.remove(),500)},1100)}
})();
