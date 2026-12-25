import { useEffect, useState } from 'react';
import { systemClock } from '../../domain/clock';
import { getDueCards, getOrCreateCard } from '../../storage/reviews';
import type { WordEntry } from '../../content/types';
import { useCountUp } from '../useCountUp';
import { Compass } from '../Compass';

export function Today({ words, onStart }: { words: WordEntry[]; onStart: (wordIds: string[]) => void }) {
  const [dueCount, setDueCount] = useState<number | null>(null);
  const [newCount, setNewCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Make sure every content word has a card (first run creates them all as new/due-now).
      for (const w of words) {
        await getOrCreateCard(w.id, systemClock);
      }
      const due = await getDueCards(systemClock, 9999);
      if (cancelled) return;
      setDueCount(due.length);
      setNewCount(due.filter((c) => c.streak === 0).length);
    })();
    return () => {
      cancelled = true;
    };
  }, [words]);

  const estMinutes = dueCount === null ? 0 : Math.max(1, Math.round(dueCount * 0.3));
  const animatedDue = useCountUp(dueCount ?? 0, 600);

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
        <Compass size={30} />
        <h1 style={{ fontSize: 28 }}>วันนี้</h1>
      </div>
      {dueCount === null ? (
        <p className="thai-body" lang="th">กำลังโหลด…</p>
      ) : dueCount === 0 ? (
        <div className="card-panel">
          <p className="thai-body" lang="th">ทบทวนครบแล้ว ไม่มีคำค้างวันนี้ 🎉</p>
        </div>
      ) : (
        <div className="specimen-label">
          <p className="stat-number" style={{ fontSize: 42 }}>{animatedDue}</p>
          <p className="thai-body" lang="th" style={{ color: 'var(--ink-dim)', margin: '4px 0 0' }}>
            คำที่ต้องทบทวน ({newCount} คำใหม่) — ประมาณ {estMinutes} นาที
          </p>
        </div>
      )}
      <button
        className="btn btn-primary"
        style={{ marginTop: 'var(--space-6)', fontSize: 18 }}
        disabled={dueCount === 0}
        onClick={async () => {
          const due = await getDueCards(systemClock, 9999);
          onStart(due.map((c) => c.wordId));
        }}
      >
        เริ่มทบทวน
      </button>
    </div>
  );
}
