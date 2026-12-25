import type { RootEntry, WordEntry } from '../../content/types';
import { shortForm, wordsWithRoot } from '../roots';

export function Roots({ roots, words, onOpen }: { roots: RootEntry[]; words: WordEntry[]; onOpen: (id: string) => void }) {
  const list = roots
    .map((root) => ({ root, count: wordsWithRoot(words, root.id).length }))
    .sort((a, b) => b.count - a.count);
  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-5)' }}>ราก</h1>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {list.map(({ root, count }) => (
          <li key={root.id}>
            <button
              className="btn"
              style={{ width: '100%', justifyContent: 'space-between', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', textAlign: 'left' }}
              onClick={() => onOpen(root.id)}
            >
              <span>
                <span lang="en" style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 18 }}>{shortForm(root)}</span>
                <span lang="th" className="body-sm" style={{ display: 'block', fontWeight: 400 }}>{root.meaningTh}</span>
              </span>
              <span lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', fontWeight: 400, whiteSpace: 'nowrap' }}>{count} คำ ›</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
