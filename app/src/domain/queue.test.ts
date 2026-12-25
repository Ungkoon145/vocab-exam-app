import { describe, it, expect } from 'vitest';
import { planToday, queueAfter, queueBefore } from './queue';
import { initialSrsState } from './srs';

const now = new Date('2026-01-02T05:00:00.000Z');
const words = Array.from({ length: 50 }, (_, i) => ({ id: `w${i}`, examTags: [i % 2 ? 'SAT' : 'TBAT'] }));
const card = (wordId: string, dueAt: string) => ({ ...initialSrsState(dueAt), wordId });
const base = { words, cards: [], logs: [], examFields: [], dailyGoal: 15, today: '2026-01-02', now };

describe('planToday', () => {
  it('starts a new learner on the daily goal, not all 50 words', () => {
    expect(planToday(base)).toMatchObject({ due: [], fresh: words.slice(0, 15).map((w) => w.id) });
  });
  it('does not count untouched cards from an older version as reviews', () => {
    const cards = words.map((w) => card(w.id, '2026-01-01T00:00:00.000Z'));
    expect(planToday({ ...base, cards }).due).toEqual([]);
  });
  it('offers new words only from the chosen exams, but keeps every due review', () => {
    const logs = [{ wordId: 'w0', localDay: '2026-01-01', gradedAt: '2026-01-01T05:00:00.000Z' }];
    const plan = planToday({ ...base, examFields: ['SAT'], cards: [card('w0', '2026-01-02T00:00:00.000Z')], logs });
    expect(plan.due).toEqual(['w0']);
    expect(plan.fresh.every((id) => Number(id.slice(1)) % 2 === 1)).toBe(true);
  });
  it('subtracts words first met today, and only those', () => {
    const logs = [
      { wordId: 'w0', localDay: '2026-01-02', gradedAt: '2026-01-02T04:00:00.000Z' },
      { wordId: 'w0', localDay: '2026-01-02', gradedAt: '2026-01-02T04:01:00.000Z' },
      { wordId: 'w1', localDay: '2026-01-02', gradedAt: '2026-01-02T04:00:00.000Z' },
      { wordId: 'w1', localDay: '2026-01-01', gradedAt: '2026-01-01T04:00:00.000Z' },
    ];
    expect(planToday({ ...base, logs }).fresh).toHaveLength(14);
  });
});

describe('session queue', () => {
  it('"again" on the last card brings it back instead of running off the end', () => {
    const q = queueAfter(['a', 'b'], 'b', 'again');
    expect(q[2]).toBe('b');
    expect(queueBefore(q, 'again')).toEqual(['a', 'b']);
  });
  it('other grades leave the queue alone', () => {
    expect(queueAfter(['a'], 'a', 'good')).toEqual(['a']);
    expect(queueBefore(['a'], 'good')).toEqual(['a']);
  });
});
