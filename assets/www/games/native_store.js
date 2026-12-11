/* Native local Game Studio persistence: local projects and drafts, no remote Game Studio API. */
(function(){
 'use strict';
 var KEY='streamlive_native_games_v1';
 function read(){try{var v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
 function write(a){localStorage.setItem(KEY,JSON.stringify(a));}
 window.SLNativeGames={
  list:function(){return read().slice().sort(function(a,b){return (b.updated||0)-(a.updated||0)})},
  get:function(id){return read().find(function(g){return String(g.id)===String(id)})||null},
  save:function(g){var a=read(),now=Date.now();if(g.id){var i=a.findIndex(function(x){return String(x.id)===String(g.id)});if(i>=0){g.updated=now;a[i]=g;write(a);return g;}}g.id='local-'+now+'-'+Math.floor(Math.random()*10000);g.created=now;g.updated=now;a.push(g);write(a);return g;},
  remove:function(id){write(read().filter(function(g){return String(g.id)!==String(id)}));}
 };
 var actions=['games_mine','game_get','game_save','game_delete','game_like','game_clone','market_list','market_publish','market_feature','rooms_list','room_lookup','room_open','room_ping','room_close'];
 window.SLNativeGamesRouter={
  handles:function(a){return actions.indexOf(a)>=0;},
  call:function(action,opts){opts=opts||{};var body=opts.body||{},params=opts.params||{};
   if(action==='games_mine')return {ok:true,games:SLNativeGames.list(),can_manage:false};
   if(action==='game_get'){var g=SLNativeGames.get(params.id);return g?{ok:true,game:g}:{ok:false,error:'Проект не найден'};}
   if(action==='game_save'){var data=body.data;try{if(typeof data==='string')data=JSON.parse(data)}catch(e){return {ok:false,error:'Некорректный JSON проекта'};}if(!data||!Array.isArray(data.parts))return {ok:false,error:'В проекте отсутствует список объектов'};var g=SLNativeGames.save({id:body.id||0,kind:body.kind||'game',title:body.title||'Моя игра',description:body.description||'',data:data});return {ok:true,id:g.id,parts:g.data.parts.length};}
   if(action==='game_delete'){SLNativeGames.remove(body.id);return {ok:true};}
   if(action==='market_list')return {ok:true,items:[]};
   if(action==='rooms_list')return {ok:true,rooms:[]};
   if(action==='room_lookup')return {ok:false,error:'В локальном режиме поиск комнаты отключён. Подключайтесь по PeerJS ID.'};
   if(action==='room_open'||action==='room_ping'||action==='room_close')return {ok:true};
   if(['game_like','game_clone','market_publish','market_feature'].indexOf(action)>=0)return {ok:false,error:'Серверный маркетплейс недоступен в локальном режиме'};
   return {ok:false,error:'Неизвестное действие'};
  }
 };
})();
