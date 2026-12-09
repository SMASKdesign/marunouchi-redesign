"use client";

import { useEffect, useRef } from "react";
import Mark from "./Mark";

// 初回表示の演出の幕。出す・終えるは app/layout.tsx の head の小さなスクリプトが決める（本体の JS を待たない）。
// ここでは、幕が出ているあいだだけ、裏のヘッダー・本文・フッターへキーボードや読み上げが進まないようにする。
// 本体の JS が遅れて動いたときに幕がもう消えていれば、何もしない（見えている画面を操作できなくしない）
export default function Splash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.splash !== "on") return;
    const behind = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== ref.current,
    );
    const release = () => behind.forEach((el) => (el.inert = false));
    behind.forEach((el) => (el.inert = true));
    const watch = new MutationObserver(() => {
      if (html.dataset.splash === "on") return;
      release();
      watch.disconnect();
    });
    watch.observe(html, { attributes: true, attributeFilter: ["data-splash"] });
    return () => {
      watch.disconnect();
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
