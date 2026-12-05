// Original three-leaf gold mark (own artwork, not the reference brand's logo).
export default function LeafMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Aeterna Grove">
      <defs>
        <linearGradient id="lm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F2D78F" />
          <stop offset="1" stopColor="#C9972F" />
        </linearGradient>
      </defs>
      <path d="M32 6c9 9 12 20 0 38-12-18-9-29 0-38Z" fill="url(#lm-gold)" />
      <path d="M30 46C16 46 8 38 6 26c13-1 22 6 24 20Z" fill="url(#lm-gold)" opacity=".9" />
      <path d="M34 46c14 0 22-8 24-20-13-1-22 6-24 20Z" fill="url(#lm-gold)" opacity=".9" />
      <path d="M32 44v14" stroke="#C9972F" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
