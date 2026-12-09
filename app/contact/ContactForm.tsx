"use client";

import Link from "next/link";
import { CircleMark } from "@/components/CircleLink";
import { contactPage as c } from "@/lib/content";

function Tag({ required }: { required: boolean }) {
  return <span className={required ? "tag" : "tag tag-opt"}>{required ? c.required : c.optional}</span>;
}

// デザイン案のため送信先にはつないでいない（本番の送信処理は今のサイトのものを使う）
export default function ContactForm() {
  return (
    <form
      className="form-card"
      onSubmit={(e) => {
        e.preventDefault();
      }}
    >
      <div className="fields">
        <div>
          <label htmlFor="company" className="field-label">
            会社名
            <Tag required />
          </label>
          <input id="company" name="company" type="text" autoComplete="organization" required className="field-input" />
        </div>
        <div>
          <label htmlFor="name" className="field-label">
            氏名
            <Tag required />
          </label>
          <input id="name" name="name" type="text" autoComplete="name" required className="field-input" />
        </div>
        <div>
          <label htmlFor="email" className="field-label">
            メールアドレス
            <Tag required />
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field-input" />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">
            電話番号
            <Tag required={false} />
          </label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field-input" />
        </div>
        <div className="field-full">
          <label htmlFor="type" className="field-label">
            お問い合わせ種別
            <Tag required />
          </label>
          <select id="type" name="type" required defaultValue="" className="field-input">
            <option value="" disabled>
              {c.placeholderSelect}
            </option>
            {c.types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field-full">
          <label htmlFor="message" className="field-label">
            お問い合わせ内容
            <Tag required />
          </label>
          <textarea id="message" name="message" rows={7} required className="field-input" />
        </div>
      </div>

      <div className="hp" aria-hidden="true">
        <label htmlFor="website">{c.honeypot}</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="agree">
        <input type="checkbox" name="agree" required />
        <span>
          <Link href="/privacy/">プライバシーポリシー</Link>
          {c.agree}
        </span>
        <Tag required />
      </label>

      <div className="submit-row">
        <button type="submit" className="submit">
          <CircleMark />
          {c.submit}
        </button>
      </div>
    </form>
  );
}
