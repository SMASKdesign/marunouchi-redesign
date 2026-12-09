"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { nav } from "@/lib/content";
import Ring from "./Ring";
import Arrow from "./Arrow";

const menuItems = [
  { href: "/", label: "トップページ" },
  { href: "/services/", label: "事業内容" },
  { href: "/about/", label: "私たちについて" },
  { href: "/company/", label: "会社概要" },
  { href: "/contact/", label: "お問い合わせ" },
];

export default function Header() {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // スクロール連動の CSS が使えないブラウザだけ、少し下へ進んだら印を付けてメニューボタンを出す
  useEffect(() => {
    if (CSS.supports("animation-timeline: scroll()")) return;
    const html = document.documentElement;
    const update = () => html.toggleAttribute("data-scrolled", window.scrollY > 120);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // 右上の丸いメニューボタンは、読み進めている（下へスクロールしている）間は上へ逃がし、本文の右端を隠さない。
  // 少しでも上へ戻すと、すぐ出す。キーボードで選んだときは CSS（:focus-visible）で必ず出す
  useEffect(() => {
    const html = document.documentElement;
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 6) return;
      html.toggleAttribute("data-menu-away", dy > 0 && y > 160);
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      html.removeAttribute("data-menu-away");
    };
  }, []);
  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href);

  return (
    <>
      <a className="skip-link" href="#main">
        本文へスキップ
      </a>
      <header className="site-header">
        <div className="container header-row">
          <Link href="/" className="header-logo" aria-label="丸ノ内資産株式会社 トップページ">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/lockup.svg" alt="丸ノ内資産株式会社" width={300} height={49} />
          </Link>
          <nav aria-label="メインナビゲーション" className="header-nav">
            <ul>
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={isCurrent(n.href) ? "page" : undefined}>
                    {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/contact/" className="header-contact" aria-current={isCurrent("/contact/") ? "page" : undefined}>
                  お問い合わせ
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <button
        type="button"
        className="menu-btn"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Ring className="menu-ring" />
        <span className="menu-core" aria-hidden="true">
          <i />
          <i />
        </span>
        <span className="sr-only">メニューを開く</span>
      </button>

      <dialog ref={dialogRef} className="menu" aria-label="メニュー" {...({ closedby: "any" } as Record<string, string>)}>
        <div className="menu-inner">
          <form method="dialog">
            <button type="submit" className="menu-btn menu-btn-close">
              <Ring className="menu-ring" />
              <span className="menu-core is-close" aria-hidden="true">
                <i />
                <i />
              </span>
              <span className="sr-only">メニューを閉じる</span>
            </button>
          </form>
          <nav className="container menu-nav" aria-label="メニューのリンク">
            <ul>
              {menuItems.map((m, i) => (
                <li key={m.href} style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    href={m.href}
                    onClick={() => dialogRef.current?.close()}
                    aria-current={isCurrent(m.href) ? "page" : undefined}
                  >
                    <span>{m.label}</span>
                    <Arrow className="menu-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="menu-sub">
              <Link href="/privacy/" onClick={() => dialogRef.current?.close()}>
                プライバシーポリシー
              </Link>
            </p>
          </nav>
        </div>
      </dialog>
    </>
  );
}
