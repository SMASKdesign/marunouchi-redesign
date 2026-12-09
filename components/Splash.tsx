"use client";

import { useEffect, useRef } from "react";
import Mark from "./Mark";

// 初回表示の演出（セッションに1回）。プライバシーポリシー 6. の記載どおり sessionStorage だけを使う
export default function Splash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.splash !== "on") return;
    // 演出のあいだは裏のヘッダー・本文・フッターへキーボードや読み上げが進まないようにする
    const behind = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== ref.current,
    );
    const release = () => behind.forEach((el) => (el.inert = false));
    behind.forEach((el) => (el.inert = true));
    try {
      sessionStorage.setItem("ma-splash", "1");
    } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = window.setTimeout(() => {
      html.dataset.splash = "out";
      release();
    }, reduce ? 400 : 1900);
    const t2 = window.setTimeout(() => delete html.dataset.splash, reduce ? 800 : 2600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      release();
    };
  }, []);

  return (
    <div ref={ref} className="splash" aria-hidden="true">
      <div className="splash-circle">
        <svg viewBox="0 0 200 200" className="splash-ring">
          <circle cx="100" cy="100" r="96" className="splash-dash" />
          <circle cx="100" cy="100" r="96" className="splash-arc" />
        </svg>
        <Mark className="splash-mark" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="splash-type" src="/logo/logotype.svg" alt="" width={300} height={59} />
    </div>
  );
}
