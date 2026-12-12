/* StreamTalk Messenger Plus 2.4.0
 * Shared Space, Groups, Polls, Schedule, Disappear, Translate,
 * Folders, Link Guard, Presence
 */
(function(){
  if(!window.ST){console.warn('messenger-plus: ST missing');return}
  const E=ST.ext=ST.ext||{};
  const $= (s,r)=>(r||document).querySelector(s);
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast=m=>ST.toast&&ST.toast(m);
  const rq=(p,o)=>ST.rq(p,o);
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
  const uid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const API='/api/native_messenger.php';
  const page=(title,fn)=>{
    if(!ST.pushPage)return;
    return ST.pushPage(root=>{
      root.innerHTML=ST.head(title,true)+'<div class="pbody" id="mpb"></div>';
      const back=root.querySelector('[data-back]');if(back)back.onclick=ST.popPage;
      return fn(root.querySelector('.pbody')||root, root);
    });
  };

  /* ---------- Presence ---------- */
  const PRES_KEY='st_presence_me';
  E.presenceSet=async(status)=>{
    // status: online|away|dnd|invisible
    ls.set(PRES_KEY,{status,at:Date.now()});
    try{await rq(API,{method:'POST',body:{action:'presence_set',status},quiet:true})}catch(_){}
  };
  E.presencePing=()=>{
    const me=ls.get(PRES_KEY,{status:'online'});
    if(me.status==='invisible')return;
    E.presenceSet(me.status||'online');
  };
  setInterval(()=>{if(!document.hidden)E.presencePing()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)E.presencePing()});

  /* ---------- Chat Folders ---------- */
  E.foldersGet=()=>ls.get('st_chat_folders',{folders:[{id:'all',name:'Все'},{id:'unread',name:'Непрочитанные'},{id:'fav',name:'Избранные'},{id:'groups',name:'Группы'},{id:'personal',name:'Личные'}],map:{}})||{folders:[],map:{}};
  E.foldersSave=(d)=>ls.set('st_chat_folders',d);
  E.folderAssign=(convId,folderId)=>{
    const d=E.foldersGet();d.map=d.map||{};d.map[String(convId)]=folderId;E.foldersSave(d);
  };

  /* ---------- Link Guard ---------- */
  const SUSPICIOUS=/(\.ru\.com|\.xyz\/|bit\.ly|tinyurl|t\.me\/joinchat|free-nitro|steamcommunilty|paypa1|whatsapp-verify)/i;
  E.linkGuardCheck=(url)=>{
    try{
      const u=new URL(url, location.href);
      const host=u.hostname||'';
      const warn=SUSPICIOUS.test(url)||SUSPICIOUS.test(host)||host.split('.').length>4;
      return {ok:!warn, host, url:u.href, warn};
    }catch(_){return {ok:false, host:'', url:String(url), warn:true}}
  };
  E.linkGuardOpen=(url)=>{
    const c=E.linkGuardCheck(url);
    if(!c.warn){if(ST.openExternal)ST.openExternal(c.url);else location.href=c.url;return}
    ST.sheet('Link Guard','<div class="modal"><p style="color:#fe2c55;margin:0 0 8px">Подозрительная ссылка</p><p style="word-break:break-all;font-size:13px">'+esc(c.url)+'</p><p style="color:#888;font-size:12px">Домен: <b>'+esc(c.host||'?')+'</b>. Открывайте только если доверяете отправителю.</p><button class="btn big" id="lg-go" style="margin-top:10px">Всё равно открыть</button><button class="btn big gh" id="lg-no" style="margin-top:8px">Отмена</button></div>',(el,close)=>{
      $('#lg-no',el).onclick=close;
      $('#lg-go',el).onclick=()=>{close();if(ST.openExternal)ST.openExternal(c.url);else window.open(c.url,'_blank')};
    });
  };
  // intercept links in chat
  document.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('.chat a[href], .msgs a[href]');
    if(!a||!a.href)return;
    if(/^https?:/i.test(a.href)){e.preventDefault();E.linkGuardOpen(a.href)}
  },true);

  /* ---------- Translate (LibreTranslate public instances, best-effort) ---------- */
  const LT_URLS=['https://libretranslate.com/translate','https://translate.argosopentech.com/translate'];
  E.translateText=async(text,target)=>{
    target=target||ls.get('st_lang','ru')||'ru';
    const body={q:text,source:'auto',target,format:'text'};
    for(const url of LT_URLS){
      try{
        const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        if(!res.ok)continue;
        const d=await res.json();
        if(d&&d.translatedText)return d.translatedText;
      }catch(_){}
    }
    throw new Error('Перевод недоступен (сеть или лимит API)');
  };

  /* ---------- Disappear settings per chat ---------- */
  E.disappearGet=(cid)=> (ls.get('st_disappear',{})||{})[String(cid)]||0; // seconds, 0=off
  E.disappearSet=(cid,sec)=>{
    const all=ls.get('st_disappear',{})||{};all[String(cid)]=sec|0;ls.set('st_disappear',all);
  };
  E.disappearSweep=()=>{
    // client-side hide expired local markers
    const marks=ls.get('st_msg_expire',{})||{};
    const now=Date.now();let ch=0;
    Object.keys(marks).forEach(id=>{if(marks[id]<now){delete marks[id];ch++}});
    if(ch)ls.set('st_msg_expire',marks);
  };
  setInterval(E.disappearSweep,30000);

  /* ---------- Schedule ---------- */
  E.scheduleList=()=>ls.get('st_scheduled',[])||[];
  E.scheduleAdd=(item)=>{
    const L=E.scheduleList();L.push(Object.assign({id:uid()},item));ls.set('st_scheduled',L);
    try{rq(API,{method:'POST',body:{action:'schedule_add',...item},quiet:true})}catch(_){}
  };
  E.scheduleTick=async()=>{
    const now=Date.now();
    let L=E.scheduleList();const keep=[];
    for(const it of L){
      if(it.at<=now&&!it.sent){
        try{
          await rq(API,{method:'POST',body:{action:'send',conversation_id:it.conversation_id,message:it.message}});
          it.sent=1;
        }catch(_){keep.push(it);continue}
      }else if(!it.sent)keep.push(it);
    }
    ls.set('st_scheduled',keep);
  };
  setInterval(()=>E.scheduleTick(),15000);

  /* ---------- Shared Space ---------- */
  E.sharedSpace=(conv)=>{
    page('Медиатека',async body=>{
      body.innerHTML='<div class="tabs" id="spt"><div data-t="all" class="on">Все</div><div data-t="link">Ссылки</div><div data-t="voice">Голос</div><div data-t="fav">Избранное</div></div><div id="spl" class="spin"></div>';
      let tab='all';
      const draw=async()=>{
        const box=$('#spl',body);box.innerHTML='<div class="spin"></div>';
        let msgs=[];
        try{
          const r=await rq(API,{query:{action:'messages',conversation_id:conv.id,after:0},quiet:true});
          msgs=(r.ok&&r.data&&r.data.messages)||[];
        }catch(_){}
        const fav=ls.get('st_fav_msg',{})||{};
        const items=msgs.map(m=>{
          const body=m.body||m.message||'';
          const isLink=/https?:\/\//i.test(body);
          const isVoice=/^\[\[voice:/.test(body);
          const isFav=!!fav[m.id];
          return {m,body,isLink,isVoice,isFav};
        }).filter(x=>{
          if(tab==='link')return x.isLink;
          if(tab==='voice')return x.isVoice;
          if(tab==='fav')return x.isFav;
          return x.isLink||x.isVoice||x.isFav||x.body.length>2;
        });
        box.innerHTML=items.length?('<div class="set">'+items.map(x=>'<div class="it" data-mid="'+esc(String(x.m.id))+'"><div><b>'+esc((x.m.username||'')+'')+'</b><small>'+esc(x.body.slice(0,120))+'</small></div></div>').join('')+'</div>'):'<div class="empty">Пока пусто</div>';
      };
      body.onclick=e=>{
        const t=e.target.closest('[data-t]');if(t){tab=t.dataset.t;$$('#spt [data-t]',body).forEach(x=>x.classList.toggle('on',x.dataset.t===tab));draw();return}
      };
      draw();
    });
  };

  /* ---------- Groups 2.0 (local + API if present) ---------- */
  E.groupsList=()=>ls.get('st_groups',[])||[];
  E.groupsSave=(L)=>ls.set('st_groups',L);
  E.groupsHub=()=>page('Группы',async body=>{
    const draw=()=>{
      const L=E.groupsList();
      body.innerHTML='<div style="padding:12px"><button class="btn big" id="cg">+ Создать группу</button></div>'+
        '<div class="set">'+(L.map(g=>'<div class="it" data-id="'+esc(g.id)+'"><div class="a">👥</div><div><b>'+esc(g.name)+'</b><small>'+esc(g.desc||'')+' · '+(g.members||[]).length+' уч.</small></div></div>').join('')||'<div class="empty">Нет групп</div>')+'</div>';
      $('#cg',body).onclick=()=>{
        ST.sheet('Новая группа','<div class="modal"><input class="field" id="gn" placeholder="Название"><textarea class="field" id="gd" rows="3" placeholder="Описание" style="margin-top:8px"></textarea><button class="btn big" id="ok" style="margin-top:10px">Создать</button></div>',(el,close)=>{
          $('#ok',el).onclick=async()=>{
            const name=$('#gn',el).value.trim();if(!name)return;
            const g={id:uid(),name,desc:$('#gd',el).value.trim(),members:[ST.S&&ST.S.user&&ST.S.user.id],owner:ST.S&&ST.S.user&&ST.S.user.id,created:Date.now()};
            const L=E.groupsList();L.unshift(g);E.groupsSave(L);
            try{await rq(API,{method:'POST',body:{action:'group_create',name:g.name,description:g.desc}})}catch(_){}
            close();toast('Группа создана');draw();
          };
        });
      };
      body.onclick=e=>{
        const it=e.target.closest('[data-id]');if(!it)return;
        const g=E.groupsList().find(x=>x.id===it.dataset.id);if(g)E.groupView(g);
      };
    };
    draw();
  });
  E.groupView=(g)=>page(g.name,body=>{
    body.innerHTML='<div class="set"><div class="it"><div><b>Описание</b><small>'+esc(g.desc||'—')+'</small></div></div>'+
      '<div class="it"><div><b>Участники</b><small>'+(g.members||[]).length+'</small></div></div></div>'+
      '<div style="padding:12px"><input class="field" id="inv" placeholder="Код приглашения / username"><button class="btn big" id="add" style="margin-top:8px">Пригласить</button></div>'+
      '<div style="padding:0 12px"><button class="btn big gh" id="chat">Открыть чат группы</button></div>';
    $('#add',body).onclick=()=>{toast('Приглашение: '+($('#inv',body).value||g.id));};
    $('#chat',body).onclick=()=>{
      // open as pseudo conversation
      if(ST.chatView)ST.pushPage(w=>ST.chatView({id:'g_'+g.id,title:g.name,is_group:1},w));
    };
  });

  /* ---------- Polls ---------- */
  E.pollCreate=(convId)=>ST.sheet('Опрос','<div class="modal"><input class="field" id="pq" placeholder="Вопрос"><input class="field" id="o1" placeholder="Вариант 1" style="margin-top:6px"><input class="field" id="o2" placeholder="Вариант 2" style="margin-top:6px"><input class="field" id="o3" placeholder="Вариант 3 (необяз.)" style="margin-top:6px"><label style="display:block;margin:10px 0;font-size:13px"><input type="checkbox" id="pm"> Несколько ответов</label><button class="btn big" id="ok">Создать</button></div>',(el,close)=>{
    $('#ok',el).onclick=async()=>{
      const q=$('#pq',el).value.trim();
      const opts=[$('#o1',el).value.trim(),$('#o2',el).value.trim(),$('#o3',el).value.trim()].filter(Boolean);
      if(!q||opts.length<2)return toast('Нужен вопрос и 2+ варианта');
      const poll={id:uid(),q,opts,multi:!!$('#pm',el).checked,votes:{},at:Date.now()};
      const payload='[[poll:'+JSON.stringify(poll)+']]';
      try{await rq(API,{method:'POST',body:{action:'send',conversation_id:convId,message:payload}})}catch(_){}
      ls.set('st_poll_'+poll.id,poll);
      close();toast('Опрос отправлен');
    };
  });
  E.pollRender=(raw)=>{
    try{
      const j=JSON.parse(raw.replace(/^\[\[poll:/,'').replace(/\]\]$/,''));
      const votes=j.votes||{};
      const total=Object.values(votes).reduce((a,arr)=>a+(Array.isArray(arr)?arr.length:0),0)||1;
      return '<div class="poll-card" data-pid="'+esc(j.id)+'"><b>'+esc(j.q)+'</b>'+
        j.opts.map((o,i)=>{
          const n=(votes[i]||[]).length;const pct=Math.round(n/total*100);
          return '<button class="btn gh poll-opt" data-i="'+i+'" style="width:100%;margin-top:6px;text-align:left">'+esc(o)+' · '+pct+'%</button>';
        }).join('')+'</div>';
    }catch(_){return esc(raw)}
  };

  /* ---------- Chat tools menu ---------- */
  E.chatTools=(c)=>{
    ST.sheet('Чат','<div class="set">'+
      '<div class="it" data-k="space"><b>Медиатека</b></div>'+
      '<div class="it" data-k="poll"><b>Опрос</b></div>'+
      '<div class="it" data-k="sched"><b>Отложенное</b></div>'+
      '<div class="it" data-k="dis"><b>Исчезающие</b></div>'+
      '<div class="it" data-k="theme"><b>Оформление</b></div>'+
      '<div class="it" data-k="folder"><b>В папку</b></div>'+
      '<div class="it" data-k="search"><b>Поиск</b></div>'+
      '</div>',(el,close)=>{
      el.onclick=e=>{
        const it=e.target.closest('[data-k]');if(!it)return;const k=it.dataset.k;close();
        if(k==='space')return E.sharedSpace(c);
        if(k==='poll')return E.pollCreate(c.id);
        if(k==='sched')return E.scheduleUI(c);
        if(k==='dis')return E.disappearUI(c);
        if(k==='theme')return E.chatThemeUI(c);
        if(k==='folder')return E.folderPickUI(c);
        if(k==='search')return E.chatSearchUI(c);
      };
    });
  };
  E.scheduleUI=(c)=>ST.sheet('Отложить','<div class="modal"><textarea class="field" id="sm" rows="3" placeholder="Текст"></textarea><input class="field" id="st" type="datetime-local" style="margin-top:8px"><button class="btn big" id="ok" style="margin-top:10px">Запланировать</button><p style="color:#888;font-size:12px">Отправка с устройства (клиентский планировщик). Для серверного cron залейте обновлённый native_messenger.php.</p></div>',(el,close)=>{
    $('#ok',el).onclick=()=>{
      const msg=$('#sm',el).value.trim();const at=new Date($('#st',el).value).getTime();
      if(!msg||!at)return toast('Заполните поля');
      E.scheduleAdd({conversation_id:c.id,message:msg,at});
      close();toast('Запланировано');
    };
  });
  E.disappearUI=(c)=>ST.sheet('Исчезающие','<div class="modal">'+[
    [0,'Выкл'],[60,'1 минута'],[3600,'1 час'],[86400,'24 часа'],[604800,'7 дней']
  ].map(([s,l])=>'<button class="btn '+(E.disappearGet(c.id)===s?'':'gh')+'" data-s="'+s+'" style="width:100%;margin:4px 0">'+l+'</button>').join('')+
    '<p style="color:#888;font-size:12px">Клиентское скрытие по таймеру. Полное удаление на сервере — после API expire.</p></div>',(el,close)=>{
    el.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;E.disappearSet(c.id,+b.dataset.s);close();toast('Таймер обновлён')};
  });
  E.chatThemeUI=(c)=>{
    const themes=ls.get('st_chat_themes',{})||{};
    ST.sheet('Оформление','<div class="modal"><label>Акцент</label><input type="color" id="ac" value="'+(themes[c.id]&&themes[c.id].accent||'#fe2c55')+'"><button class="btn big" id="ok" style="margin-top:10px">Сохранить</button><button class="btn big gh" id="rs" style="margin-top:8px">Сброс</button></div>',(el,close)=>{
      $('#ok',el).onclick=()=>{themes[c.id]={accent:$('#ac',el).value};ls.set('st_chat_themes',themes);close();toast('Сохранено');E.applyChatTheme(c.id)};
      $('#rs',el).onclick=()=>{delete themes[c.id];ls.set('st_chat_themes',themes);close();E.applyChatTheme(c.id)};
    });
  };
  E.applyChatTheme=(cid)=>{
    const th=(ls.get('st_chat_themes',{})||{})[cid];
    const root=document.querySelector('.chat-screen');
    if(root)root.style.setProperty('--chat-accent', th&&th.accent||'#fe2c55');
  };
  E.folderPickUI=(c)=>{
    const d=E.foldersGet();
    ST.sheet('Папка','<div class="set">'+d.folders.map(f=>'<div class="it" data-f="'+esc(f.id)+'"><b>'+esc(f.name)+'</b></div>').join('')+'</div>',(el,close)=>{
      el.onclick=e=>{const it=e.target.closest('[data-f]');if(!it)return;E.folderAssign(c.id,it.dataset.f);close();toast('В папке')};
    });
  };
  E.chatSearchUI=(c)=>page('Поиск в чате',async body=>{
    body.innerHTML='<div style="padding:12px"><input class="field" id="q" placeholder="Текст сообщения" autofocus></div><div id="res"></div>';
    const run=async()=>{
      const q=$('#q',body).value.trim().toLowerCase();if(q.length<2)return;
      let msgs=[];
      try{const r=await rq(API,{query:{action:'messages',conversation_id:c.id,after:0}});msgs=(r.ok&&r.data.messages)||[]}catch(_){}
      const hit=msgs.filter(m=>String(m.body||m.message||'').toLowerCase().includes(q));
      $('#res',body).innerHTML=hit.length?('<div class="set">'+hit.map(m=>'<div class="it"><div><b>'+esc(m.username||'')+'</b><small>'+esc(String(m.body||m.message||'').slice(0,140))+'</small></div></div>').join('')+'</div>'):'<div class="empty">Ничего не найдено</div>';
    };
    $('#q',body).oninput=()=>{clearTimeout(body._t);body._t=setTimeout(run,300)};
  });

  /* ---------- Enhance fmtMsg for polls + links ---------- */
  const _fmt=ST.fmtMsg;
  if(_fmt){
    ST.fmtMsg=function(txt){
      const s=String(txt==null?'':txt);
      if(/^\[\[poll:/.test(s))return E.pollRender(s);
      let html=_fmt(s);
      // linkify plain URLs if not already
      html=html.replace(/(^|[^"'>])(https?:\/\/[^\s<]+)/g,(m,p,u)=>p+'<a href="'+esc(u)+'" rel="nofollow">'+esc(u)+'</a>');
      return html;
    };
  }

  /* ---------- Inbox toolbar ---------- */
  E.inboxEnhance=(pageEl)=>{
    if(!pageEl||pageEl._mp)return;pageEl._mp=1;
    const h1=pageEl.querySelector('h1');
    if(h1&&!h1.querySelector('.mp-tools')){
      const tools=document.createElement('span');
      tools.className='mp-tools';
      tools.style.cssText='position:absolute;left:48px;right:48px;top:50%;transform:translateY(-50%);display:flex;gap:8px;justify-content:center;pointer-events:none';
      tools.innerHTML='';
      // add bottom bar
      const bar=document.createElement('div');
      bar.className='mp-inbox-bar';
      bar.innerHTML='<button type="button" data-mp="folders">Папки</button><button type="button" data-mp="groups">Группы</button><button type="button" data-mp="pres">Статус</button>';
      pageEl.appendChild(bar);
      bar.onclick=e=>{
        const b=e.target.closest('[data-mp]');if(!b)return;
        if(b.dataset.mp==='folders')E.foldersUI();
        if(b.dataset.mp==='groups')E.groupsHub();
        if(b.dataset.mp==='pres')E.presenceUI();
      };
    }
  };
  E.foldersUI=()=>page('Папки',body=>{
    const d=E.foldersGet();
    body.innerHTML='<div class="set">'+d.folders.map(f=>'<div class="it"><b>'+esc(f.name)+'</b></div>').join('')+'</div>'+
      '<div style="padding:12px"><input class="field" id="fn" placeholder="Новая папка"><button class="btn big" id="ok" style="margin-top:8px">Добавить</button></div>';
    $('#ok',body).onclick=()=>{
      const n=$('#fn',body).value.trim();if(!n)return;
      d.folders.push({id:uid(),name:n});E.foldersSave(d);toast('Создано');E.foldersUI();
    };
  });
  E.presenceUI=()=>ST.sheet('Статус','<div class="set">'+[
    ['online','Онлайн'],['away','Отошёл'],['dnd','Не беспокоить'],['invisible','Невидимый']
  ].map(([k,l])=>'<div class="it" data-s="'+k+'"><b>'+l+'</b></div>').join('')+'</div>',(el,close)=>{
    el.onclick=e=>{const it=e.target.closest('[data-s]');if(!it)return;E.presenceSet(it.dataset.s);close();toast('Статус: '+it.dataset.s)};
  });

  /* Hook chatView menu: long-press tools via ST.ext.chatTools */
  E.openChatMenu=E.chatTools;

  // translate action helper for message rows
  E.translateMsg=async(text)=>{
    try{
      toast('Перевод…');
      const tr=await E.translateText(text);
      ST.sheet('Перевод','<div class="modal"><p style="white-space:pre-wrap">'+esc(tr)+'</p><button class="btn big" id="cp">Копировать</button></div>',(el,close)=>{
        $('#cp',el).onclick=()=>{try{navigator.clipboard.writeText(tr)}catch(_){}toast('Скопировано');close()};
      });
    }catch(err){toast(String(err.message||err))}
  };

  console.info('[messenger-plus] ready');
})();
