import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import ContactCta from "@/components/ContactCta";
import Arrow from "@/components/Arrow";
import { about } from "@/lib/content";
import { pageMeta } from "@/lib/site";
import Motto from "@/components/Motto";
import { ja } from "@/lib/ja";

export const metadata: Metadata = pageMeta("about", "/about/");

export default function AboutPage() {
  return (
    <>
      <PageHead
        crumbs={[{ href: "/", label: "トップページ" }, { label: "私たちについて" }]}
        label={about.label}
        title={about.title}
        lead={about.lead}
      />
      <div className="dark">
        <section className="section" aria-labelledby="mission-heading">
          <div className="container">
            <p className="en-label" lang="en">{about.mission.label}</p>
            <h2 id="mission-heading" className="mission-title rv">{ja(about.mission.title)}</h2>
            <div className="mission-body rv">
              {about.mission.body.map((p) => (
                <p key={p.slice(0, 10)}>{ja(p)}</p>
              ))}
            </div>
          </div>
          <Motto text={about.mission.motto} />
        </section>

        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="principles-heading">
          <div className="container">
            <div className="sec-head">
              <p className="en-label" lang="en">{about.principles.label}</p>
              <h2 id="principles-heading" className="h2">{ja(about.principles.title)}</h2>
            </div>
            <ul className="rows">
              {about.principles.items.map((v) => (
                <li key={v.no} className="row rv">
                  <p className="row-no">{v.no}</p>
                  <div className="row-body">
                    <h3 className="row-title">{ja(v.title)}</h3>
                    <p className="row-text">{ja(v.body)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="stance-heading">
          <div className="container">
            {/* 地図の「現在地」：ここまでの道は短く、先の道はまだ点線。読み進めると一つずつ線が引かれていく */}
            <div className="stance-track" aria-hidden="true">
              <span className="stance-here" />
              <span className="stance-leg" />
            </div>
            <div className="stance rv">
              <div>
                <p className="en-label" lang="en">{about.stance.label}</p>
                <h2 id="stance-heading" className="h2">{ja(about.stance.title)}</h2>
              </div>
              <div className="prose">
                {about.stance.body.map((p) => (
                  <p key={p.slice(0, 10)}>{ja(p)}</p>
                ))}
                <Link href="/company/" className="text-link">
                  {about.stance.link}
                  <Arrow className="text-link-arrow" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
      <ContactCta />
    </>
  );
}
