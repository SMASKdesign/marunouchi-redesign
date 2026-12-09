<?php
// 手元で「静的ファイル＋PHP の版」を試すための道具（本番では使わない。本番は public_html/.htaccess が同じことをする）。
//   npm run build:static
//   npm run preview:static   （php -S 127.0.0.1:5662 -t dist-static/public_html scripts/php-router.php）
// .htaccess の決まり（見出し・検索に出さない住所・開けない所・404・末尾の /）を、PHP の組み込みのサーバー向けに書き直した物。

declare(strict_types=1);

$pub = rtrim((string) $_SERVER['DOCUMENT_ROOT'], '/\\');
$uri = rawurldecode((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
$conf = json_decode((string) @file_get_contents(dirname($pub) . '/local-headers.json'), true) ?: ['headers' => [], 'productionHosts' => []];

const MA_TYPES = [
    'html' => 'text/html; charset=utf-8', 'txt' => 'text/plain; charset=utf-8', 'js' => 'text/javascript; charset=utf-8',
    'css' => 'text/css; charset=utf-8', 'json' => 'application/json', 'xml' => 'application/xml; charset=utf-8',
    'webmanifest' => 'application/manifest+json', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
    'webp' => 'image/webp', 'svg' => 'image/svg+xml', 'ico' => 'image/x-icon', 'woff2' => 'font/woff2', 'woff' => 'font/woff',
];

foreach ($conf['headers'] as $h) header($h['key'] . ': ' . $h['value']);
$host = preg_replace('/:\d+$/', '', strtolower((string) ($_SERVER['HTTP_HOST'] ?? '')));
if (!in_array($host, $conf['productionHosts'], true)) header('X-Robots-Tag: noindex, nofollow');

// .htaccess と同じ転送：本番の住所の時だけ http→https、www. 付き→www. なし。古い共有画像は新しい物へ
$https = ($_SERVER['HTTPS'] ?? '') === 'on';
if (in_array($host, $conf['productionHosts'], true)) {
    $q = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_QUERY);
    $rest = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) . ($q !== '' ? '?' . $q : '');
    if (!$https) {
        header('Location: https://' . $_SERVER['HTTP_HOST'] . $rest, true, 301);
        exit;
    }
    if (str_starts_with($host, 'www.')) {
        header('Location: https://' . substr($host, 4) . $rest, true, 301);
        exit;
    }
}
if ($uri === '/ogp.png') {
    header('Location: /ogp.jpg', true, 301);
    exit;
}

function ma_send(string $file, int $status = 200): never
{
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    $type = basename($file) === 'apple-icon' ? 'image/png' : (MA_TYPES[$ext] ?? 'application/octet-stream');
    http_response_code($status);
    header('Content-Type: ' . $type);
    if (str_contains(str_replace('\\', '/', $file), '/_next/')) header('Cache-Control: public, max-age=31536000, immutable');
    elseif (in_array($ext, ['html', 'txt', 'xml'], true)) header('Cache-Control: public, max-age=0, must-revalidate');
    header('Content-Length: ' . filesize($file));
    readfile($file);
    exit;
}

// . で始まるファイルは開けない
if (preg_match('#(^|/)\.(?!well-known/)#', $uri) || str_contains($uri, "\0")) {
    http_response_code(403);
    exit;
}

// お問い合わせの受け口（index.php のほかは開けない）
if ($uri === '/api/contact/' || $uri === '/api/contact/index.php') {
    header('Cache-Control: no-store');
    chdir($pub . '/api/contact');
    require $pub . '/api/contact/index.php';
    exit;
}
if (str_starts_with($uri, '/api/contact/')) {
    http_response_code(403);
    exit;
}

$path = realpath($pub . $uri);
$inside = $path !== false && str_starts_with($path, (string) realpath($pub));
if ($inside && str_ends_with(strtolower($path), '.php')) {
    http_response_code(403);
    exit;
}
if ($inside && is_file($path)) ma_send($path);
if ($inside && is_dir($path)) {
    if (!str_ends_with($uri, '/')) {
        header('Location: ' . $uri . '/', true, 301);
        exit;
    }
    if (is_file($path . '/index.html')) ma_send($path . '/index.html');
}
ma_send($pub . '/404.html', 404);
