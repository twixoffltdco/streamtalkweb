/* StreamTalk Web public config — no secrets */
window.__ST_CONFIG__ = window.__ST_CONFIG__ || {
  appName: 'StreamTalk',
  // For tatnet: set up reverse-proxy /st-api -> https://domtv.blyz.ru  then enable:
  useRelativeApi: false,
  proxyBase: '', // e.g. '/st-api' after nginx proxy
  apiBase: '', // e.g. 'https://domtv.blyz.ru' — CORS must allow your origin
  forceApiBase: false,
  publicUrl: typeof location !== 'undefined' ? location.origin : '',
  freeSoftUrl: 'https://freesoft.ru/android/streamlive-mobile',
  packageName: 'app.streamtalk',
  deepLink: 'intent://open#Intent;scheme=streamtalk;package=app.streamtalk;S.browser_fallback_url=https%3A%2F%2Ffreesoft.ru%2Fandroid%2Fstreamlive-mobile;end',
  appLink: 'streamtalk://open',
  bannerTitle: 'StreamTalk — больше возможностей в приложении',
  bannerDesc: 'Общайся, смотри видео и используй StreamTalk с максимальным удобством',
  version: '2.4.3-web'
};
