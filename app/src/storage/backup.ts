import { db, type CardRow, type ReviewLogRow, type CollectionRow, type NoteRow, type SettingsRow } from './db';

/** Bumped only on a breaking shape change; import rejects a file newer than
 * this build knows how to read (master-prompt §10: "Import ไฟล์เสีย เก่ากว่า ใหม่กว่า"). */
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupFile {
  formatVersion: number;
  exportedAt: string; // ISO
  app: 'vocab-exam-app';
  data: {
    cards: CardRow[];
    reviewLogs: ReviewLogRow[];
    collections: CollectionRow[];
    notes: NoteRow[];
    settings: SettingsRow[];
  };
}

export async function exportBackup(nowIso: string): Promise<BackupFile> {
  const [cards, reviewLogs, collections, notes, settings] = await Promise.all([
    db.cards.toArray(),
    db.reviewLogs.toArray(),
    db.collections.toArray(),
    db.notes.toArray(),
    db.settings.toArray(),
  ]);
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: nowIso,
    app: 'vocab-exam-app',
    data: { cards, reviewLogs, collections, notes, settings },
  };
}

export function downloadBackup(backup: BackupFile): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = backup.exportedAt.slice(0, 10);
  a.href = url;
  a.download = `vocab-exam-app-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface ImportPreview {
  ok: boolean;
  error?: string;
  counts?: { cards: number; reviewLogs: number; collections: number; notes: number; settings: number };
  formatVersion?: number;
  exportedAt?: string;
}

/** Validates a parsed JSON blob without touching the database — the preview
 * step required before import (master-prompt §10: "validate และ preview ก่อน"). */
export function previewImport(raw: unknown): ImportPreview {
  if (typeof raw !== 'object' || raw === null) return { ok: false, error: 'ไฟล์ไม่ใช่ JSON ที่ถูกต้อง' };
  const b = raw as Partial<BackupFile>;
  if (b.app !== 'vocab-exam-app') return { ok: false, error: 'ไฟล์นี้ไม่ใช่ backup ของแอปนี้' };
  if (typeof b.formatVersion !== 'number') return { ok: false, error: 'ไฟล์ไม่มีเลขเวอร์ชัน (formatVersion)' };
  if (b.formatVersion > BACKUP_FORMAT_VERSION) {
    return { ok: false, error: `ไฟล์นี้มาจากแอปเวอร์ชันใหม่กว่า (v${b.formatVersion}) กรุณาอัปเดตแอปก่อน` };
  }
  if (!b.data || typeof b.data !== 'object') return { ok: false, error: 'ไฟล์ไม่มีข้อมูล (data)' };
  const d = b.data;
  if (!Array.isArray(d.cards) || !Array.isArray(d.reviewLogs) || !Array.isArray(d.collections) ||
      !Array.isArray(d.notes) || !Array.isArray(d.settings)) {
    return { ok: false, error: 'โครงสร้างข้อมูลในไฟล์ไม่ครบหรือผิดรูปแบบ' };
  }
  return {
    ok: true,
    formatVersion: b.formatVersion,
    exportedAt: b.exportedAt,
    counts: {
      cards: d.cards.length,
      reviewLogs: d.reviewLogs.length,
      collections: d.collections.length,
      notes: d.notes.length,
      settings: d.settings.length,
    },
  };
}

export type ImportMode = 'replace' | 'merge';

/**
 * Applies a validated backup. Runs in one transaction with an automatic
 * pre-import snapshot kept in `meta` so a failed/aborted import can be
 * rolled back without losing the user's prior data
 * (master-prompt §10: "สำรองก่อน ทำแบบ transaction และไม่ลบข้อมูลเดิม").
 */
export async function applyImport(backup: BackupFile, mode: ImportMode, nowIso: string): Promise<void> {
  const safetySnapshot = await exportBackup(nowIso);

  const tables = [db.cards, db.reviewLogs, db.collections, db.notes, db.settings, db.meta];
  await db.transaction('rw', tables, async () => {
    await db.meta.put({ key: `preImportSnapshot-${nowIso}`, value: safetySnapshot });

    if (mode === 'replace') {
      await Promise.all([
        db.cards.clear(),
        db.reviewLogs.clear(),
        db.collections.clear(),
        db.notes.clear(),
        db.settings.clear(),
      ]);
    }

    await db.cards.bulkPut(backup.data.cards);
    // reviewLogs use an autoincrementing id; strip it so merge/replace never
    // collides with existing ids, then re-add.
    await db.reviewLogs.bulkAdd(backup.data.reviewLogs.map(({ id: _id, ...rest }) => rest));
    await db.collections.bulkAdd(backup.data.collections.map(({ id: _id, ...rest }) => rest));
    await db.notes.bulkPut(backup.data.notes);
    await db.settings.bulkPut(backup.data.settings);
  });
}
