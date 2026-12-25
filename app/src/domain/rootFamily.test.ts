import { describe, expect, it } from 'vitest';
import type { RootEntry, WordEntry } from '../content/types';
import rootsJson from '../../public/data/roots.json';
import wordsJson from '../../public/data/words.json';
import { countKnown, rootFamily } from './rootFamily';

const roots = rootsJson as unknown as RootEntry[];
const words = wordsJson as unknown as WordEntry[];
const root = (id: string) => roots.find((r) => r.id === id)!;

describe('rootFamily', () => {
  it('includes bank words built on the root even when the root entry does not list them', () => {
    const family = rootFamily(root('la-stare'), words, new Map());
    expect(family.find((m) => m.word === 'substantial')).toMatchObject({ wordId: 'en-substantial', status: 'learning' });
    expect(family.map((m) => m.word)).toContain('circumstance');
  });

  it('lists a word once when it is both in the bank and on the root entry', () => {
    const family = rootFamily(root('la-bene'), words, new Map());
    expect(family.filter((m) => m.word === 'benevolent')).toHaveLength(1);
  });

  it('counts a word as known only after a non-"again" answer', () => {
    const at = (streak: number) => countKnown(rootFamily(root('la-bene'), words, new Map([['en-benevolent', { streak }]])));
    expect(at(0)).toEqual({ known: 0, inBank: 2 });
    expect(at(2)).toEqual({ known: 1, inBank: 2 });
  });

  it('every morpheme that links to a root points at one that exists', () => {
    for (const w of words) for (const m of w.etymology.morphemes) if (m.rootId) expect(root(m.rootId)).toBeDefined();
  });
});
