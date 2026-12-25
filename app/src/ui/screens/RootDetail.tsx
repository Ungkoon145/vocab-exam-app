import { Fragment, useState } from 'react';
import type { RootEntry, WordEntry } from '../../content/types';
import { countKnown, rootFamily, type FamilyStatus, type RootFamilyWord } from '../../domain/rootFamily';
import { routeColor } from '../etymologyMap';
import { useCards } from '../useCards';

const STATUS_LABEL: Record<FamilyStatus, string> = {
  known: 'จำได้แล้ว',
  learning: 'อยู่ในคลัง ยังจำไม่ได้',
  'not-in-bank': 'ยังไม่อยู่ในคลัง',
};

// Opening a word low on the screen must not leave its panel under the tab bar.
const scrollIntoSight = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });

function WordInfo({ member, onOpenWord }: { member: RootFamilyWord; onOpenWord: (id: string) => void }) {
  const { wordId } = member;
  return (
    <>
      <p lang="th" className="thai-body">{member.relationTh}</p>
      {wordId && <button className="btn" lang="th" onClick={() => onOpenWord(wordId)}>เปิดคำนี้</button>}
    </>
  );
}

export function RootDetail({
  root,
  words,
  onBack,
  onOpenWord,
}: {
  root: RootEntry;
  words: WordEntry[];
  onBack: () => void;
  onOpenWord: (id: string) => void;
}) {
  const cards = useCards();
  const [view, setView] = useState<'tree' | 'list'>('tree');
  const [selected, setSelected] = useState<string | null>(null);
  if (!cards) return <div className="app-main" />;

  const family = rootFamily(root, words, cards);
  const { known, inBank } = countKnown(family);

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto', '--root': routeColor(root.sourceLanguage) } as React.CSSProperties}>
      <button className="btn" style={{ marginBottom: 'var(--space-5)' }} onClick={onBack}>← กลับ</button>

      <h1 lang="en" style={{ fontSize: 28, lineHeight: 1.3, paddingBottom: 'var(--space-2)' }}>{root.form}</h1>
      <p lang="en" style={{ fontSize: 17 }}>{root.meaning}</p>
      <p lang="en" style={{ color: 'var(--root)', fontWeight: 600 }}>{root.sourceLanguage}</p>

      {root.variants.length > 0 && (
        <section style={{ marginTop: 'var(--space-5)' }}>
          <h2 lang="th" className="section-title">รูปแปร</h2>
          <ul className="variant-list">
            {root.variants.map((v) => <li key={v} lang="en" className="chip">{v}</li>)}
          </ul>
        </section>
      )}

      <section style={{ marginTop: 'var(--space-6)' }}>
        <h2 lang="th" className="section-title">ครอบครัวคำ</h2>
        {inBank > 0 && (
          <div className="root-progress">
            <p lang="th">จำได้ {known} จาก {inBank} คำในคลัง</p>
            <progress aria-hidden="true" value={known} max={inBank} />
          </div>
        )}

        <div className="view-switch" role="group" aria-label="มุมมองครอบครัวคำ">
          <button lang="th" aria-pressed={view === 'tree'} onClick={() => setView('tree')}>แผนผัง</button>
          <button lang="th" aria-pressed={view === 'list'} onClick={() => setView('list')}>รายการ</button>
        </div>

        {view === 'tree' ? (
          <>
            <ul className="root-tree">
              {family.map((m, i) => {
                const open = selected === m.word;
                return (
                  <Fragment key={m.word}>
                    <li className={`root-branch ${i % 2 ? 'is-right' : 'is-left'}`}>
                      <button
                        className={`root-node is-${m.status}`}
                        aria-expanded={open}
                        aria-label={`${m.word}, ${STATUS_LABEL[m.status]}`}
                        onClick={() => setSelected(open ? null : m.word)}
                      >
                        <span lang="en">{m.word}</span>
                      </button>
                    </li>
                    {open && (
                      <li className="root-info reveal-enter" ref={scrollIntoSight}>
                        <strong lang="en">{m.word}</strong>
                        <WordInfo member={m} onOpenWord={onOpenWord} />
                      </li>
                    )}
                  </Fragment>
                );
              })}
            </ul>
            <ul className="root-legend" aria-hidden="true">
              {(Object.keys(STATUS_LABEL) as FamilyStatus[]).map((s) => (
                <li key={s} lang="th"><span className={`root-swatch is-${s}`} />{STATUS_LABEL[s]}</li>
              ))}
            </ul>
          </>
        ) : (
          <ul className="root-family-list">
            {family.map((m) => (
              <li key={m.word}>
                <strong lang="en">{m.word}</strong>
                <span lang="th" className="body-sm">{STATUS_LABEL[m.status]}</span>
                <WordInfo member={m} onOpenWord={onOpenWord} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {root.falseFamily.length > 0 && (
        <section className="warn-box" style={{ marginTop: 'var(--space-5)' }}>
          <strong lang="th">หน้าเหมือนแต่คนละราก</strong>
          {root.falseFamily.map((f) => (
            <p key={f.word} lang="th" style={{ marginTop: 'var(--space-2)' }}><strong lang="en">{f.word}</strong> {f.reasonTh}</p>
          ))}
        </section>
      )}

      <details className="root-sources">
        <summary lang="th">แหล่งอ้างอิง {root.sources.length} รายการ</summary>
        <ul>
          {root.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" lang="en">{s.name}</a> <span lang="en">({s.license})</span></li>
          ))}
        </ul>
      </details>
    </div>
  );
}
