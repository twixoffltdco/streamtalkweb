/* StreamTalk Mobile Experience 2.4.1 */
(function(){
  if(!window.ST)return;
  const E=ST.ext=ST.ext||{};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast=m=>ST.toast&&ST.toast(m);
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
  let mini={el:null,video:null};
  function ensureMini(){
    if(mini.el)return mini.el;
    const el=document.createElement('div');el.className='st-mini hide';
    el.innerHTML='<div class="st-mini-thumb"></div><div class="st-mini-info"><b class="st-mini-t"></b></div><button type="button" class="st-mini-pp">❚❚</button><button type="button" class="st-mini-x">✕</button>';
    document.body.appendChild(el);
    el.querySelector('.st-mini-pp').onclick=function(){if(!mini.video)return;if(mini.video.paused){mini.video.play().catch(function(){});this.textContent='❚❚'}else{mini.video.pause();this.textContent='▶'}};
    el.querySelector('.st-mini-x').onclick=function(){E.miniClose()};
    mini.el=el;return el;
  }
  E.miniShow=function(opts){opts=opts||{};var el=ensureMini();el.querySelector('.st-mini-t').textContent=opts.title||'Видео';if(opts.thumb)el.querySelector('.st-mini-thumb').style.backgroundImage='url('+opts.thumb+')';el.classList.remove('hide');if(opts.videoEl)mini.video=opts.videoEl};
  E.miniClose=function(){if(mini.el)mini.el.classList.add('hide');mini.video=null;try{window.sl&&window.sl.setPipWanted&&window.sl.setPipWanted(false)}catch(e){}};
  var _setTab=ST.setTab;
  if(typeof _setTab==='function'){
    ST.setTab=function(tab){
      try{
        var v=document.querySelector('.feed video');
        if(v&&!v.paused&&tab!=='home'&&tab!=='feed'){E.miniShow({title:'Видео',videoEl:v});try{window.sl&&window.sl.setPipWanted&&window.sl.setPipWanted(true)}catch(e){}}
        if(tab==='home'||tab==='feed')E.miniClose();
      }catch(e){}
      return _setTab.apply(this,arguments);
    };
  }
  E.smartShare=function(title,text,url){
    if(window.sl&&window.sl.share){window.sl.share(title||'StreamTalk',text||'',url||'');return}
    if(navigator.share){navigator.share({title:title||'StreamTalk',text:text,url:url}).catch(function(){});return}
    try{navigator.clipboard.writeText(url||text||'')}catch(e){}
    toast('Ссылка скопирована');
  };
  E.downloads=function(){
    if(!ST.pushPage)return;
    ST.pushPage(function(root){
      root.innerHTML=ST.head('Загрузки',true)+'<div class="pbody"></div>';
      root.querySelector('[data-back]').onclick=ST.popPage;
      var body=root.querySelector('.pbody');
      var list=ls.get('st_downloads',[])||[];
      body.innerHTML='<div class="set">'+(list.map(function(d,i){return '<div class="it"><div><b>'+esc(d.name)+'</b><small>'+esc(d.status||'')+'</small></div></div>'}).join('')||'<div class="empty">Пока нет загрузок</div>')+'</div>';
    });
  };
  window.__pipMode=function(on){document.body.classList.toggle('is-pip',!!on)};
  console.info('[mobile-experience] ready');
})();
