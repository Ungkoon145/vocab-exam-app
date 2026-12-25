import { useMemo, useRef, useState } from 'react';
import type { WordEntry } from '../../content/types';
import { recordReview, undoReview, type ReviewReceipt } from '../../storage/reviews';
import { systemClock } from '../../domain/clock';
import type { Grade } from '../../domain/srs';

const EXAM_LABEL: Record<string, string> = {
  SAT: 'SAT', TOEFL: 'TOEFL iBT', IELTS: 'IELTS', TBAT: 'TBAT', CUAAT: 'CU-AAT',
};

export function Session({
  words,
  wordIds,
  onAnswer,
  onUndo,
  onExit,
  onFinish,
}: {
  words: WordEntry[];
  wordIds: string[];
  onAnswer: (wordId: string, grade: string) => void;
  onUndo: () => void;
  onExit: () => void;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [history, setHistory] = useState<{ grade: Grade; receipt: ReviewReceipt | null }[]>([]);
  const undoing = useRef(false);
  const [stamping, setStamping] = useState<Grade | null>(null);

  // Words graded "again", re-queued at the end of this session.
  const [requeued, setRequeued] = useState<string[]>([]);

  const queue = useMemo(
    () => [...wordIds, ...requeued].map((id) => words.find((w) => w.id === id)).filter((w): w is WordEntry => !!w),
    [wordIds, requeued, words],
  );
  const current = queue[index];

  if (!current) {
    return (
      <div className="app-main">
        <p lang="th">ไม่มีคำในชุดนี้</p>
        <button className="btn" onClick={onExit}>กลับหน้าหลัก</button>
      </div>
    );
  }

  async function grade(g: Grade) {
    if (stamping || undoing.current) return; // one stamp at a time — ignore a double tap mid-animation
    setStamping(g);

    const STAMP_HOLD_MS = 260; // long enough to read the color, short enough to not feel laggy
    const [receipt] = await Promise.all([
      recordReview(current.id, g, systemClock),
      new Promise((resolve) => setTimeout(resolve, STAMP_HOLD_MS)),
    ]);
    onAnswer(current.id, g);
    setHistory((h) => [...h, { grade: g, receipt }]);

    // "again" cards rejoin the end of this session's queue immediately,
    // rather than silently vanishing until tomorrow.
    if (g === 'again') setRequeued((r) => [...r, current.id]);
    const isLast = index >= queue.length - 1 && g !== 'again';

    setRevealed(false);
    setStamping(null);
    if (isLast) {
      onFinish();
    } else {
      setIndex((i) => i + 1);
    }
  }

  async function undo() {
    const last = history[history.length - 1];
    if (!last || stamping || undoing.current) return;
    undoing.current = true;
    try {
      if (last.receipt) await undoReview(last.receipt);
    } finally {
      undoing.current = false;
    }
    onUndo();
    if (last.grade === 'again') setRequeued((r) => r.slice(0, -1));
    setHistory((h) => h.slice(0, -1));
    setIndex((i) => Math.max(0, i - 1));
    setRevealed(false);
  }

  const sense = current.senses[0];

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
        <button className="btn" style={{ minWidth: 44, padding: '0 var(--space-3)' }} onClick={onExit} aria-label="ออกจากเซสชัน">
          ✕
        </button>
        <span className="thai-body" style={{ color: 'var(--ink-dim)' }}>{index + 1} / {queue.length}</span>
        <button className="btn" style={{ minWidth: 44, padding: '0 var(--space-3)' }} onClick={undo} disabled={history.length === 0 || !!stamping} aria-label="ย้อนกลับ">
          ↺
        </button>
      </div>

      <div
        className={`specimen-label${stamping ? ` stamped-${stamping}` : ''}`}
        style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}
      >
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          {current.examTags.map((tag) => (
            <span key={tag} className="chip"><span className={`exam-dot ${tag}`} aria-hidden="true" />{EXAM_LABEL[tag] ?? tag}</span>
          ))}
        </div>
        <h2 lang="en" style={{ fontSize: 34 }}>{current.headword}</h2>
        <p className="phonetic" style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink-dim)' }}>{current.ipa}</p>

        {!revealed ? (
          <button className="btn" style={{ marginTop: 'var(--space-6)' }} onClick={() => setRevealed(true)}>
            แตะเพื่อดูความหมาย
          </button>
        ) : (
          <div className="reveal-enter" style={{ marginTop: 'var(--space-6)', textAlign: 'left', maxWidth: '34ch' }}>
            <p lang="en">{sense?.defEn}</p>
            <p lang="th" className="thai-body" style={{ fontWeight: 600, marginTop: 'var(--space-3)' }}>{sense?.meaningTh}</p>
            <p lang="en" className="body-sm em-flourish" style={{ color: 'var(--ink-dim)', marginTop: 'var(--space-4)' }}>
              “{sense?.example}”
            </p>
          </div>
        )}
      </div>

      {revealed && (
        <div className="reveal-enter" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-2)', marginTop: 'var(--space-5)' }}>
          <button className="btn grade-btn grade-again" style={{ minHeight: 56 }} disabled={!!stamping} onClick={() => grade('again')}>ลืมแล้ว</button>
          <button className="btn grade-btn grade-hard" style={{ minHeight: 56 }} disabled={!!stamping} onClick={() => grade('hard')}>ยาก</button>
          <button className="btn grade-btn grade-good" style={{ minHeight: 56 }} disabled={!!stamping} onClick={() => grade('good')}>จำได้</button>
          <button className="btn grade-btn grade-easy" style={{ minHeight: 56 }} disabled={!!stamping} onClick={() => grade('easy')}>ง่ายมาก</button>
        </div>
      )}
    </div>
  );
}
