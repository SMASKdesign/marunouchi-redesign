import Link from "next/link";
import PageHead from "./PageHead";
import CityArt from "./CityArt";
import ContactCta from "./ContactCta";
import Arrow from "./Arrow";
import Ring from "./Ring";
import { meta, serviceDetail, services, type ServiceSlug } from "@/lib/content";
import { jsonLd, serviceJsonLd } from "@/lib/site";

// 文節の区切り（word-break: auto-phrase）が語の途中で折ってしまう言葉は、ひとまとまりで送る
const KEEP_TOGETHER = /(感覚的に|実行可能性)/;
const keepWords = (text: string) =>
  text.split(KEEP_TOGETHER).map((part, i) => (i % 2 ? <span key={i} className="nb">{part}</span> : part));

const ART = { "web-system": "map", consulting: "plan", creative: "mark" } as const;

export default function ServiceDetail({ slug }: { slug: ServiceSlug }) {
  const s = services.find((x) => x.slug === slug)!;
  const others = services.filter((x) => x.slug !== slug);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceJsonLd(s, meta[slug].description))} />
      <PageHead
        crumbs={[
          { href: "/", label: "トップページ" },
          { href: "/services/", label: "事業内容" },
          { label: s.name },
        ]}
        label={s.en}
        title={s.name}
        lead={s.pageLead}
      />
      <div className="dark">

        <section className="section" aria-label="事業の考え方">
          <div className="container intro-grid">
            <div className="intro-card rv">
              <CityArt variant={ART[slug]} />
            </div>
            <div className="intro-text">
              <p className="intro-no" aria-hidden="true">{s.no}</p>
              <h2 className="h2 h2-lg rv">{s.tagline}</h2>
              <div className="prose rv">
                {s.intro.map((p) => (
                  <p key={p.slice(0, 10)}>{p}</p>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="issues-heading">
          <div className="container">
            <div className="sec-head">
              <p className="en-label" lang="en">{serviceDetail.issuesLabel}</p>
              <h2 id="issues-heading" className="h2">{serviceDetail.issuesTitle}</h2>
            </div>
            <ul className="issues">
              {s.issues.map((x) => (
                <li key={x} className="rv">
                  <p>{x}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="what-heading">
          <div className="container">
            <div className="sec-head">
              <p className="en-label" lang="en">{serviceDetail.whatLabel}</p>
              <h2 id="what-heading" className="h2">{serviceDetail.whatTitle}</h2>
            </div>
            <ol className="what">
              {s.whatWeDo.map((w) => (
                <li key={w.no} className="rv">
                  <p className="what-no">{w.no}</p>
                  <h3 className="what-title">{w.title}</h3>
                  <p className="what-text">{keepWords(w.body)}</p>
                </li>
              ))}
            </ol>
            <div className="scope-block rv">
              <h3 className="scope-title">{serviceDetail.scopeTitle}</h3>
              <ul className="pills">
                {s.scope.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {s.tech ? (
          <section className="section" style={{ paddingTop: 0 }} aria-labelledby="tech-heading">
            <div className="container split">
              <div className="sec-head">
                <p className="en-label" lang="en">{serviceDetail.techLabel}</p>
                <h2 id="tech-heading" className="h2">{serviceDetail.techTitle}</h2>
                <div className="prose" style={{ marginTop: 8 }}>
                  {s.tech.body.map((p) => (
                    <p key={p.slice(0, 10)}>{p}</p>
                  ))}
                </div>
              </div>
              <dl className="tech-list rv">
                {s.tech.list.map((t) => (
                  <div key={t.term}>
                    <dt>{t.term}</dt>
                    <dd>{t.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        ) : null}

        <section className="section" style={{ paddingTop: 0 }} aria-label="その他の事業">
          <div className="container">
            <p className="en-label" lang="en">{serviceDetail.otherLabel}</p>
            <div className="others">
              {others.map((o) => (
                <Link key={o.slug} href={`/services/${o.slug}/`} className="other rv">
                  <div>
                    <p className="other-en" lang="en">{o.en}</p>
                    <p className="other-name">{o.name}</p>
                  </div>
                  <p className="other-more">
                    <span className="cl-dot" aria-hidden="true" style={{ color: "var(--blue)" }}>
                      <Ring className="cl-ring" />
                      <span className="cl-core">
                        <Arrow className="cl-arrow" />
                      </span>
                    </span>
                    {serviceDetail.more}
                  </p>
                </Link>
              ))}
            </div>
            <p className="back-link">
              <Link href="/services/" className="text-link">
                {serviceDetail.back}
                <Arrow className="text-link-arrow" />
              </Link>
            </p>
          </div>
        </section>
      </div>
      <ContactCta />
    </>
  );
}
