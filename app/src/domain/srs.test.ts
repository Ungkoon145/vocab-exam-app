import { describe, it, expect } from 'vitest';
import { initialSrsState, gradeCard, isDue } from './srs';

const T0 = new Date('2026-01-01T00:00:00.000Z');

describe('srs', () => {
  it('starts due immediately', () => {
    const s = initialSrsState(T0.toISOString());
    expect(isDue(s, T0)).toBe(true);
  });

  it('"again" resets streak and keeps the card due now (same session)', () => {
    const s = initialSrsState(T0.toISOString());
    const next = gradeCard(s, 'again', T0);
    expect(next.streak).toBe(0);
    expect(isDue(next, T0)).toBe(true);
  });

  it('"good" grows the interval across repeated reviews', () => {
    let s = initialSrsState(T0.toISOString());
    let t = T0;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      s = gradeCard(s, 'good', t);
      intervals.push(s.intervalDays);
      t = new Date(s.dueAt);
    }
    // 1, 3, then growing by the ease factor each time.
    expect(intervals[0]).toBe(1);
    expect(intervals[1]).toBe(3);
    expect(intervals[2]).toBeGreaterThan(intervals[1]);
    expect(intervals[3]).toBeGreaterThan(intervals[2]);
  });

  it('ease never drops below the floor even after many "again"s', () => {
    let s = initialSrsState(T0.toISOString());
    for (let i = 0; i < 50; i++) s = gradeCard(s, 'again', T0);
    expect(s.ease).toBeGreaterThanOrEqual(1.3);
  });

  it('is deterministic given the same inputs (reproducible for testing)', () => {
    const a = gradeCard(initialSrsState(T0.toISOString()), 'good', T0);
    const b = gradeCard(initialSrsState(T0.toISOString()), 'good', T0);
    expect(a).toEqual(b);
  });
});
