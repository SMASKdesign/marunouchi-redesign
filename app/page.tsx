import Link from "next/link";
import CityArt from "@/components/CityArt";
import CircleLink, { CircleMark } from "@/components/CircleLink";
import ContactCta from "@/components/ContactCta";
import Process from "@/components/Process";
import Arrow from "@/components/Arrow";
import type { Metadata } from "next";
import { home, services } from "@/lib/content";
import { pageMeta } from "@/lib/site";
import Motto from "@/components/Motto";
import { ja } from "@/lib/ja";

export const metadata: Metadata = pageMeta("home", "/");

const ART = { "web-system": "map", consulting: "plan", creative: "mark" } as const;

export default function HomePage() {
  return (
    <>
      {/* 最初の画面：白い立体の街に巨大な英字。画面を留めたままスクロールで道が伸び、街が夜になって次へつながる */}
      <section className="hero hero-scroll" aria-label="メインメッセージ">
        <div className="hero-stage">
          <div className="hero-art">
            <CityArt variant="hero" className="hero-canvas" />
          </div>
          <div className="container hero-inner">
            <p className="en-label" lang="en">{home.label}</p>
            <h1 className="hero-title" lang="en">
              <span>{home.titleA}</span>
              <span>{home.titleB}</span>
            </h1>
            <div className="hero-foot">
              <p className="hero-lead">
                <span className="hero-lead-1">{ja(home.lead1)}</span>
                <br />
                {ja(home.lead2)}
              </p>
              <div className="hero-actions">
                <CircleLink href="/services/">{home.ctaServices}</CircleLink>
                <CircleLink href="/contact/" tone="plain">
                  {home.ctaContact}
                </CircleLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 濃い区画：考え方・事業・価値（上は夜になった街からそのまま続き、下は地の色へゆっくり溶かす） */}
      <div className="dark dark-join">
        <section className="section philosophy" aria-labelledby="philosophy-heading">
          <div className="container">
            <div className="split">
              <div className="rv">
                <p className="en-label" lang="en">{home.philosophy.label}</p>
                <h2 id="philosophy-heading" className="h2 h2-lg">
                  <span className="nb">{ja(home.philosophy.title1)}</span>
                  <br />
                  <span className="nb">{ja(home.philosophy.title2)}</span>
                </h2>
              </div>
              <div className="prose rv">
                {home.philosophy.body.map((p) => (
                  <p key={p.slice(0, 8)}>{ja(p)}</p>
                ))}
              </div>
            </div>
          </div>
          <Motto text={home.philosophy.motto} />
        </section>

        <section className="section services" aria-labelledby="services-heading">
          <div className="container">
            <div className="sec-head sec-head-row">
              <div>
                <p className="en-label" lang="en">{home.services.label}</p>
                <h2 id="services-heading" className="h2">{ja(home.services.title)}</h2>
                <p className="sec-lead">{ja(home.services.lead)}</p>
              </div>
              <Link href="/services/" className="text-link">
                {home.services.more}
                <Arrow className="text-link-arrow" />
              </Link>
            </div>

            <div className="feats">
              {services.map((s) => (
                <article key={s.slug} className="feat">
                  <Link href={`/services/${s.slug}/`} className="feat-link">
                    <p className="feat-no" aria-hidden="true">{s.no}</p>
                    <p className="feat-en" lang="en">{s.en}</p>
                    <div className="feat-card">
                      <CityArt variant={ART[s.slug]} className="feat-canvas" />
                    </div>
                    <div className="feat-body">
                      <h3 className="feat-name">{ja(s.name)}</h3>
                      <p className="feat-tag">{ja(s.tagline)}</p>
                      <p className="feat-text">{ja(s.summary)}</p>
                      <CircleMark />
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section value" aria-labelledby="value-heading">
          <div className="container">
            {/* 丸ノ内の「丸」：見出しを一つの円に収め、四つの約束を円の四隅につなぐ */}
            <div className="value-orbit">
              <div className="value-head">
                <svg className="value-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <defs>
                    <linearGradient id="value-ring-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#8cc0ff" />
                      <stop offset="1" stopColor="#1f5eaa" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="49.4" pathLength={1} transform="rotate(-135 50 50)" />
                </svg>
                <p className="en-label" lang="en">{home.value.label}</p>
                <h2 id="value-heading" className="h2">
                  {/* 狭い画面で「価値」だけが次の行に落ちないよう、句の切れ目で折り返す（文言はそのまま） */}
                  <span className="nb">{home.value.title.slice(0, 4)}</span>
                  <span className="nb">{home.value.title.slice(4)}</span>
                </h2>
                <p className="sec-lead">{ja(home.value.lead)}</p>
              </div>
              <ul className="value-grid">
                {home.value.items.map((v) => (
                  <li key={v.no} className="value-item rv">
                    <p className="value-no">{v.no}</p>
                    <h3 className="value-title">{ja(v.title)}</h3>
                    <p className="value-text">{ja(v.body)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      <Process label={home.process.label} title={home.process.title} lead={home.process.lead} />
      <ContactCta />
    </>
  );
}
