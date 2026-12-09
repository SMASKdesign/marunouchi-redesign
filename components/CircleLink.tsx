import Link from "next/link";
import Arrow from "./Arrow";
import Ring from "./Ring";

type Props = {
  href: string;
  children?: React.ReactNode;
  tone?: "solid" | "plain";
  className?: string;
};

// 丸い矢印ボタン＋文字。参考サイトの「Read More」の形
export default function CircleLink({ href, children, tone = "solid", className = "" }: Props) {
  return (
    <Link href={href} className={`cl cl-${tone} ${className}`}>
      <span className="cl-dot" aria-hidden="true">
        <Ring className="cl-ring" />
        <span className="cl-core">
          <Arrow className="cl-arrow" />
        </span>
      </span>
      {children ? <span className="cl-text">{children}</span> : null}
    </Link>
  );
}

// リンクの中で使う飾りだけの丸（ブロック全体がリンクのとき）
export function CircleMark({ tone = "solid" }: { tone?: "solid" | "plain" }) {
  return (
    <span className={`cl cl-${tone}`} aria-hidden="true">
      <span className="cl-dot">
        <Ring className="cl-ring" />
        <span className="cl-core">
          <Arrow className="cl-arrow" />
        </span>
      </span>
    </span>
  );
}
