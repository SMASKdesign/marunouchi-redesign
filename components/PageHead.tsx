import Link from "next/link";
import { SITE_URL, jsonLd } from "@/lib/site";
import { ja } from "@/lib/ja";

type Crumb = { href?: string; label: string };

type Props = {
  crumbs: Crumb[];
  label: string;
  title: string;
  lead?: string;
};

// 下層ページの頭：小さなパンくず、大きな英字、和文の見出し
export default function PageHead({ crumbs, label, title, lead }: Props) {
  // パンくずを検索エンジンにも伝える（今いるページは URL なしで最後に置く）
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${SITE_URL}${c.href}` } : {}),
    })),
  };

  return (
    <section className="page-head">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumb)} />
      <div className="container">
        <nav aria-label="パンくずリスト" className="crumbs">
          <ol>
            {crumbs.map((c, i) => (
              <li key={c.label}>
                {i > 0 ? <span aria-hidden="true">/</span> : null}
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <p className="page-head-en" lang="en">{label}</p>
        <h1 className="page-head-title">{ja(title)}</h1>
        {lead ? <p className="page-head-lead">{ja(lead)}</p> : null}
      </div>
      <svg viewBox="0 0 600 600" className="page-head-arcs" aria-hidden="true">
        <circle cx="300" cy="300" r="290" />
        <circle cx="300" cy="300" r="250" />
      </svg>
    </section>
  );
}
