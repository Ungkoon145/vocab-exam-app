import { db, type CardRow } from './db';
import { initialSrsState, gradeCard, isDue, type Grade } from '../domain/srs';
import { localDayStringWithCutoff, type Clock } from '../domain/clock';
import { getExamProfile } from './settings';

export async function getOrCreateCard(wordId: string, clock: Clock): Promise<CardRow> {
  const existing = await db.cards.get(wordId);
  if (existing) return existing;
  const now = clock.now();
  const row: CardRow = {
    wordId,
    createdAt: now.toISOString(),
    ...initialSrsState(now.toISOString()),
  };
  await db.cards.add(row);
  return row;
}

export async function getDueCards(clock: Clock, limit = 200): Promise<CardRow[]> {
  const now = clock.now();
  const all = await db.cards.toArray();
  return all.filter((c) => isDue(c, now)).slice(0, limit);
}

/** Dedupe guard: a review submitted for the same word within this many ms
 * of the previous one is treated as an accidental double-tap and ignored
 * (master-prompt §10: "กดคำตอบรัวสองครั้ง: บันทึกได้ครั้งเดียว"). */
const DOUBLE_SUBMIT_WINDOW_MS = 800;
const lastSubmitAt = new Map<string, number>();

/** What `undoReview` needs to take one recorded review back. */
export interface ReviewReceipt {
  before: CardRow;
  logId: number;
}

/**
 * Records one review: updates the card's SRS state and appends a review log
 * entry, both in a single IndexedDB transaction, so an app kill mid-write
 * can never leave a card updated without its log (or vice versa) —
 * master-prompt §10: "แอปถูกปิดกลางการบันทึก: เขียน card และ review log ใน transaction เดียว".
 * Returns null when the tap was ignored as a duplicate (nothing was written).
 */
export async function recordReview(wordId: string, grade: Grade, clock: Clock): Promise<ReviewReceipt | null> {
  const nowMs = clock.now().getTime();
  const last = lastSubmitAt.get(wordId);
  if (last !== undefined && nowMs - last < DOUBLE_SUBMIT_WINDOW_MS) {
    return null; // swallow the duplicate tap silently
  }
  lastSubmitAt.set(wordId, nowMs);

  const profile = await getExamProfile();
  return db.transaction('rw', db.cards, db.reviewLogs, async () => {
    const now = clock.now();
    const card = (await db.cards.get(wordId)) ?? (await getOrCreateCard(wordId, clock));
    const next = gradeCard(card, grade, now);
    await db.cards.put({ ...card, ...next });
    const logId = await db.reviewLogs.add({
      wordId,
      grade,
      gradedAt: now.toISOString(),
      localDay: localDayStringWithCutoff(now, profile.dayCutoffHour),
    });
    return { before: card, logId };
  });
}

/** Takes back one review: restores the card and removes its log together. */
export async function undoReview({ before, logId }: ReviewReceipt): Promise<void> {
  await db.transaction('rw', db.cards, db.reviewLogs, async () => {
    await db.cards.put(before);
    await db.reviewLogs.delete(logId);
  });
  // Regrading straight after an undo is deliberate, not a double tap.
  lastSubmitAt.delete(before.wordId);
}
