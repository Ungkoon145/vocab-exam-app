import Dexie, { type Table } from 'dexie';
import type { CardSrsState } from '../domain/srs';
import type { ExamTag } from '../content/types';

// User-data tables only. Content (words/roots) lives in src/content and is
// never written here — master-prompt §8: "เนื้อหาคำศัพท์กับข้อมูลผู้ใช้แยกกันเด็ดขาด".

export interface CardRow extends CardSrsState {
  wordId: string; // FK into content words, not enforced at DB level
  createdAt: string; // ISO
}

export interface ReviewLogRow {
  id?: number;
  wordId: string;
  grade: string;
  gradedAt: string; // ISO UTC timestamp
  localDay: string; // YYYY-MM-DD in device-local time, for streaks
}

export interface CollectionRow {
  id?: number;
  name: string;
  wordIds: string[];
  createdAt: string;
}

export interface NoteRow {
  wordId: string; // primary key: one note per word
  text: string;
  updatedAt: string;
}

export interface SettingsRow {
  key: string; // primary key
  value: unknown;
}

export interface MetaRow {
  key: string; // primary key — schema version, install timestamp, etc.
  value: unknown;
}

export interface ExamProfileSettings {
  examFields: ExamTag[];
  examDate: string | null; // ISO date, or null if skipped
  dailyGoal: number;
  dayCutoffHour: number; // local hour (0-23) that starts a new "day"
  voice: 'uk' | 'us';
  theme: 'light' | 'dark' | 'system';
}

export class VocabDb extends Dexie {
  cards!: Table<CardRow, string>; // keyed by wordId
  reviewLogs!: Table<ReviewLogRow, number>;
  collections!: Table<CollectionRow, number>;
  notes!: Table<NoteRow, string>;
  settings!: Table<SettingsRow, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('vocab-exam-app');
    // Schema version 1. Any future bump must be additive/migrated in a
    // transaction with a pre-migration backup — master-prompt §10 (ข้อมูล).
    this.version(1).stores({
      cards: 'wordId, dueAt',
      reviewLogs: '++id, wordId, localDay',
      collections: '++id, name',
      notes: 'wordId',
      settings: 'key',
      meta: 'key',
    });
  }
}

export const db = new VocabDb();

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    const already = await navigator.storage.persisted?.();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
