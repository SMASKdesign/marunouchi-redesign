import type { Metadata, Viewport } from "next";
import { Manrope, Noto_Sans_JP } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Splash from "@/components/Splash";
import { meta } from "@/lib/content";
import { OG_IMAGE, SITE_NAME, SITE_URL, jsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/site";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-en",
  display: "swap",
});

// 太さを指定しない＝可変フォント1組で 400 と 700 をまかなう（読み込む @font-face が半分になる）
const noto = Noto_Sans_JP({
  variable: "--font-jp",
  display: "swap",
  preload: false,
});

// 検索に出すかどうかは middleware.ts が URL で決める（本番の URL 以外は出さない）
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // ページごとの題名・説明・正式な URL は各ページの pageMeta で付ける（ここで付けると 404 などに引き継がれる）
  title: meta.home.title,
  applicationName: SITE_NAME,
  openGraph: { type: "website", locale: "ja_JP", siteName: SITE_NAME, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#eef3fa",
};

// 初回表示の演出：トップページに最初に来たときだけ（セッションに1回）。描画の前に決め、終わりもここで決める。
// 本体の JS が遅い・読めないときでも演出が残らない。キーやタップで、すぐ終えられる
const splashScript = `try{var d=document.documentElement;if(location.pathname==='/'&&!sessionStorage.getItem('ma-splash')){sessionStorage.setItem('ma-splash','1');d.dataset.splash='on';var r=matchMedia('(prefers-reduced-motion: reduce)').matches;var end=function(){if(d.dataset.splash!=='on')return;d.dataset.splash='out';setTimeout(function(){delete d.dataset.splash},r?400:700)};setTimeout(end,r?400:1900);addEventListener('keydown',end,{once:true});addEventListener('pointerdown',end,{once:true})}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${manrope.variable} ${noto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd([organizationJsonLd, websiteJsonLd])} />
      </head>
      <body>
        <Splash />
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
