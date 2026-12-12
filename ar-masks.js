/* StreamTalk AR face effects. Uses MediaPipe Face Landmarker (real facial landmarks). */
(function(){
  const ST=window.ST=window.ST||{};
  const STYLE_ALIAS={dog:'cat',sunglasses:'glasses',hearts:'crown',blush:'moustache'};
  const normStyle=s=>STYLE_ALIAS[s]||s;
  let visionPromise=null;
  async function loadVision(){
    if(!visionPromise) visionPromise=(async()=>{
      const mod=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
      const files=await mod.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const face=await mod.FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numFaces:1});
      return face;
    })();
    return visionPromise;
  }
  function point(lm,i,w,h){const p=lm[i];return p?{x:p.x*w,y:p.y*h}:null}
  function line(ctx,pts){if(!pts.length)return;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke()}
  function paint(ctx,lm,w,h,style){
    if(!lm)return;const p=i=>point(lm,i,w,h);ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    if(style==='glasses'){
      const L=[p(33),p(160),p(158),p(133),p(153),p(144)],R=[p(362),p(385),p(387),p(263),p(373),p(380)];
      ctx.strokeStyle='#20d9ff';ctx.lineWidth=Math.max(3,w*.006);ctx.fillStyle='rgba(20,40,65,.25)';
      [L,R].forEach(a=>{if(a.every(Boolean)){ctx.beginPath();ctx.moveTo(a[0].x,a[0].y);for(let i=1;i<a.length;i++)ctx.lineTo(a[i].x,a[i].y);ctx.closePath();ctx.fill();ctx.stroke()}});
      if(p(133)&&p(362)){ctx.beginPath();ctx.moveTo(p(133).x,p(133).y);ctx.lineTo(p(362).x,p(362).y);ctx.stroke()}
    } else if(style==='cat'){
      const a=p(127),b=p(356),top=p(10);if(a&&b&&top){ctx.fillStyle='#ff70b7';ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,w*.004);[-1,1].forEach((d)=>{const x=d<0?a.x:b.x,y=Math.min(a.y,b.y,top.y)-h*.10;ctx.beginPath();ctx.moveTo(x-w*.07,y+h*.09);ctx.lineTo(x-w*.035,y-h*.015);ctx.lineTo(x+w*.005,y+h*.09);ctx.closePath();ctx.fill();ctx.stroke()})}
      const n=p(1);if(n){ctx.fillStyle='#ff70b7';ctx.beginPath();ctx.arc(n.x,n.y+h*.025,w*.018,0,Math.PI*2);ctx.fill()}
    } else if(style==='crown'){
      const a=p(54),b=p(284),t=p(10);if(a&&b&&t){const y=Math.min(a.y,b.y,t.y)-h*.09;ctx.fillStyle='#ffd34e';ctx.strokeStyle='#fff2a8';ctx.lineWidth=Math.max(2,w*.004);ctx.beginPath();ctx.moveTo(a.x,y+h*.08);ctx.lineTo(a.x-w*.02,y-h*.015);ctx.lineTo((a.x+b.x)/2,y+h*.025);ctx.lineTo(b.x+w*.02,y-h*.015);ctx.lineTo(b.x,y+h*.08);ctx.closePath();ctx.fill();ctx.stroke()}
    } else if(style==='moustache'){
      const n=p(1),l=p(61),r=p(291);if(n&&l&&r){ctx.fillStyle='#39221b';ctx.beginPath();ctx.moveTo(n.x,n.y+h*.035);ctx.bezierCurveTo(n.x-w*.035,n.y+h*.005,l.x,n.y-h*.01,l.x,n.y+h*.045);ctx.bezierCurveTo(l.x+w*.025,n.y+h*.09,n.x-w*.008,n.y+h*.07,n.x,n.y+h*.035);ctx.bezierCurveTo(n.x+w*.035,n.y+h*.005,r.x,n.y-h*.01,r.x,n.y+h*.045);ctx.bezierCurveTo(r.x-w*.025,n.y+h*.09,n.x+w*.008,n.y+h*.07,n.x,n.y+h*.035);ctx.fill()}
    }
    ctx.restore();
  }
  const FILTERS={off:'',cat:'hue-rotate(320deg) saturate(1.3)',dog:'sepia(.35) saturate(1.2)',glasses:'contrast(1.1)',sunglasses:'brightness(.85) contrast(1.15)',crown:'saturate(1.4) hue-rotate(20deg)',hearts:'hue-rotate(300deg) saturate(1.5)',moustache:'sepia(.5)',blush:'saturate(1.35) brightness(1.05)'};
  function applyCssFilter(video,style){if(!video)return;video.style.filter=FILTERS[style]||FILTERS[normStyle(style)]||'';}
  ST.AR={
    fallbackFilter(video,style){applyCssFilter(video,style);return {stream:null,setStyle(s){applyCssFilter(video,s)},stop(){if(video)video.style.filter=''}};},

    async start(video,sourceStream,style,onReady){ style=normStyle(style);
      let face;
      try{face=await loadVision()}catch(e){
        console.warn('AR MediaPipe fail',e);
        return ST.AR.fallbackFilter(video,style);
      }
      try{const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;canvas.className='ar-preview';
      Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',zIndex:'1',pointerEvents:'none'});
      const host=video.closest('.hostroom');if(host)host.insertBefore(canvas,host.querySelector('.shade'));
      const ctx=canvas.getContext('2d',{alpha:false});let active=true,raf=0,last=0,current=style;
      const draw=()=>{if(!active)return;const now=performance.now();if(video.readyState>=2){const w=canvas.width,h=canvas.height;ctx.drawImage(video,0,0,w,h);if(now-last>70){last=now;try{const result=face.detectForVideo(video,now);const lm=result.faceLandmarks&&result.faceLandmarks[0];paint(ctx,lm,w,h,current)}catch(e){}}}raf=requestAnimationFrame(draw)};
      draw();const out=canvas.captureStream(24);sourceStream.getAudioTracks().forEach(t=>out.addTrack(t));
      return {stream:out,canvas,setStyle(v){current=normStyle(v)},stop(){active=false;cancelAnimationFrame(raf);out.getTracks().forEach(t=>{try{t.stop()}catch(e){}});try{face.close()}catch(e){}canvas.remove()}};
      }catch(e){console.warn('AR start fail',e);return ST.AR.fallbackFilter(video,style);}
    }
  };
})();
