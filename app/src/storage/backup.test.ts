import { describe, it, expect } from 'vitest';
import { previewImport, BACKUP_FORMAT_VERSION, type BackupFile } from './backup';

function validBackup(): BackupFile {
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: '2026-01-01T00:00:00.000Z',
    app: 'vocab-exam-app',
    data: { cards: [], reviewLogs: [], collections: [], notes: [], settings: [] },
  };
}

describe('previewImport', () => {
  it('accepts a well-formed backup', () => {
    const result = previewImport(validBackup());
    expect(result.ok).toBe(true);
    expect(result.counts).toEqual({ cards: 0, reviewLogs: 0, collections: 0, notes: 0, settings: 0 });
  });

  it('rejects non-object input', () => {
    expect(previewImport('not json').ok).toBe(false);
    expect(previewImport(null).ok).toBe(false);
  });

  it('rejects a file from a different app', () => {
    const b = validBackup() as unknown as Record<string, unknown>;
    b.app = 'some-other-app';
    expect(previewImport(b).ok).toBe(false);
  });

  it('rejects a backup from a newer format version', () => {
    const b = validBackup() as unknown as Record<string, unknown>;
    b.formatVersion = BACKUP_FORMAT_VERSION + 1;
    const result = previewImport(b);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/ใหม่กว่า/);
  });

  it('rejects a backup missing the data arrays', () => {
    const b = validBackup() as unknown as Record<string, unknown>;
    delete (b.data as Record<string, unknown>).cards;
    expect(previewImport(b).ok).toBe(false);
  });
});
