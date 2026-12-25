import { db, type CardRow } from './db';
import type { WordEntry } from '../content/types';
import { planToday } from '../domain/queue';
import { initialSrsState, gradeCard, type Grade } from '../domain/srs';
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

/** Today's study list: due reviews first, then new words up to the daily goal. */
export async function getTodayPlan(words: WordEntry[], clock: Clock) {
  const [cards, logs, profile] = await Promise.all([db.cards.toArray(), db.reviewLogs.toArray(), getExamProfile()]);
  const now = clock.now();
  return planToday({
    words, cards, logs, now,
    examFields: profile.examFields,
    dailyGoal: profile.dailyGoal,
    today: localDayStringWithCutoff(now, profile.dayCutoffHour),
  });
}

/** wordId -> has it been answered, and is it currently remembered? */
export async function getWordProgress(): Promise<Map<string, { remembered: boolean }>> {
  const [cards, logs] = await Promise.all([db.cards.toArray(), db.reviewLogs.toArray()]);
  const streaks = new Map(cards.map((c) => [c.wordId, c.streak]));
  return new Map(logs.map((l) => [l.wordId, { remembered: (streaks.get(l.wordId) ?? 0) > 0 }]));
}

/** Dedupe guard: the same grade submitted for the same word within this many ms
 * of the previous one is treated as an accidental double-tap and ignored
 * (master-prompt §10: "กดคำตอบรัวสองครั้ง: บันทึกได้ครั้งเดียว"). */
const DOUBLE_SUBMIT_WINDOW_MS = 800;
const lastSubmit = new Map<string, { at: number; grade: Grade }>();

/** What undoReview needs: the card as it was, and the log entry to remove. */
export interface ReviewReceipt {
  before: CardRow | null;
  wordId: string;
  logId: number;
}

/**
 * Records one review: updates the card's SRS state and appends a review log
 * entry, both in a single IndexedDB transaction, so an app kill mid-write
 * can never leave a card updated without its log (or vice versa) —
 * master-prompt §10: "แอปถูกปิดกลางการบันทึก: เขียน card และ review log ใน transaction เดียว".
 * Returns null when the tap was a duplicate and nothing was saved.
 */
export async function recordReview(wordId: string, grade: Grade, clock: Clock): Promise<ReviewReceipt | null> {
  const nowMs = clock.now().getTime();
  const last = lastSubmit.get(wordId);
  if (last && last.grade === grade && nowMs - last.at < DOUBLE_SUBMIT_WINDOW_MS) {
    return null;
  }
  lastSubmit.set(wordId, { at: nowMs, grade });

  const profile = await getExamProfile();
  return db.transaction('rw', db.cards, db.reviewLogs, async () => {
    const now = clock.now();
    const before = (await db.cards.get(wordId)) ?? null;
    const card = before ?? (await getOrCreateCard(wordId, clock));
    const next = gradeCard(card, grade, now);
    const updated: CardRow = { ...card, ...next };
    await db.cards.put(updated);
    const logId = await db.reviewLogs.add({
      wordId,
      grade,
      gradedAt: now.toISOString(),
      localDay: localDayStringWithCutoff(now, profile.dayCutoffHour),
    });
    return { before, wordId, logId };
  });
}

/** Takes one review back completely: card state and log entry together. */
export async function undoReview({ before, wordId, logId }: ReviewReceipt): Promise<void> {
  lastSubmit.delete(wordId);
  await db.transaction('rw', db.cards, db.reviewLogs, async () => {
    await db.reviewLogs.delete(logId);
    if (before) await db.cards.put(before);
    else await db.cards.delete(wordId);
  });
}
