"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { CircleMark } from "@/components/CircleLink";
import { contactPage as c } from "@/lib/content";
import {
  CONTACT_ENDPOINT,
  LIMITS,
  contactText as t,
  normalizeContact,
  validateContact,
  type ContactField,
  type ContactPayload,
} from "@/lib/contact";

type Status = "idle" | "sending" | "done" | "failed";
type Errors = Partial<Record<ContactField, string>>;

function Tag({ required }: { required: boolean }) {
  return <span className={required ? "tag" : "tag tag-opt"}>{required ? c.required : c.optional}</span>;
}

function read(form: HTMLFormElement): ContactPayload {
  const d = new FormData(form);
  const s = (k: string) => String(d.get(k) ?? "").trim();
  return normalizeContact({
    company: s("company"),
    name: s("name"),
    email: s("email"),
    phone: s("phone"),
    type: String(d.get("type") ?? ""),
    message: s("message"),
    website: String(d.get("website") ?? ""),
  });
}

// 送信先は /api/contact/（app/api/contact/route.ts）。届いた内容は info@ へメールで送る。
export default function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [notice, setNotice] = useState("");
  const doneRef = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  // 入力し直したら、その欄の注意書きを消す（入力中には新しい注意を出さない）
  function clearError(field: ContactField) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  // 注意書きがあるときだけ aria-describedby でつなぐ
  const a11y = (field: ContactField) => ({
    "aria-invalid": errors[field] ? true : false,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
    onInput: () => clearError(field),
  });

  const errorText = (field: ContactField): ReactNode =>
    errors[field] ? (
      <p id={`${field}-error`} className="field-error">
        {errors[field]}
      </p>
    ) : null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const payload = read(form);
    const found = validateContact(payload, new FormData(form).get("agree") !== null);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setStatus("sending");
    setNotice("");
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 同意の欄はここまでで確かめ済み。サーバーでも確かめられるように一緒に送る
        body: JSON.stringify({ ...payload, agree: true }),
      });
      if (res.ok) {
        setStatus("done");
        requestAnimationFrame(() => doneRef.current?.focus());
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setNotice(data?.error ?? t.failed);
      setStatus("failed");
      requestAnimationFrame(() => alertRef.current?.focus());
    } catch {
      setNotice(t.network);
      setStatus("failed");
      requestAnimationFrame(() => alertRef.current?.focus());
    }
  }

  if (status === "done") {
    return (
      <div className="form-card form-done">
        <p className="form-done-label">{t.doneLabel}</p>
        <h2 ref={doneRef} tabIndex={-1} className="form-done-title">
          {t.doneTitle}
        </h2>
        <p className="form-done-body">{t.doneBody}</p>
        <Link href="/" className="form-done-back">
          <CircleMark />
          {t.doneBack}
        </Link>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form className="form-card" method="post" action={CONTACT_ENDPOINT} onSubmit={onSubmit} noValidate>
      {status === "failed" ? (
        <p ref={alertRef} tabIndex={-1} role="alert" className="form-alert">
          {notice}
        </p>
      ) : null}

      <div className="fields">
        <div>
          <label htmlFor="company" className="field-label">
            会社名
            <Tag required />
          </label>
          <input
            id="company"
            name="company"
            type="text"
            autoComplete="organization"
            required
            maxLength={LIMITS.company}
            className="field-input"
            {...a11y("company")}
          />
          {errorText("company")}
        </div>
        <div>
          <label htmlFor="name" className="field-label">
            氏名
            <Tag required />
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            className="field-input"
            {...a11y("name")}
          />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor="email" className="field-label">
            メールアドレス
            <Tag required />
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={LIMITS.email}
            className="field-input"
            {...a11y("email")}
          />
          {errorText("email")}
        </div>
        <div>
          <label htmlFor="phone" className="field-label">
            電話番号
            <Tag required={false} />
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={LIMITS.phone}
            className="field-input"
            {...a11y("phone")}
          />
          {errorText("phone")}
        </div>
        <div className="field-full">
          <label htmlFor="type" className="field-label">
            お問い合わせ種別
            <Tag required />
          </label>
          <select
            id="type"
            name="type"
            required
            defaultValue=""
            className="field-input"
            {...a11y("type")}
            onChange={() => clearError("type")}
          >
            <option value="" disabled>
              {c.placeholderSelect}
            </option>
            {c.types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errorText("type")}
        </div>
        <div className="field-full">
          <label htmlFor="message" className="field-label">
            お問い合わせ内容
            <Tag required />
          </label>
          <textarea
            id="message"
            name="message"
            rows={7}
            required
            maxLength={LIMITS.message}
            className="field-input"
            {...a11y("message")}
          />
          {errorText("message")}
        </div>
      </div>

      <div className="hp" aria-hidden="true">
        <label htmlFor="website">{c.honeypot}</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="agree-wrap">
        <label className="agree">
          <input
            type="checkbox"
            name="agree"
            required
            aria-invalid={errors.agree ? true : false}
            aria-describedby={errors.agree ? "agree-error" : undefined}
            onChange={() => clearError("agree")}
          />
          {/* Safari でも「プライバシーポリ｜シー」と切れないよう、語の切れ目でだけ折る（.ja） */}
          <span className="ja">
            <Link href="/privacy/" target="_blank" rel="noopener">
              プライバシーポリシー
              <span className="sr-only">（新しいタブで開きます）</span>
            </Link>
            <wbr />
            {c.agree}
          </span>
          <Tag required />
        </label>
        {errorText("agree")}
      </div>

      <div className="submit-row">
        {/* 送信中も disabled にしない（フォーカスが外れて位置を失うため）。二重送信は onSubmit で止める */}
        <button type="submit" className="submit" aria-disabled={sending}>
          <CircleMark />
          {sending ? t.sending : c.submit}
        </button>
        <p aria-live="polite" className="sr-only">
          {sending ? t.sendingLive : ""}
        </p>
      </div>
    </form>
  );
}
