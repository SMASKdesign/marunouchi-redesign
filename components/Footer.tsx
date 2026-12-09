import Link from "next/link";
import { address } from "@/lib/content";
import { jaAddress } from "@/lib/ja";
import CityArt from "@/components/CityArt";

// フッター：濃い地を区画と同じ弧で切り、最後に最初の画面の夜の街を遠くから見せる。
// 一本の道が会社の建物の前で止まり、そこに社名の札が立つ（物語の終点）
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-id">
          <Link href="/" className="footer-logo" aria-label="丸ノ内資産株式会社 トップページ">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/lockup-light.svg" alt="丸ノ内資産株式会社" width={300} height={49} />
          </Link>
          <p className="footer-address">
            {address.zip}
            <br />
            {jaAddress(address.line)}
          </p>
        </div>
        <nav aria-label="フッターナビゲーション" className="footer-nav">
          <div>
            <p className="footer-head">事業内容</p>
            <ul>
              <li><Link href="/services/">事業内容トップ</Link></li>
              <li><Link href="/services/web-system/">WEBシステム開発</Link></li>
              <li><Link href="/services/consulting/">経営コンサルティング</Link></li>
              <li><Link href="/services/creative/">クリエイティブデザイン</Link></li>
            </ul>
          </div>
          <div>
            <p className="footer-head">企業情報</p>
            <ul>
              <li><Link href="/about/">私たちについて</Link></li>
              <li><Link href="/company/">会社概要</Link></li>
            </ul>
          </div>
          <div>
            <p className="footer-head">お問い合わせ</p>
            <ul>
              <li><Link href="/contact/">お問い合わせ</Link></li>
              <li><Link href="/privacy/">プライバシーポリシー</Link></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="footer-city">
        <CityArt variant="footer" className="footer-city-art" />
        <p className="footer-pin">MARUNOUCHISHISAN INC.</p>
        <p className="footer-copy">© MARUNOUCHISHISAN INC.</p>
      </div>
    </footer>
  );
}
