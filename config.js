/* StreamTalk Web public config — no secrets */
window.__ST_CONFIG__ = window.__ST_CONFIG__ || {
  appName: 'StreamTalk',
  // Override via env injection at deploy: replace these placeholders or set window.__ST_CONFIG__ before scripts
  apiBase: '', // empty = use built-in mirror picker in talk.js
  publicUrl: typeof location !== 'undefined' ? location.origin : '',
  freeSoftUrl: 'https://freesoft.ru', // OWNER: replace with exact StreamTalk FreeSoft page URL
  packageName: 'app.streamtalk',
  deepLink: 'intent://open#Intent;scheme=streamtalk;package=app.streamtalk;S.browser_fallback_url=https%3A%2F%2Ffreesoft.ru;end',
  appLink: 'streamtalk://open',
  bannerTitle: 'StreamTalk — больше возможностей в приложении',
  bannerDesc: 'Общайся, смотри видео и используй StreamTalk с максимальным удобством',
  version: '2.4.2-web'
};
