// 大きな英字の標語。スマホでは「IDEAS,」と「BUILT TO RUN.」の2行に分けて画面に収める（文言はそのまま）
export default function Motto({ text }: { text: string }) {
  const cut = text.indexOf(", ");
  const parts = cut === -1 ? [text] : [text.slice(0, cut + 1), text.slice(cut + 2)];
  return (
    <p className="motto" lang="en">
      <span>
        {parts.map((part, i) => (
          <span key={part} className="motto-line">
            {i > 0 ? " " : null}
            {part}
          </span>
        ))}
      </span>
    </p>
  );
}
