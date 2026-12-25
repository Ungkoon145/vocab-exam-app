/**
 * Approximate historical-region coordinates for the etymology "route map".
 * These are rough, schematic placements (a capital/heartland point per
 * language stage) for a stylized illustration — not a sourced GIS dataset,
 * and never shown as precise. Good enough to say "this is roughly where",
 * which is all the map claims to do.
 *
 * Coordinates are plain [x, y] in the 0–650 x 0–280 viewBox used by
 * EtymologyMiniMap.tsx's hand-drawn schematic of Europe & the eastern
 * Mediterranean, not real lat/long — placed by eye against that specific
 * illustration's landmass shapes, not projected from a basemap.
 */
export const REGION_POINTS: Record<string, { x: number; y: number; label: string }> = {
  pie: { x: 585, y: 155, label: 'ทุ่งหญ้าปอนติก-แคสเปียน (ยูเครน/รัสเซียใต้ปัจจุบัน)' },
  protoItalic: { x: 506, y: 198, label: 'คาบสมุทรอิตาลี (ก่อนยุคโรมัน)' },
  latin: { x: 508, y: 205, label: 'กรุงโรม, อิตาลี' },
  greek: { x: 540, y: 208, label: 'ทะเลอีเจียน, กรีซ' },
  oldFrench: { x: 450, y: 170, label: 'ฝรั่งเศสตอนเหนือ' },
  english: { x: 465, y: 135, label: 'บริเตน (อังกฤษ)' },
};

/** Map a journey step's free-text language name to a region point + the
 * same family color used in the route list, so the mini-map always agrees
 * with the list it expands from. */
export function regionFor(language: string): { point: { x: number; y: number; label: string }; color: string } | null {
  const l = language.toLowerCase();
  if (l.includes('proto-indo-european')) return { point: REGION_POINTS.pie, color: 'var(--route-pie)' };
  if (l.includes('proto-italic')) return { point: REGION_POINTS.protoItalic, color: 'var(--route-proto-italic)' };
  if (l.includes('greek')) return { point: REGION_POINTS.greek, color: 'var(--route-greek)' };
  if (l.includes('french')) return { point: REGION_POINTS.oldFrench, color: 'var(--route-old-french)' };
  if (l.includes('latin')) return { point: REGION_POINTS.latin, color: 'var(--route-latin)' };
  if (l.includes('english')) return { point: REGION_POINTS.english, color: 'var(--route-arrival)' };
  return null;
}
