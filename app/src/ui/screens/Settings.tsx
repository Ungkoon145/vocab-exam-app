import { useRef, useState } from 'react';
import { systemClock } from '../../domain/clock';
import { exportBackup, downloadBackup, previewImport, applyImport, type ImportPreview, type ImportMode } from '../../storage/backup';
import { requestPersistentStorage } from '../../storage/db';
import { getExamProfile, saveExamProfile } from '../../storage/settings';

export function Settings() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<{ raw: unknown; preview: ImportPreview } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [persistResult, setPersistResult] = useState<boolean | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');

  async function handleExport() {
    const backup = await exportBackup(systemClock.now().toISOString());
    downloadBackup(backup);
    setStatus(`exported-${Date.now()}`);
  }

  async function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const preview = previewImport(raw);
      setPendingFile({ raw, preview });
    } catch {
      setPendingFile({ raw: null, preview: { ok: false, error: 'อ่านไฟล์ไม่สำเร็จ (ไม่ใช่ JSON ที่ถูกต้อง)' } });
    }
    e.target.value = '';
  }

  async function confirmImport(mode: ImportMode) {
    if (!pendingFile?.preview.ok) return;
    await applyImport(pendingFile.raw as never, mode, systemClock.now().toISOString());
    setPendingFile(null);
    setStatus(`imported-${mode}`);
  }

  async function applyTheme(next: 'light' | 'dark' | 'system') {
    setTheme(next);
    const root = document.documentElement;
    if (next === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', next);
    const profile = await getExamProfile();
    await saveExamProfile({ ...profile, theme: next });
  }

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-5)' }}>ตั้งค่า</h1>

      <section className="card-panel" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-3)' }}>ธีม</h3>
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              className="btn"
              style={{ flex: 1, background: theme === t ? 'var(--action)' : undefined, color: theme === t ? 'var(--on-action)' : undefined }}
              onClick={() => applyTheme(t)}
            >
              {t === 'light' ? 'สว่าง' : t === 'dark' ? 'มืด' : 'ตามระบบ'}
            </button>
          ))}
        </div>
      </section>

      <section className="card-panel" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>พื้นที่เก็บข้อมูล</h3>
        <button
          className="btn"
          style={{ width: '100%' }}
          onClick={async () => setPersistResult(await requestPersistentStorage())}
        >
          ขอพื้นที่เก็บข้อมูลแบบถาวร
        </button>
        {persistResult !== null && (
          <p lang="th" className="body-sm" style={{ marginTop: 'var(--space-2)' }}>
            {persistResult ? 'ได้รับการยืนยันแล้ว' : 'เบราว์เซอร์ยังไม่ยืนยัน'}
          </p>
        )}
      </section>

      <section className="card-panel" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>สำรองข้อมูล (Backup)</h3>
        <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-3)' }}>
          ย้ายข้อมูลไปเครื่องใหม่ หรือกันข้อมูลหายก่อน Safari ลบ storage
        </p>
        <button className="btn" style={{ width: '100%', marginBottom: 'var(--space-3)' }} onClick={handleExport}>
          Export เป็นไฟล์
        </button>
        <button className="btn" style={{ width: '100%' }} onClick={() => fileInputRef.current?.click()}>
          Import จากไฟล์
        </button>
        <input ref={fileInputRef} type="file" accept="application/json" className="visually-hidden" onChange={handleFileChosen} />

        {status?.startsWith('exported') && (
          <p lang="th" className="body-sm" style={{ marginTop: 'var(--space-2)' }}>ดาวน์โหลดไฟล์ backup แล้ว</p>
        )}
        {status?.startsWith('imported') && (
          <p lang="th" className="body-sm" style={{ marginTop: 'var(--space-2)' }}>นำเข้าข้อมูลเรียบร้อยแล้ว</p>
        )}
      </section>

      {pendingFile && (
        <div className="specimen-label" style={{ marginBottom: 'var(--space-4)' }}>
          {!pendingFile.preview.ok ? (
            <div className="warn-box">
              <p lang="th">นำเข้าไม่ได้: {pendingFile.preview.error}</p>
            </div>
          ) : (
            <div>
              <p lang="th" style={{ fontWeight: 600 }}>พบข้อมูลในไฟล์:</p>
              <ul lang="th" style={{ margin: 'var(--space-2) 0' }}>
                <li>การ์ด: {pendingFile.preview.counts!.cards}</li>
                <li>ประวัติทบทวน: {pendingFile.preview.counts!.reviewLogs}</li>
                <li>คอลเลกชัน: {pendingFile.preview.counts!.collections}</li>
                <li>โน้ต: {pendingFile.preview.counts!.notes}</li>
              </ul>
              <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)' }}>
                ส่งออกเมื่อ {pendingFile.preview.exportedAt}
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                <button className="btn" style={{ flex: 1 }} onClick={() => confirmImport('merge')}>รวมกับของเดิม</button>
                <button className="btn" style={{ flex: 1 }} onClick={() => confirmImport('replace')}>แทนที่ทั้งหมด</button>
                <button className="btn" onClick={() => setPendingFile(null)}>ยกเลิก</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
