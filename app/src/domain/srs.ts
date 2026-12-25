// Pure, SM-2-lite spaced repetition. No I/O, no Date.now() — everything
// needed comes in as arguments so this is trivially unit-testable and
// reproducible (master-prompt §8, §11: "property test ... ตัวสร้างโจทย์").

export type Grade = 'again' | 'hard' | 'good' | 'easy';

export interface CardSrsState {
  /** 1.3–2.5+, standard SM-2 ease factor */
  ease: number;
  /** days until next review, before grading */
  intervalDays: number;
  /** consecutive correct (non-"again") reviews */
  streak: number;
  dueAt: string; // ISO timestamp (UTC)
}

export const initialSrsState = (nowIso: string): CardSrsState => ({
  ease: 2.5,
  intervalDays: 0,
  streak: 0,
  dueAt: nowIso,
});

const MIN_EASE = 1.3;

/** Returns the next SRS state. `now` is injected (see domain/clock.ts). */
export function gradeCard(state: CardSrsState, grade: Grade, now: Date): CardSrsState {
  let { ease, intervalDays, streak } = state;

  if (grade === 'again') {
    streak = 0;
    intervalDays = 0; // due again later the same session (see sessionQueue)
    ease = Math.max(MIN_EASE, ease - 0.2);
  } else {
    streak += 1;
    if (grade === 'hard') ease = Math.max(MIN_EASE, ease - 0.15);
    if (grade === 'easy') ease = ease + 0.15;

    if (streak === 1) {
      intervalDays = 1;
    } else if (streak === 2) {
      intervalDays = 3;
    } else {
      intervalDays = Math.round(intervalDays * ease) || 1;
    }
    if (grade === 'hard') intervalDays = Math.max(1, Math.round(intervalDays * 0.7));
    if (grade === 'easy') intervalDays = Math.round(intervalDays * 1.3) || 1;
  }

  const due = new Date(now);
  due.setDate(due.getDate() + intervalDays);
  // "again" cards come back within the same session, not tomorrow.
  const dueAt = grade === 'again' ? now.toISOString() : due.toISOString();

  return { ease, intervalDays, streak, dueAt };
}

export function isDue(state: CardSrsState, now: Date): boolean {
  return new Date(state.dueAt).getTime() <= now.getTime();
}
