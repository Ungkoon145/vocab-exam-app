import { useEffect, useState } from 'react';
import { systemClock } from '../../domain/clock';
import { getTodayPlan } from '../../storage/reviews';
import type { ExamTag, WordEntry } from '../../content/types';
import { EXAMS, EXAM_LABEL } from '../exams';
import { useCountUp } from '../useCountUp';
import { Compass } from '../Compass';

export function Today({ words, onStart, onPractice }: {
  words: WordEntry[];
  onStart: (wordIds: string[]) => void;
  onPractice: (exam: ExamTag) => void;
}) {
  const [plan, setPlan] = useState<{ due: string[]; fresh: string[] } | null>(null);
  useEffect(() => {
    let cancelled = false;
    getTodayPlan(words, systemClock).then((p) => {
      if (!cancelled) setPlan(p);
    });
    return () => {
      cancelled = true;
    };
  }, [words]);

  const dueCount = plan && plan.due.length + plan.fresh.length;
  const estMinutes = Math.max(1, Math.round((dueCount ?? 0) * 0.3));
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
          <p className="thai-body" lang="th">ครบเป้าของวันนี้แล้ว จะฝึกโจทย์ต่อก็ได้</p>
        </div>
      ) : (
        <div className="specimen-label">
          <p className="stat-number" style={{ fontSize: 42 }}>{animatedDue}</p>
          <p className="thai-body" lang="th" style={{ color: 'var(--ink-dim)', margin: '4px 0 0' }}>
            คำสำหรับวันนี้ ({plan?.fresh.length} คำใหม่) — ประมาณ {estMinutes} นาที
          </p>
        </div>
      )}
      <button
        className="btn btn-primary"
        style={{ marginTop: 'var(--space-6)', fontSize: 18 }}
        disabled={!dueCount}
        onClick={() => plan && onStart([...plan.due, ...plan.fresh])}
      >
        เริ่มทบทวน
      </button>

      <section style={{ marginTop: 'var(--space-7)' }}>
        <h2 lang="th" style={{ fontSize: 18, marginBottom: 'var(--space-1)' }}>ฝึกโจทย์ตามสนาม</h2>
        <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-3)' }}>รอบละ 10 ข้อ เลือกคำที่เรียนแล้วก่อน</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
          {EXAMS.map((t) => (
            <button key={t} className="btn" style={{ gap: 'var(--space-2)' }} onClick={() => onPractice(t)}>
              <span className={`exam-dot ${t}`} aria-hidden="true" />{EXAM_LABEL[t]}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
