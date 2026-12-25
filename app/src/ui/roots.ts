import type { RootEntry, WordEntry } from '../content/types';

/** "speciō (I look at); specere (infinitive)" -> "speciō" */
export const shortForm = (r: RootEntry) => r.form.split(/[(;]/)[0].trim();

export const wordsWithRoot = (words: WordEntry[], rootId: string) =>
  words.filter((w) => w.etymology.morphemes.some((m) => m.rootId === rootId));
