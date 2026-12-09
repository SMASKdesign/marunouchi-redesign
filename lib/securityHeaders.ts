// どのページにも付ける安全のための応答ヘッダー。
// Node で動かすときは next.config.ts が、静的ファイル＋PHP の版では scripts/build-static.mjs が .htaccess に書く。
// （ここは next.config.ts と組み立ての道具の両方から読むので、@/ の書き方は使わない）
export const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

// 本番の住所。ここ以外で開かれたときは検索に出さない（Node は middleware.ts、PHP 版は .htaccess）
export const DEFAULT_PRODUCTION_HOSTS = ["marunouchi-asset.co.jp", "www.marunouchi-asset.co.jp"];
