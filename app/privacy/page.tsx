import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import { privacy } from "@/lib/content";
import { pageMeta } from "@/lib/site";
import { ja } from "@/lib/ja";

export const metadata: Metadata = pageMeta("privacy", "/privacy/");

export default function PrivacyPage() {
  return (
    <>
      <PageHead
        crumbs={[{ href: "/", label: "トップページ" }, { label: "プライバシーポリシー" }]}
        label={privacy.label}
        title={privacy.title}
      />
      <section className="form-wrap">
        <div className="container">
          <article className="doc">
            <p>
              <span className="doc-company">{privacy.company}</span>
              {privacy.intro}
            </p>
            {privacy.sections.map((s) => (
              <section key={s.h}>
                <h2>{ja(s.h)}</h2>
                {s.p.map((p) => (
                  <p key={p.slice(0, 10)}>
                    {p}
                    {s.linkLine ? (
                      <>
                        {privacy.linkBefore}
                        <Link href="/contact/" className="inline-link">
                          {privacy.linkText}
                        </Link>
                        {privacy.linkAfter}
                      </>
                    ) : null}
                  </p>
                ))}
                {s.list ? (
                  <ul>
                    {s.list.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : null}
                {s.after ? <p>{s.after}</p> : null}
              </section>
            ))}
            <div className="doc-sign">
              <p>{privacy.date}</p>
              <p>{privacy.sign}</p>
              <p>
                {privacy.role} {privacy.name}
              </p>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
