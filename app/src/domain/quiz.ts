// Pure exercise generator: one exam-style exercise at a time, always with
// exactly one right answer. Randomness is injected.
import type { ExamTag, Morpheme, WordEntry } from '../content/types';
import type { Rng } from './clock';

export type ExerciseType =
  | 'context' | 'two-blank' // one or two gaps in a sentence
  | 'paraphrase' | 'collocation' | 'listen'
  | 'complete'
  | 'term' | 'part' | 'plural';

export interface Exercise {
  type: ExerciseType;
  wordId: string;
  prompt: string;
  /** Extra English line, e.g. the definition for a collocation. */
  detail: string | null;
  /** null = the learner types the answer. */
  options: { text: string; correct: boolean }[] | null;
  answer: string;
}

const BLANK = '____';

/** Words close enough in meaning that one must never be a distractor for another. */
const NEAR_SYNONYMS = [
  ['benevolent', 'magnanimous'],
  ['eloquent', 'loquacious'],
  ['provoke', 'induce'],
  ['predict', 'infer'],
  ['contribute', 'distribute'],
  ['circumlocution', 'soliloquy'],
];
const tooClose = (a: string, b: string) => NEAR_SYNONYMS.some((g) => g.includes(a) && g.includes(b));

/** Same idea for word parts: glosses sharing a key are treated as equal. */
const GLOSS_KEYS: Record<string, string> = {
  speak: 'say', talk: 'say', say: 'say', call: 'say', voice: 'say',
  put: 'put', place: 'put', placing: 'put', stand: 'put', standing: 'put', state: 'put',
  pull: 'pull', draw: 'pull', drag: 'pull', lead: 'pull',
  go: 'go', come: 'go', yield: 'go', follow: 'go', carry: 'go', bear: 'go',
  out: 'away', away: 'away', apart: 'away', loosen: 'away', loosening: 'away',
  above: 'over', over: 'over', across: 'over', through: 'over',
  give: 'give', bestow: 'give', impart: 'give',
  into: 'in', in: 'in', between: 'in', before: 'front', front: 'front', towards: 'front',
  mind: 'mind', soul: 'mind', life: 'mind', equal: 'same', same: 'same', similar: 'same',
  great: 'good', well: 'good', good: 'good', grain: 'core', kernel: 'core', core: 'core',
};
const FILLER = new Set(['to', 'a', 'the', 'of', 'at', 'for', 'or', 'with', 'something', 'originally', 'up']);
const glossKeys = (m: string) => (m.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !FILLER.has(w)).map((w) => GLOSS_KEYS[w] ?? w);

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const choice = (right: string, wrong: string[], rng: Rng) =>
  shuffle([{ text: right, correct: true }, ...wrong.map((text) => ({ text, correct: false }))], rng);

/** Same part of speech (so grammar gives nothing away), same exam first. */
function distractors(word: WordEntry, all: WordEntry[], exam: ExamTag, rng: Rng): WordEntry[] {
  const pool = shuffle(all, rng).filter(
    (w) => w.id !== word.id && w.senses[0].partOfSpeech === word.senses[0].partOfSpeech && !tooClose(w.headword, word.headword),
  );
  return [...pool.filter((w) => w.examTags.includes(exam)), ...pool.filter((w) => !w.examTags.includes(exam))].slice(0, 3);
}

const wholeWord = (headword: string, flags = 'i') => new RegExp(`\\b${headword}\\b`, flags);

/** Every exercise this word can offer for this exam. */
export function exercisesFor(word: WordEntry, all: WordEntry[], exam: ExamTag, rng: Rng, canSpeak: boolean): Exercise[] {
  const { headword, senses: [sense], etymology } = word;
  const out: Exercise[] = [];
  const add = (e: Omit<Exercise, 'wordId'>) => out.push({ wordId: word.id, ...e });

  if (exam === 'SAT' || exam === 'CUAAT') {
    for (const q of word.questions) {
      if (q.type === 'two-blank' && exam !== 'CUAAT') continue;
      add({ type: q.type, prompt: q.text, detail: null, options: shuffle(q.options, rng), answer: q.options.find((o) => o.correct)!.text });
    }
  }

  if (exam === 'TOEFL' && wholeWord(headword).test(sense.example)) {
    const shown = headword.length <= 6 ? 2 : 3;
    const gap = headword.slice(0, shown) + '_'.repeat(headword.length - shown);
    add({ type: 'complete', prompt: sense.example.replace(wholeWord(headword, 'gi'), gap), detail: null, options: null, answer: headword });
  }

  if (exam === 'IELTS') {
    const others = distractors(word, all, exam, rng);
    if (others.length >= 2) {
      add({ type: 'paraphrase', prompt: sense.example, detail: headword, options: choice(sense.defEn, others.map((w) => w.senses[0].defEn), rng), answer: sense.defEn });
    }
    const phrases = sense.collocations.filter((c) => wholeWord(headword).test(c) && c.toLowerCase() !== headword);
    if (phrases.length > 0) {
      const phrase = phrases[Math.floor(rng.next() * phrases.length)];
      add({ type: 'collocation', prompt: phrase.replace(wholeWord(headword), headword[0] + BLANK), detail: sense.defEn, options: null, answer: headword });
    }
    if (canSpeak) add({ type: 'listen', prompt: '', detail: null, options: null, answer: headword });
  }

  if (exam === 'TBAT') {
    const others = distractors(word, all, exam, rng);
    if (others.length >= 2) {
      add({ type: 'term', prompt: sense.defEn, detail: null, options: choice(headword, others.map((w) => w.headword), rng), answer: headword });
    }
    // "in-" meaning "in" would answer itself.
    const parts = etymology.morphemes.filter(
      (m) => (m.type === 'prefix' || m.type === 'root') && !m.meaning.toLowerCase().split(/[^a-z]+/).includes(m.surfaceForm.replace(/-/g, '')),
    );
    if (parts.length > 0) {
      const part = parts[Math.floor(rng.next() * parts.length)];
      const wrong = partDistractors(part, all, rng);
      if (wrong.length >= 2) {
        add({ type: 'part', prompt: headword, detail: part.surfaceForm, options: choice(part.meaning, wrong, rng), answer: part.meaning });
      }
    }
    if (word.irregularPlural) add({ type: 'plural', prompt: headword, detail: sense.defEn, options: null, answer: word.irregularPlural });
  }
  return out;
}

function partDistractors(part: Morpheme, all: WordEntry[], rng: Rng): string[] {
  const taken = new Set(glossKeys(part.meaning));
  const out: string[] = [];
  for (const m of shuffle(all.flatMap((w) => w.etymology.morphemes), rng)) {
    if (m.type !== 'prefix' && m.type !== 'root') continue;
    const keys = glossKeys(m.meaning);
    if (keys.length === 0 || keys.some((k) => taken.has(k))) continue;
    keys.forEach((k) => taken.add(k));
    out.push(m.meaning);
    if (out.length === 3) break;
  }
  return out;
}

/** A practice round: one exercise per word, words already studied first, and
 * the exercise types kept in balance. */
export function buildPractice(all: WordEntry[], exam: ExamTag, seen: Set<string>, count: number, rng: Rng, canSpeak: boolean): Exercise[] {
  const tagged = shuffle(all.filter((w) => w.examTags.includes(exam)), rng);
  const ordered = [...tagged.filter((w) => seen.has(w.id)), ...tagged.filter((w) => !seen.has(w.id))];
  const used = new Map<ExerciseType, number>();
  const round: Exercise[] = [];
  for (const word of ordered) {
    if (round.length === count) break;
    const options = shuffle(exercisesFor(word, all, exam, rng, canSpeak), rng);
    options.sort((a, b) => (used.get(a.type) ?? 0) - (used.get(b.type) ?? 0));
    const pick = options[0];
    if (!pick) continue;
    used.set(pick.type, (used.get(pick.type) ?? 0) + 1);
    round.push(pick);
  }
  return round;
}

/** Ignores case, spaces, hyphens, quote style, and UK/US spelling. */
function canonical(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/[\s\-‐-―'‘’"“”.]/g, '')
    .replace(/ae/g, 'e').replace(/oe/g, 'e')
    .replace(/is(e|ed|es|ing|ation)$/, 'iz$1').replace(/yse$/, 'yze')
    .replace(/our/g, 'or').replace(/tre$/, 'ter');
}

export const isSpellingCorrect = (typed: string, answer: string) => canonical(typed) === canonical(answer);
