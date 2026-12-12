<?php
/**
 * Подключать в начале native_*.php ИЛИ через auto_prepend_file.
 * Разрешает StreamTalk Web с tatnet и локальную отладку.
 */
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
$allow = [
  'https://streamtalkweb.tatnet.app',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];
// same-host always ok
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '';
if ($origin) {
  $ok = in_array($origin, $allow, true);
  if (!$ok && $host && preg_match('#^https?://'.preg_quote($host,'#').'$#i', $origin)) $ok = true;
  // any *.tatnet.app
  if (!$ok && preg_match('#^https://[a-z0-9.-]+\.tatnet\.app$#i', $origin)) $ok = true;
  if ($ok) {
    header('Access-Control-Allow-Origin: '.$origin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
  }
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-API-KEY, Authorization, Accept');
header('Access-Control-Max-Age: 86400');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}
