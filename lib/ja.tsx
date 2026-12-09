import { Fragment, type ReactNode } from "react";
import { loadDefaultJapaneseParser } from "budoux";

// 日本語の文を文節で区切り、区切りに <wbr> を入れる（文字そのものは変えない）。
// 「word-break: auto-phrase」は Chrome・Edge にしか効かず、iPhone の Safari では 1 文字ずつ折れて
// 「実行計｜画」のように語の途中で切れる。組み立ての時に BudouX（Google の文節区切り）で区切りを入れ、
// .ja（keep-all）でその場所だけ折り返すようにして、どのブラウザでも同じ改行にする。
// サーバー側（組み立て時）だけで使う。Header・ContactForm など "use client" の部品からは読まない。

const parser = loadDefaultJapaneseParser();

// 文節の区切りが語の途中に入ってしまう言葉（ここに入れた言葉の中では折らない）
const KEEP = [
  "見た目",
  "として",
  "問い合わせ",
  "お引き受け",
  "一つひとつ",
  "2026年9月",
  "終わりにせず",
  "絵に描いた餅",
  "実行可能性から",
  "感覚的に",
  "そのもの",
  "動くもの",
  "気になる",
  "という",
  "この段階",
  "設立にあたり",
  "実際に動かす",
  "何をつくらないか",
];

export function phrases(text: string): string[] {
  const segs = parser.parse(text);
  const cuts = new Set<number>();
  let pos = 0;
  for (const s of segs.slice(0, -1)) cuts.add((pos += s.length));
  for (const w of KEEP) {
    for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) {
      for (let k = i + 1; k < i + w.length; k++) cuts.delete(k);
    }
  }
  const out: string[] = [];
  let from = 0;
  for (const c of [...cuts].sort((a, b) => a - b)) {
    out.push(text.slice(from, c));
    from = c;
  }
  out.push(text.slice(from));
  return out;
}

/** 住所：「東京都中央区｜日本橋室町｜1丁目12番地12号｜水島ビル3F」の切れ目でだけ折る（番地の途中で切らない） */
export function jaAddress(line: string): ReactNode {
  return (
    <span className="ja">
      {line.split(/(?<=中央区|室町|号 )/).map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {p}
        </Fragment>
      ))}
    </span>
  );
}

/** 文節の区切りで折り返す日本語（見出し・説明文・カードの文に使う） */
export function ja(text: string): ReactNode {
  const parts = phrases(text);
  return (
    <span className="ja">
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {p}
        </Fragment>
      ))}
    </span>
  );
}
