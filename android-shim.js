(function(){
  if(!window.AndroidBridge||window.sl)return;
  var B=window.AndroidBridge,T=B.hello(),cbs={},n=0;
  function reg(res){var id='c'+(++n)+'_'+Date.now();cbs[id]=res;return id}
  window.__slcb=function(id,r){var f=cbs[id];delete cbs[id];if(f)try{f(JSON.parse(r))}catch(e){f({ok:false,error:String(e)})}};
  var screenWait=null,screenCanvas=null,screenCtx=null,screenStreamObj=null,screenAudio=null,screenImg=new Image();
  window.__screenCaptureState=function(ok,msg){if(screenWait){var w=screenWait;screenWait=null;ok?w.resolve():w.reject(new Error(msg||'Экран не захвачен'))}};
  window.__screenFrame=function(src){if(!screenCanvas)return;screenImg.onload=function(){if(!screenCtx)return;screenCtx.drawImage(screenImg,0,0,screenCanvas.width,screenCanvas.height)};screenImg.src=src};
  var s=window.sl={
    fetch:function(o){return new Promise(function(res){B.fetch(T,JSON.stringify(o),reg(res))})},
    upload:function(o){return new Promise(function(res){B.upload(T,JSON.stringify(o),reg(res))})},
    blob:function(o){return new Promise(function(res){B.fetchBlob(T,JSON.stringify(o),reg(res))})},
    info:function(){return Promise.resolve({mirrors:['https://domtv.blyz.ru','https://streamlivetv.freedev.app','https://streamliveru.web1337.net']})},
    openExternal:function(u){B.openExternal(T,String(u))},
    openService:function(o){B.openService(T,String(o.url),String(o.title||''));return Promise.resolve({ok:true})},
    persistSession:function(b,nm,i){B.persistSession(T,b,nm,i);return Promise.resolve(true)},
    clearCookies:function(b){B.clearCookies(T,b);return Promise.resolve(true)},
    allowMirror:function(){return Promise.resolve(true)},
    keepAlive:function(on,t){try{B.keepAlive(T,!!on,String(t||''))}catch(e){}},
    enterPip:function(){try{if(B.enterPip)B.enterPip(T)}catch(e){}},
    setPipWanted:function(on){try{if(B.setPipWanted)B.setPipWanted(T,!!on)}catch(e){}},
    share:function(title,text,url){try{if(B.shareText)B.shareText(T,title||'StreamTalk',text||'',url||'')}catch(e){}},
    canPip:function(){try{return !!(B.canPip&&B.canPip(T))}catch(e){return false}},
    screenStream:function(){return new Promise(function(resolve,reject){try{
      if(screenStreamObj){resolve(screenStreamObj);return}
      screenCanvas=document.createElement('canvas');
      screenCanvas.width=Math.min(900,screen.width||720);
      screenCanvas.height=Math.round(screenCanvas.width*(screen.height||1280)/(screen.width||720));
      screenCtx=screenCanvas.getContext('2d',{alpha:false});
      screenCtx.fillStyle='#000';screenCtx.fillRect(0,0,screenCanvas.width,screenCanvas.height);
      screenWait={resolve:function(){
        var st=screenCanvas.captureStream(10);screenStreamObj=st;
        st.getVideoTracks()[0].onended=function(){s.stopScreenCapture()};
        if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
          navigator.mediaDevices.getUserMedia({audio:true}).then(function(a){
            screenAudio=a;a.getAudioTracks().forEach(function(tr){st.addTrack(tr)});
          }).catch(function(){});
        }
        resolve(st);
      },reject:reject};
      B.requestScreenCapture(T);
      setTimeout(function(){if(screenWait){var w=screenWait;screenWait=null;w.reject(new Error('Время ожидания разрешения экрана истекло'))}},30000);
    }catch(e){reject(e)}})},
    stopScreenCapture:function(){
      try{B.stopScreenCapture(T)}catch(e){}
      if(screenStreamObj){screenStreamObj.getTracks().forEach(function(tr){try{tr.stop()}catch(e){}})}
      if(screenAudio){screenAudio.getTracks().forEach(function(tr){try{tr.stop()}catch(e){}})}
      screenStreamObj=null;screenAudio=null;screenCanvas=null;screenCtx=null;
    },
    saveFile:function(name,mime,b64){return new Promise(function(res){B.saveFile(T,name,mime,b64,reg(res))})}
  };
})();

(function(){
  function pinTab(){
    var tb=document.getElementById('tabbar');
    if(!tb||!window.visualViewport) return;
    var vv=window.visualViewport;
    var gap=Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    // keep tabbar above keyboard without scrolling away
    tb.style.transform = gap>40 ? 'translateY('+(-gap)+'px)' : '';
  }
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', pinTab);
    window.visualViewport.addEventListener('scroll', pinTab);
  }
})();
