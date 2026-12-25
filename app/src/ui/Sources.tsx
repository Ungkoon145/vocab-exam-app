import type { Source } from '../content/types';

export function Sources({ sources, draft }: { sources: Source[]; draft?: boolean }) {
  return (
    <details className="body-sm">
      <summary lang="th" style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
        แหล่งอ้างอิง {sources.length} รายการ ▾
      </summary>
      <ul style={{ margin: 0, paddingLeft: 'var(--space-5)' }}>
        {sources.map((s) => (
          <li key={s.url} style={{ padding: 'var(--space-1) 0' }}>
            <a href={s.url} target="_blank" rel="noreferrer" style={{ color: 'var(--ink)' }}>{s.name}</a>
            <span style={{ color: 'var(--ink-dim)' }}> · {s.license} · {s.retrievedAt}</span>
          </li>
        ))}
      </ul>
      {draft && <p lang="th" style={{ color: 'var(--ink-dim)', marginTop: 'var(--space-2)' }}>เนื้อหาคำนี้เป็นฉบับร่าง รอคนตรวจ</p>}
    </details>
  );
}
