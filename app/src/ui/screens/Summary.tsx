import type { WordEntry } from '../../content/types';

export function Summary({
  words,
  results,
  onDone,
}: {
  words: WordEntry[];
  results: { wordId: string; grade: string }[];
  onDone: () => void;
}) {
  const missed = results.filter((r) => r.grade === 'again');
  const missedWords = missed
    .map((r) => words.find((w) => w.id === r.wordId))
    .filter((w): w is WordEntry => !!w);

  const rootsSeen = new Map<string, number>();
  for (const r of results) {
    const w = words.find((x) => x.id === r.wordId);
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
            {[...rootsSeen.entries()].sort((a, b) => b[1] - a[1]).map(([rootId, n]) => (
              <span key={rootId} className="chip">{rootId} ×{n}</span>
            ))}
          </div>
        </div>
      )}

      <button className="btn btn-primary" onClick={onDone}>เสร็จสิ้น</button>
    </div>
  );
}
