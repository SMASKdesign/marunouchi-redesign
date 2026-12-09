// お問い合わせの入力チェック。画面と送信処理（app/api/contact）で同じものを使う。
// 文言は今のサイト（marunouchi-asset.co.jp）のものと同じ。
import { contactPage } from "@/lib/content";

export const CONTACT_ENDPOINT = "/api/contact/";

export type ContactField = "company" | "name" | "email" | "phone" | "type" | "message" | "agree";

export type ContactPayload = {
  company: string;
  name: string;
  email: string;
  phone: string;
  type: string;
  message: string;
  website: string;
};

export const contactText = {
  sending: "送信しています…",
  sendingLive: "送信しています",
  failed: "送信できませんでした。時間をおいて再度お試しいただくか、記載の所在地までお問い合わせください。",
  network: "通信エラーが発生しました。時間をおいて再度お試しください。",
  tooMany: "短い時間に送信が続いたため、受け付けを一時的に止めています。10分ほど時間をおいて再度お試しください。",
  doneLabel: "THANK YOU",
  doneTitle: "お問い合わせを受け付けました。",
  doneBody: "内容を確認のうえ、担当者よりメールにてご連絡いたします。今しばらくお待ちください。",
  doneBack: "トップページへ戻る",
};

// 返信先（Reply-To）を壊す記号（< > " , ; など）は通さない
const EMAIL = /^[^\s@<>()[\]",;:]+@[^\s@<>()[\]",;:]+\.[^\s@<>()[\]",;:]+$/;
const PHONE = /^[0-9+\-() ]{8,20}$/;
// 数字が 8 つ以上ある（「((((((((」のような数字のない入力は通さない）
const PHONE_DIGITS = /(?:\D*\d){8}/;

// 全角の数字・英字・記号を半角にそろえる（日本語入力のままの「０３－１２３４－５６７８」を受け付ける）。
// 長音「ー」や各種のダッシュ・マイナスはハイフンに、全角の空白は半角に。
// 画面・Node の送信処理（app/api/contact）・PHP 版（php/contact.php）で同じ決まりを使う
export function toHalfWidth(s: string) {
  return s
    .normalize("NFKC")
    .replace(/[‐‑‒–—―−ーｰ]/g, "-")
    .replace(/　/g, " ");
}

export function normalizeContact<T extends { email: string; phone: string }>(v: T): T {
  return { ...v, email: toHalfWidth(v.email).trim(), phone: toHalfWidth(v.phone).trim() };
}

// 長さの上限（画面には出さない。いたずらの大量送信を止めるため）
export const LIMITS = { company: 100, name: 100, email: 254, phone: 20, message: 5000 } as const;

export function validateContact(
  v: Omit<ContactPayload, "website">,
  agreed: boolean,
): Partial<Record<ContactField, string>> {
  const e: Partial<Record<ContactField, string>> = {};
  const m = CONTACT_MESSAGES;
  if (!v.company) e.company = m.company;
  if (!v.name) e.name = m.name;
  if (!v.email) e.email = m.email;
  else if (!EMAIL.test(v.email)) e.email = m.emailFormat;
  if (v.phone && !(PHONE.test(v.phone) && PHONE_DIGITS.test(v.phone))) e.phone = m.phone;
  if (!v.type) e.type = m.type;
  if (!v.message) e.message = m.message;
  if (!agreed) e.agree = m.agree;
  return e;
}

// 入力の誤りの文言（PHP 版も、組み立てのときにここから書き出した物を使う）
export const CONTACT_MESSAGES = {
  company: "会社名を入力してください。",
  name: "氏名を入力してください。",
  email: "メールアドレスを入力してください。",
  emailFormat: "メールアドレスの形式が正しくありません。",
  phone: "電話番号は数字とハイフンで入力してください。",
  type: "お問い合わせ種別を選択してください。",
  message: "お問い合わせ内容を入力してください。",
  agree: "プライバシーポリシーへの同意が必要です。",
};

export function isKnownType(type: string) {
  return (contactPage.types as readonly string[]).includes(type);
}
