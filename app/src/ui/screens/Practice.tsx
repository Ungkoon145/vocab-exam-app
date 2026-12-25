import { useEffect, useState, type FormEvent } from 'react';
import type { ExamTag, WordEntry } from '../../content/types';
import { systemRng } from '../../domain/clock';
import { buildPractice, isSpellingCorrect, type Exercise, type ExerciseType } from '../../domain/quiz';
import { getWordProgress } from '../../storage/reviews';
import { getExamProfile } from '../../storage/settings';
import { EXAM_LABEL } from '../exams';

const INSTRUCTION: Record<ExerciseType, string> = {
  context: 'เลือกคำที่เข้ากับประโยคที่สุด',
  'two-blank': 'เลือกคู่คำที่เติมช่องว่างทั้งสองช่องได้ถูกต้อง',
  paraphrase: 'คำนี้ในประโยคมีความหมายตรงกับข้อไหน',
  collocation: 'เติมคำที่ใช้คู่กัน (ให้ตัวอักษรแรกไว้แล้ว)',
  listen: 'ฟังแล้วพิมพ์คำที่ได้ยิน',
  complete: 'พิมพ์คำเต็มของคำที่ตัวอักษรหายไป',
  term: 'นิยามนี้คือคำศัพท์คำไหน',
  part: 'ส่วนของคำนี้แปลว่าอะไร',
  plural: 'พิมพ์รูปพหูพจน์ของคำนี้',
};

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function speak(text: string, voice: 'uk' | 'us') {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice === 'uk' ? 'en-GB' : 'en-US';
  u.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function Practice({ words, exam, onExit }: { words: WordEntry[]; exam: ExamTag; onExit: () => void }) {
  const [round, setRound] = useState<Exercise[] | null>(null);
  const [voice, setVoice] = useState<'uk' | 'us'>('us');
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [given, setGiven] = useState<string | null>(null);
  const [missed, setMissed] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getWordProgress(), getExamProfile()]).then(([progress, profile]) => {
      if (cancelled) return;
      setVoice(profile.voice);
      setRound(buildPractice(words, exam, new Set(progress.keys()), 10, systemRng, canSpeak));
    });
    return () => {
      cancelled = true;
      if (canSpeak) window.speechSynthesis.cancel();
    };
  }, [words, exam]);

  if (!round) return <div className="app-main"><p lang="th">กำลังโหลด…</p></div>;

  const ex = round[index];
  if (!ex) {
    return (
      <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
        <h1 lang="th" style={{ fontSize: 28 }}>ผลฝึก {EXAM_LABEL[exam]}</h1>
        <div className="specimen-label" style={{ margin: 'var(--space-5) 0' }}>
          <p className="stat-number" style={{ fontSize: 42 }}>{round.length - missed.length} / {round.length}</p>
          <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginTop: 'var(--space-1)' }}>ข้อที่ตอบถูก</p>
        </div>
        {missed.length > 0 && (
          <div className="card-panel" style={{ marginBottom: 'var(--space-4)' }}>
            <h3 lang="th" style={{ fontSize: 15, marginBottom: 'var(--space-2)' }}>คำที่ควรกลับไปดู</h3>
            <ul style={{ margin: 0, paddingLeft: 'var(--space-5)' }}>
              {missed.map((id) => {
                const w = words.find((x) => x.id === id);
                return w && <li key={id}><span lang="en">{w.headword}</span> <span lang="th">{w.senses[0].meaningTh}</span></li>;
              })}
            </ul>
          </div>
        )}
        <p lang="th" className="body-sm" style={{ color: 'var(--ink-dim)' }}>
          เป็นโจทย์ฝึกที่เขียนขึ้นใหม่ ไม่ใช่ข้อสอบจริงหรือคะแนนคาดการณ์ และไม่เปลี่ยนตารางทบทวน
          {exam === 'TBAT' && ' ส่วน TBAT ฝึกเฉพาะคำศัพท์ ไม่ได้ครอบคลุมเนื้อหาวิชา'}
        </p>
        <button className="btn btn-primary" onClick={onExit}>เสร็จสิ้น</button>
      </div>
    );
  }

  const word = words.find((w) => w.id === ex.wordId)!;
  const answered = given !== null;
  const right = answered && (ex.options ? given === ex.answer : isSpellingCorrect(given, ex.answer));

  function answer(text: string) {
    if (answered || !text.trim()) return;
    setGiven(text);
    const ok = ex.options ? text === ex.answer : isSpellingCorrect(text, ex.answer);
    if (!ok) setMissed((m) => [...m, ex.wordId]);
  }

  function next() {
    setGiven(null);
    setTyped('');
    setIndex((i) => i + 1);
  }

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
        <button className="btn" style={{ padding: 0 }} onClick={onExit} aria-label="ออกจากการฝึก">✕</button>
        <span className="chip"><span className={`exam-dot ${exam}`} aria-hidden="true" />{EXAM_LABEL[exam]}</span>
        <span className="thai-body" style={{ color: 'var(--ink-dim)' }}>{index + 1} / {round.length}</span>
      </div>

      <h2 lang="th" style={{ fontSize: 16, marginBottom: 'var(--space-3)' }}>{INSTRUCTION[ex.type]}</h2>
      <div className="specimen-label" style={{ marginBottom: 'var(--space-4)' }}>
        {ex.type === 'listen' ? (
          <button className="btn" onClick={() => speak(ex.answer, voice)}>▶ ฟังเสียง</button>
        ) : (
          <p lang="en" style={{ fontSize: 18, lineHeight: 1.6 }}>{ex.prompt}</p>
        )}
        {ex.detail && (
          <p lang="en" style={{ marginTop: 'var(--space-2)' }}>
            {ex.type === 'paraphrase' || ex.type === 'part' ? <strong style={{ fontSize: 20 }}>{ex.detail}</strong> : <span style={{ color: 'var(--ink-dim)' }}>{ex.detail}</span>}
          </p>
        )}
      </div>

      {ex.options ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {ex.options.map((o, i) => {
            const mark = !answered ? null : o.correct ? 'right' : o.text === given ? 'wrong' : null;
            return (
              <button key={o.text} className={`btn answer-option${mark ? ` is-${mark}` : ''}`} disabled={answered} onClick={() => answer(o.text)}>
                <span aria-hidden="true">{mark === 'right' ? '✓' : mark === 'wrong' ? '✕' : 'ABCD'[i]}</span>
                <span lang="en">{o.text}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); answer(typed); }}>
          <input
            key={index}
            className="answer-input"
            lang="en"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            readOnly={answered}
            aria-label="คำตอบ"
            placeholder="พิมพ์คำตอบ"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {!answered && (
            <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
              <button type="button" className="btn" onClick={() => answer('?')}>ไม่รู้</button>
              <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>ตรวจ</button>
            </div>
          )}
        </form>
      )}

      <div role="status">
        {answered && (
          <div className="card-panel reveal-enter" style={{ marginTop: 'var(--space-4)' }}>
            <p lang="th" className="thai-body" style={{ fontWeight: 700 }}>{right ? '✓ ถูกต้อง' : '✕ ยังไม่ถูก'}</p>
            {!right && <p><span lang="th">คำตอบ: </span><strong lang="en">{ex.answer}</strong></p>}
            <p lang="th" className="thai-body"><strong lang="en">{word.headword}</strong> = {word.senses[0].meaningTh}</p>
            <p lang="th" className="body-sm">{word.etymology.summaryTh}</p>
          </div>
        )}
      </div>
      {answered && <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} onClick={next}>{index + 1 < round.length ? 'ข้อต่อไป' : 'ดูผล'}</button>}
    </div>
  );
}
