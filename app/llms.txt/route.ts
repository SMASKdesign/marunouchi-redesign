// AI 向けのサイト概要（https://llmstxt.org の書き方）。中身は lib/content.ts の文言から作る
import { address, company, meta, services } from "@/lib/content";
import { SITE_NAME, SITE_NAME_EN, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const rep = company.rows.find((r) => r.th === "代表取締役")?.td ?? "";
  const founded = company.rows.find((r) => r.th === "設立")?.td ?? "";
  const page = (path: string, key: keyof typeof meta) =>
    `- [${meta[key].title.split("｜")[0]}](${SITE_URL}${path}): ${meta[key].description}`;

  const body = [
    `# ${SITE_NAME}（${SITE_NAME_EN}）`,
    "",
    `> ${meta.home.description}`,
    "",
    "## 会社情報",
    "",
    `- 社名: ${SITE_NAME}（${SITE_NAME_EN}）`,
    `- 所在地: ${address.zip} ${address.line}`,
    `- 代表取締役: ${rep}`,
    `- 設立: ${founded}`,
    `- お問い合わせ: ${SITE_URL}/contact/ （フォームのみ）`,
    "",
    "## 事業",
    "",
    ...services.flatMap((s) => [
      `### [${s.name}](${SITE_URL}/services/${s.slug}/)`,
      "",
      s.summary,
      "",
      ...s.scope.map((x) => `- ${x}`),
      "",
    ]),
    "## ページ",
    "",
    page("/", "home"),
    page("/services/", "services"),
    page("/about/", "about"),
    page("/company/", "company"),
    page("/contact/", "contact"),
    "",
    "## Optional",
    "",
    page("/privacy/", "privacy"),
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
