/**
 * Core content schema for the vocabulary app.
 *
 * Layer: CONTENT (per master-prompt §8 layered architecture).
 * These types describe the on-disk JSON shape produced by the content
 * pipeline (word list -> fetch -> structure -> draft TH -> validate ->
 * human review -> build pack). The DOMAIN layer (FSRS scheduling state,
 * per-sense/per-skill memory) and STORAGE layer (Dexie tables) are
 * separate and are NOT defined in this file.
 *
 * Non-negotiable rules this schema exists to enforce (see validator):
 *  - No etymology fact may be invented from model memory. Every fact
 *    must trace to a real source, recorded in `sources`.
 *  - Missing information is `null`, never guessed.
 *  - Reconstructed forms (e.g. Proto-Indo-European) carry a leading `*`.
 *  - Mnemonics are kept structurally separate from attested etymology.
 */

/** Exams this app currently prepares learners for. */
export type ExamTag = "SAT" | "TOEFL" | "IELTS" | "TBAT" | "CUAAT";

/** How well-established a given etymological fact is. */
export type EtymologyConfidence =
  | "attested" // directly attested in historical sources
  | "reconstructed" // a reconstructed form, e.g. PIE *steh2- (must carry a leading *)
  | "disputed" // sources disagree, or a source itself flags it as uncertain
  | "unknown"; // not established; do not guess

/** A single step in a word's journey from an older language/form to the next. */
export interface EtymologyJourneyStep {
  /** Language or stage name, e.g. "Latin", "Old French", "Middle English". */
  language: string;
  /** The form in that language/stage. Prefix with `*` if reconstructed. */
  form: string;
  /** Gloss (meaning) of the form at that stage, in English. */
  gloss: string;
  /** Approximate period/date this form is attested from, or null if unknown. */
  period: string | null;
  /** How this form relates to the previous step in the journey. */
  relation: "inherited" | "borrowed" | "derived" | "compound" | "cognate-with";
}

/** One morpheme chip (prefix / root / suffix) shown in the layer-1 UI. */
export interface Morpheme {
  /** Stable id of the root this morpheme belongs to, for linking to a root page.
   *  null for morphemes that are not modeled as first-class roots (most suffixes). */
  rootId: string | null;
  type: "prefix" | "root" | "suffix" | "connecting-vowel";
  /** The surface form as it appears inside this specific word, e.g. "co-", "-ent". */
  surfaceForm: string;
  /** Source language of the morpheme. */
  sourceLanguage: string;
  /** Meaning of the morpheme, in English. */
  meaning: string;
}

/** A same-root family member — a different English word sharing the same root. */
export interface FamilyMember {
  word: string;
  /** How this word relates to the root, in plain English, e.g. "re- + volvere, 'to roll'". */
  relationTh: string;
}

/** A word that LOOKS related (shares letters / sounds similar) but is NOT, per sources. */
export interface FalseFamilyMember {
  word: string;
  /** Why it is NOT related, in Thai, for the learner-facing UI. */
  reasonTh: string;
}

/** A bibliographic source backing an etymological or definitional claim. */
export interface Source {
  name: string;
  url: string;
  license: string;
  retrievedAt: string; // ISO 8601 date
}

export interface Etymology {
  /** 1-2 sentence Thai summary of the morpheme breakdown (layer 1). */
  summaryTh: string;
  morphemes: Morpheme[];
  /** Chronological journey of the word's form across languages (layer 2). */
  journey: EtymologyJourneyStep[];
  /** 1-2 sentence Thai description of how the meaning shifted over time, or null. */
  semanticShiftTh: string | null;
  /** True same-root relatives (layer 3 / root page). */
  family: FamilyMember[];
  /** Independently-inherited cognates in other branches (e.g. native English
   *  "stand" vs. Latin-derived "substantial"), sharing an ancestor but not
   *  borrowed from one another. Separate from `family` because the UI must
   *  not imply these were "derived" from the Latin/Greek root directly. */
  cognates: FamilyMember[];
  /** Words that look related but are not, per sources. Empty array (not
   *  omitted) when none is evidenced — never invented to fill the slot. */
  falseFamily: FalseFamilyMember[];
  /** If a mnemonic device is used in the UI, it lives in a separate field
   *  (see WordEntry.mnemonicTh) and must never be merged into this object,
   *  so real etymology and invented memory aids can never be confused. */
  confidence: EtymologyConfidence;
  sources: Source[];
}

export type PartOfSpeech =
  | "noun"
  | "verb"
  | "adjective"
  | "adverb"
  | "combining-form"
  | "suffix"
  | "prefix";

export interface Sense {
  partOfSpeech: PartOfSpeech;
  /** English definition, written fresh (never copied from a dictionary). */
  defEn: string;
  /** Thai meaning, drafted fresh. */
  meaningTh: string;
  /** An original example sentence containing the headword. Validator checks this. */
  example: string;
  /** Common collocations, if any (e.g. "substantial amount"). */
  collocations: string[];
}

/** A root/stem page — the layer-3 destination morphemes link to via rootId. */
export interface RootEntry {
  id: string; // e.g. "la-velle", "grc-bakterion"
  /** The citation form of the root, e.g. "velle", "haerēre", "βακτήριον". */
  form: string;
  sourceLanguage: string;
  meaning: string;
  meaningTh: string;
  /** Known assimilation/variant surface forms, e.g. in- -> im-/il-/ir-. Empty if none. */
  variants: string[];
  family: FamilyMember[];
  falseFamily: FalseFamilyMember[];
  confidence: EtymologyConfidence;
  sources: Source[];
}

/** A hand-written sentence with `____` blanks. Two-blank options are "a … b". */
export interface ContextQuestion {
  id: string;
  type: "context" | "two-blank";
  text: string;
  options: { text: string; correct: boolean }[];
}

export interface WordEntry {
  /** Permanent, stable identifier. Never reused or reassigned; if two
   *  entries are merged, add an entry to redirects.json instead of
   *  deleting an id. */
  id: string;
  headword: string;
  /** IPA, General American unless noted otherwise in a comment at point of use. */
  ipa: string;
  examTags: ExamTag[];
  senses: Sense[];
  etymology: Etymology;
  questions: ContextQuestion[];
  /** Separate from etymology on purpose (see Etymology.confidence doc comment).
   *  null when no mnemonic is used for this word. */
  mnemonicTh: string | null;
  /** For nouns with an irregular/learned plural (common in TBAT science
   *  vocabulary, e.g. bacterium -> bacteria). null for regular/inapplicable. */
  irregularPlural: string | null;
  /** draft = researched by Claude, not yet human-reviewed.
   *  reviewed = user has checked content accuracy.
   *  published = cleared for the public build. */
  status: "draft" | "reviewed" | "published";
}

/** Maps a retired word id to its replacement, so permanent ids are never reused. */
export interface Redirect {
  from: string;
  to: string;
}
