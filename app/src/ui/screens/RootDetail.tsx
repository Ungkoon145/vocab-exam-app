import { useEffect, useState, type CSSProperties } from 'react';
import type { RootEntry, WordEntry } from '../../content/types';
import { getWordProgress } from '../../storage/reviews';
import { regionFor } from '../etymologyMap';
import { shortForm, wordsWithRoot } from '../roots';
import { Sources } from '../Sources';

export function RootDetail({ root, words, onBack, onOpenWord }: {
  root: RootEntry;
  words: WordEntry[];
  onBack: () => void;
  onOpenWord: (id: string) => void;
}) {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof getWordProgress>>>(new Map());
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    getWordProgress().then(setProgress);
  }, []);

  const family = wordsWithRoot(words, root.id);
  const remembered = family.filter((w) => progress.get(w.id)?.remembered).length;
  const color = regionFor(root.sourceLanguage)?.color ?? 'var(--accent)';

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <button className="btn" style={{ marginBottom: 'var(--space-5)' }} onClick={onBack}>← กลับ</button>
      <h1 lang="en" style={{ fontSize: 34, fontStyle: 'italic', color }}>{shortForm(root)}</h1>
      <p lang="th" className="thai-body" style={{ fontWeight: 600, marginTop: 'var(--space-2)' }}>{root.meaningTh}</p>
      <p lang="en" className="body-sm" style={{ color: 'var(--ink-dim)' }}>{root.sourceLanguage} · {root.form} · {root.meaning}</p>

      {root.variants.length > 0 && (
        <section style={{ marginTop: 'var(--space-5)' }}>
          <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>รูปที่อาจเจอในคำ</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {root.variants.map((v) => <span key={v} lang="en" className="chip">{v}</span>)}
          </div>
        </section>
      )}

      <section style={{ marginTop: 'var(--space-6)', '--branch': color } as CSSProperties}>
        <h3 lang="th" style={{ fontSize: 15 }}>ครอบครัวคำ {family.length} คำ</h3>
        <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-3)' }}>
          จำได้แล้ว {remembered} จาก {family.length} คำ · แตะคำเพื่อดูว่าประกอบกันอย่างไร
        </p>
        <ul className="family-tree">
          {family.map((w) => {
            const isOpen = open === w.id;
            return (
              <li key={w.id}>
                <button className="btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : w.id)}>
                  <span lang="en">{w.headword}</span>
                  <span lang="th" className="body-sm" style={{ fontWeight: 400, color: 'var(--ink-dim)' }}>
                    {progress.get(w.id)?.remembered ? '✓ จำได้' : progress.has(w.id) ? 'กำลังเรียน' : 'ยังไม่เรียน'}
                  </span>
                </button>
                {isOpen && (
                  <div className="card-panel reveal-enter" style={{ marginTop: 'var(--space-2)' }}>
                    <p lang="th" className="thai-body" style={{ fontWeight: 600 }}>{w.senses[0].meaningTh}</p>
                    <p lang="th" className="thai-body">{w.etymology.summaryTh}</p>
                    <button className="btn" onClick={() => onOpenWord(w.id)}><span>เปิดหน้าคำนี้</span><span aria-hidden="true">›</span></button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {root.falseFamily.length > 0 && (
        <section className="warn-box" style={{ marginTop: 'var(--space-5)' }}>
          <strong lang="th">หน้าเหมือนแต่คนละราก:</strong>
          <ul style={{ margin: '4px 0 0', paddingLeft: 'var(--space-5)' }}>
            {root.falseFamily.map((f) => <li key={f.word}><span lang="en">{f.word}</span> — <span lang="th">{f.reasonTh}</span></li>)}
          </ul>
        </section>
      )}

      <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', margin: 'var(--space-5) 0 0' }}>
        รากช่วยเดาความหมายได้ แต่ไม่ใช่กฎตายตัว ความหมายจริงอาจเปลี่ยนไปตามเวลา
      </p>
      <Sources sources={root.sources} />
    </div>
  );
}
