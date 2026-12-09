import Link from "next/link";
import { contactCta } from "@/lib/content";
import Arrow from "./Arrow";

// 問い合わせ：左に言葉、右にボタンそのものを大きな「丸」（光る濃い青の球）として置く
export default function ContactCta() {
  return (
    <section className="cta" aria-labelledby="cta-heading">
      <div className="container cta-inner">
        <div className="cta-body rv">
          <p className="en-label" lang="en">{contactCta.label}</p>
          <h2 id="cta-heading" className="cta-title">
            <span>{contactCta.title1}</span>
            <span>{contactCta.title2}</span>
          </h2>
          <p className="cta-lead">
            <span>{contactCta.lead1}</span>
            <span>{contactCta.lead2}</span>
          </p>
        </div>
        <Link href="/contact/" className="cta-orb">
          <span className="cta-orb-text">{contactCta.button}</span>
          <Arrow className="cta-orb-arrow" />
        </Link>
      </div>
    </section>
  );
}
