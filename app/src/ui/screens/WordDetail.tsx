import { useState } from 'react';
import type { WordEntry } from '../../content/types';
import { EtymologyMiniMap } from '../EtymologyMiniMap';
import { regionFor } from '../etymologyMap';
import { Sources } from '../Sources';

const CONFIDENCE_LABEL: Record<string, string> = {
  attested: 'ยืนยันแล้ว', reconstructed: 'สร้างใหม่ตามหลักภาษาศาสตร์', disputed: 'ยังเป็นที่ถกเถียง', unknown: 'ไม่ทราบแน่ชัด',
};

export function WordDetail({ word, onBack, onOpenRoot }: { word: WordEntry; onBack: () => void; onOpenRoot: (id: string) => void }) {
  const etym = word.etymology;
  const sense = word.senses[0];
  const [expanded, setExpanded] = useState<number | null>(null);

  // Precompute a region (map point + color) for every journey step that
  // resolves to one, in order — used both for the route line on each
  // step's mini-map and to know which steps are even tappable.
  const regions = etym.journey.map((step) => regionFor(step.language));

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <button className="btn" style={{ marginBottom: 'var(--space-5)' }} onClick={onBack}>← กลับ</button>

      <h1 lang="en" style={{ fontSize: 34 }}>{word.headword}</h1>
      <p className="phonetic" style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink-dim)' }}>{word.ipa}</p>
      <p lang="en" style={{ marginTop: 'var(--space-3)' }}>{sense?.defEn}</p>
      <p lang="th" className="thai-body" style={{ fontWeight: 600 }}>{sense?.meaningTh}</p>
      <p lang="en" className="body-sm em-flourish" style={{ color: 'var(--ink-dim)' }}>“{sense?.example}”</p>
      {word.irregularPlural && <p className="body-sm"><span lang="th">พหูพจน์: </span><strong lang="en">{word.irregularPlural}</strong></p>}

      {/* Layer 1: morpheme chips + one-line Thai summary */}
      <section style={{ marginTop: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
          {etym.morphemes.map((m, i) => (
            m.rootId ? (
              <button key={i} className="chip chip-link" onClick={() => onOpenRoot(m.rootId!)} aria-label={`${m.surfaceForm} ${m.meaning} เปิดหน้าราก`}>
                <strong lang="en">{m.surfaceForm}</strong> <span lang="en">{m.meaning}</span> <span aria-hidden="true">›</span>
              </button>
            ) : (
              <span key={i} className="chip chip-tall"><strong lang="en">{m.surfaceForm}</strong> <span lang="en">{m.meaning}</span></span>
            )
          ))}
        </div>
        <p lang="th" className="thai-body card-panel">{etym.summaryTh}</p>
      </section>

      {/* Layer 2: journey timeline, drawn as a route on the map — one
          colored waypoint per language stage, oldest to newest — + semantic
          shift note. */}
      <section style={{ marginTop: 'var(--space-6)' }}>
        <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-4)' }}>เส้นทางการเดินทางของคำ</h3>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {etym.journey.map((step, i) => {
            const color = regions[i]?.color ?? 'var(--ink-dim)';
            const isLast = i === etym.journey.length - 1;
            const region = regions[i];
            const isExpanded = expanded === i;
            return (
              <li key={i} className={`route-step${isLast ? ' is-arrival' : ''}`}>
                <div className="route-track">
                  <span className="route-dot" style={{ background: color }} />
                  {!isLast && <span className="route-line-seg" style={{ background: color }} />}
                </div>
                <div className="route-step-body">
                  <button
                    className="route-step-tap"
                    disabled={!region}
                    onClick={() => setExpanded(isExpanded ? null : i)}
                    aria-expanded={isExpanded}
                  >
                    <div style={{ fontWeight: 600, color }}>
                      {step.language}
                      {region && <span aria-hidden="true" style={{ marginLeft: 6, color: 'var(--ink-dim)', fontWeight: 400 }}>📍</span>}
                    </div>
                    <div lang="en" style={{ fontStyle: 'italic', fontFamily: 'var(--font-display)', fontSize: 17 }}>{step.form}</div>
                    <div lang="en" className="body-sm" style={{ color: 'var(--ink-dim)' }}>{step.gloss}{step.period ? ` · ${step.period}` : ''}</div>
                  </button>
                  {isExpanded && region && (
                    <EtymologyMiniMap
                      current={region}
                      trail={regions.slice(0, i + 1).filter((r): r is NonNullable<typeof r> => !!r)}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <p lang="th" className="thai-body" style={{ marginTop: 'var(--space-2)' }}>{etym.semanticShiftTh}</p>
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
          ความมั่นใจ: {CONFIDENCE_LABEL[etym.confidence] ?? etym.confidence}
        </p>
        <Sources sources={etym.sources} draft={word.status === 'draft'} />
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
