import type { RootEntry, WordEntry } from '../../content/types';
import { countKnown, rootFamily } from '../../domain/rootFamily';
import { routeColor } from '../etymologyMap';
import { useCards } from '../useCards';

export function Roots({ roots, words, onOpen }: { roots: RootEntry[]; words: WordEntry[]; onOpen: (id: string) => void }) {
  const cards = useCards();
  if (!cards) return <div className="app-main" />;

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-5)' }}>ราก</h1>
      <ul className="root-list">
        {roots.map((r) => {
          const family = rootFamily(r, words, cards);
          const { known, inBank } = countKnown(family);
          return (
            <li key={r.id}>
              <button className="root-row" style={{ '--root': routeColor(r.sourceLanguage) } as React.CSSProperties} onClick={() => onOpen(r.id)}>
                <span lang="en" className="root-row-form">{r.form}</span>
                <span><span lang="th">{r.meaningTh}</span> <span lang="en">({r.meaning})</span></span>
                <span lang="th" className="root-row-meta">
                  <span lang="en">{r.sourceLanguage}</span>, ครอบครัว {family.length} คำ, จำได้ {known} จาก {inBank} คำในคลัง
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
