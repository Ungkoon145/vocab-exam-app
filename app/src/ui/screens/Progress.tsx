import { useEffect, useState } from 'react';
import { db } from '../../storage/db';

export function Progress({ wordCount }: { wordCount: number }) {
  const [stats, setStats] = useState<{ learned: number; totalReviews: number; streakDays: number } | null>(null);

  useEffect(() => {
    (async () => {
      const logs = await db.reviewLogs.toArray();
      const days = new Set(logs.map((l) => l.localDay));
      setStats({ learned: new Set(logs.map((l) => l.wordId)).size, totalReviews: logs.length, streakDays: days.size });
    })();
  }, []);

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-5)' }}>ความคืบหน้า</h1>
      {!stats ? (
        <p lang="th">กำลังโหลด…</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="card-panel">
            <p style={{ fontSize: 28, fontFamily: 'var(--font-display)', margin: 0 }}>{stats.totalReviews}</p>
            <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', margin: 0 }}>ครั้งที่ทบทวนทั้งหมด</p>
          </div>
          <div className="card-panel">
            <p style={{ fontSize: 28, fontFamily: 'var(--font-display)', margin: 0 }}>{stats.streakDays}</p>
            <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', margin: 0 }}>วันที่เคยทบทวน</p>
          </div>
          <div className="card-panel">
            <p style={{ fontSize: 28, fontFamily: 'var(--font-display)', margin: 0 }}>{stats.learned} / {wordCount}</p>
            <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', margin: 0 }}>คำที่เริ่มเรียนแล้ว จากทั้งคลัง</p>
          </div>
        </div>
      )}
      <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginTop: 'var(--space-5)' }}>
        หมายเหตุ: ตัวเลขเหล่านี้ไม่ใช่คะแนนสอบที่คาดการณ์ได้
      </p>
    </div>
  );
}
