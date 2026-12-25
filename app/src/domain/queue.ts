// Pure rule for what to study today. No I/O — see storage/reviews.ts for that.
import { isDue, type CardSrsState } from './srs';

export interface PlanInput {
  words: { id: string; examTags: string[] }[];
  cards: (CardSrsState & { wordId: string })[];
  logs: { wordId: string; localDay: string; gradedAt: string }[];
  /** Exams the learner chose; empty = all. Limits new words only. */
  examFields: string[];
  dailyGoal: number;
  today: string; // localDay
  now: Date;
}

/** Reviews that are due, plus new words up to the daily goal. A word is "new"
 * until it has a review log (older installs have a card for every word). */
export function planToday({ words, cards, logs, examFields, dailyGoal, today, now }: PlanInput) {
  const firstSeen = new Map<string, { gradedAt: string; localDay: string }>();
  for (const l of logs) {
    const f = firstSeen.get(l.wordId);
    if (!f || l.gradedAt < f.gradedAt) firstSeen.set(l.wordId, l);
  }
  const known = new Set(words.map((w) => w.id));
  const due = cards.filter((c) => known.has(c.wordId) && firstSeen.has(c.wordId) && isDue(c, now)).map((c) => c.wordId);
  const startedToday = [...firstSeen.values()].filter((f) => f.localDay === today).length;
  const fresh = words
    .filter((w) => !firstSeen.has(w.id) && (examFields.length === 0 || w.examTags.some((t) => examFields.includes(t))))
    .slice(0, Math.max(0, dailyGoal - startedToday))
    .map((w) => w.id);
  return { due, fresh };
}
