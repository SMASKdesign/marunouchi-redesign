import type { Metadata } from "next";
import CircleLink from "@/components/CircleLink";
import { ja } from "@/lib/ja";

// 文言は今のサイトの 404 ページと同じ
export const metadata: Metadata = {
  title: "ページが見つかりません｜丸ノ内資産株式会社",
};

const links = [
  { href: "/", label: "トップページ" },
  { href: "/services/", label: "事業内容" },
  { href: "/about/", label: "私たちについて" },
  { href: "/company/", label: "会社概要" },
  { href: "/contact/", label: "お問い合わせ" },
];

// 道が途切れた所に立ったときの行き先案内
export default function NotFound() {
  return (
    <section className="page-head nf">
      <div className="container">
        <p className="page-head-en" lang="en">404 NOT FOUND</p>
        <h1 className="page-head-title">お探しのページが見つかりません。</h1>
        <p className="page-head-lead">
          {ja("URLが変更されたか、ページが削除された可能性があります。お手数ですが、以下のリンクからお進みください。")}
        </p>
        <nav aria-label="主なページ" className="nf-nav">
          <ul>
            {links.map((l, i) => (
              <li key={l.href}>
                <CircleLink href={l.href} tone={i === 0 ? "solid" : "plain"}>
                  {l.label}
                </CircleLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <svg viewBox="0 0 600 600" className="page-head-arcs" aria-hidden="true">
        <circle cx="300" cy="300" r="290" />
        <circle cx="300" cy="300" r="250" />
      </svg>
    </section>
  );
}
