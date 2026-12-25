import type { WordEntry } from '../../content/types';

const CONFIDENCE_LABEL: Record<string, string> = {
  attested: 'ยืนยันแล้ว', reconstructed: 'สร้างใหม่ตามหลักภาษาศาสตร์', disputed: 'ยังเป็นที่ถกเถียง', unknown: 'ไม่ทราบแน่ชัด',
};

export function WordDetail({ word, onBack }: { word: WordEntry; onBack: () => void }) {
  const etym = word.etymology;
  const sense = word.senses[0];

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <button className="btn" style={{ marginBottom: 'var(--space-5)' }} onClick={onBack}>← กลับ</button>

      <h1 lang="en" style={{ fontSize: 34 }}>{word.headword}</h1>
      <p className="phonetic" style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink-dim)' }}>{word.ipa}</p>
      <p lang="en" style={{ marginTop: 'var(--space-3)' }}>{sense?.defEn}</p>
      <p lang="th" className="thai-body" style={{ fontWeight: 600 }}>{sense?.meaningTh}</p>

      {/* Layer 1: morpheme chips + one-line Thai summary */}
      <section style={{ marginTop: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
          {etym.morphemes.map((m, i) => (
            <span key={i} className="chip" title={m.meaning}>{m.surfaceForm}</span>
          ))}
        </div>
        <p lang="th" className="thai-body card-panel">{etym.summaryTh}</p>
      </section>

      {/* Layer 2: journey timeline + semantic shift */}
      <section style={{ marginTop: 'var(--space-6)' }}>
        <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-3)' }}>เส้นทางการเดินทางของคำ</h3>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {etym.journey.map((step, i) => (
            <li key={i} style={{ borderLeft: '2px solid var(--divider)', paddingLeft: 'var(--space-3)' }}>
              <div style={{ fontWeight: 600 }}>
                {step.language} — <span lang="en" style={{ fontStyle: 'italic' }}>{step.form}</span>
              </div>
              <div lang="en" className="body-sm" style={{ color: 'var(--ink-dim)' }}>{step.gloss}{step.period ? ` (${step.period})` : ''}</div>
            </li>
          ))}
        </ol>
        <p lang="th" className="thai-body" style={{ marginTop: 'var(--space-3)' }}>{etym.semanticShiftTh}</p>
      </section>

      {etym.falseFamily.length > 0 && (
        <section className="warn-box" style={{ marginTop: 'var(--space-5)' }}>
          <strong lang="th">หน้าเหมือนแต่คนละราก:</strong>
          <ul style={{ margin: '4px 0 0', paddingLeft: 'var(--space-5)' }}>
            {etym.falseFamily.map((f, i) => (
              <li key={i}><span lang="en">{f.word}</span> — <span lang="th">{f.reasonTh}</span></li>
            ))}
          </ul>
        </section>
      )}

      <section style={{ marginTop: 'var(--space-5)' }}>
        <p className="caption" lang="th" style={{ color: 'var(--ink-dim)' }}>
          ความมั่นใจ: {CONFIDENCE_LABEL[etym.confidence] ?? etym.confidence} · แหล่งอ้างอิง {etym.sources.length} รายการ
        </p>
      </section>

      {word.mnemonicTh && (
        <section className="card-panel" style={{ marginTop: 'var(--space-4)' }}>
          <strong lang="th" style={{ fontSize: 13 }}>เทคนิคช่วยจำ (ไม่ใช่ etymology จริง)</strong>
          <p lang="th" className="thai-body" style={{ margin: '4px 0 0' }}>{word.mnemonicTh}</p>
        </section>
      )}
    </div>
  );
}
