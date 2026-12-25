import { useState } from 'react';
import type { ExamTag } from '../../content/types';
import { saveExamProfile, markOnboarded, defaultExamProfile } from '../../storage/settings';
import { systemClock } from '../../domain/clock';
import { requestPersistentStorage } from '../../storage/db';

const EXAM_OPTIONS: { tag: ExamTag; label: string }[] = [
  { tag: 'SAT', label: 'SAT' },
  { tag: 'TOEFL', label: 'TOEFL iBT' },
  { tag: 'IELTS', label: 'IELTS' },
  { tag: 'TBAT', label: 'TBAT' },
  { tag: 'CUAAT', label: 'CU-AAT Verbal' },
];

type Step = 'fields' | 'date' | 'install' | 'done';

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('fields');
  const [fields, setFields] = useState<ExamTag[]>([]);
  const [examDate, setExamDate] = useState('');
  const [persistResult, setPersistResult] = useState<boolean | null>(null);

  function toggleField(tag: ExamTag) {
    setFields((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  async function finish() {
    await saveExamProfile({
      ...defaultExamProfile,
      examFields: fields,
      examDate: examDate || null,
    });
    await markOnboarded(systemClock.now().toISOString());
    onDone();
  }

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      {step === 'fields' && (
        <section>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>เตรียมสอบอะไรอยู่?</h1>
          <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-5)' }}>
            เลือกได้มากกว่า 1 สนาม — จะเปลี่ยนภายหลังได้ในหน้าตั้งค่า
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {EXAM_OPTIONS.map((opt) => (
              <label key={opt.tag} className="card-panel" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={fields.includes(opt.tag)}
                  onChange={() => toggleField(opt.tag)}
                  style={{ width: 22, height: 22 }}
                />
                <span className={`exam-dot ${opt.tag}`} aria-hidden="true" />
                {opt.label}
              </label>
            ))}
          </div>
          <button className="btn btn-primary" style={{ marginTop: 'var(--space-7)' }} onClick={() => setStep('date')}>
            ถัดไป
          </button>
        </section>
      )}

      {step === 'date' && (
        <section>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>มีวันสอบหรือยัง?</h1>
          <p lang="th" className="thai-body" style={{ color: 'var(--ink-dim)', marginBottom: 'var(--space-5)' }}>
            ข้ามได้ถ้ายังไม่กำหนด
          </p>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="card-panel"
            style={{ width: '100%', border: '1px solid var(--line)', fontSize: 16, padding: 'var(--space-3)' }}
          />
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-7)' }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => setStep('install')}>
              ข้าม
            </button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setStep('install')}>
              ถัดไป
            </button>
          </div>
        </section>
      )}

      {step === 'install' && (
        <section>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>ติดตั้งลงหน้าจอโฮม</h1>
          <p lang="th" className="thai-body" style={{ marginBottom: 'var(--space-5)' }}>
            สำคัญมาก: ถ้าเปิดผ่าน Safari เฉยๆ โดยไม่ติดตั้ง iOS อาจลบข้อมูลทิ้งถ้าไม่ได้เปิดแอปนาน 7 วัน
            การติดตั้งลงหน้าจอโฮมช่วยป้องกันปัญหานี้
          </p>
          <ol className="card-panel thai-body" style={{ paddingLeft: 'var(--space-5)' }}>
            <li>แตะปุ่ม "แชร์" (สี่เหลี่ยมมีลูกศรชี้ขึ้น) แถบล่างของ Safari</li>
            <li>เลื่อนหาแล้วแตะ "เพิ่มลงหน้าจอโฮม" (Add to Home Screen)</li>
            <li>แตะ "เพิ่ม" มุมขวาบน</li>
            <li>เปิดแอปจากไอคอนในหน้าจอโฮมแทนที่จะเปิดผ่าน Safari ต่อไป</li>
          </ol>
          <button
            className="btn"
            style={{ marginTop: 'var(--space-5)', width: '100%' }}
            onClick={async () => {
              const ok = await requestPersistentStorage();
              setPersistResult(ok);
            }}
          >
            ขอพื้นที่เก็บข้อมูลแบบถาวร
          </button>
          {persistResult !== null && (
            <p className="thai-body" style={{ color: persistResult ? 'var(--ink)' : 'var(--warn)', marginTop: 'var(--space-2)' }}>
              {persistResult
                ? 'เบราว์เซอร์อนุญาตให้เก็บข้อมูลแบบถาวรแล้ว'
                : 'เบราว์เซอร์ยังไม่ยืนยัน — ยังไงก็ควร export/backup เป็นระยะ'}
            </p>
          )}
          <button className="btn btn-primary" style={{ marginTop: 'var(--space-7)' }} onClick={finish}>
            เริ่มใช้งาน
          </button>
        </section>
      )}
    </div>
  );
}
