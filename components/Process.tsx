import { processSteps } from "@/lib/content";
import { ja } from "@/lib/ja";

type Props = { label: string; title: string; lead: string };

export default function Process({ label, title, lead }: Props) {
  return (
    <section className="section process" aria-labelledby="process-heading">
      <div className="container">
        <div className="sec-head">
          <p className="en-label" lang="en">{label}</p>
          <h2 id="process-heading" className="h2">{ja(title)}</h2>
          <p className="sec-lead">{ja(lead)}</p>
        </div>
        <ol className="steps">
          {processSteps.map((s) => (
            <li key={s.no} className="step rv">
              <span className="step-node" aria-hidden="true" />
              <span className="step-no" aria-hidden="true">{s.no}</span>
              <h3 className="step-title">{ja(s.title)}</h3>
              <p className="step-body">{ja(s.body)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
