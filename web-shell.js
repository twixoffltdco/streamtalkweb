/* StreamTalk Web shell: permanent app banner, deep link, SEO helpers */
(function(){
  var C = window.__ST_CONFIG__ || {};
  // Auto-hint: on tatnet deploy without CORS, prefer same-origin /st-api proxy when present
  try{
    if(/tatnet\.app$/i.test(location.hostname) && !C.apiBase && !C.proxyBase){
      C.proxyBase = C.proxyBase || '/st-api';
      // probe later; talk.js reads __ST_CONFIG__
      window.__ST_CONFIG__ = C;
    }
  }catch(e){}
  function openApp(){
    var tried = false;
    function fallback(){
      var u = C.freeSoftUrl || 'https://freesoft.ru';
      window.open(u, '_blank', 'noopener');
    }
    // Try custom scheme then intent (Android Chrome)
    try{
      var t = Date.now();
      var a = document.createElement('a');
      a.href = C.appLink || 'streamtalk://open';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function(){
        if (document.hidden) return; // likely opened
        // Intent URL
        if (C.deepLink) {
          location.href = C.deepLink;
          setTimeout(function(){ if (!document.hidden) fallback(); }, 1200);
        } else fallback();
      }, 800);
    }catch(e){ fallback(); }
  }
  function downloadApp(){
    window.open(C.freeSoftUrl || 'https://freesoft.ru', '_blank', 'noopener');
  }
  function mountBanner(){
    if (document.getElementById('st-app-banner')) return;
    var b = document.createElement('div');
    b.id = 'st-app-banner';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Установка StreamTalk');
    b.innerHTML =
      '<div class="st-ban-inner">'+
        '<div class="st-ban-ico" aria-hidden="true"></div>'+
        '<div class="st-ban-txt">'+
          '<b>'+esc(C.bannerTitle||'StreamTalk — больше возможностей в приложении')+'</b>'+
          '<span>'+esc(C.bannerDesc||'')+'</span>'+
        '</div>'+
        '<div class="st-ban-actions">'+
          '<button type="button" class="st-ban-open">Открыть приложение</button>'+
          '<button type="button" class="st-ban-dl">Скачать на FreeSoft</button>'+
        '</div>'+
      '</div>';
    document.body.appendChild(b);
    b.querySelector('.st-ban-open').onclick = openApp;
    b.querySelector('.st-ban-dl').onclick = downloadApp;
    // permanent: no dismiss that persists; only temporary collapse on mobile keyboard
    document.body.classList.add('has-app-banner');
  }
  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});
  }
  // Apply apiBase if provided
  function applyConfig(){
    if (C.apiBase && window.ST && ST.S) {
      try { ST.S.base = C.apiBase; } catch(e) {}
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ mountBanner(); applyConfig(); });
  } else { mountBanner(); applyConfig(); }
  window.STWeb = { openApp: openApp, downloadApp: downloadApp, config: C };
})();
