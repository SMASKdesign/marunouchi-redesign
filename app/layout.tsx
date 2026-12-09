import type { Metadata, Viewport } from "next";
import { Manrope, Noto_Sans_JP } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Splash from "@/components/Splash";
import { meta } from "@/lib/content";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-en",
  display: "swap",
});

const noto = Noto_Sans_JP({
  weight: ["400", "700"],
  variable: "--font-jp",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: meta.home.title,
  description: meta.home.description,
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#eef3fa",
};

// 初回表示の演出を出すかどうかを、描画の前に決める（ちらつき防止）
const splashScript = `try{if(!sessionStorage.getItem('ma-splash')){document.documentElement.dataset.splash='on'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${manrope.variable} ${noto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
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
