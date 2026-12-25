import { describe, it, expect } from 'vitest';
import { REGION_POINTS, distinctStops, regionFor, viewFor, type MapRegion } from './etymologyMap';
import type { WordEntry } from '../content/types';
import { COUNTRIES, MAP_H, MAP_W } from './mapData';

describe('etymology map', () => {
  it('highlights only countries that exist on the map', () => {
    const ids = new Set(COUNTRIES.map((c) => c.id));
    for (const p of Object.values(REGION_POINTS)) if (p.country) expect(ids).toContain(p.country);
  });

  it('places every stop of every bundled word, inside the zoomed view', () => {
    const words = Object.entries(import.meta.glob<WordEntry>('../../../data/words/*.json', { eager: true, import: 'default' }));
    expect(words.length).toBeGreaterThan(0);
    for (const [file, word] of words) {
      const regions: (MapRegion | null)[] = word.etymology.journey.map((s) => regionFor(s.language));
      regions.forEach((r, i) => {
        expect(r, `${file} step ${i}`).not.toBeNull();
        const points = regions.slice(0, i + 1).map((x) => x!.point);
        const v = viewFor(points, MAP_W, MAP_H);
        expect(v.x).toBeGreaterThanOrEqual(0);
        expect(v.y).toBeGreaterThanOrEqual(0);
        expect(v.x + v.w).toBeLessThanOrEqual(MAP_W + 0.01);
        expect(v.y + v.h).toBeLessThanOrEqual(MAP_H + 0.01);
        for (const p of points) {
          expect(p.x > v.x && p.x < v.x + v.w && p.y > v.y && p.y < v.y + v.h).toBe(true);
        }
      });
    }
  });

  it('merges consecutive stops in the same place', () => {
    const trail = ['Latin', 'Late Latin', 'Old French'].map((l) => regionFor(l)!);
    expect(distinctStops(trail)).toHaveLength(2);
  });
});
