/* StreamTalk 2.3.7 — Next Generation features
 * Co-Creator, Smart Chapters, Remix Studio, Creator Q&A,
 * Watch Party, Creator Dashboard, Draft Manager
 * Depends on ST (talk.js) and E (extras.js)
 */
(function(){
  if(!window.ST){console.warn('nextgen: ST missing');return}
  const E=window.ST.ext=window.ST.ext||{};
  const $=(s,r)=> (r||document).querySelector(s);
  const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const toast=m=>ST.toast&&ST.toast(m);
  const page=(t,fn)=>{
    if(!ST.pushPage){const w=document.createElement('div');document.body.appendChild(w);w.innerHTML=ST.head(t,true)+'<div class="pbody" id="ngb"></div>';fn($('#ngb',w)||w,w);return}
    return ST.pushPage(root=>{root.innerHTML=ST.head(t,true)+'<div class="pbody" id="ngb"></div>';const back=root.querySelector('[data-back]');if(back)back.onclick=ST.popPage;return fn(root.querySelector('.pbody')||root,root)});
  };
  const rq=(path,o)=>ST.rq(path,o);
  const API='/api/native_nextgen.php';
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
  const uid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

  /* ---------- Draft Manager (IndexedDB + folders) ---------- */
  const draftDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('st_drafts_v2',2);
    r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('drafts'))db.createObjectStore('drafts',{keyPath:'id'});if(!db.objectStoreNames.contains('folders'))db.createObjectStore('folders',{keyPath:'id'})};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  const dAll=async()=>{try{const db=await draftDB();return await new Promise(r=>{const q=db.transaction('drafts').objectStore('drafts').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch(_){return[]}};
  const dPut=async d=>{const db=await draftDB();db.transaction('drafts','readwrite').objectStore('drafts').put(d)};
  const dDel=async id=>{const db=await draftDB();db.transaction('drafts','readwrite').objectStore('drafts').delete(id)};
  const fAll=async()=>{try{const db=await draftDB();return await new Promise(r=>{const q=db.transaction('folders').objectStore('folders').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})}catch(_){return[]}};
  const fPut=async f=>{const db=await draftDB();db.transaction('folders','readwrite').objectStore('folders').put(f)};

  E.drafts=()=>page('Черновики',async body=>{
    let folder='',q='';
    const draw=async()=>{
      const [L,F]=await Promise.all([dAll(),fAll()]);
      let list=L.slice().sort((a,b)=>(b.updated||0)-(a.updated||0));
      if(folder)list=list.filter(d=>d.folderId===folder);
      if(q)list=list.filter(d=>String(d.title||'').toLowerCase().includes(q.toLowerCase()));
      body.innerHTML=
        '<div style="padding:10px 14px;display:flex;gap:8px;flex-wrap:wrap">'+
        '<input class="field" id="dq" placeholder="Поиск" value="'+esc(q)+'" style="flex:1;min-width:120px">'+
        '<button class="btn gh" id="nf">+ Папка</button><button class="btn" id="nd">+ Черновик</button></div>'+
        '<div class="tabs" id="ft"><div data-f="" class="'+(!folder?'on':'')+'">Все</div>'+F.map(f=>'<div data-f="'+esc(f.id)+'" class="'+(folder===f.id?'on':'')+'">'+esc(f.name)+'</div>').join('')+'</div>'+
        '<div class="set">'+
        (list.map(d=>'<div class="it" data-id="'+esc(d.id)+'"><div><b>'+esc(d.title||'Без названия')+'</b><small>'+esc(d.kind||'video')+' · '+new Date(d.updated||0).toLocaleString()+(d.scheduled?' · ⏰ '+esc(d.scheduled):'')+'</small></div><span data-del="'+esc(d.id)+'" style="color:#fe2c55;padding:8px">✕</span></div>').join('')||'<div class="empty">Нет черновиков</div>')+
        '</div>';
      $('#dq',body).oninput=e=>{q=e.target.value;draw()};
      $('#nf',body).onclick=async()=>{const name=prompt('Название папки');if(!name)return;await fPut({id:uid(),name:name.trim()});draw()};
      $('#nd',body).onclick=async()=>{
        const d={id:uid(),title:'Новый черновик',kind:'video',body:'',folderId:folder||'',updated:Date.now(),state:{}};
        await dPut(d);E.draftEdit(d);
      };
      body.onclick=async e=>{
        const del=e.target.closest('[data-del]');
        if(del){if(!confirm('Удалить черновик?'))return;await dDel(del.dataset.del);return draw()}
        const f=e.target.closest('[data-f]');if(f){folder=f.dataset.f||'';return draw()}
        const it=e.target.closest('[data-id]');if(it){const d=L.find(x=>x.id===it.dataset.id);if(d)E.draftEdit(d)}
      };
    };
    draw();
  });
  E.draftEdit=d=>page('Черновик',async body=>{
    body.innerHTML='<div class="modal" style="padding:14px">'+
      '<input class="field" id="dt" placeholder="Название" value="'+esc(d.title||'')+'">'+
      '<textarea class="field" id="db" rows="6" placeholder="Описание / текст" style="margin-top:8px;resize:vertical">'+esc(d.body||'')+'</textarea>'+
      '<input class="field" id="ds" type="datetime-local" style="margin-top:8px" value="'+(d.scheduled||'')+'">'+
      '<p style="color:#888;font-size:12px">Отложенная публикация — локально; серверный планировщик появится после API schedule.</p>'+
      '<button class="btn big" id="sv" style="margin-top:10px">Сохранить</button>'+
      '<button class="btn big gh" id="go" style="margin-top:8px">Продолжить в студии</button></div>';
    $('#sv',body).onclick=async()=>{
      d.title=$('#dt',body).value.trim()||'Без названия';
      d.body=$('#db',body).value;d.scheduled=$('#ds',body).value||'';d.updated=Date.now();
      await dPut(d);toast('Сохранено');
    };
    $('#go',body).onclick=()=>{toast('Откройте «Создать» и снимите/загрузите ролик — черновик сохранён');if(E.createMenu)E.createMenu()};
  });
  E.draftAutoSave=(partial)=>{
    try{
      const id=ls.get('st_active_draft','')||uid();
      ls.set('st_active_draft',id);
      dPut(Object.assign({id,title:'Автосохранение',kind:'video',updated:Date.now()},partial||{}));
    }catch(_){}
  };

  /* ---------- Smart Chapters ---------- */
  const chKey=slug=>'st_chapters_'+slug;
  E.chaptersGet=async(video)=>{
    const slug=video.slug||video.id||'';
    try{
      const r=await rq(API,{query:{action:'chapters',slug},quiet:true,timeout:12000});
      if(r.ok&&r.data&&Array.isArray(r.data.chapters)&&r.data.chapters.length)return r.data.chapters;
    }catch(_){}
    return ls.get(chKey(slug),[])||[];
  };
  E.chaptersSave=async(video,chapters)=>{
    const slug=video.slug||video.id||'';
    ls.set(chKey(slug),chapters);
    try{await rq(API,{method:'POST',body:{action:'chapters_save',slug,video_id:video.id,chapters},quiet:true,timeout:15000})}catch(_){}
  };
  E.chaptersSheet=(video,playerGet)=>{
    E.chaptersGet(video).then(chs=>{
      ST.sheet('Главы','',(el,close)=>{
        const body=$('.body',el);
        const paint=()=>{
          body.innerHTML='<div class="set">'+
            (chs.map((c,i)=>'<div class="it" data-i="'+i+'"><div><b>'+esc(c.title)+'</b><small>'+fmtTs(c.t)+'</small></div><span data-ed="'+i+'" style="padding:6px">✎</span></div>').join('')||'<div class="empty">Глав пока нет</div>')+
            '</div><div style="padding:10px"><button class="btn big" id="addch">+ Глава на текущем времени</button></div>';
          $('#addch',body).onclick=()=>{
            let t=0;try{const v=playerGet&&playerGet();if(v&&v.currentTime)t=v.currentTime|0}catch(_){}
            const title=prompt('Название главы','Глава '+(chs.length+1));if(!title)return;
            chs.push({t,title:title.trim()});chs.sort((a,b)=>a.t-b.t);E.chaptersSave(video,chs);paint();
          };
          body.onclick=e=>{
            const ed=e.target.closest('[data-ed]');
            if(ed){const i=+ed.dataset.ed;const n=prompt('Название',chs[i].title);if(n==null)return;chs[i].title=n.trim()||chs[i].title;E.chaptersSave(video,chs);return paint()}
            const it=e.target.closest('[data-i]');if(!it)return;
            const c=chs[+it.dataset.i];try{const v=playerGet&&playerGet();if(v)v.currentTime=c.t}catch(_){}
            close();toast(c.title+' · '+fmtTs(c.t));
          };
        };
        paint();
      });
    });
  };
  function fmtTs(s){s=Math.max(0,s|0);const m=Math.floor(s/60),ss=s%60;return m+':'+String(ss).padStart(2,'0')}

  /* ---------- Co-Creator (extends collab) ---------- */
  E.coCreator=()=>page('Co-Creator',async body=>{
    body.innerHTML='<div class="spin"></div>';
    let invites=[],mine=[];
    try{
      const [a,b]=await Promise.all([
        rq(API,{query:{action:'collab_pending'},quiet:true}),
        rq(API,{query:{action:'collab_mine'},quiet:true})
      ]);
      invites=(a.ok&&a.data&&a.data.invites)||[];
      mine=(b.ok&&b.data&&b.data.items)||[];
    }catch(_){}
    // fallback to streamtalk collab_pending
    if(!invites.length){
      try{const r=await rq('/api/native_streamtalk.php',{query:{action:'collab_pending'},quiet:true});invites=(r.ok&&r.data&&r.data.invites)||[]}catch(_){}
    }
    body.innerHTML=
      '<div class="set"><div class="it"><b>Как это работает</b><small>Пригласите автора в коллаб к ролику. Он примет/отклонит. Соавторы видны на видео.</small></div></div>'+
      '<h3 style="padding:12px 14px 4px">Входящие приглашения</h3>'+
      '<div class="set" id="inv">'+(invites.map(x=>'<div class="it" data-id="'+esc(x.id||x.video_id)+'"><div><b>'+esc(x.title||x.video_title||'Видео')+'</b><small>от @'+esc(x.from_username||x.owner||'')+'</small></div><span><button class="btn" data-ok="1">✓</button> <button class="btn gh" data-no="1">✕</button></span></div>').join('')||'<div class="empty">Нет приглашений</div>')+'</div>'+
      '<h3 style="padding:12px 14px 4px">Мои коллабы</h3>'+
      '<div class="set">'+(mine.map(x=>'<div class="it"><div><b>'+esc(x.title||'')+'</b><small>'+esc((x.coauthors||[]).join(', '))+'</small></div></div>').join('')||'<div class="empty">Пока пусто — приглашайте из меню «Коллаб» на видео</div>')+'</div>'+
      '<div style="padding:14px"><button class="btn big gh" id="how">Как пригласить</button></div>';
    $('#how',body).onclick=()=>toast('Откройте видео → ⋯ → Коллаб → Пригласить');
    body.onclick=async e=>{
      const b=e.target.closest('[data-ok],[data-no]');if(!b)return;
      const it=b.closest('[data-id]');const id=it&&it.dataset.id;
      const accept=!!b.dataset.ok;
      const r=await rq('/api/native_streamtalk.php',{method:'POST',body:{action:accept?'collab_accept':'collab_decline',invite_id:id,video_id:id}});
      if(!r.ok){const r2=await rq(API,{method:'POST',body:{action:accept?'collab_accept':'collab_decline',id}});if(!r2.ok)return toast(r.error||r2.error||'Ошибка')}
      toast(accept?'Принято':'Отклонено');E.coCreator();
    };
  });

  /* ---------- Remix Studio ---------- */
  E.remixStudio=(baseVideo)=>page('Remix Studio',body=>{
    const src=baseVideo||null;
    body.innerHTML='<div class="modal" style="padding:14px">'+
      (src?'<p>Оригинал: <b>'+esc(src.title||src.slug)+'</b> · @'+esc(src.channel_title||'')+'</p>':'<p style="color:#aaa">Откройте Remix из меню видео — или укажите slug оригинала.</p><input class="field" id="slug" placeholder="slug оригинала">')+
      '<label style="display:block;margin:10px 0 4px;color:#aaa;font-size:12px">Шаблон</label>'+
      '<select class="field" id="tpl"><option value="duet">Дуэт (сплит)</option><option value="react">Реакция</option><option value="cut">Нарезка + свой фрагмент</option></select>'+
      '<label style="display:block;margin:10px 0 4px;color:#aaa;font-size:12px">Комментарий ремикса</label>'+
      '<textarea class="field" id="cap" rows="3" placeholder="Что вы добавили?"></textarea>'+
      '<p style="color:#888;font-size:12px;margin-top:8px">Публикация идёт через студию с пометкой Remix и ссылкой на оригинал. Ограничения автора соблюдаются на сервере при upload.</p>'+
      '<button class="btn big" id="go" style="margin-top:12px">Снять ремикс</button></div>';
    $('#go',body).onclick=()=>{
      const slug=src?(src.slug||src.id):($('#slug',body)&&$('#slug',body).value.trim());
      const tpl=$('#tpl',body).value;const cap=$('#cap',body).value.trim();
      if(!slug)return toast('Нужен оригинал');
      ls.set('st_remix',{slug,tpl,cap,at:Date.now()});
      toast('Режим Remix: '+tpl);
      if(E.record)E.record({soundTitle:'Remix · '+slug,remixOf:slug});
      else if(E.createMenu)E.createMenu();
    };
  });

  /* ---------- Creator Q&A ---------- */
  E.creatorQA=()=>page('Q&A автора',async body=>{
    if(ST.needAuth&&ST.needAuth())return;
    let tab='inbox';
    const draw=async()=>{
      body.innerHTML='<div class="tabs"><div data-t="inbox" class="'+(tab==='inbox'?'on':'')+'">Входящие</div><div data-t="settings" class="'+(tab==='settings'?'on':'')+'">Настройки</div><div data-t="ask" class="'+(tab==='ask'?'on':'')+'">Задать вопрос</div></div><div id="qa"></div>';
      const box=$('#qa',body);
      if(tab==='settings'){
        const on=ls.get('st_qa_open',true);
        box.innerHTML='<div class="set"><div class="it"><b>Принимать вопросы</b><small>Подписчики смогут писать вам</small></div><button class="btn '+(on?'':'gh')+'" id="tog">'+(on?'Вкл':'Выкл')+'</button></div>';
        $('#tog',box).onclick=async()=>{const v=!ls.get('st_qa_open',true);ls.set('st_qa_open',v);
          try{await rq(API,{method:'POST',body:{action:'qa_toggle',enabled:v?1:0}})}catch(_){}
          toast(v?'Q&A включён':'Q&A выключен');draw()};
      }else if(tab==='ask'){
        box.innerHTML='<div class="modal" style="padding:14px"><input class="field" id="to" placeholder="@username автора"><textarea class="field" id="q" rows="4" placeholder="Ваш вопрос" style="margin-top:8px"></textarea><button class="btn big" id="send" style="margin-top:10px">Отправить</button></div>';
        $('#send',box).onclick=async()=>{
          const to=$('#to',box).value.trim().replace(/^@/,'');const q=$('#q',box).value.trim();
          if(!to||!q)return toast('Заполните поля');
          const r=await rq(API,{method:'POST',body:{action:'qa_ask',username:to,question:q}});
          if(!r.ok){
            // local fallback store
            const all=ls.get('st_qa_local',[]);all.unshift({id:uid(),to,q,at:Date.now(),from:(ST.S&&ST.S.user&&ST.S.user.username)||'me'});ls.set('st_qa_local',all);
            toast('Сохранено локально (API Q&A ещё не на зеркале)');return;
          }
          toast('Вопрос отправлен');
        };
      }else{
        box.innerHTML='<div class="spin"></div>';
        let items=[];
        try{const r=await rq(API,{query:{action:'qa_inbox'},quiet:true});items=(r.ok&&r.data&&r.data.items)||[]}catch(_){}
        if(!items.length){items=(ls.get('st_qa_local',[])||[]).filter(x=>true)}
        box.innerHTML='<div class="set">'+(items.map(x=>'<div class="it" data-id="'+esc(x.id)+'"><div><b>'+esc(x.question||x.q||'')+'</b><small>@'+esc(x.from_username||x.from||'')+' · '+esc(x.answer?'Отвечено':'Ожидает')+'</small></div><button class="btn gh" data-ans="'+esc(x.id)+'">Ответ</button></div>').join('')||'<div class="empty">Нет вопросов</div>')+'</div>';
        box.onclick=async e=>{
          const b=e.target.closest('[data-ans]');if(!b)return;
          const ans=prompt('Ответ текстом');if(!ans)return;
          const r=await rq(API,{method:'POST',body:{action:'qa_answer',id:b.dataset.ans,answer:ans}});
          if(!r.ok){const all=ls.get('st_qa_local',[]);const it=all.find(x=>x.id===b.dataset.ans);if(it){it.answer=ans;ls.set('st_qa_local',all)}toast('Ответ сохранён локально')}else toast('Ответ опубликован');
          draw();
        };
      }
      body.onclick=e=>{const t=e.target.closest('[data-t]');if(!t)return;tab=t.dataset.t;draw()};
    };
    draw();
  });

  /* ---------- Watch Party (polling sync) ---------- */
  E.watchParty=()=>page('Watch Party',async body=>{
    body.innerHTML=
      '<div class="modal" style="padding:14px">'+
      '<button class="btn big" id="cr">Создать комнату</button>'+
      '<div style="margin:14px 0;color:#888;text-align:center">или</div>'+
      '<input class="field" id="code" placeholder="Код комнаты">'+
      '<button class="btn big gh" id="jn" style="margin-top:8px">Войти</button>'+
      '<p style="color:#888;font-size:12px;margin-top:12px">Синхронизация: хост шлёт play/pause/seek; участники опрашивают API каждые 2с. Нужен native_nextgen.php на зеркале.</p></div>';
    $('#cr',body).onclick=async()=>{
      if(ST.needAuth&&ST.needAuth())return;
      const slug=prompt('Slug видео для совместного просмотра');if(!slug)return;
      let room=null;
      try{
        const r=await rq(API,{method:'POST',body:{action:'party_create',slug}});
        if(r.ok&&r.data)room=r.data;
      }catch(_){}
      if(!room){
        const code=Math.random().toString(36).slice(2,8).toUpperCase();
        room={code,slug,host:true};ls.set('st_party_'+code,{code,slug,playing:false,t:0,host:(ST.S&&ST.S.user&&ST.S.user.id)||1,updated:Date.now()});
        toast('Локальная комната (без сервера): '+code);
      }
      E.watchPartyRoom(room);
    };
    $('#jn',body).onclick=()=>{
      const code=$('#code',body).value.trim().toUpperCase();if(!code)return;
      E.watchPartyRoom({code,host:false});
    };
  });
  E.watchPartyRoom=room=>page('Комната '+room.code,async body=>{
    let state={playing:false,t:0,slug:room.slug||'',viewers:[]};
    body.innerHTML='<div id="ps" style="padding:12px;color:#aaa"></div><div id="pv" style="aspect-ratio:16/9;background:#000;margin:0 12px;border-radius:12px;overflow:hidden"></div>'+
      '<div style="padding:12px;display:flex;gap:8px;flex-wrap:wrap">'+
      '<button class="btn" id="pp">Play/Pause</button><button class="btn gh" id="sk">+10с</button>'+
      '<button class="btn gh" id="copy">Код: '+esc(room.code)+'</button></div>'+
      '<div class="inp" style="margin:0 12px"><input id="msg" placeholder="Чат комнаты…"><button class="btn" id="sm">➤</button></div>'+
      '<div id="chat" style="padding:10px 14px;max-height:160px;overflow:auto"></div>';
    const status=$('#ps',body);const chat=$('#chat',body);
    const paint=()=>{status.textContent=(state.playing?'▶':'❚❚')+' '+fmtTs(state.t|0)+' · '+esc(state.slug||'')+' · зрителей: '+(state.viewers&&state.viewers.length||1)};
    const pushHost=async()=>{
      if(!room.host)return;
      try{await rq(API,{method:'POST',body:{action:'party_sync',code:room.code,playing:state.playing?1:0,t:state.t,slug:state.slug}})}catch(_){}
      const local=ls.get('st_party_'+room.code,{});ls.set('st_party_'+room.code,Object.assign(local,{playing:state.playing,t:state.t,slug:state.slug,updated:Date.now()}));
    };
    const pull=async()=>{
      try{
        const r=await rq(API,{query:{action:'party_state',code:room.code},quiet:true});
        if(r.ok&&r.data){state=Object.assign(state,r.data);paint();return}
      }catch(_){}
      const local=ls.get('st_party_'+room.code,null);if(local){state=Object.assign(state,local);paint()}
    };
    $('#pp',body).onclick=()=>{state.playing=!state.playing;paint();pushHost()};
    $('#sk',body).onclick=()=>{state.t=(state.t|0)+10;paint();pushHost()};
    $('#copy',body).onclick=()=>{try{navigator.clipboard.writeText(room.code)}catch(_){}toast('Код скопирован')};
    $('#sm',body).onclick=async()=>{
      const v=$('#msg',body).value.trim();if(!v)return;$('#msg',body).value='';
      chat.insertAdjacentHTML('beforeend','<div class="cm"><div><b>Вы</b><div>'+esc(v)+'</div></div></div>');
      try{await rq(API,{method:'POST',body:{action:'party_chat',code:room.code,message:v}})}catch(_){}
    };
    paint();pull();
    const timer=setInterval(pull,2000);
    return()=>clearInterval(timer);
  });

  /* ---------- Creator Dashboard (real local + API if any) ---------- */
  E.creatorDash=()=>page('Кабинет автора',async body=>{
    body.innerHTML='<div class="spin"></div>';
    const DB=ST.DB||{};
    const likes=Object.keys(DB.likes||{}).length;
    const saved=Object.keys(DB.saved||{}).length;
    const fol=(DB.follows||[]).length;
    const hist=(DB.history||[]).length;
    let remote=null;
    try{const r=await rq(API,{query:{action:'creator_stats'},quiet:true,timeout:12000});if(r.ok)remote=r.data}catch(_){}
    const cards=[];
    if(remote&&(remote.views!=null||remote.videos!=null)){
      cards.push(['Просмотры (сервер)',remote.views]);
      cards.push(['Видео',remote.videos]);
      cards.push(['Лайки (сервер)',remote.likes]);
      cards.push(['Подписчики',remote.followers]);
    }
    cards.push(['Лайки (на устройстве)',likes]);
    cards.push(['Сохранённые',saved]);
    cards.push(['Подписки',fol]);
    cards.push(['Просмотрено в ленте',hist]);
    body.innerHTML=
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:14px">'+
      cards.map(c=>'<div class="glass" style="padding:14px;border-radius:14px"><small style="color:#888">'+esc(c[0])+'</small><div style="font-size:22px;font-weight:800">'+esc(String(c[1]??'—'))+'</div></div>').join('')+
      '</div>'+
      (remote&&remote.top&&remote.top.length
        ?('<h3 style="padding:0 14px">Популярные</h3><div class="set">'+remote.top.map(v=>'<div class="it"><div><b>'+esc(v.title||'')+'</b><small>'+esc(String(v.views||0))+' просмотров</small></div></div>').join('')+'</div>')
        :'<p style="padding:14px;color:#888;font-size:13px">Серверная статистика появится после загрузки native_nextgen.php и данных автора. Сейчас показаны реальные локальные метрики устройства.</p>')+
      '<div style="padding:14px"><button class="btn big gh" id="qa">Q&A</button> <button class="btn big gh" id="dr">Черновики</button></div>';
    $('#qa',body).onclick=()=>E.creatorQA();
    $('#dr',body).onclick=()=>E.drafts();
  });

  /* ---------- Hub in Services ---------- */
  E.nextgenHub=()=>page('Next Gen',body=>{
    const items=[
      ['coCreator','Co-Creator','Совместные ролики'],
      ['chaptersHelp','Smart Chapters','Главы длинных видео'],
      ['remixStudio','Remix Studio','Ремиксы'],
      ['creatorQA','Creator Q&A','Вопросы автору'],
      ['watchParty','Watch Party','Смотреть вместе'],
      ['creatorDash','Кабинет автора','Статистика'],
      ['drafts','Draft Manager','Черновики'],
    ];
    body.innerHTML='<div class="svc">'+items.map(x=>'<div class="s" data-go="'+x[0]+'"><div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#fe2c55,#7b2cfe);margin:0 auto 6px;display:grid;place-items:center;color:#fff;font-weight:800">NG</div>'+esc(x[1])+'<small style="display:block;color:#888;font-size:11px">'+esc(x[2])+'</small></div>').join('')+'</div>';
    body.onclick=e=>{
      const s=e.target.closest('[data-go]');if(!s)return;
      const k=s.dataset.go;
      if(k==='chaptersHelp')return toast('Откройте видео → ⋯ → Главы');
      if(E[k])E[k]();
    };
  });

  // Wire share menu chapters + remix when ST.ext ready
  const boot=()=>{
    if(!window.ST)return setTimeout(boot,50);
    ST.ext=ST.ext||{};
    Object.assign(ST.ext,{
      drafts:E.drafts,draftEdit:E.draftEdit,coCreator:E.coCreator,remixStudio:E.remixStudio,
      creatorQA:E.creatorQA,watchParty:E.watchParty,creatorDash:E.creatorDash,nextgenHub:E.nextgenHub,
      chaptersSheet:E.chaptersSheet,chaptersGet:E.chaptersGet
    });
  };
  boot();
})();
