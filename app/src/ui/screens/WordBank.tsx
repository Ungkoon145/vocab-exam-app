import type { ExamTag, WordEntry } from '../../content/types';
import { EXAMS, EXAM_LABEL } from '../exams';

export interface BankFilter { q: string; exam: ExamTag | null }

export function WordBank({ words, filter, setFilter, onOpen }: {
  words: WordEntry[];
  filter: BankFilter;
  setFilter: (f: BankFilter) => void;
  onOpen: (id: string) => void;
}) {
  const { q, exam } = filter;
  const filtered = words.filter((w) => {
    if (exam && !w.examTags.includes(exam)) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return (
      w.headword.toLowerCase().includes(needle) ||
      w.senses.some((s) => s.meaningTh.includes(needle))
    );
  });

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-4)' }}>คลังคำ</h1>
      <input
        className="card-panel"
        style={{ width: '100%', border: '1px solid var(--line)', fontSize: 16, marginBottom: 'var(--space-3)' }}
        placeholder="ค้นหา อังกฤษ หรือ ไทย"
        aria-label="ค้นหาคำ"
        value={q}
        onChange={(e) => setFilter({ q: e.target.value, exam })}
      />
      <div role="group" aria-label="กรองตามสนามสอบ" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
        {EXAMS.map((t) => (
          <button key={t} className="chip chip-link" aria-pressed={exam === t} onClick={() => setFilter({ q, exam: exam === t ? null : t })}>
            <span className={`exam-dot ${t}`} aria-hidden="true" />{EXAM_LABEL[t]}
          </button>
        ))}
      </div>
      <p lang="th" className="caption" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-3)' }}>{filtered.length} คำ</p>
      {filtered.length === 0 ? (
        <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)' }}>ไม่พบคำที่ค้นหา</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {filtered.map((w) => (
            <li key={w.id}>
              <button
                className="btn"
                style={{ width: '100%', justifyContent: 'space-between', textAlign: 'left', gap: 'var(--space-3)', padding: 'var(--space-2) var(--space-4)' }}
                onClick={() => onOpen(w.id)}
              >
                <span lang="en">{w.headword}</span>
                <span lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', fontWeight: 400, textAlign: 'right' }}>{w.senses[0]?.meaningTh}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
