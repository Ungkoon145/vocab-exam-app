import { useState } from 'react';
import type { WordEntry } from '../../content/types';

export function WordBank({ words, onOpen }: { words: WordEntry[]; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const filtered = words.filter((w) => {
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
        style={{ width: '100%', border: '1px solid var(--line)', fontSize: 16, marginBottom: 'var(--space-5)' }}
        placeholder="ค้นหา อังกฤษ หรือ ไทย"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {filtered.length === 0 ? (
        <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)' }}>ไม่พบคำที่ค้นหา</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {filtered.map((w) => (
            <li key={w.id}>
              <button
                className="btn"
                style={{ width: '100%', justifyContent: 'space-between', textAlign: 'left' }}
                onClick={() => onOpen(w.id)}
              >
                <span lang="en">{w.headword}</span>
                <span lang="th" style={{ color: 'var(--ink-dim)', fontWeight: 400 }}>{w.senses[0]?.meaningTh}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
