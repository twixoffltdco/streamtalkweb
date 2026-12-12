'use strict';
/* StreamTalk Player — каскад источников: прямой поток → прокси зеркала → embed платформы → страница сайта.
   Сторожевой таймер и защита от «чёрного экрана»: если нет кадра — автоматически следующий источник. */
(function(){
const P={};
const FILE_RE=/\.(mp4|webm|ogv|mkv|mov|m4v|ts|mp3|aac|m4a|ogg|opus|flac|wav)(\?|#|$)/i;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
P.detect=function(url,kind){const u=String(url||''),k=String(kind||'').toLowerCase();
  if(k==='youtube'||/youtube\.com|youtu\.be|youtube-nocookie/i.test(u))return'youtube';
  if(k==='vk'||/vk\.com\/video|vkvideo\.ru|vk\.ru\/video|video_ext\.php/i.test(u))return'vk';
  if(k==='rutube'||/rutube\.ru/i.test(u))return'rutube';
  if(/twitch\.tv/i.test(u))return'twitch';
  if(/vimeo\.com/i.test(u))return'vimeo';
  if(/ok\.ru\/video|odnoklassniki/i.test(u))return'ok';
  if(/dailymotion\.com|dai\.ly/i.test(u))return'dailymotion';
  if(/netflix\.com/i.test(u))return'netflix';
  if(/boosty\.to|trovo\.live|kick\.com/i.test(u))return'frame';
  if(k==='m3u8'||k==='hls'||/\.m3u8(\?|#|$)/i.test(u))return'hls';
  if(k==='mpd'||/\.mpd(\?|#|$)/i.test(u))return'dash';
  if(k==='mp4'||k==='direct'||k==='file'||FILE_RE.test(u))return'file';
  return k||'unknown'};
const ytId=url=>{try{const u=new URL(url,'https://youtube.com');let id='';
  if(u.hostname.includes('youtu.be'))id=u.pathname.slice(1).split('/')[0];else if(u.searchParams.get('v'))id=u.searchParams.get('v');
  else{const m=u.pathname.match(/\/(embed|shorts|live|v)\/([^/?#]+)/);if(m)id=m[2]}
  id=String(id||'').replace(/[^a-zA-Z0-9_-]/g,'');return id.length>=6?id:''}catch(_){return''}};
const ORIGIN=()=>{const b=(window.ST&&ST.base&&ST.base())||'https://streamlivetv.freedev.app';return b};
const E={
  youtube:(u,v)=>{const id=ytId(u);if(!id)return'';const o=encodeURIComponent(ORIGIN());const qs='autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&fs=1&origin='+o+'&widget_referrer='+o;
    return(v==='nocookie'?'https://www.youtube-nocookie.com/embed/':'https://www.youtube.com/embed/')+id+'?'+qs},
  rutube:u=>{const m=String(u).match(/rutube\.ru\/(?:video|play\/embed)\/([a-zA-Z0-9]+)/i);return m?'https://rutube.ru/play/embed/'+m[1]+'?autoplay=1':''},
  vk:u=>{let m=String(u).match(/video(-?\d+)_(\d+)/i);if(!m){try{m=(new URL(u).searchParams.get('z')||'').match(/video(-?\d+)_(\d+)/i)}catch(_){}}
    if(m)return'https://vk.com/video_ext.php?oid='+m[1]+'&id='+m[2]+'&hd=2&autoplay=1';return/video_ext\.php/i.test(u)?u:''},
  dailymotion:u=>{try{const x=new URL(u);let id='';if(x.hostname.includes('dai.ly'))id=x.pathname.slice(1).split('/')[0];else{const m=x.pathname.match(/\/(?:video|embed)\/([a-zA-Z0-9]+)/);if(m)id=m[1]}return id?'https://www.dailymotion.com/embed/video/'+id+'?autoplay=1':''}catch(_){return''}},
  vimeo:u=>{const m=String(u).match(/vimeo\.com\/(?:video\/)?(\d+)/i);return m?'https://player.vimeo.com/video/'+m[1]+'?autoplay=1':''},
  ok:u=>{const m=String(u).match(/(?:ok\.ru|odnoklassniki)\/(?:video|videoembed)\/(\d+)/i);return m?'https://ok.ru/videoembed/'+m[1]:''}
};
P.attempts=function(o,base){const A=[];const url=o.url||'',emb=o.embed||'',site=o.siteUrl||'';
  const plat=P.detect(url||emb||site,o.kind||'');const proxy=u=>base+'/api/media_proxy.php?u='+encodeURIComponent(u);
  const push=(t,src,label)=>{if(src&&!A.some(a=>a.src===src))A.push({t,src,label})};
  if(plat==='netflix')return[{t:'blocked',src:url||emb||site,label:'Netflix (DRM)'}];
  if(plat==='youtube'){[url,emb,site].forEach(u=>{if(!u)return;push('frame',E.youtube(u),'YouTube');push('frame',E.youtube(u,'nocookie'),'YouTube·alt')})}
  else if(E[plat]){const e=E[plat](url)||E[plat](emb)||E[plat](site);push('frame',e,plat)}
  const isHls=plat==='hls'||/\.m3u8(\?|#|$)/i.test(url);const isFile=plat==='file'||(!isHls&&FILE_RE.test(url));
  if(url&&(isHls||isFile||plat==='unknown'||plat==='dash')){
    if(isHls){push('hls',url,'HLS');push('hls',proxy(url),'HLS·прокси')}
    else if(isFile){push('file',url,'MP4');push('file',proxy(url),'MP4·прокси')}
    else{push('hls',url,'авто·HLS');push('file',url,'авто·файл');push('hls',proxy(url),'авто·прокси')}}
  if(emb)push('frame',emb,'Embed');if(site)push('frame',site,'Сайт');return A};

/* mount(box, o, cb) → ctl. o: {url,kind,embed,siteUrl,poster,radio,loop,muted} ; cb:{base, onState(label,i,n), onPlaying, onFail} */
P.mount=function(box,o,cb){cb=cb||{};o=o||{};const base=cb.base||ORIGIN();
  box.querySelectorAll('.pl-ov,.pl-chip,.pl-buf').forEach(x=>x.remove());box.querySelectorAll('video,iframe').forEach(x=>x.remove());
  const ov=document.createElement('div');ov.className='pl-ov';box.appendChild(ov);
  const chip=document.createElement('button');chip.className='pl-chip hide';chip.type='button';box.appendChild(chip);
  let attempts=P.attempts(o,base),idx=-1,cur=null,hls=null,timer=0,dead=false,guard=0,recov=0;
  const setOv=(html,show)=>{ov.innerHTML=html||'';ov.classList.toggle('hide',!show)};
  const loading=t=>setOv('<div class="spin"></div><div class="pl-msg">'+esc(t||'Подключение…')+'</div>',true);
  const clean=()=>{clearTimeout(timer);clearInterval(guard);if(hls){try{hls.destroy()}catch(_){}hls=null}
    if(cur){try{if(cur.pause)cur.pause();cur.removeAttribute&&cur.removeAttribute('src');if(cur.load&&cur.tagName==='VIDEO')cur.load()}catch(_){}cur.remove();cur=null}};
  const fail=(why)=>{if(dead)return;clean();if(idx+1<attempts.length){return run(idx+1)}
    setOv('<div class="pl-msg"><b>Нет сигнала</b><br><small>'+esc(why||'Источник не отвечает')+'</small></div><div class="pl-act"><button class="btn" data-pl="retry">Повторить</button>'+(o.siteUrl?'<button class="btn gh" data-pl="site">На сайте</button>':'')+'</div>',true);
    chip.classList.add('hide');if(cb.onFail)cb.onFail(why)};
  const ok=()=>{if(dead)return;clearTimeout(timer);setOv('',false);if(cb.onPlaying)cb.onPlaying()};
  function run(i){if(dead)return;clean();idx=i;const a=attempts[i];if(!a){return fail('Нет источников')}
    if(cb.onState)cb.onState(a.label,i,attempts.length);
    chip.textContent='Источник: '+a.label+(attempts.length>1?' ('+(i+1)+'/'+attempts.length+')':'')+(attempts.length>1?' ⟳':'');chip.classList.toggle('hide',attempts.length<2);
    loading(i?('Пробуем: '+a.label):'Подключение…');
    if(a.t==='blocked'){return fail('Этот сервис защищён DRM и не воспроизводится в приложении')}
    if(a.t==='frame'){const f=document.createElement('iframe');f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';f.setAttribute('allowfullscreen','');f.referrerPolicy='no-referrer-when-downgrade';
      f.onload=()=>{if(dead||cur!==f)return;timer=setTimeout(ok,600)};f.src=a.src;box.insertBefore(f,ov);cur=f;timer=setTimeout(()=>{if(cur===f&&!dead)fail('Таймаут загрузки страницы')},16000);return}
    const v=document.createElement('video');v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.loop=o.loop!==false&&!o.radio&&false;if(o.loop)v.loop=true;v.muted=!!o.muted;
    if(o.radio)v.className='aud';cur=v;box.insertBefore(v,ov);
    const started=()=>{ // ждём реальный кадр
      let n=0;clearInterval(guard);guard=setInterval(()=>{if(dead||cur!==v){clearInterval(guard);return}n++;
        if(v.readyState>=2&&(v.videoWidth>0||o.radio||/\.(mp3|aac|m4a|ogg|opus|flac|wav)(\?|#|$)/i.test(a.src))){clearInterval(guard);ok();return}
        if(n===5&&v.paused)v.play().catch(()=>{});
        if(n>=14){clearInterval(guard);fail('Нет изображения (чёрный экран)')}},400)};
    v.addEventListener('error',()=>{if(cur===v)fail('Ошибка воспроизведения')});
    v.addEventListener('playing',started);v.addEventListener('loadeddata',started);
    let bt=0;const bf=document.createElement('div');bf.className='pl-buf hide';bf.textContent='Плохое соединение… загрузка';box.appendChild(bf);const rmv=()=>{try{bf.remove()}catch(_){}};v.addEventListener('waiting',()=>{clearTimeout(bt);bt=setTimeout(()=>bf.classList.remove('hide'),2200)});v.addEventListener('playing',()=>{clearTimeout(bt);bf.classList.add('hide')});v.addEventListener('emptied',rmv);
    const play=()=>{const p=v.play();if(p&&p.catch)p.catch(()=>{v.muted=true;v.play().catch(()=>{});if(cb.onMuted)cb.onMuted()})};
    const lim=a.t==='hls'?45000:35000;timer=setTimeout(()=>{if(cur===v&&!dead&&!(v.readyState>=2&&v.videoWidth>0))fail('Таймаут подключения')},lim);
    if(a.t==='hls'){
      if(window.Hls&&Hls.isSupported()){hls=new Hls({enableWorker:true,maxBufferLength:24,manifestLoadingMaxRetry:4,levelLoadingMaxRetry:4,fragLoadingMaxRetry:6,startFragPrefetch:true});
        hls.on(Hls.Events.MANIFEST_PARSED,(e,d)=>{play();if(cb.onLevels)cb.onLevels(d.levels.map((l,k)=>({idx:k,h:l.height||0,br:l.bitrate||0})),k=>{hls.currentLevel=k})});
        hls.on(Hls.Events.ERROR,(e,d)=>{if(!d||!d.fatal||cur!==v)return;
          if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&recov<1){recov++;try{hls.startLoad()}catch(_){}return}
          if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&recov<2){recov++;try{hls.recoverMediaError()}catch(_){}return}
          fail('Ошибка потока ('+(d.details||d.type)+'). Переключаем источник…'); run((idx+1)%Math.max(1,attempts.length))});
        hls.loadSource(a.src);hls.attachMedia(v)}
      else if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=a.src;play()}
      else return fail('HLS не поддерживается');
    }else{v.src=a.src;play()}}
  box.addEventListener('click',box._plclick=e=>{const b=e.target.closest('[data-pl],.pl-chip');if(!b)return;e.stopPropagation();
    if(b.classList.contains('pl-chip'))return run((idx+1)%attempts.length);
    if(b.dataset.pl==='retry'){attempts=P.attempts(o,base);return run(0)}
    if(b.dataset.pl==='site'&&o.siteUrl&&!/infinityfree|byet\.host|epiz\.com/i.test(String(o.siteUrl))){
      /* не уходим на InfinityFree — встроенный просмотр */
      try{
        const wrap=document.createElement('div');
        wrap.className='pl-embed-full';
        wrap.style.cssText='position:fixed;inset:0;z-index:80;background:#000;display:flex;flex-direction:column';
        wrap.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#111"><button type="button" data-pl-close class="btn gh">Закрыть</button><small style="color:#aaa;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+String(o.siteUrl).replace(/</g,'')+'</small></div><iframe src="'+String(o.siteUrl).replace(/"/g,'&quot;')+'" style="flex:1;border:0;width:100%;background:#000" allow="autoplay; fullscreen; encrypted-media" referrerpolicy="no-referrer-when-downgrade"></iframe>';
        document.body.appendChild(wrap);
        wrap.querySelector('[data-pl-close]').onclick=function(){wrap.remove()};
      }catch(_){ if(cb.openExternal) cb.openExternal(o.siteUrl); }
    }});
  if(!attempts.length){loading('');fail(o.emptyText||'Сейчас нет трансляции')}else run(0);
  const pipBtn=document.createElement('button');pipBtn.type='button';pipBtn.className='pl-pip hide';pipBtn.textContent='PiP';pipBtn.title='Картинка в картинке';
  pipBtn.onclick=e=>{e.stopPropagation();const v=cur&&cur.tagName==='VIDEO'?cur:null;
    if(window.sl&&window.sl.enterPip){try{window.sl.setPipWanted&&window.sl.setPipWanted(true)}catch(_){}window.sl.enterPip();return}
    if(v&&document.pictureInPictureEnabled&&!v.disablePictureInPicture){if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{});else v.requestPictureInPicture().catch(()=>{})}};
  box.appendChild(pipBtn);
  try{if(cur&&cur.tagName==='VIDEO'){cur.addEventListener('play',()=>{try{window.sl&&window.sl.setPipWanted&&window.sl.setPipWanted(true)}catch(_){}});cur.addEventListener('pause',()=>{try{window.sl&&window.sl.setPipWanted&&window.sl.setPipWanted(false)}catch(_){}});cur.addEventListener('ended',()=>{try{window.sl&&window.sl.setPipWanted&&window.sl.setPipWanted(false)}catch(_){}})}}catch(_){}
  const syncPip=()=>{const v=cur&&cur.tagName==='VIDEO'?cur:null;const ok=!!(v&&((window.sl&&window.sl.enterPip)||(document.pictureInPictureEnabled!==false)));pipBtn.classList.toggle('hide',!ok);pipBtn.style.display=ok?'':'none'};
  const _run=run;run=function(i){const r=_run(i);setTimeout(syncPip,400);return r};
  return{get el(){return cur},video(){return cur&&cur.tagName==='VIDEO'?cur:null},next(){run((idx+1)%Math.max(1,attempts.length))},
    destroy(){dead=true;clean();box.removeEventListener('click',box._plclick);ov.remove();chip.remove();try{pipBtn.remove()}catch(_){}box.querySelectorAll('.pl-buf').forEach(x=>x.remove())}}};
window.STPlayer=P;
})();
