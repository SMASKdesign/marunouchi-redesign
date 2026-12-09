import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import CityArt from "@/components/CityArt";
import CircleLink from "@/components/CircleLink";
import ContactCta from "@/components/ContactCta";
import Process from "@/components/Process";
import { services, servicesPage } from "@/lib/content";
import { pageMeta } from "@/lib/site";
import { ja } from "@/lib/ja";

export const metadata: Metadata = pageMeta("services", "/services/");

const ART = { "web-system": "map", consulting: "plan", creative: "mark" } as const;

export default function ServicesPage() {
  return (
    <>
      <PageHead
        crumbs={[{ href: "/", label: "トップページ" }, { label: "事業内容" }]}
        label={servicesPage.label}
        title={servicesPage.title}
        lead={servicesPage.lead}
      />
      <div className="dark">
        <section className="section">
          <div className="container">
            <div className="feats" style={{ marginTop: 0 }}>
              {services.map((s) => (
                <article key={s.slug} className="feat feat-static">
                  <div className="feat-link">
                    <p className="feat-no" aria-hidden="true">{s.no}</p>
                    <p className="feat-en" lang="en">{s.en}</p>
                    <Link href={`/services/${s.slug}/`} className="feat-card" tabIndex={-1} aria-hidden="true">
                      <CityArt variant={ART[s.slug]} className="feat-canvas" />
                    </Link>
                    <div className="feat-body">
                      <h2 className="feat-name">{ja(s.name)}</h2>
                      <p className="feat-tag">{ja(s.tagline)}</p>
                      <p className="feat-text">{ja(s.summary)}</p>
                      <div className="svc-scope">
                        <h3 className="svc-scope-title">{ja(servicesPage.scopeTitle)}</h3>
                        <ul className="pills">
                          {s.scope.map((x) => (
                            <li key={x}>{ja(x)}</li>
                          ))}
                        </ul>
                      </div>
                      <CircleLink href={`/services/${s.slug}/`} className="svc-more">
                        {s.name}
                        {servicesPage.detailSuffix}
                      </CircleLink>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
      <Process
        label={servicesPage.process.label}
        title={servicesPage.process.title}
        lead={servicesPage.process.lead}
      />
      <ContactCta />
    </>
  );
}
