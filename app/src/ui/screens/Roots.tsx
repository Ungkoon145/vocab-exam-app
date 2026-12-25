import type { RootEntry } from '../../content/types';

export function Roots({ roots }: { roots: RootEntry[] }) {
  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, marginBottom: 'var(--space-5)' }}>ราก</h1>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {roots.map((r) => (
          <li key={r.id} className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span lang="en" style={{ fontWeight: 600, fontStyle: 'italic' }}>{r.form}</span>
              <span className="body-sm" style={{ color: 'var(--ink-dim)' }}>{r.sourceLanguage}</span>
            </div>
            <p lang="th" className="thai-body" style={{ margin: '4px 0 0' }}>{r.meaning}</p>
            <p className="body-sm" style={{ color: 'var(--ink-dim)', margin: '4px 0 0' }}>
              {r.family.length} คำในคลัง
            </p>
          </li>
        ))}
      </ul>
      <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginTop: 'var(--space-5)' }}>
        แผนผังครอบครัวคำแบบโต้ตอบได้ (layer 3) จะเพิ่มในเฟสถัดไป
      </p>
    </div>
  );
}
