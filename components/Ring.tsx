// 参考サイトの丸ボタンにある、途切れた二重の円弧
export default function Ring({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="70 25 40 160" strokeLinecap="round" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="30 60 90 200" strokeDashoffset="120" strokeLinecap="round" />
    </svg>
  );
}
