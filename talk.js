window.APP_VERSION="2.4.4";
'use strict';
/* StreamTalk — TikTok-style клиент поверх StreamLive API */
(function(){
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>{n=+n||0;return n>=1e6?(n/1e6).toFixed(1).replace('.0','')+'M':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+'K':''+n};
const IC={home:'<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',live:'<rect x="2" y="6" width="14" height="12" rx="3"/><path d="M22 8l-6 4 6 4z"/>',msg:'<path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6A8 8 0 1 1 21 12z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',heart:'<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z"/>',cmt:'<path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6A8 8 0 1 1 21 12z"/>',mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',share:'<path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',back:'<path d="M15 18l-6-6 6-6"/>',note:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',send:'<path d="m22 2-7 20-4-9-9-4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M17 5a3.5 3.5 0 0 1 0 7M22 20a6 6 0 0 0-4-5.6"/>',repost:'<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',ban:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'};
const ic=n=>'<svg viewBox="0 0 24 24">'+(IC[n]||(window.STIcons&&STIcons[n])||'')+'</svg>';
const paintIcons=r=>$$('[data-i]',r).forEach(e=>{e.innerHTML=ic(e.dataset.i)});
const toast=(t)=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)};
const ls={get:(k,d)=>{try{const v=localStorage.getItem('st.'+k);return v==null?d:JSON.parse(v)}catch(_){return d}},set:(k,v)=>{try{localStorage.setItem('st.'+k,JSON.stringify(v))}catch(_){}}};

/* ---------- Transport ---------- */
const _CFG=window.__ST_CONFIG__||{};
const MIRRORS=(function(){
  const list=[];
  if(_CFG.apiBase) list.push(String(_CFG.apiBase).replace(/\/$/,''));
  if(_CFG.useRelativeApi) list.push(location.origin);
  // same-origin proxy path as synthetic base (paths stay /api/...)
  if(_CFG.proxyBase){
    const pb=String(_CFG.proxyBase).replace(/\/$/,'');
    list.push(pb.startsWith('http')?pb:(location.origin+pb));
  }
  list.push('https://domtv.blyz.ru','https://streamlivetv.freedev.app','https://streamliveru.web1337.net','https://platforma.blyz.ru');
  return [...new Set(list.filter(Boolean))];
})();
const S={base:ls.get('base',MIRRORS[0]),user:ls.get('user',null),key:ls.get('key',''),tab:'home',sub:'rec'};
// Web: prefer config base / relative proxy over stale localStorage mirror
try{
  if(_CFG.forceApiBase&&_CFG.apiBase){S.base=String(_CFG.apiBase).replace(/\/$/,'');ls.set('base',S.base)}
  else if(_CFG.useRelativeApi){S.base=location.origin;ls.set('base',S.base)}
  else if(_CFG.proxyBase){
    const pb=String(_CFG.proxyBase).replace(/\/$/,'');
    S.base=pb.startsWith('http')?pb:(location.origin+pb);
    ls.set('base',S.base);
  }
}catch(_){}

try{
  if(/tatnet\.app$/i.test(location.hostname)){
    // don't trust cached mirror that always fails CORS from browser
    const cached=ls.get('base',null);
    if(cached && /blyz\.ru|freedev\.app|web1337\.net/i.test(cached)){
      // keep list but re-probe every load
    }
  }
}catch(_){}

async function rq(path,o){const t0=Date.now();const r=await rq0(path,o);try{if(!(o&&o.quiet)&&window.ST&&ST.ext&&ST.ext.net){if(r.network)ST.ext.net.fail();else ST.ext.net.ok(Date.now()-t0)}}catch(_){}return r}

function normalizeApiPath(path){
  // some hosts rewrite /api/foo.php -> /api/foo
  return path;
}

async function parseLoose(res){
  const text=await res.text();
  if(/aes\.js|Доступ ограничен|cf-browser|just a moment|challenge-platform/i.test(text)){
    const err=new Error('CHALLENGE');
    err.challenge=true; err.text=text.slice(0,200);
    throw err;
  }
  try{return JSON.parse(text)}catch(_){}
  const a=text.indexOf('{'),b=text.lastIndexOf('}');
  if(a>=0&&b>a){try{return JSON.parse(text.slice(a,b+1))}catch(_){}}
  return null;
}

async function fetchApi(base, path, o){
  o=o||{};
  const attempts=[];
  const p0=path.split('?')[0];
  attempts.push(p0);
  if(/\.php$/i.test(p0)) attempts.push(p0.replace(/\.php$/i,''));
  else attempts.push(p0+'.php');
  let last={ok:false,network:true,error:'Нет соединения'};
  for(const p of [...new Set(attempts)]){
    try{
      const u=new URL(p, base.endsWith('/')?base:base+'/');
      if(o.query){for(const k in o.query)if(o.query[k]!=null)u.searchParams.set(k,o.query[k])}
      const h={'Accept':'application/json'};
      if(S.key)h['X-API-KEY']=S.key;
      let body;const method=o.method||'GET';
      if(o.body&&method!=='GET'){h['Content-Type']='application/json';body=JSON.stringify(o.body)}
      const res=await fetch(u.toString(),{method,headers:h,body,credentials:'include',mode:'cors'});
      const d=await parseLoose(res);
      if(!d){
        last={ok:false,error:'Сервер вернул не JSON (HTTP '+res.status+')',status:res.status,notJson:true};
        if(res.status===404||res.status===301||res.status===302) continue;
        if(res.status===403) return {ok:false,error:'API ограничил доступ (гео/VPN/антибот).',status:403,notJson:true};
        continue;
      }
      const ok=res.ok&&d&&d.ok!==false;
      return{ok,data:d,status:res.status,error:ok?null:(d&&d.error)||('Ошибка '+res.status)};
    }catch(e){
      if(e&&e.challenge){
        last={ok:false,notJson:true,challenge:true,error:'Зеркало отдаёт антибот-страницу вместо API. Web с другого домена так не работает: (1) включите CORS на API, (2) или положите web на тот же домен что API, (3) или proxy /st-api на tatnet.'};
        continue;
      }
      // CORS failures surface as TypeError: Failed to fetch
      const msg=String(e.message||e||'Нет соединения');
      last={ok:false,network:true,error:/Failed to fetch|NetworkError|CORS/i.test(msg)
        ? ('Сеть/CORS: браузер блокирует '+base+' с '+location.origin+'. Нужен CORS на API или same-origin proxy.')
        : msg};
    }
  }
  return last;
}

async function rq0(path,o){o=o||{};
  const viaBrowser=async()=>{
    return fetchApi(S.base, path, o);
  };
  if(window.sl&&window.sl.fetch){
    try{
      const r=await window.sl.fetch({base:S.base,path,method:o.method||'GET',query:o.query,body:o.body,apiKey:S.key||'',timeout:o.timeout||45000});
      if(r.network){
        // fallback через WebView fetch
        const fb=await viaBrowser();if(fb.ok||!fb.network)return fb;
        return{ok:false,network:true,error:r.error||'Нет соединения'};
      }
      if(r.notJson){
        const fb=await viaBrowser();
        if(fb.ok||(fb.data&&!fb.notJson))return fb;
        return{ok:false,error:r.challenge?'Сайт запросил проверку (антибот)':(r.error||'Сервер вернул не JSON'),status:r.status,notJson:true};
      }
      const d=r.data,ok=!!(r.ok&&d&&d.ok!==false);
      return{ok,data:d,status:r.status,error:ok?null:(d&&d.error)||('Ошибка '+r.status)};
    }catch(e){return viaBrowser()}
  }
  return viaBrowser();
}
async function probeMirror(base){
  const paths=['/api/native_ping.php','/api/native_ping','/api/native_home.php','/api/native_home','/api/native_streamtalk.php','/api/native_streamtalk'];
  for(const path of paths){
    try{
      if(window.sl&&window.sl.fetch){
        const q=path.includes('native_home')?{type:'channels',limit:1}:path.includes('streamtalk')?{action:'ping'}:undefined;
        const p=path.split('?')[0];
        const r=await window.sl.fetch({base,path:p,method:'GET',query:q,apiKey:S.key||'',timeout:20000});
        if(r&&!r.network&&r.status&&r.status>0&&r.status<600)return true;
      }else{
        const r=await fetchApi(base, path.split('?')[0], {
          query: path.includes('native_home')?{type:'channels',limit:1}:path.includes('streamtalk')?{action:'ping'}:undefined
        });
        if(r&&r.ok)return true;
      }
    }catch(_){}
  }
  return false;
}
async function pickMirror(){
  const forced=['https://domtv.blyz.ru','https://streamlivetv.freedev.app','https://streamliveru.web1337.net'];
  let list=forced.slice();
  try{const c=ls.get('mirrorsCustom',[])||[];list=list.concat(c)}catch(_){}
  try{if(window.sl&&window.sl.info){const i=await window.sl.info();if(i&&i.mirrors&&i.mirrors.length)list=i.mirrors.concat(list)}}catch(_){}
  list=[...new Set(list.map(x=>String(x||'').replace(/\/$/,''))) ].filter(Boolean);
  // DomTV всегда первый
  list=['https://domtv.blyz.ru',...list.filter(x=>x!=='https://domtv.blyz.ru')];
  const mode=ls.get('mirrorMode','auto');
  const saved=(ls.get('base','')||'').replace(/\/$/,'');
  let order=list.slice();
  if(mode==='manual'&&saved) order=[saved,...list.filter(x=>x!==saved)];
  for(const b of order){
    try{if(window.sl&&window.sl.allowMirror)await window.sl.allowMirror(b)}catch(_){}
    try{
      if(await probeMirror(b)){S.base=b;ls.set('base',b);return b}
    }catch(_){}
  }
  // даже если probe сомневается — ставим DomTV (SSL trust на native)
  S.base='https://domtv.blyz.ru';ls.set('base',S.base);
  try{if(window.sl&&window.sl.allowMirror)await window.sl.allowMirror(S.base)}catch(_){}
  return S.base;
}

/* ---------- РКН: локально + официальный реестр (без выдуманного API) ---------- */
const RKN_REG='https://knd.gov.ru/licenses-registry';
const RKN_LS=()=>ls.get('rkn_local',{}); // { "c:slug|id": {number,url,source,checked_at} }
function rknKey(ch){
  if(!ch)return '';
  if(ch.id)return 'id:'+ch.id;
  if(ch.slug)return 'slug:'+ch.slug;
  if(ch.title)return 'title:'+String(ch.title).toLowerCase();
  return '';
}
function rknGetLocal(ch){
  const k=rknKey(ch);if(!k)return null;
  const all=RKN_LS();
  return all[k]||all['slug:'+(ch.slug||'')]||all['title:'+String(ch.title||'').toLowerCase()]||null;
}
function rknSaveLocal(ch,data){
  const k=rknKey(ch);if(!k)return;
  const all=RKN_LS();
  all[k]=Object.assign({source:'user_checked',checked_at:new Date().toISOString()},data||{});
  ls.set('rkn_local',all);
}
function rknOpenRegistry(num){
  // Официальный реестр Роскомнадзора / ГИС ТОР КНД — поиск на сайте
  const url=RKN_REG;
  try{if(window.sl&&window.sl.openExternal)window.sl.openExternal(url);else openExternal(url)}catch(_){openExternal(url)}
  if(num)toast('В реестре найдите номер: '+num);
  else toast('Открыт официальный реестр РКН — введите название или номер');
}
function rknBadgeHTML(rkn){
  if(!rkn)return '';
  const num=String(rkn.number||rkn.reg_number||rkn.rkn_number||rkn.reg||'').trim();
  if(!num)return '';
  const ok=rkn.source==='official_verified'||rkn.verified===true||rkn.verified===1;
  const url=esc(rkn.url||rkn.rkn_url||RKN_REG);
  const n=esc(num);
  return '<p class="rkn ok" data-rkn-act="open" data-num="'+n+'" data-url="'+url+'"><span class="rkn-ic">'+ic('shield-check')+'</span><span>'+(ok?'Зарегистрирован в РКН':'РКН')+' · <b>№ '+n+'</b></span></p>';
}

async function resolveChannel(p){
  // Найти канал по id / slug / title через home+profile API
  let ch=null;
  if(p&&p.id){ch={id:+p.id,slug:p.slug||'',title:p.title||p.name||''}}
  const tries=[];
  if(p&&p.slug)tries.push({action:'channel_profile',slug:p.slug});
  if(p&&p.id)tries.push({action:'channel_profile',channel_id:p.id});
  if(p&&(p.title||p.name))tries.push({action:'channel_profile',title:p.title||p.name});
  for(const q of tries){
    try{
      const r=await rq(API,{query:q,quiet:true});
      if(r.ok&&r.data&&r.data.channel){
        ch=r.data.channel;
        return {ch, vids:r.data.videos||[], rkn:r.data.rkn||null};
      }
    }catch(_){}
  }
  // home channels
  try{
    const [a,b]=await Promise.all([
      rq('/api/native_home.php',{query:{type:'channels',limit:200,type_filter:'tv'},quiet:true}),
      rq('/api/native_home.php',{query:{type:'channels',limit:200,type_filter:'radio'},quiet:true})
    ]);
    const list=[...(a.ok&&a.data&&a.data.channels||[]),...(b.ok&&b.data&&b.data.channels||[])];
    const title=(p.title||p.name||'').toLowerCase();
    const slug=(p.slug||'').toLowerCase();
    const found=list.find(c=> (slug&&String(c.slug||'').toLowerCase()===slug) || (title&&String(c.title||'').toLowerCase()===title) || (p.id&&+c.id===+p.id));
    if(found)ch={id:+found.id,slug:found.slug||'',title:found.title||'',logo_url:found.logo_url,description:found.description||found.desc||'',rkn_number:found.rkn_number||found.reg_number,rkn_url:found.rkn_url,rkn_source:found.rkn_source};
  }catch(_){}
  return {ch, vids:[], rkn:null};
}
function normalizeRkn(x, channelId){
  if(!x)return null;
  // {number,url,source} or map by id
  if(x.number||x.reg_number||x.rkn_number||x.reg)return {number:x.number||x.reg_number||x.rkn_number||x.reg,url:x.url||x.rkn_url||RKN_REG,source:x.source||x.rkn_source||'',verified:!!(x.verified||x.source==='official_verified')};
  if(channelId&&x[channelId])return normalizeRkn(x[channelId]);
  if(channelId&&x[String(channelId)])return normalizeRkn(x[String(channelId)]);
  // first entry in object map
  if(typeof x==='object'){
    const k=Object.keys(x)[0];
    if(k&&x[k]&&(x[k].number||x[k].reg_number))return normalizeRkn(x[k]);
  }
  return null;
}
async function loadRknForChannel(ch){
  if(!ch)return null;
  let rkn=null;
  if(ch.rkn_number||ch.reg_number)rkn=normalizeRkn(ch);
  // rkn_info
  if(ch.id){
    try{
      const rr=await rq(API,{query:{action:'rkn_info',channel_ids:String(ch.id)},quiet:true});
      if(rr.ok&&rr.data){
        const raw=rr.data.rkn||rr.data;
        rkn=normalizeRkn(raw, ch.id)||rkn;
      }
    }catch(_){}
  }
  // channel_profile again only rkn
  if(!rkn&&(ch.id||ch.slug||ch.title)){
    try{
      const q={action:'channel_profile'};
      if(ch.id)q.channel_id=ch.id; else if(ch.slug)q.slug=ch.slug; else q.title=ch.title;
      const pr=await rq(API,{query:q,quiet:true});
      if(pr.ok&&pr.data){
        rkn=normalizeRkn(pr.data.rkn, ch.id)||normalizeRkn(pr.data.channel, ch.id)||rkn;
      }
    }catch(_){}
  }
  const loc=rknGetLocal(ch);
  if(loc&&loc.number)rkn=rkn||normalizeRkn(loc);
  return rkn;
}


function rknBind(root,ch){
  if(!root)return;
  root.querySelectorAll('[data-rkn-act]').forEach(el=>{
    el.onclick=()=>{
      const u=el.getAttribute('data-url')||RKN_REG;
      try{if(window.sl&&window.sl.openExternal)window.sl.openExternal(u);else openExternal(u)}catch(_){openExternal(u)}
    };
  });
}


const abs=u=>!u?'':/^(https?:|data:|blob:)/.test(u)?u:S.base+(u[0]==='/'?'':'/')+u;

/* ---------- Локальные данные: подписки, лайки, интересы ---------- */
const DB={
  follows:ls.get('follows',[]),likes:ls.get('likes',{}),saved:ls.get('saved',{}),
  aff:ls.get('aff',{ch:{},tok:{}}),seen:ls.get('seen',{}),history:ls.get('history',[]),
  save(){ls.set('follows',this.follows);ls.set('likes',this.likes);ls.set('saved',this.saved);ls.set('aff',this.aff);ls.set('seen',this.seen);ls.set('history',this.history)},
  folKey(f){
    if(!f)return '';
    if(typeof f==='string')return f;
    if(f.id)return 'c:id:'+f.id;
    if(f.channel_id)return 'c:id:'+f.channel_id;
    if(f.slug)return 'c:slug:'+String(f.slug).toLowerCase();
    if(f.title)return 'c:'+String(f.title);
    return f.key||'';
  },
  matchFol(f,k){
    if(!f)return false;
    const key=f.key||this.folKey(f);
    if(k&&(key===k||f.key===k))return true;
    if(k&&k.startsWith('c:id:')&&String(f.id||f.channel_id||'')===k.slice(5))return true;
    if(k&&k.startsWith('c:slug:')&&String(f.slug||'').toLowerCase()===k.slice(7))return true;
    if(k&&k.startsWith('c:')&&!k.startsWith('c:id:')&&!k.startsWith('c:slug:')&&String(f.title||'')===k.slice(2))return true;
    return false;
  },
  isFol(kOrObj){
    if(kOrObj&&typeof kOrObj==='object'){
      const keys=[this.folKey(kOrObj)];
      if(kOrObj.id)keys.push('c:id:'+kOrObj.id);
      if(kOrObj.channel_id)keys.push('c:id:'+kOrObj.channel_id);
      if(kOrObj.slug)keys.push('c:slug:'+String(kOrObj.slug).toLowerCase());
      if(kOrObj.title)keys.push('c:'+kOrObj.title);
      if(kOrObj.channel_title)keys.push('c:'+kOrObj.channel_title);
      return this.follows.some(f=>keys.some(k=>this.matchFol(f,k)));
    }
    return this.follows.some(f=>this.matchFol(f,kOrObj));
  },
  toggleFol(f){
    const obj=typeof f==='string'?{key:f,title:String(f).replace(/^c:/,''),type:'channel'}:{type:f.type||'channel',id:f.id||f.channel_id||0,slug:f.slug||f.channel_slug||'',title:f.title||f.channel_title||'',key:this.folKey(f)};
    obj.key=this.folKey(obj);
    const i=this.follows.findIndex(x=>this.matchFol(x,obj.key)||(obj.id&&+x.id===+obj.id)||(obj.slug&&x.slug&&String(x.slug).toLowerCase()===String(obj.slug).toLowerCase())||(obj.title&&x.title===obj.title));
    if(i>=0){this.follows.splice(i,1);this.save();return false}
    this.follows.push(obj);this.save();
    // best-effort server sync
    try{if(obj.id)rq('/api/native_streamtalk.php',{method:'POST',body:{action:'follow',channel_id:obj.id},quiet:true,timeout:12000})}catch(_){}
    try{if(obj.slug)rq('/api/native_streamtalk.php',{method:'POST',body:{action:'follow',slug:obj.slug},quiet:true,timeout:12000})}catch(_){}
    return true;
  },
  pushHist(v){if(!v||!v.id)return;this.history=[{id:v.id,slug:v.slug,title:v.title,channel_title:v.channel_title,channel_id:v.channel_id,channel_slug:v.channel_slug,thumbnail_url:v.thumbnail_url,ts:Date.now()},...this.history.filter(x=>x.id!==v.id)].slice(0,200);this.save()},
  bump(v,w){const c=v.channel_title||'';this.aff.ch[c]=(this.aff.ch[c]||0)+w;
    toks(v.title).forEach(t=>{this.aff.tok[t]=(this.aff.tok[t]||0)+w});
    const ks=Object.keys(this.aff.tok);if(ks.length>400){ks.sort((a,b)=>this.aff.tok[a]-this.aff.tok[b]).slice(0,150).forEach(k=>delete this.aff.tok[k])}this.save()}
};
function toks(t){return String(t||'').toLowerCase().replace(/[^a-zа-яё0-9 ]/gi,' ').split(/\s+/).filter(x=>x.length>3).slice(0,12)}
/* Рекомендации: свежесть + интерес к каналу + слова из названия + немного случайности; просмотренное — вниз */
function score(v,i){let s=Math.max(0,40-i*0.6);s+=Math.min(60,(DB.aff.ch[v.channel_title]||0)*6);
  toks(v.title).forEach(t=>{s+=Math.min(12,(DB.aff.tok[t]||0)*2)});s+=Math.log10((v.views_count||0)+1)*3;
  if(DB.seen[v.id])s-=70;if(DB.isFol({title:v.channel_title,id:v.channel_id,slug:v.channel_slug}))s+=18;s+=Math.random()*14;return s}
const rank=a=>a.map((v,i)=>[score(v,i),v]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);

/* ---------- Каркас ---------- */
const API='/api/native_streamtalk.php';
const EMO_RE=/^(?:\p{Extended_Pictographic}|\p{Emoji_Presentation}|\u200d|\ufe0f|\s)+$/u;

/* ---------- Стикеры (TikTok-style) ---------- */
const ST_PACKS={
  '🔥':['🔥','❤️','💯','✨','⚡','💥','🌟','⭐','💫','💢','🎉','🎊','🥳','🎈','🎁','🏆','💖','💗','💓','💞','💕','❣️','❤️‍🔥','🧡'],
  '😂':['😂','🤣','😭','😱','🤯','😅','😆','😁','😊','😇','🙂','😉','😍','🥰','😘','🤩','🥹','🥲','😏','😌','😋','😛','😜','🤪'],
  '😎':['😎','🤗','🫡','🫠','😴','🤒','🤢','🥵','🥶','🥴','😵','🤠','🤑','🤓','🧐','😈','👿','💀','👻','👽','🤖','🎃','💩','🤡'],
  '👍':['👍','👎','👏','🙌','🤝','✌️','🤞','🤟','🤘','👌','👊','✊','💪','🙏','👀','🧠','🖐️','✋','👋','🤙','👈','👉','👆','👇'],
  '🐱':['🐱','🐶','🐼','🦊','🐯','🦁','🐮','🐷','🐸','🐵','🦄','🐝','🦋','🐢','🐙','🌸','🐲','🦖','🦕','🐳','🐬','🦈','🐧','🦩'],
  '🍕':['🍕','🍔','🍟','🌮','🍣','🍩','🍪','🎂','☕','🧋','🍺','🥂','🍾','🧃','🍎','🍉','🍇','🍓','🍒','🍑','🍫','🍿','🧁','🍦'],
  '🎮':['🎮','🎯','🎲','🎬','🎵','🎶','🎧','🎤','📸','🚀','🛸','📺','💡','💎','👑','🪄','📱','💻','🕹️','🏆','🥇','🥈','🥉','🎖️'],
  '💬':['💬','💭','🗯️','📢','🔔','🔕','📌','📍','❤️','🖤','🤍','🤎','💜','💙','💚','💛'],
  '🌙':['🌙','☀️','🌈','☁️','❄️','🌊','🌋','🗺️','🧭','🪐','🌍','🌏','🌎','☄️','🌠','🌌']
};
function stickerPanelHTML(id){
  const cats=Object.keys(ST_PACKS);
  let html='<div class="stk-tabs">'+cats.map((c,i)=>'<button type="button" class="stk-tab'+(i===0?' on':'')+'" data-cat="'+c+'">'+c+'</button>').join('')+'</div>';
  cats.forEach((c,i)=>{html+='<div class="chat-stk-grid'+(i?' hide':'')+'" data-cat-grid="'+c+'">'+ST_PACKS[c].map(s=>'<button type="button" class="chat-stk" data-stk="'+s+'">'+s+'</button>').join('')+'</div>'});
  return html;
}
function bindStickerPanel(panel,onPick){
  if(!panel)return;
  panel.onclick=e=>{
    const tab=e.target.closest('.stk-tab');
    if(tab){
      panel.querySelectorAll('.stk-tab').forEach(x=>x.classList.toggle('on',x===tab));
      panel.querySelectorAll('[data-cat-grid]').forEach(g=>g.classList.toggle('hide',g.getAttribute('data-cat-grid')!==tab.dataset.cat));
      return;
    }
    const b=e.target.closest('[data-stk]');
    if(b&&onPick)onPick(b.dataset.stk);
  };
}

function fmtMsg(txt){let s=String(txt==null?'':txt).trim();s=s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
  let m=s.match(/^\[\[lottie:([a-zA-Z0-9_.:-]+)\]\]$/i);if(m)return'<span class="lt stk" data-l="'+esc(m[1])+'"></span>';
  m=s.match(/^\[\[sticker:(.+?)\]\]$/i);if(m)return'<span class="big-stk stk">'+esc(m[1])+'</span>';
  let h=esc(s).replace(/\[\[sticker:(.+?)\]\]/gi,'<span class="big-stk in">$1</span>').replace(/\[\[lottie:([a-zA-Z0-9_.:-]+)\]\]/gi,'<span class="lt in" data-l="$1"></span>')
    .replace(/!\[gif\]\((https?:[^)\s]+)\)/gi,'<img class="tg-gif" src="$1" alt="gif" loading="lazy">').replace(/(https?:\/\/[^\s<]+)/g,'<span class="lnk">$1</span>');
  if(s.length<=16&&EMO_RE.test(s))return'<span class="big-stk stk emo1">'+esc(s)+'</span>';return h}
function hydrate(root){if(!window.lottie&&!hydrate.loading&&root&&root.querySelector&&root.querySelector('[data-l]')){hydrate.loading=1;const sc=document.createElement('script');sc.src='vendor/lottie.min.js';sc.onload=()=>hydrate(document);document.head.appendChild(sc);return}
  if(!window.lottie)return;$$('[data-l]:not([data-d])',root||document).forEach(el=>{el.dataset.d=1;try{lottie.loadAnimation({container:el,renderer:'svg',loop:true,autoplay:true,path:'stickers/sl_original/'+el.dataset.l+'.json'})}catch(_){}})}
const mediaCache={};
async function mediaUrl(u){u=abs(u);if(!u)return'';if(mediaCache[u])return mediaCache[u];
  try{if(window.sl&&window.sl.blob){const r=await window.sl.blob({base:S.base,url:u,apiKey:S.key});if(r&&r.b64){const bin=atob(r.b64);const arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return mediaCache[u]=URL.createObjectURL(new Blob([arr],{type:r.type||'application/octet-stream'}))}}}catch(_){}
  return u}
const dn=n=>String(n||'').startsWith('deleted_')?'Удалённый аккаунт':n;const avs=u=>u?' style="background-image:url('+esc(abs(u))+');background-size:cover;color:transparent"':'';
const stage=$('#stage');let cleanup=null,stack=[];
function mount(fn){if(cleanup){try{cleanup()}catch(_){}cleanup=null}stage.innerHTML='';stack=[];cleanup=fn(stage)||null}
function needAuth(){if(S.user)return false;authSheet();return true}
function setTab(t){S.tab=t;$$('#tabbar button,#side button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  if(t==='home')mount(homeView);else if(t==='live')mount(r=>ST.ext.liveView(r));else if(t==='friends')mount(r=>ST.ext.friendsView(r));else if(t==='inbox')mount(inboxView);else if(t==='me')mount(()=>profileView(S.user&&{kind:'user',username:S.user.username,self:true}))}
const navClick=e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.tab;
  if(t==='plus')return createSheet();if(t==='svc')return ST.ext.services();if(t==='set')return ST.ext.settings();if((t==='inbox'||t==='me')&&needAuth())return;setTab(t)};
$('#tabbar').addEventListener('click',navClick);$('#side').addEventListener('click',navClick);
function sheet(title,html,onMount){const root=$('#sheet-root');const back=document.createElement('div');back.className='back';
  back.innerHTML='<div class="sheet"><header>'+esc(title)+'<u>'+ic('x')+'</u></header><div class="body">'+html+'</div></div>';root.appendChild(back);
  const close=()=>back.remove();back.addEventListener('click',e=>{if(e.target===back||e.target.tagName==='U')close()});if(onMount)onMount(back,close);return{el:back,close}}

/* ---------- Вход ---------- */
function authSheet(){let mode='login';
  const s=sheet('Войти в StreamTalk','',()=>{});const body=$('.body',s.el);
  const paint=()=>{body.innerHTML='<div class="modal"><input class="field" id="a1" placeholder="'+(mode==='login'?'Логин или email':'Email')+'" autocomplete="username">'+(mode==='register'?'<input class="field" id="a0" placeholder="Логин">':'')+'<input class="field" id="a2" type="password" placeholder="Пароль" autocomplete="current-password"><input class="field" id="a3" placeholder="Код 2FA (если включён)" '+(mode==='register'?'style="display:none"':'')+'><p id="aerr" style="color:#fe2c55;min-height:18px;margin:6px 0"></p><button class="btn big" id="ago">'+(mode==='login'?'Войти':'Зарегистрироваться')+'</button><p style="text-align:center;color:#999;margin-top:14px;cursor:pointer" id="asw">'+(mode==='login'?'Нет аккаунта? Регистрация':'Уже есть аккаунт? Войти')+'</p></div>';
    $('#asw',body).onclick=()=>{mode=mode==='login'?'register':'login';paint()};
    $('#ago',body).onclick=async()=>{const v=id=>($('#'+id,body)||{value:''}).value.trim();const err=$('#aerr',body);err.textContent='';
      const b=mode==='login'?{action:'login',login:v('a1'),password:$('#a2',body).value,code:v('a3')}:{action:'register',email:v('a1'),username:v('a0'),password:$('#a2',body).value};
      const r=await rq('/api/native_auth.php',{method:'POST',body:b,timeout:45000});if(!r.ok){err.textContent=r.error||(r.notJson?'Сервер авторизации недоступен — смените зеркало':'Не удалось');return}if(!r.data||!(r.data.user||r.data.api_key||r.data.ok)){err.textContent='Пустой ответ сервера';return}
      const d=r.data;S.user=d.user||null;S.key=d.api_key||'';ls.set('user',S.user);ls.set('key',S.key);
      if(d.session_id&&d.session_name&&window.sl&&window.sl.persistSession)await window.sl.persistSession(S.base,d.session_name,d.session_id);
      if(ST.ext.accountSaved)ST.ext.accountSaved(d);if(ST.ext.afterLogin)ST.ext.afterLogin();s.close();toast('Привет, '+(S.user&&S.user.username||'')+'!');pollUnread();setTab(S.tab)}};
  paint()}
async function logout(){await rq('/api/native_auth.php',{method:'POST',body:{action:'logout'}});if(window.sl&&window.sl.clearCookies)window.sl.clearCookies(S.base);S.user=null;S.key='';ls.set('user',null);ls.set('key','');setTab('home')}

/* ---------- Видео: подготовка источника ---------- */
const detailCache={};
async function detail(v){if(detailCache[v.slug])return detailCache[v.slug];
  const p=rq('/api/native_videos.php',{query:{action:'detail',slug:v.slug}}).then(r=>r.ok?r.data:{ok:false,error:r.error});detailCache[v.slug]=p;return p}
const prefs=Object.assign({sound:true,glass:true},ls.get('prefs',{}));
function optsVideo(vd){let url=vd.play_url||vd.stream_url||vd.file_url||'';const emb=vd.embed_url||vd.embed||vd.iframe||'';const src=vd.source_url||'';
  if(!url&&src&&/\.(m3u8|mp4|webm)(\?|#|$)/i.test(src))url=src;
  if(!emb&&src&&/youtube|youtu\.be|vk\.com|vkvideo|rutube/i.test(src))url=url||src;
  if(!emb&&!url&&src)url=src;
  return{url,kind:vd.platform||vd.type||'',embed:emb,siteUrl:'',poster:vd.thumbnail_url}}
function optsChannel(data,ch){const src=data.source||{};return{url:src.url||src.play_url||src.stream_url||'',kind:src.type||src.kind||src.format||'',embed:data.embed_url||src.embed||'',
  siteUrl:'',poster:ch.logo_url,radio:ch.type==='radio'||data.radio===true,emptyText:'Сейчас нет трансляции'}}
function mountPlayer(box,o,x){x=x||{};o=Object.assign({muted:!prefs.sound},o);
  const ctl=STPlayer.mount(box,o,{base:S.base,openExternal:u=>openExternal(u),
    onMuted(){toast('Звук выключен браузером — нажмите на видео')},
    onPlaying(){const v=ctl.video();if(v&&x.onVideo)x.onVideo(v)},onFail:x.onFail,onLevels:x.onLevels});
  return{get el(){return ctl.video()||ctl.el},ctl,destroy(){ctl.destroy()}}}

/* ---------- Лента (Для вас / Подписки) ---------- */
function homeView(root){
  root.innerHTML='<div class="top"><i class="lvb">'+ic('live')+'<b>LIVE</b></i><span data-s="fol">Подписки</span><span data-s="watch">Смотреть</span><span data-s="rec" class="on">Рекомендации</span><i class="srch">'+ic('search')+'</i></div><div class="feed" id="feed"></div>';
  const feed=$('#feed',root);let items=[],offset=0,loading=false,done=false,players=new Map(),curIdx=-1,off=false,shown=0;
  const titleEl=$$('.top span',root);
  const setSub=s=>{S.sub=s;titleEl.forEach(x=>x.classList.toggle('on',x.dataset.s===s));reset()};
  titleEl.forEach(x=>x.onclick=()=>setSub(x.dataset.s));{const lb=$('.lvb',root);if(lb)lb.onclick=()=>setTab('live')}$('.srch',root).onclick=()=>searchView();
  const cached=ls.get('feedcache',[]);
  async function load(){if(loading||done)return;loading=true;
    const r=await rq('/api/native_videos.php',{query:{action:'list',limit:40,offset}});
    loading=false;if(!r.ok){if(!items.length&&cached.length){append(cached);return}if(!items.length)feed.innerHTML='<div class="empty">'+esc(r.error||'Не удалось загрузить ленту')+'<br><br><button class="btn" id="retry">Повторить</button></div>',$('#retry',feed).onclick=()=>{feed.innerHTML='';reset()};return}
    const v=(r.data.videos||[]);if(v.length<40)done=true;offset+=v.length;if(offset<=40)ls.set('feedcache',v.slice(0,30));append(v)}
  function append(list){let v=list.slice();
    if(S.sub==='fol'){v=v.filter(x=>DB.isFol({title:x.channel_title,id:x.channel_id,slug:x.channel_slug})||DB.isFol('u:'+x.channel_title));if(!v.length&&!items.length){feed.innerHTML='<div class="empty">Пока пусто.<br>Подпишитесь на авторов в ленте — их видео появятся здесь.</div>';return}}
    else if(S.sub==='watch')v=v.sort((a,b)=>(b.views_count||0)-(a.views_count||0));
    else v=rank(v);
    v.forEach(x=>{items.push(x);feed.appendChild(card(x));shown++;if(S.sub==='rec'&&shown%9===0)feed.appendChild(suggest())});collabLoad(v);
    if(!feed.children.length&&S.sub==='fol')feed.innerHTML='<div class="empty">Нет видео от ваших подписок</div>';observe()}
  function card(v){const c=document.createElement('section');c.className='card';c.dataset.id=v.id;c._v=v;
    const liked=!!DB.likes[v.id];
    c.innerHTML='<div class="bg" style="background-image:url('+esc(abs(v.thumbnail_url))+')"></div><div class="shade"></div><div class="tap"></div><div class="pp">'+ic('play')+'</div>'+
    '<div class="rail"><div class="ava'+(DB.isFol({title:v.channel_title,id:v.channel_id,slug:v.channel_slug})?' fol':'')+'" data-a="ch" style="background-image:url('+esc(abs(v.channel_avatar||v.thumbnail_url))+')"><i data-a="fol" class="ava-plus">'+(DB.isFol({title:v.channel_title,id:v.channel_id,slug:v.channel_slug})?'✓':'+')+'</i></div>'+
    '<button data-a="like" class="'+(liked?'liked':'')+'">'+ic('heart')+'<span>'+fmt(Math.round((v.views_count||0)/9)+(liked?1:0))+'</span></button>'+
    '<button data-a="cmt">'+ic('cmt')+'<span>Коммент</span></button>'+
    '<button data-a="share">'+ic('share')+'<span>Поделиться</span></button>'+
    '<button data-a="mark">'+ic('mark')+'<span>'+(DB.saved[v.id]?'В избр.':'Сохр.')+'</span></button>'+
    '<button data-a="mute">'+ic('volume-2')+'<span>Звук</span></button>'+
    '<button data-a="more">···<span>Ещё</span></button>'+
    '<div class="disc" style="background-image:url('+esc(abs(v.thumbnail_url))+')"></div></div>'+
    '<div class="info"><b data-a="ch">@'+esc(v.channel_title||'streamtalk')+'</b><span class="collab hide" data-a="collab"></span><p>'+esc(v.title)+'</p><div class="snd" data-a="snd" style="cursor:pointer">'+ic('note')+' оригинальный звук — '+esc(v.channel_title||'')+' · '+ic('eye')+' '+fmt(v.views_count)+'</div></div><div class="bar"><i></i></div>';
    return c}
  async function collabLoad(list){const ids=list.map(x=>x.id).filter(Boolean).slice(0,80);if(!ids.length)return;const r=await rq(API,{query:{action:'collab_info',ids:ids.join(',')},quiet:true});if(!r.ok||!r.data.collabs)return;
    for(const id in r.data.collabs){const c=$('.card[data-id="'+id+'"]',feed);if(!c)continue;const L=r.data.collabs[id];c._collab=L;const el=$('.collab',c);if(!el)continue;el.classList.remove('hide');
      el.innerHTML=ic('handshake')+'<em>2</em>'+L.map(a=>'<i'+avs(a.avatar_url)+'>'+(a.avatar_url?'':esc((a.username||'?')[0].toUpperCase()))+'</i>').join('')}}
  function suggest(){const s=document.createElement('section');s.className='sug';
    const chs=[...new Set(items.map(x=>x.channel_title).filter(Boolean))].filter(n=>!DB.isFol('c:'+n)).slice(0,4);
    s.innerHTML='<h2>Возможно, вам понравится</h2>'+chs.map(n=>'<div class="row" data-ch="'+esc(n)+'"><div class="a" style="background-image:url('+esc(abs((items.find(x=>x.channel_title===n)||{}).thumbnail_url))+')"></div><div><b>@'+esc(n)+'</b><small>Канал · рекомендуем</small></div><button class="btn" data-fol="'+esc(n)+'">Подписаться</button></div>').join('')+
    '<div class="row" data-go="live"><div class="a" style="display:grid;place-items:center;font-size:24px">'+ic('live')+'</div><div><b>Прямые эфиры</b><small>Смотрите трансляции сейчас</small></div></div><div class="row" data-go="forum"><div class="a" style="display:grid;place-items:center;font-size:24px">'+ic('cmt')+'</div><div><b>Форум и вопросы</b><small>Обсуждения сообщества</small></div></div>';
    s.addEventListener('click',e=>{const f=e.target.closest('[data-fol]');if(f){e.stopPropagation();DB.toggleFol({key:'c:'+f.dataset.fol,type:'channel',title:f.dataset.fol});f.textContent='Вы подписаны';f.classList.add('gh');return}
      const r=e.target.closest('[data-ch]');if(r)return openChannelByName(r.dataset.ch);const g=e.target.closest('[data-go]');if(g){if(g.dataset.go==='live')setTab('live');else openForum()}});return s}
  let io=null,watchStart=0,curCard=null;
  function observe(){if(io)io.disconnect();io=new IntersectionObserver(es=>{es.forEach(en=>{const c=en.target;if(en.isIntersecting&&en.intersectionRatio>.7)activate(c);else if(!en.isIntersecting)deactivate(c)})},{root:feed,threshold:[0,.7]});$$('.card',feed).forEach(c=>io.observe(c))}
  async function activate(c){if(!c._v||curCard===c)return;if(curCard)finish(curCard);curCard=c;players.forEach((p,k)=>{if(k!==c){try{p.destroy()}catch(_){}players.delete(k)}});watchStart=Date.now();const v=c._v;DB.seen[v.id]=1;try{DB.pushHist(v)}catch(_){};
    const idx=$$('.card',feed).indexOf(c);if(idx>=$$('.card',feed).length-4)load();
    const d=await detail(v);if(curCard!==c)return;if(!d.ok){c.querySelector('.info p').textContent=(d.error||'Видео недоступно');return}
    const vd=d.video;c._d=d;const p=mountPlayer(c,Object.assign(optsVideo(vd),{loop:false}),{onVideo:el=>{
      el.ontimeupdate=()=>{const b=$('.bar i',c);if(b&&el.duration)b.style.width=(el.currentTime/el.duration*100)+'%'};
      el.onended=()=>{const nx=c.nextElementSibling;if(nx&&nx.classList.contains('card'))nx.scrollIntoView({behavior:'smooth'});else {try{el.currentTime=0;el.play()}catch(_){}}};
      // seek by tap on progress
      const bar=$('.bar',c);if(bar)bar.onclick=ev=>{ev.stopPropagation();if(!el.duration)return;const r=bar.getBoundingClientRect();const ratio=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width));el.currentTime=el.duration*ratio;};
    }});players.set(c,p);
    // прелоад следующего
    const nx=c.nextElementSibling;if(nx&&nx._v)detail(nx._v)}
  function deactivate(c){if(curCard===c)finish(c);const p=players.get(c);if(p){p.destroy();players.delete(c)}}
  function finish(c){const v=c._v;if(!v)return;const t=(Date.now()-watchStart)/1000;if(t>8)DB.bump(v,2);else if(t>3)DB.bump(v,1);else DB.bump(v,-0.5);curCard=null}
  // жесты: тап — пауза, двойной тап — лайк
  let lastTap=0,tapT=0;
  feed.addEventListener('click',e=>{const c=e.target.closest('.card');if(!c)return;const a=e.target.closest('[data-a]');
    if(a&&a.dataset.a==='more'){e.stopPropagation();sheet('Действия','',(el,close)=>{const body=$('.body',el);body.innerHTML='<div class="set"><div class="it" data-k="react"><b>😊 Реакция</b></div><div class="it" data-k="collab"><b>Коллаб / Co-Creator</b></div><div class="it" data-k="chapters"><b>Главы</b></div><div class="it" data-k="remix"><b>Remix</b></div><div class="it" data-k="party"><b>Watch Party</b></div><div class="it" data-k="dis"><b>Не интересно</b></div></div>';body.onclick=ev=>{const it=ev.target.closest('[data-k]');if(!it)return;close();const k=it.dataset.k;if(k==='dis'){c.remove();toast('Скрыто');return}if(k==='chapters'){const p=players.get(c);return ST.ext.chaptersSheet&&ST.ext.chaptersSheet(v,()=>p&&p.video&&p.video())}if(k==='remix')return ST.ext.remixStudio&&ST.ext.remixStudio(v);if(k==='party'){ls.set&&null;return ST.ext.watchParty&&ST.ext.watchParty()}const b=c.querySelector('[data-a="'+k+'"]');if(b)b.click();};});return}
    if(a){e.stopPropagation();return act(c,a.dataset.a,a)}
    if(!e.target.classList.contains('tap'))return;const now=Date.now();
    if(now-lastTap<300){clearTimeout(tapT);lastTap=0;like(c,true,e)}else{lastTap=now;tapT=setTimeout(()=>{const p=players.get(c);if(p&&p.el&&p.el.pause){const pp=$('.pp',c);if(p.el.paused){p.el.play();pp.classList.remove('show')}else{p.el.pause();pp.classList.add('show')}}},280)}});
  
  // TikTok: удержание = 2x скорость
  feed.addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c||e.target.closest('[data-a]'))return;const p=players.get(c);const v=p&&p.video&&p.video();if(!v)return;c._holdT=setTimeout(()=>{try{v.playbackRate=2;c.classList.add('spd2')}catch(_){}},180);});
  feed.addEventListener('pointerup',e=>{const c=e.target.closest('.card');if(!c)return;clearTimeout(c._holdT);const p=players.get(c);const v=p&&p.video&&p.video();if(v){try{v.playbackRate=1}catch(_){}}c.classList.remove('spd2')});
  feed.addEventListener('pointerleave',e=>{const c=e.target.closest('.card');if(!c)return;clearTimeout(c._holdT);const p=players.get(c);const v=p&&p.video&&p.video();if(v){try{v.playbackRate=1}catch(_){}}c.classList.remove('spd2')});

  function like(c,force,e){const v=c._v;const b=$('[data-a=like]',c);if(!DB.likes[v.id]){DB.likes[v.id]=1;b.classList.add('liked');DB.bump(v,4);DB.save()}else if(!force){delete DB.likes[v.id];b.classList.remove('liked');DB.save()}
    if(force){const h=document.createElement('div');h.className='heart';h.innerHTML=ic('heart');const r=c.getBoundingClientRect();h.style.left=(e.clientX-r.left-45)+'px';h.style.top=(e.clientY-r.top-45)+'px';c.appendChild(h);setTimeout(()=>h.remove(),800)}
    $('span',b).textContent=fmt(Math.round((v.views_count||0)/9)+(DB.likes[v.id]?1:0))}
  async function act(c,a,el){const v=c._v;
    if(a==='like')return like(c,false);
    if(a==='fol'){const vd=c._d&&c._d.video||{};const on=DB.toggleFol({type:'channel',id:vd.channel_id||v.channel_id,slug:vd.channel_slug||v.channel_slug,title:v.channel_title||vd.channel_title});const av=c.querySelector('.ava');if(av){av.classList.toggle('fol',on);const p=av.querySelector('.ava-plus');if(p)p.textContent=on?'✓':'+'}toast(on?'Подписка оформлена':'Отписка');return}
    if(a==='ch'){const vd=c._d&&c._d.video||{};const id=vd.channel_id||v.channel_id||0;const slug=vd.channel_slug||v.channel_slug||'';const title=v.channel_title||vd.channel_title||'';return openChannelByName(title,slug,id)}
    if(a==='cmt')return commentsSheet(v,c);
    if(a==='collab')return ST.ext.collabSheet(v,c._collab||[]);
    if(a==='dis'){DB.bump(v,-6);DB.seen[v.id]=1;DB.pushHist&&DB.pushHist(v);DB.save();const nx=c.nextElementSibling;if(nx)nx.scrollIntoView({behavior:'smooth'});setTimeout(()=>{deactivate(c);c.remove()},450);return toast('Больше такого не показываем')}
    if(a==='snd')return ST.ext.soundPage(v,c._d&&c._d.video);
    if(a==='mark'){if(DB.saved[v.id]){delete DB.saved[v.id]}else{DB.saved[v.id]=v;DB.bump(v,3)}DB.save();$('span',el).textContent=DB.saved[v.id]?'В избр.':'Сохр.';return toast(DB.saved[v.id]?'Добавлено в избранное':'Убрано')}
    if(a==='mute'){
      const p=players.get(c);const v=p&&p.video&&p.video();if(!v)return toast('Звук недоступен');
      v.muted=!v.muted;el.classList.toggle('on',!v.muted);$('span',el).textContent=v.muted?'Тихо':'Звук';return}
    if(a==='react'){
      const pack=['❤️','🔥','😂','👏','😍','😮'];
      const bar=document.createElement('div');bar.className='tt-react';
      bar.innerHTML=pack.map(e=>'<button type="button" data-re="'+e+'">'+e+'</button>').join('');
      c.appendChild(bar);
      bar.onclick=ev=>{const b=ev.target.closest('[data-re]');if(!b)return;const e=b.dataset.re;
        const fl=document.createElement('div');fl.className='tt-react-float';fl.textContent=e;
        fl.style.left=(40+Math.random()*50)+'%';c.appendChild(fl);setTimeout(()=>fl.remove(),900);
        bar.remove();like(c,true,ev);};
      setTimeout(()=>{try{bar.remove()}catch(_){}},3500);return}
    if(a==='share'){
      shareSocial(v, S.base+(v.watch_url||('/watch?slug='+encodeURIComponent(v.slug||v.id||''))));
      return;
    }
  }
  function reset(){off=true;if(io)io.disconnect();players.forEach(p=>p.destroy());players.clear();curCard=null;items=[];offset=0;done=false;shown=0;feed.innerHTML='<div class="spin"></div>';load().then(()=>{const sp=$('.spin',feed);sp&&sp.remove()})}
  feed.innerHTML='<div class="spin"></div>';
  load().then(()=>{const sp=$('.spin',feed);sp&&sp.remove()});
  return()=>{if(io)io.disconnect();players.forEach(p=>p.destroy());players.clear()}}

/* ---------- Комментарии ---------- */
async function commentsSheet(v,card){
  const s=sheet('Комментарии','<div class="spin"></div>',async(el)=>{
    const d=card&&card._d||await detail(v);const list=(d&&d.comments)||[];const vid=d&&d.video&&d.video.id||v.id;
    const body=$('.body',el);const draw=()=>{body.innerHTML=(list.length?list.map(c=>'<div class="cm"><div class="a"'+avs(c.avatar_url)+'>'+(c.avatar_url?'':esc((c.author||'?')[0].toUpperCase()))+'</div><div><small>'+esc(dn(c.author))+'</small><div>'+fmtMsg(c.message)+'</div></div></div>').join(''):'<div class="empty">Комментариев пока нет.<br>Напишите первым!</div>');hydrate(body)};draw();
    const f=document.createElement('div');f.className='inp';f.innerHTML='<button type="button" class="btn icon" id="cm-stk" title="Стикеры">☺</button><input placeholder="Добавить комментарий…" maxlength="500"><button class="btn">'+ic('send')+'</button>';
    const panel=document.createElement('div');panel.className='chat-stk-panel hide';panel.innerHTML=stickerPanelHTML('cm');
    $('.sheet',el).appendChild(f);$('.sheet',el).appendChild(panel);
    if(window.ST&&ST.ext&&ST.ext.emoji)ST.ext.emoji(f);
    const cmInp=$('input',f);
    $('#cm-stk',f).onclick=()=>panel.classList.toggle('hide');
    bindStickerPanel(panel,s=>{cmInp.value='[[sticker:'+s+']]';panel.classList.add('hide');go()});
    const go=async()=>{if(needAuth())return;const i=$('input',f);const t=i.value.trim();if(!t)return;i.value='';const r=await rq('/api/native_videos.php',{method:'POST',body:{action:'comment',video_id:vid,message:t}});
      if(!r.ok)return toast(r.error||'Не удалось');list.unshift({author:S.user.username,message:t});draw();DB.bump(v,3)};
    $('button',f).onclick=go;$('input',f).onkeydown=e=>{if(e.key==='Enter')go()}})}

/* ---------- LIVE ---------- */
function liveView(root){
  root.innerHTML='<div class="top"><span class="on">LIVE</span></div><div class="feed" id="lf"><div class="spin"></div></div>';const feed=$('#lf',root);let players=new Map(),io=null,cur=null;
  (async()=>{const [a,b]=await Promise.all([rq('/api/native_home.php',{query:{type:'channels',limit:100,type_filter:'tv'}}),rq('/api/native_home.php',{query:{type:'channels',limit:100,type_filter:'radio'}})]);
    let chs=[...(a.ok?a.data.channels||[]:[]),...(b.ok?b.data.channels||[]:[])];if(!chs.length){feed.innerHTML='<div class="empty">'+esc(a.error||'Эфиров нет')+'</div>';return}
    chs.sort((x,y)=>(y.views||0)-(x.views||0)+(Math.random()-.5)*400);feed.innerHTML='';
    chs.forEach(ch=>{const c=document.createElement('section');c.className='card';c._ch=ch;
      c.innerHTML='<div class="bg" style="background-image:url('+esc(abs(ch.logo_url))+')"></div><div class="shade"></div><div class="tap"></div><div class="livebadge"><i class="dot"></i> LIVE</div><div class="eyes">'+ic('eye')+' '+fmt(ch.views)+'</div>'+
      '<div class="rail"><div class="ava'+(DB.isFol('c:'+ch.title)?' fol':'')+'" data-a="ch" style="background-image:url('+esc(abs(ch.logo_url))+')"></div><button data-a="chat">'+ic('cmt')+'<span>Чат</span></button><button data-a="share">'+ic('share')+'<span>Поделиться</span></button></div>'+
      '<div class="info"><b data-a="ch">@'+esc(ch.title)+'</b><p>'+esc(ch.description||'Прямой эфир')+'</p></div>';feed.appendChild(c)});
    io=new IntersectionObserver(es=>es.forEach(async en=>{const c=en.target;if(en.isIntersecting&&en.intersectionRatio>.7){cur=c;const r=await rq('/api/native_channel.php',{query:{slug:c._ch.slug}});if(cur!==c)return;
        if(!r.ok){$('.info p',c).textContent=r.error||'Эфир недоступен';return}let o=optsChannel(r.data,c._ch);
        if(!o.url&&!o.embed){const pr=await rq('/api/native_play.php',{query:{slug:c._ch.slug,id:c._ch.id},timeout:30000});if(pr.ok&&pr.data){const s2=pr.data.source||pr.data;o.url=s2.url||s2.stream||s2.hls||s2.play_url||'';o.kind=s2.type||s2.kind||o.kind;o.embed=o.embed||pr.data.embed_url||''}}if(cur!==c)return;
        players.set(c,mountPlayer(c,o,{}))}else{const p=players.get(c);if(p){p.destroy();players.delete(c)}}}),{root:feed,threshold:[0,.7]});$$('.card',feed).forEach(c=>io.observe(c))})();
  feed.addEventListener('click',e=>{const c=e.target.closest('.card');const a=e.target.closest('[data-a]');if(!c||!a)return;e.stopPropagation();const ch=c._ch;
    if(a.dataset.a==='ch')return openChannelByName(ch.title,ch.slug,ch.id);if(a.dataset.a==='share'){shareSocial({title:ch.title,channel_title:ch.title,slug:ch.slug},S.base+'/channel/'+encodeURIComponent(ch.slug||''));return}
    if(a.dataset.a==='chat')return chatSheet(ch)});
  return()=>{io&&io.disconnect();players.forEach(p=>p.destroy())}}
function chatSheet(ch){let last=0,timer=0;sheet('Чат эфира','<div class="spin"></div>',(el,close)=>{const body=$('.body',el);body.innerHTML='';const f=document.createElement('div');f.className='inp';f.innerHTML='<input placeholder="Написать в чат…" maxlength="300"><button class="btn">'+ic('send')+'</button>';$('.sheet',el).appendChild(f);if(window.ST&&ST.ext&&ST.ext.emoji)ST.ext.emoji(f);
  const pull=async()=>{const r=await rq('/api/native_comments.php',{query:{channel_id:ch.id,after:last}});if(!r.ok)return;(r.data.comments||r.data.messages||[]).forEach(m=>{last=Math.max(last,+m.id||0);const d=document.createElement('div');d.className='cm';d.innerHTML='<div class="a"'+avs(m.avatar_url)+'>'+(m.avatar_url?'':esc(((m.author||m.username||'?')+'')[0].toUpperCase()))+'</div><div><small>'+esc(dn(m.author||m.username))+'</small><div>'+esc(m.message||m.body)+'</div></div>';body.appendChild(d);body.scrollTop=9e9})};
  pull();timer=setInterval(pull,4000);new MutationObserver(()=>{if(!document.body.contains(el))clearInterval(timer)}).observe($('#sheet-root'),{childList:true});
  const go=async()=>{if(needAuth())return;const i=$('input',f);const t=i.value.trim();if(!t)return;i.value='';const r=await rq('/api/native_comments.php',{method:'POST',body:{action:'send',channel_id:ch.id,message:t}});if(!r.ok)toast(r.error||'Ошибка');else pull()};$('button',f).onclick=go;$('input',f).onkeydown=e=>{if(e.key==='Enter')go()}})}

/* ---------- Профили ---------- */
async function openChannelByName(name,slug,channelId){
  // один экран профиля — не наслаиваем
  $$('.page[data-pg]',stage).forEach(pg=>{if(pg._clean&&pg._clean.call)try{pg._clean()}catch(_){}pg.remove()});
  pushPage((wrap)=>profileView({kind:'channel',title:name||'',slug:slug||'',id:channelId||0},wrap));
}
function pushPage(fn){try{document.body.classList.add('has-page')}catch(_){}
  $$('video',stage).forEach(v=>{if(!v.paused&&!v.closest('.page[data-pg]')){v._pp=1;v.pause()}});
  // скрываем только непосредственных детей stage без data-pg (вкладки), не ломая DOM
  [...stage.children].forEach(el=>{
    if(el.dataset&&el.dataset.pg)return;
    el.dataset.hiddenByPage='1';
    el.style.visibility='hidden';
    el.style.pointerEvents='none';
    el.style.position='absolute';
    el.style.inset='0';
    el.style.opacity='0';
  });
  const wrap=document.createElement('div');
  wrap.className='page page-full';
  wrap.dataset.pg='1';
  stage.appendChild(wrap);
  let clean=null;
  try{clean=fn(wrap)}catch(e){console.error(e);wrap.innerHTML='<div class="empty">Ошибка экрана<br>'+esc(String(e.message||e))+'</div>'}
  wrap._clean=clean;
  return wrap;
}
function popPage(){try{if(!document.querySelector('.page[data-pg]'))document.body.classList.remove('has-page')}catch(_){}
  const pages=$$('.page[data-pg]',stage);
  const p=pages[pages.length-1];
  if(p){if(p._clean&&p._clean.call)try{p._clean()}catch(_){}p.remove()}
  if(!$$('.page[data-pg]',stage).length){
    [...stage.children].forEach(el=>{
      if(el.dataset&&el.dataset.hiddenByPage==='1'){
        el.style.visibility='';el.style.pointerEvents='';el.style.position='';
        el.style.inset='';el.style.opacity='';
        delete el.dataset.hiddenByPage;
      }
    });
    $$('video',stage).forEach(v=>{if(v._pp){v._pp=0;v.play().catch(()=>{})}});
  }
}
function head(title,back){return'<h1>'+(back?'<span class="back" data-back>'+ic('back')+'</span>':'')+esc(title)+'</h1>'}
function profileView(p,rootArg){const root=rootArg||stage.querySelector('.page[data-pg]:last-child')||stage;const isPage=!!rootArg||(root!==stage&&root.classList.contains('page'));
  if(!p){root.innerHTML=head('Профиль')+'<div class="empty">Войдите, чтобы увидеть профиль<br><br><button class="btn" id="li">Войти</button></div>';$('#li',root).onclick=authSheet;return}
  root.innerHTML=(isPage?head(p.title||p.username,true):head(p.self?'Профиль':p.username))+'<div class="spin"></div>';
  const back=$('[data-back]',root);if(back)back.onclick=popPage;
  const toolsBtn=$('#chat-tools',root);if(toolsBtn)toolsBtn.onclick=()=>{if(ST.ext&&ST.ext.chatTools)ST.ext.chatTools(c)};
  try{if(ST.ext&&ST.ext.applyChatTheme)ST.ext.applyChatTheme(c.id)}catch(_){}
  (async()=>{let avatar='',title=p.title||p.username,sub='',vids=[],profileVideos=[],profilePrivate=false,key,ch=null,rkn=null,coins=null,content={threads:[],posts:[],threads_count:0,posts_count:0};
    if(p.kind==='channel'){
      key='c:'+(title||p.slug||p.id||'');
      const resolved=await resolveChannel(p);
      ch=resolved.ch||{id:p.id||0,slug:p.slug||'',title:title};
      if(resolved.vids&&resolved.vids.length)vids=resolved.vids;
      if(ch){avatar=ch.logo_url||avatar||''; sub=ch.description||sub||''; title=ch.title||title; key='c:'+(ch.slug||ch.title||ch.id)}
      if(!vids.length){
        const matchVid=v=>{
          if(ch&&ch.id&&+v.channel_id===+ch.id)return true;
          if(ch&&ch.slug&&String(v.channel_slug||'').toLowerCase()===String(ch.slug).toLowerCase())return true;
          return false;
        };
        if(ch&&ch.id){
          const r=await rq('/api/native_videos.php',{query:{action:'list',limit:100,channel_id:ch.id},quiet:true});
          if(r.ok)vids=(r.data.videos||[]).filter(matchVid);
        }
        if(!vids.length&&ch&&ch.slug){
          const r=await rq('/api/native_videos.php',{query:{action:'list',limit:100,channel_slug:ch.slug},quiet:true});
          if(r.ok)vids=(r.data.videos||[]).filter(matchVid);
        }
        // НЕ ищем по названию — подмешивает чужие каналы
      }
      rkn=normalizeRkn(resolved.rkn, ch&&ch.id)||await loadRknForChannel(ch);
      if(!rkn&&vids[0]&&vids[0].channel_id){ch.id=ch.id||vids[0].channel_id;rkn=await loadRknForChannel(ch)}
      rkn=normalizeRkn(rkn, ch&&ch.id);
    }
    else{key='u:'+p.username;const r=await rq('/api/native_profile.php',{query:{action:'view',username:p.username}});
      if(r.ok&&r.data.private){profilePrivate=true;sub='Это приватный аккаунт'}else if(r.ok&&r.data.profile){avatar=r.data.profile.avatar_url;sub='С нами с '+String(r.data.profile.joined||'').slice(0,10)}else sub=r.error||'';
      p.uid=r.ok&&r.data.profile&&r.data.profile.id;
      const [cr,wr,vr]=await Promise.all([rq(API,{query:{action:'user_content',username:p.username},quiet:true}),p.self?rq(API,{query:{action:'wallet'},quiet:true}):Promise.resolve(null),!profilePrivate?rq(API,{query:{action:'profile_videos',username:p.username},quiet:true}):Promise.resolve(null)]);
      if(cr.ok)content=cr.data;if(wr&&wr.ok)coins=wr.data.coins;if(vr&&vr.ok)profileVideos=vr.data.videos||[]}
    const foll=DB.isFol(key);const mine=p.self;const isCh=p.kind==='channel';
    const stats=isCh?[[vids.length,'Видео'],[fmt(vids.reduce((a,v)=>a+(v.views_count||0),0)),'Просмотры']]:(!profilePrivate?[[profileVideos.length,'Видео'],[fmt(profileVideos.reduce((a,v)=>a+(v.views_count||0),0)),'Просмотры']]:[]).concat([[content.threads_count||0,'Темы'],[content.posts_count||0,'Ответы']]).concat(mine?[[DB.follows.length,'Подписки']]:[]);
    const tabs=isCh?[['v','Видео']]:(mine?[...(profilePrivate?[]:[['v','Видео']]),['t','Темы'],['a','Ответы'],['f','Подписки'],['s','Избранное']]:[...(profilePrivate?[]:[['v','Видео']]),['t','Темы'],['a','Ответы']]);
    root.querySelector('.spin').outerHTML='<div class="prof"><div class="pa" style="background-image:url('+esc(abs(avatar))+')"></div><h2>'+esc(dn(title).startsWith('Удал')?dn(title):'@'+title)+'</h2><div class="st">'+stats.map(s=>'<div><b>'+s[0]+'</b><small>'+s[1]+'</small></div>').join('')+'</div>'+
      '<p style="color:#aaa;margin:6px 0 8px;font-size:14px">'+esc(sub||'')+'</p>'+
      (rknBadgeHTML(rkn))+
      (mine&&coins!==null?'<p class="coins" id="cn">'+ic('coins')+'<span>'+coins+' монет · подарки в эфирах</span></p>':'')+
      (mine?'<button class="btn gh" id="se">Настройки</button> <button class="btn gh" id="st">Новая история</button> <button class="btn gh" id="sv">Сервисы</button>':'<button class="btn" id="fo">'+(foll?'Вы подписаны':'Подписаться')+'</button> '+(p.kind==='user'?'<button class="btn gh" id="ms">Сообщение</button>':'<button class="btn gh" id="lv">Смотреть эфир</button>'))+'</div>'+
      (mine?'<div class="set"><div class="it" id="gl"><div><b>Жидкое стекло</b><small>Размытое стекло по всему интерфейсу (включено по умолчанию)</small></div><span class="sw'+(prefs.glass?' on':'')+'"></span></div></div>':'')+
      '<div class="tabs">'+tabs.map((x,i)=>'<div class="'+(i?'':'on')+'" data-t="'+x[0]+'">'+x[1]+'</div>').join('')+'</div><div id="pg"></div>';
    const grid=$('#pg',root);
    const vgrid=list=>{grid.className='grid';grid.innerHTML=list.length?list.map(v=>'<div class="g" data-s="'+esc(v.slug)+'" style="background-image:url('+esc(abs(v.thumbnail_url))+')">'+(v.is_collab?'<i class="g-collab">'+ic('handshake')+'</i>':'')+'<span>'+ic('play')+' '+fmt(v.views_count)+'</span></div>').join(''):'<div class="empty" style="grid-column:1/-1">Пока ничего нет</div>';grid._list=list;grid.onclick=e=>{const g=e.target.closest('.g');if(g&&g.dataset.s)playOne(grid._list.find(v=>v.slug===g.dataset.s))}};
    const rows=(html,onclick)=>{grid.className='';grid.innerHTML=html;grid.onclick=onclick};
    const show=k=>{
      if(k==='v')return vgrid(isCh?vids:profileVideos);if(k==='s')return vgrid(Object.values(DB.saved));
      if(k==='t')return rows(content.threads.map(t=>'<div class="conv" data-th="'+t.id+'" data-t="'+esc(t.title)+'"><div class="a ico">'+ic('message-square')+'</div><div><b>'+esc(t.title)+'</b><small>'+esc(t.category||'')+' · ответов: '+(t.replies_count||0)+'</small></div></div>').join('')||'<div class="empty">Тем на форуме пока нет</div>',e=>{const c=e.target.closest('[data-th]');if(c)ST.ext.forumThread(+c.dataset.th,c.dataset.t)});
      if(k==='a')return rows(content.posts.map(t=>'<div class="conv" data-th="'+t.thread_id+'" data-t="'+esc(t.thread_title)+'"><div class="a ico">'+ic('reply')+'</div><div><b>'+esc(t.thread_title)+'</b><small>'+esc(t.message)+'</small></div></div>').join('')||'<div class="empty">Ответов пока нет</div>',e=>{const c=e.target.closest('[data-th]');if(c)ST.ext.forumThread(+c.dataset.th,c.dataset.t)});
      rows(DB.follows.map(f=>'<div class="conv" data-k="'+esc(f.key)+'"><div class="a ico">'+ic(f.type==='channel'?'tv':'user')+'</div><div><b>@'+esc(f.title)+'</b><small>'+(f.type==='channel'?'Канал':'Пользователь')+'</small></div></div>').join('')||'<div class="empty">Вы ни на кого не подписаны</div>',e=>{const c=e.target.closest('.conv');if(!c)return;const f=DB.follows.find(x=>x.key===c.dataset.k);if(f)f.type==='channel'?openChannelByName(f.title,f.slug,f.id):pushPage(()=>profileView({kind:'user',username:f.title}))})};
    show(tabs[0][0]);
    $$('.tabs div',root).forEach(t=>t.onclick=()=>{$$('.tabs div',root).forEach(x=>x.classList.toggle('on',x===t));show(t.dataset.t)});
    rknBind(root,ch||{id:p.id,slug:p.slug,title:title});
    const cn=$('#cn',root);if(cn)cn.onclick=()=>ST.ext.gifts&&ST.ext.gifts({browse:true});
    const glr=$('#gl',root);if(glr)glr.onclick=()=>{prefs.glass=!prefs.glass;ls.set('prefs',prefs);ST.ext.applyGlass();$('.sw',glr).classList.toggle('on',!!prefs.glass)};
    const fo=$('#fo',root);if(fo)fo.onclick=()=>{const on=DB.toggleFol({key,type:isCh?'channel':'user',title});fo.textContent=on?'Вы подписаны':'Подписаться';fo.classList.toggle('gh',on)};
    const se=$('#se',root);if(se)se.onclick=()=>ST.ext.settings();const st=$('#st',root);if(st)st.onclick=()=>ST.ext.studio('story');const sv=$('#sv',root);if(sv)sv.onclick=()=>ST.ext.services();
    const ms=$('#ms',root);if(ms)ms.onclick=async()=>{if(needAuth())return;if(!p.uid)return toast('Не удалось открыть чат');const r=await rq('/api/native_messenger.php',{method:'POST',body:{action:'start',user_id:p.uid}});if(r.ok)pushPage((wrap)=>chatView({id:r.data.conversation_id,title:title,peer_id:p.uid},wrap));else toast(r.error)};
    const lv=$('#lv',root);if(lv)lv.onclick=()=>{popPage();setTab('live')}})()}

function playOne(v){if(!v)return;const wrap=pushPage(root=>{root.style.background='#000';root.innerHTML='<div class="card" style="height:100%"><div class="bg" style="background-image:url('+esc(abs(v.thumbnail_url))+')"></div><div class="shade"></div><div class="rail"><button data-a="cmt">'+ic('cmt')+'<span>Чат</span></button></div><div class="info"><b>@'+esc(v.channel_title)+'</b><p>'+esc(v.title)+'</p></div></div><div style="position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px;z-index:9;font-size:26px;cursor:pointer" data-back>'+ic('back')+'</div>';
  const c=$('.card',root);c._v=v;let p=null;detail(v).then(d=>{if(!d.ok)return toast(d.error);c._d=d;DB.bump(v,2);p=mountPlayer(c,Object.assign(optsVideo(d.video),{loop:true}))});
  $('[data-back]',root).onclick=popPage;$('[data-a=cmt]',root).onclick=()=>commentsSheet(v,c);return()=>p&&p.destroy()})}

/* ---------- Поиск ---------- */
function searchView(){pushPage(root=>{root.innerHTML='<h1><span class="back" data-back>'+ic('back')+'</span>Поиск</h1><div style="padding:10px 14px"><input class="field" id="q" placeholder="Поиск видео" autofocus></div><div id="sr" class="grid"></div>';$('[data-back]',root).onclick=popPage;let t=0,list=[];
  const run=async()=>{const q=$('#q',root).value.trim();const r=await rq('/api/native_videos.php',{query:{action:'list',limit:40,q}});list=(r.ok&&r.data.videos)||[];$('#sr',root).innerHTML=list.map(v=>'<div class="g" data-s="'+esc(v.slug)+'" style="background-image:url('+esc(abs(v.thumbnail_url))+')"><span>'+esc(v.title.slice(0,30))+'</span></div>').join('')||'<div class="empty" style="grid-column:1/-1">Ничего не найдено</div>'};
  $('#q',root).oninput=()=>{clearTimeout(t);t=setTimeout(run,350)};$('#sr',root).onclick=e=>{const g=e.target.closest('.g');if(g)playOne(list.find(v=>v.slug===g.dataset.s))};run()})}

/* ---------- Сообщения + истории ---------- */
function inboxView(root){root.innerHTML='<div class="page">'+head('Сообщения').replace('</h1>','<span class="newchat" style="position:absolute;right:14px;cursor:pointer;font-size:22px">'+ic('user-plus')+'</span></h1>')+'<div class="stories" id="sts"></div><div id="cinv"></div><div id="cv"><div class="spin"></div></div></div>';const page=$('.page',root);const nc=$('.newchat',page);if(nc)nc.onclick=()=>ST.ext.newChat();if(ST.ext.collabInvites)ST.ext.collabInvites($('#cinv',page));try{if(ST.ext.inboxEnhance)ST.ext.inboxEnhance(page)}catch(_){};
  (async()=>{const [st,cv]=await Promise.all([rq('/api/native_stories.php',{query:{action:'feed'}}),rq('/api/native_messenger.php',{query:{action:'conversations'}})]);
    const groups=(st.ok&&st.data.stories)||[];const me=groups.find(g=>g.is_me);const others=groups.filter(g=>!g.is_me);const can=st.ok&&st.data.can_post;
    $('#sts',page).innerHTML='<div class="s me" data-add="1"><i><b style="display:grid;place-items:center;font-size:28px;background-image:url('+esc(abs(me&&me.avatar))+')">'+(me?'':'+')+'</b></i>'+(me?'Моя':'Добавить')+'</div>'+others.map(g=>'<div class="s" data-u="'+g.user_id+'"><i class="'+(g.stories.every(s=>s.seen)?'seen':'')+'"><b style="background-image:url('+esc(abs(g.avatar))+')"></b></i>'+esc(g.username)+'</div>').join('');
    $('#sts',page).onclick=e=>{const s=e.target.closest('.s');if(!s)return;if(s.dataset.add){if(me)return storyViewer(me);return can?ST.ext.studio('story'):toast('Сегодня история уже опубликована')}
      storyViewer(groups.find(g=>g.user_id==s.dataset.u))};
    const list=(cv.ok&&cv.data.conversations)||[];$('#cv',page).innerHTML=list.length?list.map(c=>{const lm=c.last_message||c.last||'';const who=c.last_is_me||c.last_from_me?'Вы: ':(c.last_author?esc(c.last_author)+': ':'');const st=c.streak||{count:c.streak_count|0,status:c.streak_status||''};return '<div class="conv tt-conv'+(c.unread?' unread':'')+'" data-id="'+c.id+'"><div class="a" style="background-image:url('+esc(abs(c.avatar||c.avatar_url))+')"></div><div class="tt-conv-body"><div class="tt-conv-top"><b>'+esc(c.title||c.username||'Чат')+'</b> '+streakStarHTML(st,false)+(c.unread?'<em>'+c.unread+'</em>':'')+'</div><small class="tt-conv-prev">'+who+esc(String(lm).replace(/^\[\[sticker:.+?\]\]$/,'🖼 Стикер').slice(0,80))+'</small></div></div>'}).join(''):'<div class="empty">Диалогов пока нет.<br>Откройте профиль человека и нажмите «Сообщение»</div>';
    $('#cv',page).onclick=e=>{const c=e.target.closest('.conv');if(!c)return;const it=list.find(x=>x.id==c.dataset.id);pushPage((wrap)=>chatView(it,wrap))}})()}
function storyViewer(g){if(!g||!g.stories.length)return;let i=0,timer=0;const el=document.createElement('div');el.className='story';document.body.appendChild(el);
  const close=()=>{clearTimeout(timer);el.remove()};
  const show=()=>{clearTimeout(timer);const s=g.stories[i];const u='';el.innerHTML='<div class="sb">'+g.stories.map((x,k)=>'<i><b style="width:'+(k<i?100:0)+'%"></b></i>').join('')+'</div><div class="sh"><b>'+esc(g.username)+'</b><span style="cursor:pointer;font-size:22px" id="sx">'+ic('x')+'</span></div>'+(s.type==='video'?'<video autoplay playsinline></video>':'<img alt="">')+(s.caption?'<div style="position:absolute;bottom:50px;left:20px;right:20px;text-align:center;text-shadow:0 1px 4px #000">'+esc(s.caption)+'</div>':'');
    (async()=>{const m=$('img,video',el);if(!m)return;const real=await mediaUrl(s.url);if(m.isConnected)m.src=real})();$('#sx',el).onclick=close;const bar=$$('.sb i b',el)[i];bar.style.transition='width 5s linear';requestAnimationFrame(()=>bar.style.width='100%');rq('/api/native_stories.php',{query:{action:'view',id:s.id}});
    timer=setTimeout(next,5000)};
  const next=()=>{if(i<g.stories.length-1){i++;show()}else close()};
  el.onclick=e=>{if(e.target.id==='sx')return;const x=e.clientX/innerWidth;if(x<.3){i=Math.max(0,i-1);show()}else next()};show()}

/* ---------- Серии (стрики) как в TikTok: день плотного общения → серия, держится пока пишете каждый день ---------- */
const STREAK_KEY='st_chat_streaks';
function streakStore(){return ls.get(STREAK_KEY,{})||{}}
function streakSave(all){ls.set(STREAK_KEY,all)}
function dayKey(d){const x=d||new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function dayOffset(dk,n){const p=dk.split('-').map(Number);const d=new Date(p[0],p[1]-1,p[2]);d.setDate(d.getDate()+n);return dayKey(d)}
function streakGet(cid){
  const all=streakStore();const s=all[String(cid)]||{count:0,lastDay:'',days:{},msgs:{}};
  // expire if missed yesterday and no activity today
  const today=dayKey();const yest=dayOffset(today,-1);
  if(s.count>0&&s.lastDay&&s.lastDay!==today&&s.lastDay!==yest){
    // broken series
    s.count=0;s.brokenAt=Date.now();all[String(cid)]=s;streakSave(all);
  }
  return s;
}
function streakTouch(cid,side,bumpMsg){
  // side: 'me' | 'peer'
  const all=streakStore();const id=String(cid);
  const s=all[id]||{count:0,lastDay:'',days:{},msgs:{}};
  const today=dayKey();
  s.days=s.days||{};s.msgs=s.msgs||{};
  if(!s.days[today])s.days[today]={me:false,peer:false};
  s.days[today][side]=true;
  if(bumpMsg){
    s.msgs[today]=s.msgs[today]||{me:0,peer:0};
    if(typeof s.msgs[today]==='number')s.msgs[today]={me:s.msgs[today],peer:0};
    s.msgs[today][side]=(s.msgs[today][side]|0)+1;
  }
  Object.keys(s.days).sort().slice(0,-14).forEach(k=>delete s.days[k]);
  // TikTok-like: оба написали в один день (плотное общение) → день серии
  const d=s.days[today];
  const mc=(s.msgs[today]&&s.msgs[today].me)|0, pc=(s.msgs[today]&&s.msgs[today].peer)|0;
  const dense=d.me&&d.peer&&(mc+pc)>=2;
  if(dense){
    const yest=dayOffset(today,-1);
    const y=s.days[yest];
    const yDense=y&&y.me&&y.peer;
    if(s.lastDay===today){
      // already counted today
    }else if(s.count===0){
      // first series day after dense mutual chat
      s.count=1;s.lastDay=today;s.started=today;
    }else if(s.lastDay===yest||yDense){
      s.count=(s.count||0)+1;s.lastDay=today;
    }else if(s.lastDay===today){
      /* noop */
    }else{
      // gap — restart
      s.count=1;s.lastDay=today;s.started=today;
    }
  }
  all[id]=s;streakSave(all);return s;
}
function streakMood(s){
  if(!s)return 'none';
  if(s.status)return s.status;
  if(!s.count)return 'none';
  const today=dayKey();const d=(s.days&&s.days[today])||{me:false,peer:false};
  if(d.me&&d.peer)return 'happy';
  const h=new Date().getHours();
  if(d.me||d.peer)return h>=18?'crying':'melting';
  return h>=15?'crying':'melting';
}
function streakStarHTML(s, big){
  if(!s||!s.count)return '';
  const mood=streakMood(s);
  const cls='streak-star mood-'+mood+(big?' big':'');
  const title=mood==='happy'?'Серия жива':(mood==='crying'?'Серия почти погаснет — напишите!':(mood==='melting'?'Серия тает — нужен ответ':'Серия'));
  return '<span class="'+cls+'" title="'+title+'"><span class="ss-face"></span><span class="ss-num">'+s.count+'</span></span>';
}
function streakBadgeHTML(cid, apiStreak){
  const s=apiStreak||streakGet(cid);
  if(apiStreak){
    // merge API into local cache for offline display
    try{
      const all=streakStore();
      all[String(cid)]=Object.assign(all[String(cid)]||{},{count:apiStreak.count|0,status:apiStreak.status,lastDay:apiStreak.last_day||'',api:1});
      streakSave(all);
    }catch(_){}
  }
  return streakStarHTML(s||streakGet(cid), false);
}
function streakHint(cid, apiStreak){
  const s=apiStreak||streakGet(cid);
  const mood=streakMood(s);
  const n=s&&s.count|0;
  if(n>0){
    if(mood==='happy')return '⭐ Серия '+n+' · оба написали сегодня — звезда радуется';
    if(mood==='crying')return '⭐ Серия '+n+' · почти погаснет! Напишите сейчас';
    if(mood==='melting')return '⭐ Серия '+n+' · тает… нужен ответ сегодня';
    return '⭐ Серия '+n;
  }
  if(s&&s.status==='happy')return 'Почти серия — ещё чуть-чуть общения';
  return 'Серия как в TikTok: пообщайтесь в оба конца за день — появится звезда';
}
function applyStreakUI(cid, streak){
  try{
    if(streak)streakBadgeHTML(cid, streak); // cache
    const sh=document.getElementById('streak-hint');if(sh)sh.textContent=streakHint(cid, streak);
    const sb=document.getElementById('streak-head');if(sb)sb.innerHTML=streakStarHTML(streak||streakGet(cid), true);
  }catch(_){}
}

function chatView(c, rootArg){
  if(!c||!c.id){toast('Диалог не найден');return}
  const root = rootArg || stage.querySelector('.page[data-pg]:last-child') || stage;
  if(!root){toast('Не удалось открыть чат');return}
  root.innerHTML='<div class="chat chat-screen">'+
    '<div class="chat-top">'+head(c.title||'Чат',true)+'<div id="streak-head" class="streak-slot">'+streakStarHTML(streakGet(c.id),true)+'</div><button type="button" class="chat-tools" id="chat-tools" title="Ещё">⋯</button></div>'+
    '<div class="streak-bar" id="streak-hint">'+esc(streakHint(c.id))+'</div>'+
    '<div class="msgs" id="ms"></div>'+
    '<div id="reply-bar" class="reply-bar hide"></div>'+
    '<div class="chat-compose">'+
    '<button type="button" class="btn icon glass-i" id="stk-btn" title="Стикеры">☺</button>'+
    '<div class="inp" style="flex:1;display:flex;gap:8px;align-items:center"><input placeholder="Сообщение…" id="mi" autocomplete="off"><button class="btn" id="send-btn">'+ic('send')+'</button></div></div>'+
    '<div class="chat-stk-panel hide" id="stk-panel"></div></div>';
  const back=$('[data-back]',root);if(back)back.onclick=popPage;
  const toolsBtn=$('#chat-tools',root);if(toolsBtn)toolsBtn.onclick=()=>{if(ST.ext&&ST.ext.chatTools)ST.ext.chatTools(c)};
  try{if(ST.ext&&ST.ext.applyChatTheme)ST.ext.applyChatTheme(c.id)}catch(_){}
  const box=$('#ms',root);const inp=$('#mi',root);const panel=$('#stk-panel',root);
  // панель стикеров (крупные, как в TikTok)
  panel.innerHTML=stickerPanelHTML('chat');
  const stkBtn=$('#stk-btn',root);
  if(stkBtn)stkBtn.onclick=()=>panel.classList.toggle('hide');
  bindStickerPanel(panel,s=>{sendMsg('[[sticker:'+s+']]');panel.classList.add('hide')});
  if(ST.ext&&ST.ext.emoji)try{ST.ext.emoji($('.inp',root))}catch(_){}
  let last=0;
  const seen=new Set();let pulling=false;
  const peerName=()=>c.title||c.username||c.name||'Собеседник';
  const meName=()=>(S.user&&(S.user.username||S.user.name))||'Вы';
  const meAva=()=>abs((S.user&&(S.user.avatar_url||S.user.avatar))||'');
  const peerAva=()=>abs(c.avatar||c.avatar_url||'');
  const fmtTime=m=>{
    try{
      const raw=m.created_at||m.time||m.ts||m.date;
      if(!raw)return '';
      const d=new Date(typeof raw==='number'?(raw<2e10?raw*1000:raw):raw);
      if(isNaN(d.getTime()))return '';
      const now=new Date();
      const same=d.toDateString()===now.toDateString();
      return same?d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString([],{day:'numeric',month:'short'})+' '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    }catch(_){return ''}
  };
  const add=m=>{
    const id=+m.id||0;if(id&&seen.has(id))return;if(id)seen.add(id);last=Math.max(last,id);
    const body=m.body||m.message||m.text||'';
    const h=fmtMsg(body);
    const mine=!!(S.user&&(+m.sender_id===+S.user.id||+m.user_id===+S.user.id||m.is_me||m.mine||m._local));
    const name=mine?meName():(m.username||m.author||m.sender_name||m.name||peerName());
    const av=mine?meAva():abs(m.avatar_url||m.avatar||peerAva());
    const time=fmtTime(m);
    try{
      if(mine)streakTouch(c.id,'me',false);
      else streakTouch(c.id,'peer',true);
      const sh=document.getElementById('streak-hint');if(sh)sh.textContent=streakHint(c.id);
      const sb=document.getElementById('streak-head');if(sb)sb.innerHTML=streakBadgeHTML(c.id);
    }catch(_){}
    const d=document.createElement('div');
    d.className='m-row'+(mine?' me':'');
    if(/big-stk|class="lt stk|tg-gif/.test(h))d.classList.add('stkmsg');
    const initial=esc((name||'?')[0].toUpperCase());
    const mid=id||m._local||('t'+Date.now());
    const isVoice=/^\[\[voice:/.test(body);
    let content=h;
    if(isVoice){
      const meta=parseVoice(body);
      content=renderVoiceBubble(meta,mine);
    }
    const replyTo=m.reply_to||m.replyTo;
    const replyHtml=replyTo?'<div class="m-reply" data-jump="'+esc(String(replyTo.id||replyTo))+'">'+esc(replyTo.preview||replyTo.body||'Сообщение')+'</div>':'';
    const reacts=(m.reactions||{});
    const reactHtml='<div class="m-reacts" data-mid="'+esc(String(mid))+'">'+renderReacts(reacts)+'<button type="button" class="m-react-add" data-react="'+esc(String(mid))+'">+</button></div>';
    d.dataset.mid=String(mid);
    d.innerHTML='<div class="m-ava"'+(av?' style="background-image:url('+esc(av)+')"':'')+'>'+(av?'':initial)+'</div>'+
      '<div class="m-col"><div class="m-meta"><span class="m-name">'+esc(name)+'</span>'+(time?'<span class="m-time">'+esc(time)+'</span>':'')+'</div>'+
      replyHtml+'<div class="m'+(mine?' me':'')+(isVoice?' voice':'')+'">'+content+'</div>'+reactHtml+
      '<div class="m-actions"><button type="button" data-reply="'+esc(String(mid))+'" class="ma">Ответить</button><button type="button" data-tr="'+esc(String(mid))+'" class="ma">Перевод</button>'+(mine?'<button type="button" data-delm="'+esc(String(mid))+'" class="ma">Удалить</button>':'')+'</div></div>';
    box.appendChild(d);box.scrollTop=9e9;hydrate(d);
    try{bindVoiceControls(d)}catch(_){}
  };
  function parseVoice(body){
    // [[voice:url|duration|id]]
    const m=String(body).match(/^\[\[voice:([^\]|]+)(?:\|([^\]|]*))?(?:\|([^\]]*))?\]\]/);
    if(!m)return{url:'',dur:0,id:''};
    return{url:m[1],dur:parseFloat(m[2]||0)||0,id:m[3]||''};
  }
  function renderVoiceBubble(meta,mine){
    const sec=Math.max(1,Math.round(meta.dur||1));
    return '<div class="voice-msg" data-src="'+esc(meta.url)+'" data-dur="'+sec+'"><button type="button" class="voice-play">▶</button>'+
      '<div class="voice-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'+
      '<span class="voice-time">0:00 / '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'</span>'+
      '<select class="voice-speed"><option value="1">1x</option><option value="1.5">1.5x</option><option value="2">2x</option></select></div>';
  }
  function renderReacts(reacts){
    reacts=reacts||{};
    return Object.keys(reacts).map(k=>{
      const n=Array.isArray(reacts[k])?reacts[k].length:(reacts[k]|0);
      return n?'<span class="m-react" data-ek="'+esc(k)+'">'+esc(k)+' '+n+'</span>':'';
    }).join('');
  }
  function bindVoiceControls(rootEl){
    rootEl.querySelectorAll('.voice-msg').forEach(vm=>{
      if(vm._bound)return;vm._bound=1;
      let audio=null;
      const playBtn=vm.querySelector('.voice-play');
      const timeEl=vm.querySelector('.voice-time');
      const speed=vm.querySelector('.voice-speed');
      const dur=+vm.dataset.dur||0;
      const fmt=s=>{s=Math.max(0,s|0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
      playBtn.onclick=e=>{
        e.stopPropagation();
        const src=vm.dataset.src;if(!src)return toast('Нет файла');
        if(!audio){audio=new Audio(src);audio.preload='metadata';
          audio.ontimeupdate=()=>{timeEl.textContent=fmt(audio.currentTime)+' / '+fmt(audio.duration||dur)};
          audio.onended=()=>{playBtn.textContent='▶'};
        }
        if(audio.paused){audio.playbackRate=parseFloat(speed.value)||1;audio.play().catch(err=>toast(String(err.message||err)));playBtn.textContent='❚❚'}
        else{audio.pause();playBtn.textContent='▶'}
      };
      if(speed)speed.onchange=()=>{if(audio)audio.playbackRate=parseFloat(speed.value)||1};
    });
  }
  let replyTarget=null;
  const replyBar=$('#reply-bar',root);
  const setReply=m=>{
    replyTarget=m;
    if(!replyBar)return;
    if(!m){replyBar.classList.add('hide');replyBar.innerHTML='';return}
    replyBar.classList.remove('hide');
    replyBar.innerHTML='<div>Ответ: <b>'+esc((m.body||m.message||'').slice(0,80))+'</b></div><button type="button" id="reply-x">✕</button>';
    const x=$('#reply-x',replyBar);if(x)x.onclick=()=>setReply(null);
  };
  box.onclick=e=>{
    const tr=e.target.closest('[data-tr]');
    if(tr){const row=box.querySelector('[data-mid="'+tr.dataset.tr+'"]');const tx=row&&row.querySelector('.m')&&row.querySelector('.m').innerText;if(tx&&ST.ext&&ST.ext.translateMsg)ST.ext.translateMsg(tx);return}
    const r=e.target.closest('[data-reply]');
    if(r){
      const mid=r.dataset.reply;
      const row=box.querySelector('[data-mid="'+mid+'"]');
      const text=row?row.querySelector('.m')?.textContent: '';
      setReply({id:mid,body:text});
      if(inp)inp.focus();
      return;
    }
    const po=e.target.closest('.poll-opt');if(po){const card=po.closest('.poll-card');const pid=card&&card.dataset.pid;const i=+po.dataset.i;
      try{const key='st_poll_'+pid;const poll=JSON.parse(localStorage.getItem(key)||'null')||{};poll.votes=poll.votes||{};const uid=String(S.user&&S.user.id||'me');
        Object.keys(poll.votes).forEach(k=>{poll.votes[k]=(poll.votes[k]||[]).filter(x=>x!==uid)});
        poll.votes[i]=poll.votes[i]||[];if(!poll.votes[i].includes(uid))poll.votes[i].push(uid);
        localStorage.setItem(key,JSON.stringify(poll));
        if(card)card.outerHTML=ST.fmtMsg('[[poll:'+JSON.stringify(poll)+']]');
      }catch(_){}return}
    const ra=e.target.closest('[data-react]');
    if(ra){
      const mid=ra.dataset.react;
      sheet('Реакция','<div class="modal row2">'+['❤️','😂','🔥','👍','😮','😢'].map(x=>'<button class="btn gh" data-e="'+x+'" style="font-size:22px;margin:4px">'+x+'</button>').join('')+'</div>',(el,close)=>{
        el.onclick=async ev=>{
          const b=ev.target.closest('[data-e]');if(!b)return;close();
          try{
            await rq('/api/native_messenger.php',{method:'POST',body:{action:'react',conversation_id:c.id,message_id:mid,emoji:b.dataset.e}});
          }catch(_){}
          // local optimistic
          const row=box.querySelector('[data-mid="'+mid+'"] .m-reacts');
          if(row){const s=document.createElement('span');s.className='m-react';s.textContent=b.dataset.e+' 1';row.insertBefore(s,row.querySelector('.m-react-add'))}
        };
      });
      return;
    }
  };
  const pull=async()=>{
    if(pulling)return;pulling=true;
    try{
      const r=await rq('/api/native_messenger.php',{query:{action:'messages',conversation_id:c.id,after:last}});
      if(r.ok){(r.data.messages||[]).forEach(add);if(r.data.streak)applyStreakUI(c.id,r.data.streak);}
      else if(!box.children.length)box.innerHTML='<div class="empty">'+esc(r.error||'Не удалось загрузить сообщения')+'</div>';
    }finally{pulling=false}
  };
  pull();const timer=setInterval(pull,2000);
  const sendMsg=async(v)=>{
    v=String(v||'').trim();if(!v)return;
    try{const sec=ST.ext&&ST.ext.disappearGet&&ST.ext.disappearGet(c.id);if(sec){const marks=JSON.parse(localStorage.getItem('st_msg_expire')||'{}');marks['local_'+Date.now()]=Date.now()+sec*1000;localStorage.setItem('st_msg_expire',JSON.stringify(marks));v=v+' [[exp:'+sec+']]'}}catch(_){}
    if(replyTarget){v='[[reply:'+replyTarget.id+'|'+(replyTarget.body||'').slice(0,60).replace(/[\]\|]/g,'')+']] '+v;setReply(null)}
    // сразу показываем в чате (стикеры сохраняются как обычное сообщение [[sticker:…]])
    const tmpId='local_'+Date.now();
    add({id:0,_local:tmpId,body:v,message:v,sender_id:S.user&&S.user.id,username:meName(),avatar_url:(S.user&&(S.user.avatar_url||S.user.avatar))||'',created_at:new Date().toISOString()});
    streakTouch(c.id,'me',true);try{const sh=document.getElementById('streak-hint');if(sh)sh.textContent=streakHint(c.id);const sb=document.getElementById('streak-head');if(sb)sb.innerHTML=streakBadgeHTML(c.id)}catch(_){}
    const r=await rq('/api/native_messenger.php',{method:'POST',body:{action:'send',conversation_id:c.id,message:v}});
    if(!r.ok){toast(r.error||'Не отправлено');return}
    if(r.data&&r.data.streak)applyStreakUI(c.id,r.data.streak);
    last=0;seen.clear();box.innerHTML='';await pull();
  };
  const go=async()=>{const v=(inp.value||'').trim();if(!v)return;inp.value='';await sendMsg(v)};
  const sendBtn=$('#send-btn',root);if(sendBtn)sendBtn.onclick=go;
  if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};

  return()=>{clearInterval(timer)};
}
async function pollUnread(){if(!S.user)return;const r=await rq('/api/native_messenger.php',{query:{action:'conversations'}});if(!r.ok)return;const n=(r.data.conversations||[]).reduce((a,c)=>a+(c.unread||0),0);const b=$('#badge');b.textContent=n;b.classList.toggle('hide',!n)}
setInterval(()=>{if(!document.hidden)pollUnread()},30000);


function buildShareText(v){
  const me=(S.user&&(S.user.username||S.user.name))||'';
  const title=(v&&(v.title||v.name))||'видео';
  const ch=(v&&(v.channel_title||v.author))||'';
  let t='Смотри «'+title+'»';
  if(ch)t+=' от '+ch;
  t+=' в StreamTalk';
  if(me)t='@'+me+' рекомендует: '+t;
  return t;
}
function shareSocial(v,url){
  const text=buildShareText(v);
  const u=url||(S.base+(v.watch_url||('/watch?slug='+encodeURIComponent(v.slug||''))));
  sheet('Поделиться','',(el,close)=>{
    const body=$('.body',el);
    body.innerHTML='<div class="tt-share">'+
      '<p class="tt-share-preview">'+esc(text)+'</p>'+
      '<div class="tt-share-grid">'+
      '<button class="btn" data-s="tg">Telegram</button>'+
      '<button class="btn" data-s="vk">ВКонтакте</button>'+
      '<button class="btn" data-s="x">X / Twitter</button>'+
      '<button class="btn" data-s="wa">WhatsApp</button>'+
      '<button class="btn" data-s="ok">OK</button>'+
      '<button class="btn" data-s="max">MAX</button>'+
      '<button class="btn gh" data-s="copy">Копировать текст + ссылку</button>'+
      '<button class="btn gh" data-s="sys">Системный share…</button>'+
      '</div><p class="tt-share-url">'+esc(u)+'</p></div>';
    body.onclick=async ev=>{
      const b=ev.target.closest('[data-s]'); if(!b)return;
      const k=b.dataset.s;
      const full=text+'\n'+u;
      if(k==='copy'){try{await navigator.clipboard.writeText(full);toast('Скопировано')}catch(_){toast(full)}close();return}
      if(k==='sys'){try{if(navigator.share)await navigator.share({title:text,text:text,url:u});else await navigator.clipboard.writeText(full);toast('Готово')}catch(_){}close();return}
      if(k==='tg'){openExternal('https://t.me/share/url?url='+encodeURIComponent(u)+'&text='+encodeURIComponent(text));close();return}
      if(k==='vk'){openExternal('https://vk.com/share.php?url='+encodeURIComponent(u)+'&title='+encodeURIComponent(text));close();return}
      if(k==='x'){openExternal('https://twitter.com/intent/tweet?text='+encodeURIComponent(text+' '+u));close();return}
      if(k==='wa'){openExternal('https://wa.me/?text='+encodeURIComponent(full));close();return}
      if(k==='ok'){openExternal('https://connect.ok.ru/offer?url='+encodeURIComponent(u)+'&title='+encodeURIComponent(text));close();return}
      if(k==='max'){
        // MAX: копируем текст и пробуем открыть приложение
        try{await navigator.clipboard.writeText(full)}catch(_){}
        try{openExternal('https://max.ru/');toast('Текст скопирован — вставьте в MAX')}catch(_){toast('Скопировано для MAX')}
        close();return;
      }
    };
  });
}

function openExternal(u){
  try{
    const s=String(u||'');
    if(/infinityfree|infinityfreeapp|\bfreewebhost|byet\.host|\bepiz\.com|\bbplaced\b/i.test(s)){
      toast('Сайт хостинга недоступен в приложении — смотрите в плеере');
      return;
    }
  }catch(_){}
  if(window.sl&&window.sl.openExternal)window.sl.openExternal(u);else try{window.open(u,'_blank')}catch(__){}
}
function openForum(){ST.ext.forum()}
function createSheet(){ST.ext.createMenu()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')popPage()});
window.ST={streakGet,streakTouch,streakBadgeHTML,streakHint,streakStarHTML,applyStreakUI,shareSocial,buildShareText,stickerPanelHTML,bindStickerPanel,ST_PACKS,fmtMsg,hydrate,stickerPanelHTML,bindStickerPanel,ST_PACKS,mediaUrl,API,storyViewer,profileView,searchView,playOne,dn,base:()=>S.base,S,DB,ls,rq,esc,abs,fmt,ic,toast,sheet,authSheet,needAuth,pushPage,popPage,head,openExternal,setTab,pickMirror,MIRRORS,mountPlayer,optsVideo,optsChannel,pollUnread,logout,chatView,openChannelByName,paintIcons,prefs,stage:()=>stage,detail,ext:{}};
window.__back=()=>{const sh=$$('#sheet-root .back');if(sh.length){sh.pop().remove();return true}const st=$('.story');if(st){st.remove();return true}const p=$$('.page[data-pg]',stage);if(p.length){popPage();return true}return false};
paintIcons(document);
{const ss=$('#sidesearch');if(ss)ss.onkeydown=e=>{if(e.key==='Enter'){searchView();setTimeout(()=>{const q=$('#q');if(q){q.value=ss.value;q.dispatchEvent(new Event('input'))}},60)}}}
(async()=>{await pickMirror();setTab('home');pollUnread()})();
})();

try{ST.openChannelByName=openChannelByName;ST.profileView=profileView;ST.pushPage=pushPage;ST.popPage=popPage}catch(_){}

/* TT: double-tap like + long-press 2x */
(function(){
  let lastTap=0;
  document.addEventListener('click',function(e){
    const card=e.target.closest && e.target.closest('.card');
    if(!card) return;
    if(e.target.closest('button,a,input,textarea,.rail,.meta')) return;
    const now=Date.now();
    if(now-lastTap<280){
      const heart=card.querySelector('[data-like],.like,button.like');
      if(heart) heart.click();
      const burst=document.createElement('div');
      burst.textContent='❤';
      burst.style.cssText='position:absolute;left:50%;top:45%;transform:translate(-50%,-50%) scale(0.5);font-size:80px;color:#fe2c55;pointer-events:none;z-index:50;transition:all .45s;opacity:1';
      card.style.position=card.style.position||'relative';
      card.appendChild(burst);
      requestAnimationFrame(function(){burst.style.transform='translate(-50%,-50%) scale(1.4)';burst.style.opacity='0';});
      setTimeout(function(){burst.remove();},480);
    }
    lastTap=now;
  },true);
  let holdTimer=null, heldVid=null, heldRate=1;
  document.addEventListener('pointerdown',function(e){
    const card=e.target.closest && e.target.closest('.card');
    if(!card||e.target.closest('button,a,input,.rail')) return;
    const v=card.querySelector('video'); if(!v) return;
    holdTimer=setTimeout(function(){ heldVid=v; heldRate=v.playbackRate||1; v.playbackRate=2; 
      let b=card.querySelector('.tt-2x'); if(!b){ b=document.createElement('div'); b.className='tt-2x'; b.textContent='2x'; b.style.cssText='position:absolute;top:18%;right:16px;background:rgba(0,0,0,.55);padding:6px 10px;border-radius:8px;font-weight:700;z-index:40'; card.appendChild(b);} 
    },350);
  },true);
  function endHold(){ clearTimeout(holdTimer); holdTimer=null; if(heldVid){ heldVid.playbackRate=heldRate; heldVid=null;} document.querySelectorAll('.tt-2x').forEach(function(x){x.remove();}); }
  document.addEventListener('pointerup',endHold,true);
  document.addEventListener('pointercancel',endHold,true);
})();

