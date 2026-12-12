<?php
/**
 * Шлюз для Web: https://API-HOST/api/web_gateway.php?path=native_home.php&type=channels&limit=1
 * Или POST JSON { "path":"/api/native_home.php", "query":{}, "method":"GET", "body":null }
 * Обходит CORS, если web на другом домене, а этот файл лежит НА API-хосте.
 */
require __DIR__ . '/cors_headers.php';

$base = 'http://127.0.0.1'; // same machine; better use filesystem include
// Prefer internal include of native scripts when possible

$path = isset($_GET['path']) ? $_GET['path'] : '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $raw = file_get_contents('php://input');
  $j = json_decode($raw, true) ?: [];
  if (!empty($j['path'])) $path = $j['path'];
}
$path = ltrim((string)$path, '/');
$path = preg_replace('#^api/#', '', $path);
if ($path === '' || strpos($path, '..') !== false) {
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['ok' => false, 'error' => 'path']);
  exit;
}
// Map to local file
$file = __DIR__ . '/' . preg_replace('/\?.*$/', '', $path);
if (!preg_match('/\.php$/i', $file)) {
  // try with .php
  if (is_file($file . '.php')) $file .= '.php';
}
if (!is_file($file)) {
  // fallback: forward HTTP to same host public URL
  $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
  $host = $_SERVER['HTTP_HOST'];
  $target = $scheme . '://' . $host . '/api/' . $path;
  if (!empty($_SERVER['QUERY_STRING']) && strpos($path, '?') === false) {
    // strip path= from QS
    parse_str($_SERVER['QUERY_STRING'], $qs);
    unset($qs['path']);
    if ($qs) $target .= (strpos($target, '?') === false ? '?' : '&') . http_build_query($qs);
  }
  $opts = [
    'http' => [
      'method' => $_SERVER['REQUEST_METHOD'],
      'header' => "Accept: application/json\r\nX-Forwarded-By: web_gateway\r\n",
      'ignore_errors' => true,
      'timeout' => 25,
    ]
  ];
  if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $opts['http']['header'] .= "Content-Type: application/json\r\n";
    $opts['http']['content'] = file_get_contents('php://input');
  }
  $ctx = stream_context_create($opts);
  $body = @file_get_contents($target, false, $ctx);
  header('Content-Type: application/json; charset=utf-8');
  echo $body !== false ? $body : json_encode(['ok'=>false,'error'=>'gateway fetch failed']);
  exit;
}
// Execute local PHP API script in isolation is hard; use include with query params
if (isset($j['query']) && is_array($j['query'])) {
  foreach ($j['query'] as $k=>$v) $_GET[$k] = $v;
}
if (isset($j['body']) && is_array($j['body'])) {
  $GLOBALS['__WEB_GATEWAY_BODY'] = $j['body'];
}
chdir(__DIR__);
include $file;
