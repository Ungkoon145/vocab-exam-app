// Content layer: read-only access to word/root content bundled at build time.
// Never mutated at runtime — user progress lives entirely in the storage layer.
import type { WordEntry, RootEntry } from './types';

let wordsCache: WordEntry[] | null = null;
let rootsCache: RootEntry[] | null = null;

async function loadJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load content: ${path} (${res.status})`);
  return res.json() as Promise<T>;
}

export async function getAllWords(): Promise<WordEntry[]> {
  if (!wordsCache) {
    wordsCache = await loadJson<WordEntry[]>(`${import.meta.env.BASE_URL}data/words.json`);
  }
  return wordsCache;
}

export async function getAllRoots(): Promise<RootEntry[]> {
  if (!rootsCache) {
    rootsCache = await loadJson<RootEntry[]>(`${import.meta.env.BASE_URL}data/roots.json`);
  }
  return rootsCache;
}

export async function getWordById(id: string): Promise<WordEntry | undefined> {
  const words = await getAllWords();
  return words.find((w) => w.id === id);
}

export async function getRootById(id: string): Promise<RootEntry | undefined> {
  const roots = await getAllRoots();
  return roots.find((r) => r.id === id);
}
