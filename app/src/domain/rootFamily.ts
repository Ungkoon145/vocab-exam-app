import type { RootEntry, WordEntry } from '../content/types';
import type { CardSrsState } from './srs';

/** Where the learner stands with one word of a root's family. */
export type FamilyStatus = 'known' | 'learning' | 'not-in-bank';

export interface RootFamilyWord {
  word: string;
  /** Set when the word is in the bank, so its page can be opened. */
  wordId: string | null;
  relationTh: string;
  status: FamilyStatus;
}

/**
 * Every word that hangs off a root: bank words built on it first, then the
 * relatives listed on the root entry. "Known" means the latest answer was not
 * "again" — the same rule the scheduler uses for a streak.
 */
export function rootFamily(
  root: RootEntry,
  words: WordEntry[],
  cards: ReadonlyMap<string, Pick<CardSrsState, 'streak'>>,
): RootFamilyWord[] {
  const byHeadword = new Map(words.map((w) => [w.headword.toLowerCase(), w]));
  const listed = new Map(root.family.map((m) => [m.word.toLowerCase(), m]));

  const entry = (word: string, relationTh: string, inBank?: WordEntry): RootFamilyWord => ({
    word,
    wordId: inBank?.id ?? null,
    relationTh,
    status: !inBank ? 'not-in-bank' : (cards.get(inBank.id)?.streak ?? 0) > 0 ? 'known' : 'learning',
  });

  const built = words.filter((w) => w.etymology.morphemes.some((m) => m.rootId === root.id));
  const builtIds = new Set(built.map((w) => w.id));
  return [
    ...built.map((w) => entry(w.headword, listed.get(w.headword.toLowerCase())?.relationTh ?? w.etymology.summaryTh, w)),
    ...root.family
      .map((m) => entry(m.word, m.relationTh, byHeadword.get(m.word.toLowerCase())))
      .filter((m) => !m.wordId || !builtIds.has(m.wordId)),
  ];
}

export function countKnown(family: RootFamilyWord[]): { known: number; inBank: number } {
  const inBank = family.filter((m) => m.status !== 'not-in-bank');
  return { known: inBank.filter((m) => m.status === 'known').length, inBank: inBank.length };
}
