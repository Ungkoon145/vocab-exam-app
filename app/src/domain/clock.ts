// Injectable clock + random so date/queue logic is deterministic in tests.
// Master-prompt requirement: "เวลาปัจจุบันและการสุ่มต้อง inject ได้".
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

export function fixedClock(iso: string): Clock {
  const d = new Date(iso);
  return { now: () => d };
}

export interface Rng {
  next(): number; // [0, 1)
}

export const systemRng: Rng = {
  next: () => Math.random(),
};

export function seededRng(seed: number): Rng {
  // Mulberry32 — small, deterministic, good enough for quiz-option shuffling.
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Local calendar day (YYYY-MM-DD) in the device's own timezone — distinct
 * from the UTC timestamp stored alongside it, per master-prompt §10 (เวลา). */
export function localDayString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Same as `localDayString`, but a configurable "day cutoff hour" (e.g. 4am)
 * means a late-night session at 1am still counts as the previous calendar
 * day — avoids splitting one late-night session into two streak days
 * (master-prompt §10: เวลาตัดวัน).
 */
export function localDayStringWithCutoff(d: Date, cutoffHour: number): string {
  const shifted = new Date(d);
  shifted.setHours(shifted.getHours() - cutoffHour);
  return localDayString(shifted);
}
