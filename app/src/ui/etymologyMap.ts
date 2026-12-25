import { MAP_STOPS } from './mapData';

/**
 * Where each language stage sits on the etymology map. Coastlines and
 * borders are real (see mapData.ts), but a language has no single address:
 * each pin marks a representative place and is labelled as approximate.
 */
export interface MapPoint {
  x: number;
  y: number;
  lat: number;
  lon: number;
  /** Short name drawn beside the pin. */
  name: string;
  /** Full caption under the map. */
  label: string;
  /** ISO numeric id of the modern country to highlight, or null for a
   * prehistoric homeland that no modern country stands for. */
  country: string | null;
}

export interface MapRegion {
  point: MapPoint;
  color: string;
}

export const REGION_POINTS = {
  pie: { ...MAP_STOPS.steppe, name: 'ทุ่งหญ้าปอนติก-แคสเปียน', label: 'ทุ่งหญ้าปอนติก-แคสเปียน (ยูเครน/รัสเซียใต้ปัจจุบัน) ตามสมมติฐานหลัก', country: null },
  protoItalic: { ...MAP_STOPS.protoItalic, name: 'อิตาลี', label: 'คาบสมุทรอิตาลี (ก่อนยุคโรมัน)', country: '380' },
  latin: { ...MAP_STOPS.rome, name: 'กรุงโรม', label: 'กรุงโรม, อิตาลี', country: '380' },
  newLatin: { ...MAP_STOPS.rome, name: 'กรุงโรม', label: 'ละตินวิชาการยุคใหม่ ใช้กันทั่วยุโรป (ปักที่กรุงโรม ถิ่นเดิมของละติน)', country: '380' },
  greek: { ...MAP_STOPS.greece, name: 'กรีซ', label: 'กรีซและทะเลอีเจียน', country: '300' },
  oldFrench: { ...MAP_STOPS.paris, name: 'ปารีส', label: 'ฝรั่งเศสตอนเหนือ', country: '250' },
  german: { ...MAP_STOPS.berlin, name: 'เยอรมนี', label: 'เยอรมนี (ปักที่กรุงเบอร์ลินเป็นตัวแทน)', country: '276' },
  english: { ...MAP_STOPS.london, name: 'ลอนดอน', label: 'อังกฤษ (สหราชอาณาจักร)', country: '826' },
} satisfies Record<string, MapPoint>;

/** Map a journey step's free-text language name to a region point + the
 * same family color used in the route list, so the mini-map always agrees
 * with the list it expands from. */
export function regionFor(language: string): MapRegion | null {
  const l = language.toLowerCase();
  if (l.includes('proto-indo-european')) return { point: REGION_POINTS.pie, color: 'var(--route-pie)' };
  if (l.includes('proto-italic')) return { point: REGION_POINTS.protoItalic, color: 'var(--route-proto-italic)' };
  if (l.includes('greek')) return { point: REGION_POINTS.greek, color: 'var(--route-greek)' };
  if (l.includes('french')) return { point: REGION_POINTS.oldFrench, color: 'var(--route-old-french)' };
  if (l.includes('german')) return { point: REGION_POINTS.german, color: 'var(--route-german)' };
  if (l.includes('new latin')) return { point: REGION_POINTS.newLatin, color: 'var(--route-latin)' };
  if (l.includes('latin')) return { point: REGION_POINTS.latin, color: 'var(--route-latin)' };
  if (l.includes('english')) return { point: REGION_POINTS.english, color: 'var(--route-arrival)' };
  return null;
}

/** Consecutive stops in the same place (Latin -> Late Latin) are one stop. */
export function distinctStops(trail: MapRegion[]): MapRegion[] {
  return trail.filter((t, i) => i === 0 || t.point.x !== trail[i - 1].point.x || t.point.y !== trail[i - 1].point.y);
}

/** Zoom to the journey so far, never closer than `minW`, never off the map. */
export function viewFor(points: { x: number; y: number }[], mapW: number, mapH: number, minW = 480) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 110;
  const aspect = mapW / mapH;
  const spanX = Math.max(...xs) - Math.min(...xs) + pad * 2;
  const spanY = Math.max(...ys) - Math.min(...ys) + pad * 2;
  const w = Math.min(mapW, Math.max(minW, spanX, spanY * aspect));
  const h = w / aspect;
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  return {
    x: clamp((Math.max(...xs) + Math.min(...xs)) / 2 - w / 2, mapW - w),
    y: clamp((Math.max(...ys) + Math.min(...ys)) / 2 - h / 2, mapH - h),
    w,
    h,
  };
}

/** Color a journey stop by language family — the route's "region" color,
 * cartography-style. Falls back to a neutral ink for anything unrecognized
 * rather than guessing a family. */
export function routeColor(language: string): string {
  const l = language.toLowerCase();
  if (l.includes('proto-indo-european')) return 'var(--route-pie)';
  if (l.includes('proto-italic')) return 'var(--route-proto-italic)';
  if (l.includes('greek')) return 'var(--route-greek)';
  if (l.includes('french')) return 'var(--route-old-french)';
  if (l.includes('german')) return 'var(--route-german)';
  if (l.includes('latin')) return 'var(--route-latin)';
  if (l.includes('english')) return 'var(--route-arrival)';
  return 'var(--ink-dim)';
}
