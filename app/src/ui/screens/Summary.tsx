import type { RootEntry, WordEntry } from '../../content/types';
import { shortForm } from '../roots';

export function Summary({
  words,
  roots,
  results,
  onOpenRoot,
  onDone,
}: {
  words: WordEntry[];
  roots: RootEntry[];
  onOpenRoot: (id: string) => void;
  results: { wordId: string; grade: string }[];
  onDone: () => void;
}) {
  const missed = results.filter((r) => r.grade === 'again');
  const missedWords = [...new Set(missed.map((r) => r.wordId))]
    .map((id) => words.find((w) => w.id === id))
    .filter((w): w is WordEntry => !!w);

  const rootsSeen = new Map<string, number>();
  for (const id of new Set(results.map((r) => r.wordId))) {
    const w = words.find((x) => x.id === id);
    for (const m of w?.etymology.morphemes ?? []) {
      if (!m.rootId) continue;
      rootsSeen.set(m.rootId, (rootsSeen.get(m.rootId) ?? 0) + 1);
    }
  }

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-2)' }}>สรุปเซสชัน</h1>
      <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-5)' }}>
        ทบทวนไปทั้งหมด {results.length} ครั้ง
      </p>

      {missedWords.length > 0 && (
        <div className="card-panel" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>คำที่ยังไม่แม่น</h3>
          <ul style={{ margin: 0, paddingLeft: 'var(--space-5)' }}>
            {missedWords.map((w) => (
              <li key={w.id} lang="en">{w.headword}</li>
            ))}
          </ul>
        </div>
      )}

      {rootsSeen.size > 0 && (
        <div className="card-panel" style={{ marginBottom: 'var(--space-5)' }}>
          <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>รากที่เจอบ่อยวันนี้</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {[...rootsSeen.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([rootId, n]) => {
              const root = roots.find((r) => r.id === rootId);
              return root && (
                <button key={rootId} className="chip chip-link" onClick={() => onOpenRoot(rootId)}>
                  <span lang="en">{shortForm(root)}</span> <span lang="th">{root.meaningTh}</span> ×{n}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button className="btn btn-primary" onClick={onDone}>เสร็จสิ้น</button>
    </div>
  );
}
