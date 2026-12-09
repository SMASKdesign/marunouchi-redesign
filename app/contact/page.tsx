import type { Metadata } from "next";
import PageHead from "@/components/PageHead";
import { contactPage } from "@/lib/content";
import ContactForm from "./ContactForm";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("contact", "/contact/");

export default function ContactPage() {
  return (
    <>
      <PageHead
        crumbs={[{ href: "/", label: "トップページ" }, { label: "お問い合わせ" }]}
        label={contactPage.label}
        title={contactPage.title}
        lead={contactPage.lead}
      />
      <section className="form-wrap">
        <div className="container">
          <ContactForm />
        </div>
      </section>
    </>
  );
}
