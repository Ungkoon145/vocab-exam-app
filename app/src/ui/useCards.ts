import { useEffect, useState } from 'react';
import { db, type CardRow } from '../storage/db';

// Last loaded value, shown at once on return so the page keeps its height and
// scroll position while the fresh read comes in.
let cached: ReadonlyMap<string, CardRow> | null = null;

/** Review state by word id, or null while loading for the first time. */
export function useCards(): ReadonlyMap<string, CardRow> | null {
  const [cards, setCards] = useState(cached);
  useEffect(() => {
    let cancelled = false;
    db.cards.toArray().then((rows) => {
      cached = new Map(rows.map((c) => [c.wordId, c]));
      if (!cancelled) setCards(cached);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return cards;
}
