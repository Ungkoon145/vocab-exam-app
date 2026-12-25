/** The atlas's one recurring hero glyph — a simple compass rose, drawn as
 * plain line-art (no icon library, nothing borrowed). Used sparingly: once
 * per screen at most, never as filler decoration. */
export function Compass({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="20" cy="20" r="18" stroke="var(--accent)" strokeWidth="1.5" />
      <path d="M20 4 L20 9 M20 31 L20 36 M4 20 L9 20 M31 20 L36 20" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 10 L24 20 L20 30 L16 20 Z" fill="var(--accent)" />
      <circle cx="20" cy="20" r="2.5" fill="var(--surface-100)" stroke="var(--accent)" strokeWidth="1.2" />
    </svg>
  );
}
