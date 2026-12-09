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
  doneLabel: "THANK YOU",
  doneTitle: "お問い合わせを受け付けました。",
  doneBody: "内容を確認のうえ、担当者よりメールにてご連絡いたします。今しばらくお待ちください。",
  doneBack: "トップページへ戻る",
};

// 返信先（Reply-To）を壊す記号（< > " , ; など）は通さない
const EMAIL = /^[^\s@<>()[\]",;:]+@[^\s@<>()[\]",;:]+\.[^\s@<>()[\]",;:]+$/;
const PHONE = /^[0-9+\-() ]{8,20}$/;

// 長さの上限（画面には出さない。いたずらの大量送信を止めるため）
export const LIMITS = { company: 100, name: 100, email: 254, phone: 20, message: 5000 } as const;

export function validateContact(
  v: Omit<ContactPayload, "website">,
  agreed: boolean,
): Partial<Record<ContactField, string>> {
  const e: Partial<Record<ContactField, string>> = {};
  if (!v.company) e.company = "会社名を入力してください。";
  if (!v.name) e.name = "氏名を入力してください。";
  if (!v.email) e.email = "メールアドレスを入力してください。";
  else if (!EMAIL.test(v.email)) e.email = "メールアドレスの形式が正しくありません。";
  if (v.phone && !PHONE.test(v.phone)) e.phone = "電話番号は数字とハイフンで入力してください。";
  if (!v.type) e.type = "お問い合わせ種別を選択してください。";
  if (!v.message) e.message = "お問い合わせ内容を入力してください。";
  if (!agreed) e.agree = "プライバシーポリシーへの同意が必要です。";
  return e;
}

export function isKnownType(type: string) {
  return (contactPage.types as readonly string[]).includes(type);
}
