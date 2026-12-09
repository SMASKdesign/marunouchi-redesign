// お問い合わせの送信処理。届いた内容を info@marunouchi-asset.co.jp へメールで送る。
// 送信には会社のメールサーバー（SMTP）を使う。接続先と ID・パスワードは
// 環境変数で渡す（.env.example を参照）。コードやリポジトリには書かない。
import nodemailer from "nodemailer";
import { SITE_URL } from "@/lib/site";
import { LIMITS, contactText, isKnownType, normalizeContact, validateContact, type ContactPayload } from "@/lib/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_TO = "info@marunouchi-asset.co.jp";

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const fail = (status: number, error: string = contactText.failed) => json({ error }, status);

// 同じ相手からの連続送信を抑える（10分に5回まで）。サーバー1台ぶんの簡易版。
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_TRACKED = 5000;
// 相手ごとに「数え始めた時刻」と「回数」だけを持つ（固定の10分枠）
const hits = new Map<string, { start: number; count: number }>();

function tooMany(ip: string) {
  const now = Date.now();
  const cur = hits.get(ip);
  if (cur && now - cur.start < WINDOW_MS) {
    if (cur.count >= MAX_PER_WINDOW) return true; // 上限を超えたら記録は増やさない
    cur.count += 1;
    return false;
  }
  hits.delete(ip);
  hits.set(ip, { start: now, count: 1 });
  // 数える相手が多すぎるときは、古いものから消す（全員を0に戻さない）
  while (hits.size > MAX_TRACKED) {
    const oldest = hits.keys().next().value;
    if (oldest === undefined) break;
    hits.delete(oldest);
  }
  return false;
}

// 送り主の IP。nginx・Vercel が付ける X-Real-IP を優先し、無ければ X-Forwarded-For の
// 最後の値（＝手前のプロキシが足した本当の相手）を使う。先頭の値は送り主が自由に書けるので使わない。
function clientIp(req: Request) {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return chain.at(-1) ?? "local";
}

// 他のサイトのページからこの窓口へ送らせない。
// 正式な URL は許可一覧と比べるので、プロキシが Host をどう渡しても本番では通る。
const ALLOWED_HOSTS = new Set(
  [
    new URL(SITE_URL).host,
    ...(process.env.PRODUCTION_HOSTS?.trim() || "marunouchi-asset.co.jp,www.marunouchi-asset.co.jp").split(","),
  ]
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const from = new URL(origin).host.toLowerCase();
    if (ALLOWED_HOSTS.has(from)) return true;
    // 確認用の URL（vercel.app や手元）では、開いているページと同じ住所なら通す
    const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
    return from === host;
  } catch {
    return false;
  }
}

// 件名などに改行を入れさせない
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim();
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function transport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: user && pass ? { user, pass } : undefined,
    // メールサーバーが遅いときに、画面は失敗・裏では送信済み、の二重送信を起こさない
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

// JS なしのふつうの送信では日本語1文字が9文字（%E3%81%82）になる。本文5,000文字が収まる大きさにする
const MAX_BODY = 64_000;

// JavaScript が動く前に送られたとき（ふつうのフォーム送信）は、JSON ではなく短いページで答える
function page(title: string, body: string, status: number) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}｜丸ノ内資産株式会社</title><style>body{font-family:system-ui,sans-serif;line-height:1.8;max-width:36em;margin:4em auto;padding:0 1.5em;color:#14233a}a{color:#1f5eaa}</style></head><body><h1>${esc(title)}</h1><p>${esc(body)}</p><p><a href="/contact/">お問い合わせページへ戻る</a>　<a href="/">${esc(contactText.doneBack)}</a></p></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const isForm = !(req.headers.get("content-type") ?? "").includes("application/json");
  const reply = (status: number, error: string = contactText.failed) =>
    isForm ? page("送信できませんでした", error, status) : fail(status, error);
  const ok = () => (isForm ? page(contactText.doneTitle, contactText.doneBody, 200) : json({ ok: true }, 200));

  if (!sameOrigin(req)) return reply(403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return reply(413);

  // 申告の大きさに頼らず、実際に読んだ長さでも確かめる
  let text: string;
  try {
    text = await req.text();
  } catch {
    return reply(400);
  }
  if (text.length > MAX_BODY) return reply(413);

  let raw: Partial<Record<keyof ContactPayload, unknown>>;
  try {
    const parsed: unknown = isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
    if (!parsed || typeof parsed !== "object") return reply(400);
    raw = parsed as Partial<Record<keyof ContactPayload, unknown>>;
  } catch {
    return reply(400);
  }

  // 人には見えない欄に入力がある＝機械による送信。受け付けたふりをして送らない。
  if (str(raw.website, 200)) {
    console.warn("[contact] 見えない欄に入力があったため送信しませんでした");
    return ok();
  }

  const v = normalizeContact({
    company: str(raw.company, LIMITS.company),
    name: str(raw.name, LIMITS.name),
    email: str(raw.email, LIMITS.email),
    phone: str(raw.phone, LIMITS.phone),
    type: str(raw.type, 100),
    message: str(raw.message, LIMITS.message),
  });
  // 同意はサーバーでも必ず確かめる（画面からは agree: true、JS なしの送信では agree の欄が届く）
  const agreeRaw = (raw as Record<string, unknown>).agree;
  const agreed = isForm ? Boolean(str(agreeRaw, 10)) : agreeRaw === true;
  const errors = validateContact(v, agreed);
  const first = Object.values(errors)[0];
  if (first) return reply(400, first);
  if (!isKnownType(v.type)) return reply(400, "お問い合わせ種別を選択してください。");

  // 連続送信の制限は、入力が正しく、これから送るものだけを数える（入力ミスのやり直しで止めない）
  if (tooMany(clientIp(req))) return reply(429, contactText.tooMany);

  const mailer = transport();
  if (!mailer) {
    console.error("[contact] SMTP_HOST が未設定のため送信できません");
    return reply(503);
  }

  const sentAt = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());

  const body = [
    "ホームページのお問い合わせフォームから送信がありました。",
    "",
    `会社名：${v.company}`,
    `氏名：${v.name}`,
    `メールアドレス：${v.email}`,
    `電話番号：${v.phone || "（未入力）"}`,
    `お問い合わせ種別：${v.type}`,
    "",
    "お問い合わせ内容：",
    v.message,
    "",
    "―――",
    `送信日時：${sentAt}`,
    "このメールに返信すると、お問い合わせいただいた方へ届きます。",
  ].join("\n");

  const from = process.env.MAIL_FROM || process.env.SMTP_USER || DEFAULT_TO;

  try {
    await mailer.sendMail({
      from: { name: "丸ノ内資産 お問い合わせフォーム", address: from },
      to: process.env.CONTACT_TO || DEFAULT_TO,
      replyTo: { name: oneLine(v.name), address: v.email },
      subject: oneLine(`【お問い合わせ】${v.type}｜${v.company} ${v.name} 様`),
      text: body,
    });
  } catch (err) {
    console.error("[contact] 送信に失敗しました", err instanceof Error ? err.message : err);
    return reply(502);
  }

  return ok();
}
