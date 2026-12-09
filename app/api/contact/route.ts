// お問い合わせの送信処理。届いた内容を info@marunouchi-asset.co.jp へメールで送る。
// 送信には会社のメールサーバー（SMTP）を使う。接続先と ID・パスワードは
// 環境変数で渡す（.env.example を参照）。コードやリポジトリには書かない。
import nodemailer from "nodemailer";
import { LIMITS, contactText, isKnownType, validateContact, type ContactPayload } from "@/lib/contact";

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
const hits = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

// 他のサイトのページからこの窓口へ送らせない
function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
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
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return fail(413);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return fail(429);

  let raw: Partial<Record<keyof ContactPayload, unknown>>;
  try {
    raw = await req.json();
  } catch {
    return fail(400);
  }

  // 人には見えない欄に入力がある＝機械による送信。受け付けたふりをして送らない。
  if (str(raw.website, 200)) return json({ ok: true }, 200);

  const v = {
    company: str(raw.company, LIMITS.company),
    name: str(raw.name, LIMITS.name),
    email: str(raw.email, LIMITS.email),
    phone: str(raw.phone, LIMITS.phone),
    type: str(raw.type, 100),
    message: str(raw.message, LIMITS.message),
  };
  // 同意は画面の送信ボタンの前で確かめているので、ここでは true として扱う
  const errors = validateContact(v, true);
  const first = Object.values(errors)[0];
  if (first) return fail(400, first);
  if (!isKnownType(v.type)) return fail(400, "お問い合わせ種別を選択してください。");

  const mailer = transport();
  if (!mailer) {
    console.error("[contact] SMTP_HOST が未設定のため送信できません");
    return fail(503);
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
    return fail(502);
  }

  return json({ ok: true }, 200);
}
