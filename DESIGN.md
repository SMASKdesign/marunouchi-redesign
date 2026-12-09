# DESIGN.md — 丸ノ内資産株式会社 コーポレートサイト（改修版）

> 構想を「実行まで運ぶ」会社を、一本の青い道が街を通って本社へ届く絵で見せる。文章は今のサイトのまま、見た目だけを作り直した。

この文書は、2026-12-09 にユーザーが承認したデザインをそのまま書き起こしたもの。新しいページや直しを足すときの決まりとして使う。値の正はいつも `app/globals.css` の `:root` と各部品の CSS。

## 1. Visual Theme & Atmosphere

**Style**: 明るい氷色の地 × 濃い夜の区画 の二層構成。参考は web.auto/ja（実測値を会社の青へ置き換え）
**Keywords**: 道・現在地・街・丸・静か・実直・夜明け前
**Tone**: 落ち着いて誠実、少しだけ物語がある — NOT 派手・ポップ・テンプレの SaaS 風
**Feel**: 朝の白い街から夜の街へ、一本の青い道をたどっていく地図
**Interaction Tier**: L2 寄りの L1（スクロールに合わせて静かに出る＋トップの街だけスクロール連動）
**Dependencies**: CSS と canvas（自前の `components/CityArt.tsx`）だけ。GSAP・Lenis・Three.js は使わない

## 2. Color Palette & Roles

```css
:root {
  /* 地 */
  --ice: #eef3fa;          /* 明るい区画の地（ページ全体の地） */
  --ice-2: #e2ebf6;        /* 一段濃い地・任意タグ */
  --dark: #15191e;         /* 濃い区画の地（無彩色に近い夜） */
  --dark-2: #1c2128;       /* 濃い区画の中の面 */

  /* 文字 */
  --ink: #1f2933;          /* 見出し・本文 */
  --muted: #4f5a66;        /* 補足文（白地でコントラスト 7:1 前後） */
  --on-dark: #ffffff;
  --on-dark-muted: rgb(255 255 255 / 0.72);

  /* 罫 */
  --line: #cfd9e6;
  --line-dark: rgb(255 255 255 / 0.13);

  /* 差し色：会社の青 1 色の明暗だけ */
  --blue: #1f5eaa;         /* リンク・ボタン・ラベル */
  --blue-deep: #174a87;
  --blue-hi: #6fa9ec;      /* 濃い地の上の青 */
  --grad: linear-gradient(110deg, #5b9be0 0%, #1f5eaa 52%, #174a87 100%);

  /* 注意（フォームのみ） */
  --error: #b3261e;        /* 入力の誤り・送信失敗。CSS では値を直接書いている */
}
```

**Color Rules:**
- 色相は青 1 系統だけ。暗い地は無彩色寄りにして、色は「道」と差し色だけに使う
- 1 つの区画で青の明暗を 2 段より多く使わない
- 赤（#b3261e）はフォームの誤り表示にしか使わない。色だけに頼らず「!」の印と文で伝える
- 点の方眼など、細かい点の繰り返し模様は使わない（ユーザーの苦手）

## 3. Typography Rules

**Font Stack:** `next/font/google` で読み込む（サイト側から Google Fonts へ直接つながない）

```ts
Manrope({ weight: ["500", "700", "800"], variable: "--font-en" })       // 英字
Noto_Sans_JP({ weight: ["400", "700"], variable: "--font-jp" })        // 和文
```

| 役割 | 書体 | 大きさ | 太さ | 行間 | 字間 |
|------|------|--------|------|------|------|
| トップの英字見出し | Manrope | clamp(60px, 12.4vw, 212px) | 800 | 0.9 | -0.05em |
| 各ページの英字見出し（CONTACT など） | Manrope | clamp(48px, 8.6vw, 148px) | 800 | 0.95 | -0.045em |
| 区画の見出し h2 | Noto Sans JP | clamp(28px, 3.2vw, 44px) | 700 | 1.45 | 0.04em |
| 大きい h2（OUR STANCE など） | Noto Sans JP | clamp(30px, 4vw, 58px) | 700 | 1.4 | 0.04em |
| 本文 | Noto Sans JP | 16px | 400 | 1.9 | 0.04em |
| 英字ラベル（OUR VALUE など） | Manrope | 13px | 700 | 1.4 | 0.06em |
| 補足・フッター | Noto Sans JP | 13〜14px | 400 | 1.8 | 0.04em |

**Typography Rules:**
- 本文は 16px、行間 1.7 以上。`word-break: auto-phrase` と `line-break: strict` で日本語の変な改行を防ぐ
- 見出しは `text-wrap: balance`、本文は `text-wrap: pretty`
- **使わない**: 明朝体、丸ゴシック、Inter だけ指定して和文をおまかせにする組み方

**Text Decoration:** 会社の青のグラデーション（`--grad`）を文字に使うのは、トップの「Built to Run.」、各ページの英字見出し（CONTACT など）、番号（01〜）、標語の強調だけ。和文の見出しは単色。影・光る縁・光彩はどこにもつけない（トップは背後の街の明るさで読ませる）

## 4. Component Stylings

### 丸い矢印ボタン（主なボタン）
```css
.cl { display: inline-flex; align-items: center; gap: 18px; font-weight: 700; font-size: 15px; }
.cl-dot { width: 76px; height: 76px; color: var(--blue); }          /* 外の細い輪 */
.cl-core { width: 56px; height: 56px; border-radius: 50%; background: var(--grad); color: #fff; }
.cl-plain .cl-core { background: #fff; color: var(--ink); }        /* 二番手 */
a:hover .cl-ring { rotate: 90deg; }                                /* hover：輪が回る */
a:hover .cl-arrow { translate: 3px 0; }                            /* hover：矢印が進む */
:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }   /* focus */
.submit:disabled { cursor: progress; opacity: 0.6; }               /* 送信中だけ無効 */
```

### 文字リンク
```css
.text-link { display: inline-flex; gap: 10px; font-weight: 700; padding-bottom: 6px; border-bottom: 1px solid currentColor; }
.text-link:hover .text-link-arrow { translate: 4px 0; }
```

### ナビゲーション
- PC：ロゴ＋5項目（トップページ／事業内容／私たちについて／会社概要／お問い合わせ）を常に表示。今いるページは `aria-current="page"` と下線
- 下へ読み進めると右上に丸いメニューボタンが出る（`<dialog>` で全画面メニュー、外側クリック・Esc で閉じる）
- スマホ：メニューボタンだけ

### 必須・任意のタグ
```css
.tag { padding: 1px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; color: #fff; background: var(--blue); }
.tag-opt { color: var(--muted); background: var(--ice-2); }
```

### フォーム
- ラベルは欄の上。欄は 16px、角丸 14px、地は `--ice`、focus で白地＋青の縁＋薄い青の光
- 誤りは送信時に調べ、欄の下に「! 〜してください。」を出し、最初の誤りへ移動。直し始めたら消える
- 送信中はボタンが「送信しています…」になり押せない。送れたら「THANK YOU」の画面、失敗したら上に赤い帯

### その他の固有部品
- **CityArt**（canvas）：hero（白い街→夜の街、スクロール連動）、footer（夜の街と本社の塔）、map、plan、mark
- **Ring**：細い二重の輪。OUR VALUE の見出しを囲む
- **現在地**（OUR STANCE）：全幅の一本の道に光る点と輪
- **路線図**（進め方）：番号を駅の輪の中に置く

## 5. Layout Principles

**Container:** 最大 1240px ＋左右 `--pad`（clamp(20px, 5vw, 80px)）。読み物（プライバシー）は 880px、フォームは 960px
**Spacing Scale:**
- 区画の上下：clamp(96px, 12vw, 180px)
- 見出しと本文：18〜22px
- 部品どうし：28〜48px
**Grid:** 2 列（5fr / 7fr）か段違いの 1 列。同じ大きさのカードを 3〜4 枚並べる組み方はしない
**区画の切れ目:** 濃い区画は上端を大きな弧（`--curve`）で切る。色の帯や罫で切らない。トップの街と次の区画は重ねてつなぐ

## 6. Depth & Elevation

| 段 | 扱い | 使う所 |
|----|------|--------|
| 平ら | 影なし | 本文・一覧・濃い区画 |
| 浅い | `0 10px 24px -14px rgb(31 41 51 / .35)` | 白い丸ボタン |
| 中 | `0 10px 24px -12px rgb(23 74 135 / .7)` | 青い丸ボタン |
| 板 | `0 40px 80px -50px rgb(23 74 135 / .45)` | フォームの白い板 |

## 7. Animation & Interaction

**Motion Philosophy**: 動きは「読み進める」ことにだけついてくる。入りの途中で終わらせ、読んでいる最中には動かさない
**Tier**: L1＋（スクロール連動はトップの街と OUR STANCE の道だけ）

### Entrance（スクロールで静かに出る）
```css
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .rv, .sec-head { animation: rv-in linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
  }
}
@keyframes rv-in { from { opacity: 0; translate: 0 40px; } }
```
対応していないブラウザでは最初から表示（動かないだけで内容は欠けない）

### Scroll Behavior
- トップ：250svh の固定ステージ。道が伸び、寄り、昼→夕方の青→夜へ移って次の区画へ沈む（`--p` を JS で更新）
- OUR STANCE：現在地から先へ実線が少し伸びる（CSS の view() だけ）
- フッター：夜の街の道が本社まで届くと社名の札が出る

### Hover & Focus
- 丸ボタン：輪が 90° 回り、矢印が 3px 進む。文字リンク：矢印が 4px 進む
- ぷにっと弾む・カーソルに吸い付く動きは入れない
- すべての操作部品に `:focus-visible` の輪（濃い地では `--blue-hi`）

### Reduced Motion
`prefers-reduced-motion: reduce` では、スクロール連動・入りの動き・輪の脈打ちをすべて止め、最終の見た目で表示する（各ルールを `no-preference` の中にだけ書いている）

## 8. Do's and Don'ts

### Do
- 文章は今のサイトと一字一句同じにする（違いは矢印「→」を図にした所だけ）
- 区画ごとに中身から形を決める（道・丸・現在地・路線図・街）
- 濃い区画は無彩色の夜＋青い光だけで組む
- 見出しは大きく、補足は小さく静かに。強弱で単調さを避ける
- 新しい区画も、角を落とした写真・弧・道でつなぎ、四角い箱を並べない

### Don't
- ❌ 巨大な社名の英字をフッターに置く（テンプレに見える）
- ❌ 区画の境目をグラデーションでぼかす・色の帯や罫で切る
- ❌ 点の方眼など細かい点の繰り返し模様
- ❌ 同じ角丸カードを等間隔に並べる
- ❌ 紫のグラデーション、光る影、すりガラス
- ❌ 和文の見出しの 1 語だけ色を変える。グラデーション文字を上の決まった場所以外に広げる
- ❌ hover で弾む・揺れる動き、カーソル追従
- ❌ 見出しごとの飾りアイコン、絵文字
- ❌ 実績数字・お客様の声などを作って足す

## 9. Responsive Behavior

| 名前 | 幅 | 主な変化 |
|------|----|----------|
| PC | 961px〜 | ナビ常時表示、2 列の組み、街は横長 |
| タブレット | 721〜960px | 多くの 2 列を 1 列へ |
| スマホ | 〜720px | メニューボタンのみ、フォームは 1 列、街は寄りの構図 |

**Touch Targets:** 44px 以上（丸ボタンは 56〜76px、メニューボタン 56px）
**Collapsing Strategy:** 列を縦に積み、段違いは左揃えに戻す。横にはみ出さない（`overflow-x: clip`、全ページ `scrollWidth = innerWidth` を確認済み）
