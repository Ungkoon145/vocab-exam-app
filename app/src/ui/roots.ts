import type { RootEntry } from '../content/types';

/** "speciō (I look at); specere (infinitive)" -> "speciō" */
export const shortForm = (r: RootEntry) => r.form.split(/[(;]/)[0].trim();
