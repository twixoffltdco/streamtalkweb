'use strict';
/* TikTok Desktop shell — всегда на Electron / широком окне */
(function () {
  function apply() {
    var desk = false;
    try {
      if (window.sl && (window.sl.platform === 'desktop' || typeof window.sl.fetch === 'function')) desk = true;
      if (window.innerWidth >= 900) desk = true;
      // Electron userAgent
      if (/Electron|StreamTalkDesktop/i.test(navigator.userAgent || '')) desk = true;
    } catch (e) {}
    document.documentElement.classList.toggle('tt-desktop', desk);
    document.body.classList.toggle('tt-desktop', desk);
    document.documentElement.classList.toggle('is-desktop', desk);
    document.body.classList.toggle('is-desktop', desk);
    if (desk) { ensureArrows(); updateArrows(); } else hideArrows();
  }
  function feedEl() {
    return document.querySelector('#stage #feed') || document.querySelector('#stage .feed') || document.querySelector('#stage #lf');
  }
  function ensureArrows() {
    if (document.querySelector('.tt-arrows')) return;
    var box = document.createElement('div');
    box.className = 'tt-arrows';
    box.innerHTML = '<button type="button" data-dir="-1" title="Вверх">▲</button><button type="button" data-dir="1" title="Вниз">▼</button>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var f = feedEl(); if (!f) return;
      var cards = f.querySelectorAll('.card');
      if (!cards.length) { f.scrollBy({ top: (b.dataset.dir === '1' ? 1 : -1) * f.clientHeight, behavior: 'smooth' }); return; }
      var h = f.clientHeight;
      var idx = Math.round(f.scrollTop / h);
      idx = Math.max(0, Math.min(cards.length - 1, idx + (b.dataset.dir === '1' ? 1 : -1)));
      cards[idx].scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function keys(e) {
    if (!document.body.classList.contains('tt-desktop')) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var f = feedEl(); if (!f) return;
    if (e.key === 'ArrowDown' || e.key === 'j') {
      e.preventDefault(); f.scrollBy({ top: f.clientHeight, behavior: 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'k') {
      e.preventDefault(); f.scrollBy({ top: -f.clientHeight, behavior: 'smooth' });
    } else if (e.key === ' ') {
      e.preventDefault();
      var v = f.querySelector('.card video');
      if (v) { if (v.paused) v.play().catch(function () {}); else v.pause(); }
    } else if (e.key === 'm' || e.key === 'M') {
      var v2 = f.querySelector('.card video');
      if (v2) v2.muted = !v2.muted;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  window.addEventListener('resize', apply);
  document.addEventListener('keydown', keys);
  // re-apply after splash
  setTimeout(apply, 300);
  setTimeout(apply, 1200);

  function hideArrows(){ var a=document.querySelector('.tt-arrows'); if(a) a.style.display='none'; }
  function updateArrows(){
    var a=document.querySelector('.tt-arrows'); if(!a) return;
    var f=feedEl();
    var onFeed=!!(f && f.querySelector('.card') && document.body.classList.contains('tt-desktop'));
    // только на главной ленте / live feed
    var tab=(window.ST && ST.S && ST.S.tab) || '';
    if(tab && tab!=='home' && tab!=='live' && tab!=='friends') onFeed=false;
    a.style.display = onFeed ? 'flex' : 'none';
  }
  setInterval(updateArrows, 800);

})();
