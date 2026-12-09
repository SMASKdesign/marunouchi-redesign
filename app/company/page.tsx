import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import ContactCta from "@/components/ContactCta";
import { address, company, services } from "@/lib/content";
import { pageMeta } from "@/lib/site";
import { jaAddress } from "@/lib/ja";

export const metadata: Metadata = pageMeta("company", "/company/");

export default function CompanyPage() {
  return (
    <>
      <PageHead
        crumbs={[{ href: "/", label: "トップページ" }, { label: "会社概要" }]}
        label={company.label}
        title={company.title}
      />
      <div className="dark">
        <section className="section">
          <div className="container">
            <table className="def-table rv">
              <tbody>
                {company.rows.map((r) => (
                  <tr key={r.th}>
                    <th scope="row">{r.th}</th>
                    {r.td === "address" ? (
                      <td className="keep-all">
                        {address.zip}
                        <br />
                        {jaAddress(address.line)}
                      </td>
                    ) : r.td === "services" ? (
                      <td>
                        <ul>
                          {services.map((s) => (
                            <li key={s.slug}>
                              <Link href={`/services/${s.slug}/`}>{s.name}事業</Link>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ) : (
                      <td className={r.en ? "td-en" : "keep-all"}>{r.td}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="company-note">
              {company.note1}
              <Link href="/contact/" className="inline-link">
                {company.noteLink}
              </Link>
              {company.note2}
            </p>
          </div>
        </section>
      </div>
      <ContactCta />
    </>
  );
}
