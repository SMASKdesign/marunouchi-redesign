// 今のサーバー（静的ファイル＋Apache の .htaccess＋PHP。前に nginx）にそのまま置ける版を組み立てる。
//   npm run build:static  →  dist-static/public_html/ ができる（中身を、サーバーの公開フォルダへそのまま上げる）
//
// やること：
//   1. このフォルダーの写しを .build-static/ に作る（元のファイルは書き換えない。node_modules はこのフォルダーの物を使う）
//   2. 写しの中で、サーバーで動く部品を外す
//      ・middleware.ts（確認用の住所を検索に出さない）→ .htaccess が同じことをする
//      ・app/api/contact（Node の送信処理）→ PHP の受け口 api/contact/index.php（php/contact.php）
//      ・robots / sitemap / アイコンは、組み立ての時に 1 回だけ作る（作り置きにする）
//      ・入力の決まり（文言・種別・長さ）を lib/contact.ts から rules.json に書き出す（PHP が読む。二重に持たない）
//   3. STATIC_EXPORT=1 で next build（output: export）して、ページを作り置きの HTML にする
//   4. HTML・PHP・.htaccess を dist-static/public_html にまとめる

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORK = path.join(ROOT, ".build-static");
const DIST = path.join(ROOT, "dist-static");
const PUB = path.join(DIST, "public_html");

const { SECURITY_HEADERS, DEFAULT_PRODUCTION_HOSTS } = await import(
  pathToFileURL(path.join(ROOT, "lib/securityHeaders.ts")).href
);

const say = (s) => console.log(`[build:static] ${s}`);

/** フォルダーごと写す（fs.cpSync は、日本語の入ったパスで落ちることがあるので、自前で写す） */
function copyDir(from, to, skip = () => false) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip(e.name)) continue;
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else if (e.isFile()) fs.copyFileSync(a, b);
  }
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** 消してよいのは、この道具が作るフォルダーだけ（名前で確かめてから消す） */
function clear(dir) {
  if (![WORK, DIST].includes(dir)) throw new Error(`消せない場所です：${dir}`);
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── 1. 写し ─────────────────────────────────────────────
say("写しを作ります");
clear(WORK);
fs.mkdirSync(WORK, { recursive: true });
for (const f of ["package.json", "next.config.ts", "tsconfig.json", "next-env.d.ts"]) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(WORK, f));
}
for (const d of ["app", "components", "lib", "public"]) copyDir(path.join(ROOT, d), path.join(WORK, d));

// ── 2. サーバーで動く部品を外す ─────────────────────────────
const HEAD = "// scripts/build-static.mjs が、静的ファイル＋PHP の版の組み立ての写しの中だけで書き換えた物\n";
const app = path.join(WORK, "app");
fs.rmSync(path.join(WORK, "middleware.ts"), { force: true });
fs.rmSync(path.join(app, "api"), { recursive: true, force: true });
for (const f of ["robots.ts", "sitemap.ts", "apple-icon.tsx"]) {
  fs.appendFileSync(path.join(app, f), `\n${HEAD}export const dynamic = "force-static";\n`);
}
// PHP の受け口が読む入力の決まり（組み立ての時に 1 回だけ作り、あとで公開の場所から外へ移す）
write(
  path.join(app, "contact-rules.json/route.ts"),
  `${HEAD}import { CONTACT_MESSAGES, LIMITS, contactText } from "@/lib/contact";
import { contactPage } from "@/lib/content";

export const dynamic = "force-static";

export function GET() {
  return Response.json({ messages: CONTACT_MESSAGES, text: contactText, limits: LIMITS, types: contactPage.types });
}
`,
);

// ── 3. 組み立て ───────────────────────────────────────────
say("next build（作り置きの HTML にします）");
const r = spawnSync(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "build"], {
  cwd: WORK,
  stdio: "inherit",
  env: { ...process.env, STATIC_EXPORT: "1", NEXT_DIST_DIR: ".next", NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" },
});
if (r.status !== 0) {
  console.error("[build:static] 組み立てに失敗しました（next/font の読み込みで落ちた時は、もう一度試すと通ることがあります）");
  process.exit(r.status ?? 1);
}

// ── 4. まとめる ───────────────────────────────────────────
say("dist-static にまとめます");
clear(DIST);
copyDir(path.join(WORK, "out"), PUB);

const rules = path.join(PUB, "contact-rules.json");
if (!fs.existsSync(rules)) throw new Error("contact-rules.json ができていません");
fs.mkdirSync(path.join(PUB, "api/contact"), { recursive: true });
fs.renameSync(rules, path.join(PUB, "api/contact/rules.json"));
fs.copyFileSync(path.join(ROOT, "php/contact.php"), path.join(PUB, "api/contact/index.php"));

write(
  path.join(PUB, "api/contact/.htaccess"),
  `# 受け口（index.php）のほかは開けない（rules.json・config.php など）
# 送り先は /api/contact/（フォルダの URL）。Apache はこの時「空のファイル名」で許可を確かめてから
# index.php に回すので、空も許す（許さないと、フォームの送信がすべて 403 になる）
<FilesMatch "^(?!(index\\.php)?$)">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
  </IfModule>
</FilesMatch>
<IfModule mod_headers.c>
  Header always set Cache-Control "no-store"
  Header always set X-Robots-Tag "noindex, nofollow"
</IfModule>
`,
);

const q = (v) => `"${String(v).replace(/(["\\])/g, "\\$1")}"`;
const headerLines = SECURITY_HEADERS.map((h) => `  Header always set ${h.key} ${q(h.value)}`).join("\n");
const hostRe = DEFAULT_PRODUCTION_HOSTS.map((h) => h.replace(/\./g, "\\.")).join("|");
// www. の無い本番の住所（www. 付きで来た時の転送先）
const apexRe = DEFAULT_PRODUCTION_HOSTS.filter((h) => !h.startsWith("www.")).map((h) => h.replace(/\./g, "\\.")).join("|");

write(
  path.join(PUB, ".htaccess"),
  `# 丸ノ内資産のサイト（静的ファイル＋PHP の版）。scripts/build-static.mjs が書き出す（直す時は、そちらを直して組み立て直す）
Options -Indexes
DirectoryIndex index.html index.php
AddDefaultCharset utf-8
ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType application/manifest+json .webmanifest
  AddType text/plain .txt
</IfModule>
# ホーム画面用のアイコン（拡張子の無いファイル。中身は PNG。app/apple-icon.tsx）
<FilesMatch "^apple-icon$">
  ForceType image/png
</FilesMatch>

<IfModule mod_headers.c>
  # 安全のための見出し（Node で動かす時の next.config.ts と同じ。lib/securityHeaders.ts）
${headerLines}

  # 本番の住所（${DEFAULT_PRODUCTION_HOSTS.join("・")}）以外で開かれた時は、検索に出さない
  # （Node で動かす時の middleware.ts と同じ。確認用のサーバーが本物より先に検索結果へ出るのを防ぐ）
  <If "%{HTTP_HOST} !~ /^(${hostRe})(:[0-9]+)?$/i">
    Header always set X-Robots-Tag "noindex, nofollow"
  </If>

  # ページは毎回、新しいかどうかを確かめさせる（今のサイトと同じ値。文言を直したら、すぐ映るように）
  <FilesMatch "\\.(html|txt|xml)$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/css text/javascript application/javascript application/json application/xml image/svg+xml
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # 今のサイトと同じ転送（本番の住所の時だけ。確認用の住所では転送しない）
  # 1) http で来たら https へ
  RewriteCond %{HTTPS} !on
  RewriteCond %{HTTP_HOST} ^(${hostRe})$ [NC]
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
  # 2) www. 付きで来たら、www. なしへ（? 以下はそのまま付く）
  RewriteCond %{HTTP_HOST} ^www\\.(${apexRe})$ [NC]
  RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L]

  # 今のサイトの共有画像（/ogp.png）は、新しい共有画像へ（SNS に残っている古い共有カードのため）
  RewriteRule ^ogp\\.png$ /ogp.jpg [R=301,L]

  # . で始まるファイル（.htaccess など）は開けない
  RewriteRule (^|/)\\.(?!well-known/) - [F,L]
</IfModule>
`,
);

write(
  path.join(PUB, "_next/.htaccess"),
  `# 組み立てのたびに名前が変わるファイル（中身が変われば名前も変わる）なので、長く控えてよい
<IfModule mod_headers.c>
  Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`,
);

// /favicon.ico：ブラウザや検索のロボットが決め打ちで取りに来る。無いと毎回 404 ページ（約 40KB）を返すので、
// ホーム画面用のアイコン（apple-icon。中身は 180px の PNG）を ICO の箱に入れて置く（ICO は中に PNG をそのまま持てる）
{
  const png = fs.readFileSync(path.join(PUB, "apple-icon"));
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error("apple-icon が PNG ではありません");
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); // 予約
  head.writeUInt16LE(1, 2); // 種類：アイコン
  head.writeUInt16LE(1, 4); // 画像の数
  head.writeUInt8(w >= 256 ? 0 : w, 6);
  head.writeUInt8(h >= 256 ? 0 : h, 7);
  head.writeUInt16LE(1, 10); // 面の数
  head.writeUInt16LE(32, 12); // 色の深さ
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // 画像の始まり
  fs.writeFileSync(path.join(PUB, "favicon.ico"), Buffer.concat([head, png]));
}

// 中身の無いフォルダ（Next.js の書き出しで残る物）は上げない
(function prune(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) prune(path.join(dir, e.name));
  }
  if (dir !== PUB && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
})(PUB);

// 手元で試す時（php -S と scripts/php-router.php）に、同じ見出しを付けるための控え
write(
  path.join(DIST, "local-headers.json"),
  JSON.stringify({ headers: SECURITY_HEADERS, productionHosts: DEFAULT_PRODUCTION_HOSTS }, null, 2),
);

write(
  path.join(DIST, "marunouchi-contact-config.sample.php"),
  `<?php
// お問い合わせフォームの設定。名前を marunouchi-contact-config.php に変えて、
// 公開フォルダ（public_html など）と同じ階層＝公開フォルダの 1 つ上に置く。URL では開けない場所なので、パスワードを書いてよい。
// 何も書かなければ、サーバーの sendmail（PHP の mail()）で info@marunouchi-asset.co.jp へ送る。
// 説明：docs/公開手順.md
return [
    // 送り先と差出人（差出人は、このサーバーから送ってよいドメインのアドレスにする。SPF で弾かれないように）
    'CONTACT_TO' => 'info@marunouchi-asset.co.jp',
    'MAIL_FROM' => 'info@marunouchi-asset.co.jp',

    // 送り方：mail（サーバーの sendmail）／smtp（下の SMTP の設定で送る）。空なら、SMTP_HOST があれば smtp、無ければ mail
    'MAIL_TRANSPORT' => '',

    // SMTP で送る時だけ（会社のメールサーバー）
    'SMTP_HOST' => '',
    'SMTP_PORT' => '587',        // 465：初めから暗号化（ssl）／587：途中から暗号化（starttls）
    'SMTP_SECURE' => '',         // 空ならポートで決める。書く時は ssl か starttls（true・false ではない）
    'SMTP_USER' => '',
    'SMTP_PASS' => '',

    // 本番の住所（カンマ区切り）。ほかのサイトからの送信を止めるのに使う。空なら marunouchi-asset.co.jp と www.
    'PRODUCTION_HOSTS' => '',

    // 送信回数を数える記録の置き場所（公開フォルダの外。空なら公開フォルダの 1 つ上の marunouchi-contact-data）
    'DATA_DIR' => '',

    // サーバーの前の中継（nginx など）が本当の送り主を見出しで渡す時だけ、その名前（例：X-Real-IP）。
    // 空なら REMOTE_ADDR を使う。全員が同じ IP に見える時（回数の制限がすぐかかる時）だけ設定する
    'TRUSTED_IP_HEADER' => '',
];
`,
);

// サーバーのファイルマネージャーなどで 1 回で上げられるよう、公開フォルダの中身を zip にもする（. で始まるファイルも入る）
const ZIP = "marunouchi-asset.co.jp_public_html.zip";
const z = spawnSync("tar", ["-a", "-c", "-f", `../${ZIP}`, "."], { cwd: PUB, stdio: "inherit" });
if (z.status === 0) say(`zip：${path.relative(ROOT, path.join(DIST, ZIP))}`);
else say("zip は作れませんでした（public_html の中身を、そのまま上げてください）");

say(`できました：${path.relative(ROOT, PUB)}（サーバーの公開フォルダへ、中身をそのまま上げる）`);
