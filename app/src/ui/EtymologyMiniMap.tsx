import { REGION_POINTS } from './etymologyMap';

type Point = { x: number; y: number; label: string };

/**
 * A small, self-drawn, fully offline schematic map of Europe & the eastern
 * Mediterranean — every etymology stage in this dataset originates there,
 * so a focused regional map reads far better on a phone than a full world
 * map with everything crammed into one corner. Landmasses are deliberately
 * stylized blobs (not traced from a real GIS dataset): good enough to say
 * "roughly here", nothing more, no network/API/tiles involved so it works
 * with the app fully offline from first load.
 */
function Landmasses() {
  const fill = 'var(--surface-200)';
  const stroke = 'var(--ink-dim)';
  return (
    <g fill={fill} stroke={stroke} strokeWidth="1.5">
      {/* Britain & Ireland */}
      <path d="M 455 115 Q 470 105 485 112 Q 495 125 488 145 Q 480 162 462 158 Q 448 150 448 132 Z" />
      <path d="M 430 135 Q 440 130 444 142 Q 442 155 430 152 Q 424 142 430 135 Z" />
      {/* Scandinavia */}
      <path d="M 510 60 Q 535 55 548 80 Q 552 110 535 130 Q 515 120 505 95 Z" />
      {/* Western Europe (Iberia + France) */}
      <path d="M 400 160 Q 440 140 475 150 Q 500 165 495 195 Q 470 225 430 220 Q 395 205 400 160 Z" />
      {/* Italy (simplified boot) */}
      <path d="M 500 175 Q 512 172 516 190 Q 522 215 512 235 Q 505 238 500 225 Q 495 200 500 175 Z" />
      {/* Balkans / Greece */}
      <path d="M 520 195 Q 545 188 558 205 Q 560 222 545 228 Q 525 222 520 195 Z" />
      {/* Central / Eastern Europe */}
      <path d="M 495 130 Q 540 125 560 150 Q 565 170 545 180 Q 505 175 495 130 Z" />
      {/* Pontic–Caspian steppe (south Russia / Ukraine) */}
      <path d="M 545 130 Q 595 120 625 145 Q 630 175 600 185 Q 560 175 545 130 Z" />
      {/* North Africa coast, for Mediterranean framing only */}
      <path d="M 420 235 Q 480 230 530 240 Q 540 255 500 260 Q 440 258 420 235 Z" opacity="0.6" />
    </g>
  );
}

export function EtymologyMiniMap({
  current,
  trail,
}: {
  current: { point: Point; color: string };
  trail: { point: Point; color: string }[];
}) {
  const visited = trail.filter((t) => t.point !== current.point);

  return (
    <div
      className="reveal-enter"
      style={{
        marginTop: 'var(--space-2)',
        border: '1px solid var(--divider)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: 'var(--surface-100)',
      }}
    >
      <svg viewBox="0 0 650 280" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`แผนที่โดยประมาณ: ${current.point.label}`}>
        {/* faint coordinate grid, consistent with the app's map-paper motif */}
        <defs>
          <pattern id="mini-grid" width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="var(--grid-dot)" />
          </pattern>
        </defs>
        <rect width="650" height="280" fill="url(#mini-grid)" />
        <Landmasses />

        {/* route line connecting earlier stops to this one, in order */}
        {trail.length > 1 && (
          <polyline
            points={trail.map((t) => `${t.point.x},${t.point.y}`).join(' ')}
            fill="none"
            stroke="var(--ink-dim)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.6"
          />
        )}

        {/* earlier stops: small, dim */}
        {visited.map((v, i) => (
          <circle key={i} cx={v.point.x} cy={v.point.y} r="5" fill={v.color} opacity="0.45" stroke="var(--surface-100)" strokeWidth="1.5" />
        ))}

        {/* current stop: large, highlighted, with a drop-in pulse */}
        <circle cx={current.point.x} cy={current.point.y} r="10" fill={current.color} opacity="0.25">
          <animate attributeName="r" values="10;16;10" dur="1.8s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0;0.3" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <circle cx={current.point.x} cy={current.point.y} r="7" fill={current.color} stroke="var(--surface-100)" strokeWidth="2" />
      </svg>
      <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', padding: 'var(--space-3) var(--space-4)', margin: 0 }}>
        ตำแหน่งโดยประมาณ: {current.point.label}
      </p>
    </div>
  );
}

export { REGION_POINTS };
