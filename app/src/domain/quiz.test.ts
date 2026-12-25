import { describe, it, expect } from 'vitest';
import type { ExamTag, WordEntry } from '../content/types';
import { seededRng } from './clock';
import { buildPractice, exercisesFor, isSpellingCorrect } from './quiz';

const words = Object.values(import.meta.glob<WordEntry>('../../../data/words/*.json', { eager: true, import: 'default' }));
const EXAMS: ExamTag[] = ['SAT', 'TOEFL', 'IELTS', 'TBAT', 'CUAAT'];

describe('exercise generator', () => {
  it('bundles 50 words', () => expect(words).toHaveLength(50));

  it('every word has a usable exercise for each of its exams, with exactly one right answer', () => {
    for (let seed = 0; seed < 40; seed++) {
      const rng = seededRng(seed);
      for (const w of words) for (const exam of w.examTags) {
        const list = exercisesFor(w, words, exam, rng, false);
        expect(list.length, `${w.id} ${exam}`).toBeGreaterThan(0);
        for (const e of list) {
          const where = `${w.id} ${exam} ${e.type}`;
          if (e.options) {
            const texts = e.options.map((o) => o.text);
            expect(e.options.filter((o) => o.correct).map((o) => o.text), where).toEqual([e.answer]);
            expect(new Set(texts).size, where).toBe(texts.length);
            expect(texts.length, where).toBeGreaterThanOrEqual(3);
          } else {
            expect(isSpellingCorrect(e.answer, e.answer)).toBe(true);
          }
          // What is on screen must not contain the answer (or, for a typed answer, the word).
          expect(`${e.prompt} ${e.detail ?? ''}`.toLowerCase(), where).not.toContain(e.answer.toLowerCase());
        }
      }
    }
  });

  it('covers every exercise type and does not repeat a word in a round', () => {
    const types = new Set<string>();
    for (const exam of EXAMS) {
      for (let seed = 0; seed < 20; seed++) {
        const round = buildPractice(words, exam, new Set(), 10, seededRng(seed), true);
        expect(round).toHaveLength(10);
        expect(new Set(round.map((e) => e.wordId)).size).toBe(10);
        round.forEach((e) => types.add(e.type));
      }
    }
    expect([...types].sort()).toEqual(['collocation', 'complete', 'context', 'listen', 'paraphrase', 'part', 'plural', 'term', 'two-blank']);
  });

  it('puts words already studied first', () => {
    const seen = new Set(words.filter((w) => w.examTags.includes('SAT')).slice(0, 3).map((w) => w.id));
    const round = buildPractice(words, 'SAT', seen, 3, seededRng(1), false);
    expect(new Set(round.map((e) => e.wordId))).toEqual(seen);
  });

  it('is forgiving about form but not about spelling', () => {
    expect(isSpellingCorrect('  Homoeostasis ', 'homeostasis')).toBe(true);
    expect(isSpellingCorrect('photo‑synthesis', 'photosynthesis')).toBe(true);
    expect(isSpellingCorrect('colour', 'color')).toBe(true);
    expect(isSpellingCorrect('benifit', 'benefit')).toBe(false);
    expect(isSpellingCorrect('', 'benefit')).toBe(false);
  });
});
