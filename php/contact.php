<?php
// お問い合わせの受け口（静的ファイル＋PHP のサーバーの版）。
// 組み立て（npm run build:static）で public_html/api/contact/index.php に置かれる。
// 決まりは Node の版（app/api/contact/route.ts）と同じ：
//   ・ほかのサイトのページからは受けない（Origin を見る）
//   ・人には見えない欄に入力があれば、受け付けたふりをして送らない
//   ・同じ相手からは 10 分に 5 回まで
//   ・長さの上限、全角の電話番号・メールは半角にそろえる、数字が 8 つ未満の電話番号は通さない
//   ・JavaScript なしのふつうのフォーム送信では、同意の欄もここで確かめ、短いページで答える
// 入力の誤りの文言・種別・長さの上限は、組み立ての時に lib/contact.ts から書き出した rules.json を読む（二重に持たない）。
//
// 設定は marunouchi-contact-config.php（公開フォルダの 1 つ上。URL では開けない場所）に書く。
// 見本：dist-static/marunouchi-contact-config.sample.php。説明：docs/公開手順.md

declare(strict_types=1);

const MA_MAX_BODY = 64000; // JS なしの送信では日本語1文字が9文字になる。本文5,000文字が収まる大きさ
const MA_WINDOW = 600;      // 10 分
const MA_MAX_PER_WINDOW = 5;
const MA_DEFAULT_TO = 'info@marunouchi-asset.co.jp';
const MA_DEFAULT_HOSTS = 'marunouchi-asset.co.jp,www.marunouchi-asset.co.jp';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

$MA_RULES = json_decode((string) @file_get_contents(__DIR__ . '/rules.json'), true);
if (!is_array($MA_RULES)) {
    error_log('[contact] rules.json が読めません');
    http_response_code(500);
    exit;
}

/** 設定。手元で試す時は環境変数 MA_〇〇 でも渡せる（そちらが優先） */
function ma_cfg(string $key, string $default = ''): string
{
    static $cfg = null;
    if ($cfg === null) {
        $cfg = [];
        $root = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
        foreach ([dirname($root) . '/marunouchi-contact-config.php', __DIR__ . '/config.php'] as $f) {
            if ($root !== '' && is_file($f)) {
                $c = include $f;
                if (is_array($c)) $cfg = $c;
                break;
            }
        }
    }
    $env = getenv('MA_' . $key);
    if ($env !== false && $env !== '') return $env;
    $v = $cfg[$key] ?? null;
    return is_scalar($v) && trim((string) $v) !== '' ? trim((string) $v) : $default;
}

function ma_esc(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** JavaScript なしで送られた時に返す短いページ（Node の版と同じ形） */
function ma_page(string $title, string $body, int $status): never
{
    global $MA_RULES;
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    $back = ma_esc((string) $MA_RULES['text']['doneBack']);
    echo '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="robots" content="noindex"><title>' . ma_esc($title) . '｜丸ノ内資産株式会社</title>'
        . '<style>body{font-family:system-ui,sans-serif;line-height:1.8;max-width:36em;margin:4em auto;padding:0 1.5em;color:#14233a}a{color:#1f5eaa}</style>'
        . '</head><body><h1>' . ma_esc($title) . '</h1><p>' . ma_esc($body) . '</p>'
        . '<p><a href="/contact/">お問い合わせページへ戻る</a>　<a href="/">' . $back . '</a></p></body></html>';
    exit;
}

function ma_json(array $body, int $status): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$isForm = !str_contains(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json');

function ma_reply(int $status, ?string $error = null): never
{
    global $isForm, $MA_RULES;
    $error ??= (string) $MA_RULES['text']['failed'];
    if ($isForm) ma_page('送信できませんでした', $error, $status);
    ma_json(['error' => $error], $status);
}

function ma_ok(): never
{
    global $isForm, $MA_RULES;
    if ($isForm) ma_page((string) $MA_RULES['text']['doneTitle'], (string) $MA_RULES['text']['doneBody'], 200);
    ma_json(['ok' => true], 200);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    // 今のサイトの受け口と同じ答え方（GET などで開かれた時）
    header('Allow: POST');
    ma_json(['error' => 'Method Not Allowed'], 405);
}

// ── ほかのサイトのページから送らせない ─────────────────────────
function ma_same_origin(): bool
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin === '') return false;
    $from = parse_url($origin);
    if (!is_array($from) || empty($from['host'])) return false;
    $fromHost = strtolower($from['host'] . (isset($from['port']) ? ':' . $from['port'] : ''));
    // 「PRODUCTION_HOSTS=」と空にしても、本番の住所は残す
    $hosts = array_filter(array_map(fn ($h) => strtolower(trim($h)), explode(',', ma_cfg('PRODUCTION_HOSTS', MA_DEFAULT_HOSTS))));
    if (!$hosts) $hosts = explode(',', MA_DEFAULT_HOSTS);
    if (in_array($fromHost, $hosts, true)) return true;
    // 確認用の住所や手元では、開いているページと同じ住所なら通す
    return $fromHost === strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
}

if (!ma_same_origin()) ma_reply(403);
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > MA_MAX_BODY) ma_reply(413);

// ── 同じ相手からの連続送信を抑える（10 分に 5 回まで） ──────────────
function ma_client_ip(): string
{
    // サーバーの前に別の中継があり、本当の送り主が見出しに入る時だけ、設定で見出しの名前を書く（例：X-Real-IP）
    $h = ma_cfg('TRUSTED_IP_HEADER');
    if ($h !== '') {
        $key = 'HTTP_' . strtoupper(str_replace('-', '_', $h));
        $v = trim((string) ($_SERVER[$key] ?? ''));
        if ($v !== '') {
            $parts = array_values(array_filter(array_map('trim', explode(',', $v))));
            return (string) end($parts);
        }
    }
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'local');
}

/**
 * 送信回数の記録などの置き場（公開フォルダの外）。
 * 空なら、公開フォルダの 1 つ上（自分のホームの中）の marunouchi-contact-data。
 * 共用サーバーの一時フォルダ（/tmp）は他の利用者と同じ場所なので使わない。そこも使えない時だけ一時フォルダ
 */
function ma_data_dir(): string
{
    $set = ma_cfg('DATA_DIR');
    if ($set !== '') return $set;
    $root = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
    if ($root !== '' && is_writable(dirname($root))) return dirname($root) . DIRECTORY_SEPARATOR . 'marunouchi-contact-data';
    return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'marunouchi-contact';
}

function ma_too_many(string $ip): bool
{
    $dir = ma_data_dir();
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) {
        error_log('[contact] 回数の記録の置き場を作れません：' . $dir);
        return false; // 数えられない時も、問い合わせは止めない
    }
    $fp = @fopen($dir . DIRECTORY_SEPARATOR . 'hits.json', 'c+');
    if (!$fp) return false;
    try {
        flock($fp, LOCK_EX);
        $hits = json_decode((string) stream_get_contents($fp), true);
        if (!is_array($hits)) $hits = [];
        $now = time();
        // 古い記録は片づける（IP はそのまま残さず、ハッシュにする）
        foreach ($hits as $k => $h) {
            if (!is_array($h) || $now - (int) ($h['start'] ?? 0) >= MA_WINDOW) unset($hits[$k]);
        }
        if (count($hits) > 5000) $hits = array_slice($hits, -5000, null, true);
        $key = hash('sha256', $ip);
        $cur = $hits[$key] ?? null;
        $blocked = false;
        if ($cur && $now - $cur['start'] < MA_WINDOW) {
            if ($cur['count'] >= MA_MAX_PER_WINDOW) $blocked = true;
            else $hits[$key]['count']++;
        } else {
            $hits[$key] = ['start' => $now, 'count' => 1];
        }
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, (string) json_encode($hits));
        fflush($fp);
        return $blocked;
    } finally {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}


// ── 受け取る ─────────────────────────────────────────────
$text = (string) file_get_contents('php://input', false, null, 0, MA_MAX_BODY + 1);
if (strlen($text) > MA_MAX_BODY) ma_reply(413);
if (!mb_check_encoding($text, 'UTF-8')) ma_reply(400);

if ($isForm) {
    parse_str($text, $raw);
} else {
    $raw = json_decode($text, true);
    if (!is_array($raw)) ma_reply(400);
}

/** 前後の空白（全角の空白も）を除いて、上限の長さで切る */
function ma_str(mixed $v, int $max): string
{
    if (!is_string($v)) return '';
    $v = (string) preg_replace('/^[\s\x{3000}\x{FEFF}]+|[\s\x{3000}\x{FEFF}]+$/u', '', $v);
    return mb_substr($v, 0, $max, 'UTF-8');
}

/** 全角の数字・英字・記号を半角に、ダッシュや長音をハイフンにそろえる（lib/contact.ts の toHalfWidth と同じ決まり） */
function ma_half(string $s): string
{
    $s = class_exists('Normalizer') ? (string) Normalizer::normalize($s, Normalizer::FORM_KC) : mb_convert_kana($s, 'as', 'UTF-8');
    $s = (string) preg_replace('/[\x{2010}-\x{2015}\x{2212}\x{30FC}\x{FF70}\x{FF0D}]/u', '-', $s);
    return trim(str_replace("\u{3000}", ' ', $s));
}

// 人には見えない欄に入力がある＝機械による送信。受け付けたふりをして送らない
if (ma_str($raw['website'] ?? null, 200) !== '') {
    error_log('[contact] 見えない欄に入力があったため送信しませんでした');
    ma_ok();
}

$L = $MA_RULES['limits'];
$v = [
    'company' => ma_str($raw['company'] ?? null, (int) $L['company']),
    'name' => ma_str($raw['name'] ?? null, (int) $L['name']),
    'email' => ma_half(ma_str($raw['email'] ?? null, (int) $L['email'])),
    'phone' => ma_half(ma_str($raw['phone'] ?? null, (int) $L['phone'])),
    'type' => ma_str($raw['type'] ?? null, 100),
    'message' => ma_str($raw['message'] ?? null, (int) $L['message']),
];

// 同意はサーバーでも必ず確かめる（画面からは agree: true、JS なしの送信では agree の欄が届く）
$agreed = $isForm ? ma_str($raw['agree'] ?? null, 10) !== '' : (($raw['agree'] ?? null) === true);

$M = $MA_RULES['messages'];
$EMAIL = '/^[^\s@<>()\[\]",;:]+@[^\s@<>()\[\]",;:]+\.[^\s@<>()\[\]",;:]+$/uD';
$PHONE = '/^[0-9+\-() ]{8,20}$/D';
$err = null;
if ($v['company'] === '') $err = $M['company'];
elseif ($v['name'] === '') $err = $M['name'];
elseif ($v['email'] === '') $err = $M['email'];
elseif (!preg_match($EMAIL, $v['email'])) $err = $M['emailFormat'];
elseif ($v['phone'] !== '' && (!preg_match($PHONE, $v['phone']) || preg_match_all('/\d/', $v['phone']) < 8)) $err = $M['phone'];
elseif ($v['type'] === '') $err = $M['type'];
elseif ($v['message'] === '') $err = $M['message'];
elseif (!$agreed) $err = $M['agree'];
if ($err !== null) ma_reply(400, (string) $err);
if (!in_array($v['type'], $MA_RULES['types'], true)) ma_reply(400, (string) $M['type']);

// 連続送信の制限は、入力が正しく、これから送るものだけを数える（入力ミスのやり直しで止めない）
if (ma_too_many(ma_client_ip())) ma_reply(429, (string) ($MA_RULES['text']['tooMany'] ?? $MA_RULES['text']['failed']));

// ── メールにする ───────────────────────────────────────────
$oneLine = fn (string $s): string => trim((string) preg_replace('/[\r\n\t]+/', ' ', $s));
$sentAt = (new DateTimeImmutable('now', new DateTimeZone('Asia/Tokyo')))->format('Y年n月j日 H:i');
$subject = $oneLine("【お問い合わせ】{$v['type']}｜{$v['company']} {$v['name']} 様");
$body = implode("\n", [
    'ホームページのお問い合わせフォームから送信がありました。',
    '',
    "会社名：{$v['company']}",
    "氏名：{$v['name']}",
    "メールアドレス：{$v['email']}",
    '電話番号：' . ($v['phone'] !== '' ? $v['phone'] : '（未入力）'),
    "お問い合わせ種別：{$v['type']}",
    '',
    'お問い合わせ内容：',
    $v['message'],
    '',
    '―――',
    "送信日時：{$sentAt}",
    'このメールに返信すると、お問い合わせいただいた方へ届きます。',
]);

$to = ma_cfg('CONTACT_TO', MA_DEFAULT_TO);
$addrOk = fn (string $a): bool => strlen($a) <= 254 && (bool) preg_match('/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/D', $a);
// 差出人：設定の MAIL_FROM → SMTP のユーザー名がアドレスならそれ → info@（Node の版と同じ順）
$from = ma_cfg('MAIL_FROM', $addrOk(ma_cfg('SMTP_USER')) ? ma_cfg('SMTP_USER') : MA_DEFAULT_TO);
if (!$addrOk($to) || !$addrOk($from)) {
    error_log('[contact] 宛先か差出人の形が違います（設定の CONTACT_TO / MAIL_FROM）');
    ma_reply(503);
}

/** 見出しに入れる日本語（=?UTF-8?B?...?=。文字の途中で切らない） */
function ma_mime(string $s): string
{
    $s = (string) preg_replace('/[\r\n]+/', ' ', $s);
    if (!preg_match('/[^\x20-\x7E]/', $s)) return $s;
    $parts = [];
    $buf = '';
    foreach (preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $ch) {
        if (strlen($buf . $ch) > 45) {
            $parts[] = '=?UTF-8?B?' . base64_encode($buf) . '?=';
            $buf = '';
        }
        $buf .= $ch;
    }
    if ($buf !== '') $parts[] = '=?UTF-8?B?' . base64_encode($buf) . '?=';
    return implode("\r\n ", $parts);
}

$fromName = '丸ノ内資産 お問い合わせフォーム';
$replyTo = ma_mime($oneLine($v['name'])) . " <{$v['email']}>";
$domain = substr($from, strpos($from, '@') + 1);
$bodyCrlf = (string) preg_replace('/\r\n|\r|\n/', "\r\n", $body);
$encodedBody = rtrim(chunk_split(base64_encode($bodyCrlf), 76, "\r\n"));

/** SMTP で 1 通送る（SMTP_HOST を書いた時）。できなかった時は例外 */
function ma_smtp(string $from, string $to, string $data): void
{
    $host = ma_cfg('SMTP_HOST');
    $port = (int) ma_cfg('SMTP_PORT', '587');
    $secure = strtolower(trim(ma_cfg('SMTP_SECURE', $port === 465 ? 'ssl' : 'starttls')));
    // ssl・starttls・none のほか（true・tls など）は受けない。受けると暗号なしでパスワードを送ってしまう
    if (!in_array($secure, ['ssl', 'starttls', 'none'], true)) {
        throw new RuntimeException('SMTP_SECURE は ssl・starttls・none のどれかにしてください');
    }
    $local = in_array($host, ['127.0.0.1', 'localhost', '::1'], true);
    if ($secure === 'none' && !$local) throw new RuntimeException('暗号なしの送信は、この PC の中だけです');
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host]]);
    $fp = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) throw new RuntimeException("SMTP のサーバーにつながりません（{$errstr}）");
    stream_set_timeout($fp, 20);
    try {
        $read = function () use ($fp): array {
            $lines = '';
            while (($line = fgets($fp, 1024)) !== false) {
                $lines .= $line;
                if (strlen($line) < 4 || $line[3] === ' ') break;
            }
            return [(int) substr($lines, 0, 3), $lines];
        };
        $cmd = function (string $line, array $ok) use ($fp, $read): string {
            fwrite($fp, $line . "\r\n");
            [$code, $text] = $read();
            if (!in_array($code, $ok, true)) throw new RuntimeException('SMTP：' . trim($text));
            return $text;
        };
        [$code, $text] = $read();
        if ($code !== 220) throw new RuntimeException('SMTP：' . trim($text));
        $caps = $cmd('EHLO marunouchi-asset', [250]);
        if ($secure === 'starttls') {
            if (!str_contains(strtoupper($caps), 'STARTTLS')) throw new RuntimeException('SMTP のサーバーが STARTTLS を使えません');
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                throw new RuntimeException('暗号の通り道を作れません');
            }
            $cmd('EHLO marunouchi-asset', [250]);
        }
        $user = ma_cfg('SMTP_USER');
        if ($user !== '') {
            $cmd('AUTH LOGIN', [334]);
            $cmd(base64_encode($user), [334]);
            $cmd(base64_encode(ma_cfg('SMTP_PASS')), [235]);
        }
        $cmd("MAIL FROM:<{$from}>", [250]);
        $cmd("RCPT TO:<{$to}>", [250, 251]);
        $cmd('DATA', [354]);
        // 行頭の "." は 2 つに（本文の 1 行が "." だけでも、送信の終わりと取り違えさせない）
        $cmd(preg_replace('/^\./m', '..', $data) . "\r\n.", [250]);
        $cmd('QUIT', [221, 250]);
    } finally {
        fclose($fp);
    }
}

$transport = ma_cfg('MAIL_TRANSPORT', ma_cfg('SMTP_HOST') !== '' ? 'smtp' : 'mail');
try {
    if ($transport === 'smtp') {
        $data = implode("\r\n", [
            'Date: ' . date(DATE_RFC2822),
            'From: ' . ma_mime($fromName) . " <{$from}>",
            "To: <{$to}>",
            "Reply-To: {$replyTo}",
            'Subject: ' . ma_mime($subject),
            'Message-ID: <' . bin2hex(random_bytes(12)) . "@{$domain}>",
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
        ]) . "\r\n\r\n" . $encodedBody;
        ma_smtp($from, $to, $data);
    } elseif ($transport === 'mail') {
        // サーバーの sendmail で送る（多くのレンタルサーバーはこれで送れる）。-f で差出人をそろえ、SPF で弾かれにくくする
        $headers = implode("\r\n", [
            'From: ' . ma_mime($fromName) . " <{$from}>",
            "Reply-To: {$replyTo}",
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
        ]);
        if (!mail($to, ma_mime($subject), $encodedBody, $headers, '-f' . $from)) throw new RuntimeException('mail() が失敗しました');
    } elseif ($transport === 'log') {
        // 手元で試す時だけ：送らずに、写しをファイルに残す（本番では使わない）
        $dir = ma_data_dir();
        if (!is_dir($dir)) @mkdir($dir, 0700, true);
        $ok = @file_put_contents($dir . DIRECTORY_SEPARATOR . 'mail-log.txt', "To: {$to}\nReply-To: {$v['name']} <{$v['email']}>\nSubject: {$subject}\n\n{$body}\n\n=====\n", FILE_APPEND | LOCK_EX);
        if ($ok === false) throw new RuntimeException('写しを残せません');
    } else {
        throw new RuntimeException('MAIL_TRANSPORT は mail・smtp のどちらかです');
    }
} catch (Throwable $e) {
    error_log('[contact] 送信に失敗しました：' . $e->getMessage());
    ma_reply(502);
}

ma_ok();
