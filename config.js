/* StreamTalk Web 2.4.4 config */
window.__ST_CONFIG__ = window.__ST_CONFIG__ || {
  appName: 'StreamTalk',
  /*
   ПОЧЕМУ «НЕДОСТУПНО» НА streamtalkweb.tatnet.app:
   Браузер ходит на domtv.blyz.ru / freedev / web1337 без CORS → Failed to fetch.
   Часто зеркало ещё отдаёт aes.js (антибот) вместо JSON.

   РАБОЧИЕ ВАРИАНТЫ (выберите один):
   A) Залить CORS на API (файлы из api/cors_headers.php) на КАЖДОЕ зеркало.
   B) Положить ЭТОТ web в папку на ТОМ ЖЕ домене что API (например https://domtv.blyz.ru/web/).
   C) Proxy на tatnet: /st-api/ -> https://domtv.blyz.ru/  и ниже proxyBase: '/st-api'
  */
  useRelativeApi: false,
  proxyBase: '',
  apiBase: '',
  forceApiBase: false,
  freeSoftUrl: 'https://freesoft.ru/android/streamlive-mobile',
  packageName: 'app.streamtalk',
  deepLink: 'intent://open#Intent;scheme=streamtalk;package=app.streamtalk;S.browser_fallback_url=https%3A%2F%2Ffreesoft.ru%2Fandroid%2Fstreamlive-mobile;end',
  appLink: 'streamtalk://open',
  bannerTitle: 'StreamTalk — больше возможностей в приложении',
  bannerDesc: 'Общайся, смотри видео и используй StreamTalk с максимальным удобством',
  version: '2.4.4-web'
};
