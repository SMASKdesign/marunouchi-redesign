// サイト全体の公開情報（正式な URL、共有カード、検索エンジン向けの会社情報）。
// 文言は lib/content.ts の meta（今のサイトと同じ）をそのまま使う。
import type { Metadata } from "next";
import { address, meta } from "@/lib/content";

// 本番の URL。別の場所で確認するときも、正式な URL はこちらを指す。
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://marunouchi-asset.co.jp").replace(/\/$/, "");

export const SITE_NAME = "丸ノ内資産株式会社";

// 中身（文言・ページ）を最後に変えた日。sitemap.xml の lastmod に使う。文言を直したらここも更新する
export const LAST_UPDATED = "2026-12-09";
export const SITE_NAME_EN = "MARUNOUCHISHISAN INC.";

export const OG_IMAGE = {
  url: "/ogp.jpg",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}（${SITE_NAME_EN}）`,
};

type PageKey = keyof typeof meta;

// 各ページの title / description / 正式な URL / 共有カードをまとめて作る。
// Next.js は openGraph を親と混ぜずに丸ごと置き換えるので、画像もここで毎回入れる。
export function pageMeta(key: PageKey, path: string): Metadata {
  const { title, description } = meta[key];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ja_JP",
      siteName: SITE_NAME,
      url: path,
      title,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

// 検索エンジン向けの会社情報（今のサイトの JSON-LD と同じ中身）
const [postalCode] = address.zip.replace("〒", "").split(" ");

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: SITE_NAME_EN,
  url: SITE_URL,
  logo: `${SITE_URL}/logo/mark.svg`,
  image: `${SITE_URL}${OG_IMAGE.url}`,
  description: meta.home.description,
  foundingDate: "2026-09-01",
  // 電話番号は載せていないので、お問い合わせページを窓口として示す
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    url: `${SITE_URL}/contact/`,
    availableLanguage: "ja",
  },
  address: {
    "@type": "PostalAddress",
    postalCode,
    addressRegion: "東京都",
    addressLocality: "中央区",
    streetAddress: "日本橋室町1丁目12番地12号 水島ビル3F",
    addressCountry: "JP",
  },
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: SITE_NAME_EN,
  url: SITE_URL,
  inLanguage: "ja",
  publisher: { "@id": `${SITE_URL}/#organization` },
};

// 事業ページの構造化データ（Service）。名前・説明・対応範囲は画面の文言と同じものだけを使う
export function serviceJsonLd(s: { slug: string; name: string; scope: string[] }, description: string) {
  const url = `${SITE_URL}/services/${s.slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: s.name,
    serviceType: s.name,
    description,
    url,
    provider: { "@id": `${SITE_URL}/#organization` },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${s.name}の対応範囲`,
      itemListElement: s.scope.map((name) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name },
      })),
    },
  };
}

// JSON-LD を <script> に安全に入れる（"<" を逃がして、文中の </script> で途切れないようにする）
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
