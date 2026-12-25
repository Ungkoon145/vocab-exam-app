import { COUNTRIES, MAP_H, MAP_LABELS, MAP_SEAS, MAP_W, STEPPE_ZONE } from './mapData';
import { distinctStops, viewFor, type MapRegion } from './etymologyMap';

type XY = { x: number; y: number };

/** A gently bowed leg, so a there-and-back route doesn't overlap itself. */
function bend(a: XY, b: XY): XY {
  return { x: (a.x + b.x) / 2 + (b.y - a.y) * 0.16, y: (a.y + b.y) / 2 - (b.x - a.x) * 0.16 };
}

function leg(a: XY, b: XY): string {
  const m = bend(a, b);
  return `M${a.x},${a.y}Q${m.x},${m.y} ${b.x},${b.y}`;
}

/** Points along a leg, so labels can keep clear of the line. */
function alongLeg(a: XY, b: XY): XY[] {
  const m = bend(a, b);
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const q = (p0: number, p1: number, p2: number) => (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t ** 2 * p2;
    return { x: q(a.x, m.x, b.x), y: q(a.y, m.y, b.y) };
  });
}

function coords(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
}

/**
 * Real map of Europe & the Mediterranean, zoomed to the word's journey so
 * far. Shapes are bundled (mapData.ts), so it works fully offline.
 */
export function EtymologyMiniMap({ current, trail }: { current: MapRegion; trail: MapRegion[] }) {
  const { point, color } = current;
  const stops = distinctStops(trail);
  const earlier = stops.slice(0, -1).filter((s) => s.point.x !== point.x || s.point.y !== point.y);
  const view = viewFor(stops.map((s) => s.point), MAP_W, MAP_H);
  const u = view.w / 320; // ≈ one CSS pixel at phone width, whatever the zoom

  // Context labels give way to the route, pins, the pin's own name, and the frame.
  const route = stops.slice(1).flatMap((s, i) => alongLeg(stops[i].point, s.point));
  const pinName = { x: point.x, y: point.y - 17 * u };
  const fits = (l: XY & { text: string }) => {
    const half = l.text.length * 3 * u;
    return (
      l.x - half > view.x && l.x + half < view.x + view.w && l.y - 12 * u > view.y && l.y + 6 * u < view.y + view.h &&
      [pinName, ...stops.map((s) => s.point)].every((p) => Math.abs(p.x - l.x) > half + 22 * u || Math.abs(p.y - l.y) > 15 * u) &&
      route.every((p) => Math.abs(p.x - l.x) > half + 3 * u || Math.abs(p.y - (l.y - 4 * u)) > 9 * u)
    );
  };

  return (
    <div className="etym-map reveal-enter">
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={`แผนที่โดยประมาณ: ${point.label}`}>
        <g className="etym-map-land">
          {COUNTRIES.map((c, i) => <path key={i} d={c.d} />)}
        </g>
        {point.country
          ? COUNTRIES.filter((c) => c.id === point.country).map((c) => (
              <path key={c.id} className="etym-map-here" d={c.d} style={{ fill: color, stroke: color }} />
            ))
          : <path className="etym-map-here etym-map-zone" d={STEPPE_ZONE} style={{ fill: color, stroke: color }} />}

        <g className="etym-map-text" fontSize={10.5 * u} strokeWidth={3 * u}>
          {MAP_SEAS.filter(fits).map((l) => <text key={l.text} className="is-sea" x={l.x} y={l.y}>{l.text}</text>)}
          {MAP_LABELS.filter(fits).map((l) => <text key={l.text} x={l.x} y={l.y}>{l.text}</text>)}
        </g>

        {stops.slice(1).map((s, i) => (
          <path
            key={i}
            className={`etym-map-leg${i === stops.length - 2 ? ' is-latest' : ''}`}
            d={leg(stops[i].point, s.point)}
            pathLength={1}
            strokeWidth={2.5 * u}
            style={{ stroke: s.color }}
          />
        ))}

        {earlier.map((s, i) => (
          <circle key={i} cx={s.point.x} cy={s.point.y} r={4.5 * u} strokeWidth={1.5 * u} className="etym-map-stop" style={{ fill: s.color }} />
        ))}

        <circle className="etym-map-pulse" cx={point.x} cy={point.y} r={16 * u} style={{ fill: color }} />
        <circle className="etym-map-stop" cx={point.x} cy={point.y} r={7 * u} strokeWidth={2 * u} style={{ fill: color }} />
        <text className="etym-map-name" x={pinName.x} y={pinName.y} fontSize={13 * u} strokeWidth={3.5 * u}>{point.name}</text>
      </svg>
      <p lang="th" className="body-sm">
        ตำแหน่งโดยประมาณ: {point.label}
        {point.country && <span className="etym-map-coords">{coords(point.lat, point.lon)}</span>}
      </p>
    </div>
  );
}
