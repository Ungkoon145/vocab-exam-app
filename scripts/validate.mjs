#!/usr/bin/env node
/**
 * Content validator for the vocab app's word/root JSON data.
 *
 * This is a runnable mirror of the rules defined in src/schema/types.ts.
 * It is intentionally dependency-free plain JS so it can run with only
 * `node` installed, before any bundler/build tooling exists for the app
 * itself. The TypeScript types remain the documented source of truth for
 * shape; this script is the enforcement mirror of that shape's rules.
 *
 * Usage:
 *   node scripts/validate.mjs <wordsDir> <rootsDir>
 *
 * Exit code 0 = all checks passed. Exit code 1 = at least one check failed
 * (all failures are collected and printed, not just the first).
 *
 * Checks performed (master-prompt content-integrity rules):
 *   1. No duplicate word ids.
 *   2. No duplicate root ids.
 *   3. Every sense has a non-empty Thai translation (meaningTh).
 *   4. Every morpheme's rootId (if not null) resolves to a real root entry.
 *   5. Every example sentence contains its word's headword (case-insensitive).
 *   6. Every word and every root has at least one source.
 *   7. Reconstructed-language forms (journey steps whose language starts
 *      with "Proto-", and any root form marked confidence "reconstructed")
 *      must be prefixed with "*".
 *   8. Any question bank entries (if present) have exactly one correct answer.
 *  10. Question blanks match their options; options differ; text does not contain the answer.
 *   9. Required enum fields (confidence, status, partOfSpeech, relation) hold
 *      only known values.
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const VALID_CONFIDENCE = new Set(["attested", "reconstructed", "disputed", "unknown"]);
const VALID_STATUS = new Set(["draft", "reviewed", "published"]);
const VALID_POS = new Set([
  "noun", "verb", "adjective", "adverb", "combining-form", "suffix", "prefix",
]);
const VALID_RELATION = new Set([
  "inherited", "borrowed", "derived", "compound", "cognate-with",
]);

function loadJsonDir(dir) {
  let files;
  try {
    files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  } catch (e) {
    return [];
  }
  return files.map((f) => {
    const full = path.join(dir, f);
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(full, "utf8"));
    } catch (e) {
      return { __file: full, __parseError: String(e.message) };
    }
    parsed.__file = full;
    return parsed;
  });
}

function validate(wordsDir, rootsDir) {
  const errors = [];
  const words = loadJsonDir(wordsDir);
  const roots = loadJsonDir(rootsDir);

  for (const w of words) {
    if (w.__parseError) errors.push(`${w.__file}: invalid JSON (${w.__parseError})`);
  }
  for (const r of roots) {
    if (r.__parseError) errors.push(`${r.__file}: invalid JSON (${r.__parseError})`);
  }
  const validWords = words.filter((w) => !w.__parseError);
  const validRoots = roots.filter((r) => !r.__parseError);

  // 1. No duplicate word ids.
  const wordIdSeen = new Map();
  for (const w of validWords) {
    if (!w.id) { errors.push(`${w.__file}: missing required field "id"`); continue; }
    if (wordIdSeen.has(w.id)) {
      errors.push(`Duplicate word id "${w.id}" in ${w.__file} and ${wordIdSeen.get(w.id)}`);
    } else {
      wordIdSeen.set(w.id, w.__file);
    }
  }

  // 2. No duplicate root ids.
  const rootIdSeen = new Map();
  const rootIndex = new Map();
  for (const r of validRoots) {
    if (!r.id) { errors.push(`${r.__file}: missing required field "id"`); continue; }
    if (rootIdSeen.has(r.id)) {
      errors.push(`Duplicate root id "${r.id}" in ${r.__file} and ${rootIdSeen.get(r.id)}`);
    } else {
      rootIdSeen.set(r.id, r.__file);
      rootIndex.set(r.id, r);
    }
  }

  for (const w of validWords) {
    const where = `${w.__file} (${w.id ?? "?"})`;

    // 3. Every sense has a non-empty Thai translation.
    if (!Array.isArray(w.senses) || w.senses.length === 0) {
      errors.push(`${where}: must have at least one sense`);
    } else {
      w.senses.forEach((s, i) => {
        if (!s.meaningTh || !s.meaningTh.trim()) {
          errors.push(`${where}: sense[${i}] is missing a Thai translation (meaningTh)`);
        }
        if (!VALID_POS.has(s.partOfSpeech)) {
          errors.push(`${where}: sense[${i}] has invalid partOfSpeech "${s.partOfSpeech}"`);
        }
        // 5. Example sentence must contain the headword.
        if (!s.example || !w.headword ||
            !s.example.toLowerCase().includes(w.headword.toLowerCase())) {
          errors.push(`${where}: sense[${i}] example does not contain the headword "${w.headword}"`);
        }
      });
    }

    // 4. Every morpheme rootId resolves to a real root.
    const morphemes = w.etymology?.morphemes ?? [];
    for (const m of morphemes) {
      if (m.rootId !== null && m.rootId !== undefined && !rootIndex.has(m.rootId)) {
        errors.push(`${where}: morpheme rootId "${m.rootId}" does not resolve to any root entry`);
      }
    }

    // 6. Must have at least one source.
    if (!Array.isArray(w.etymology?.sources) || w.etymology.sources.length === 0) {
      errors.push(`${where}: etymology.sources must be a non-empty array`);
    }

    // 7. Reconstructed forms must carry a leading "*".
    for (const step of w.etymology?.journey ?? []) {
      if (typeof step.language === "string" && step.language.startsWith("Proto-")) {
        if (typeof step.form !== "string" || !step.form.startsWith("*")) {
          errors.push(`${where}: journey step in "${step.language}" ("${step.form}") is a reconstructed form and must start with "*"`);
        }
      }
      if (step.relation && !VALID_RELATION.has(step.relation)) {
        errors.push(`${where}: journey step has invalid relation "${step.relation}"`);
      }
    }

    // 9. Enum checks.
    if (w.etymology?.confidence && !VALID_CONFIDENCE.has(w.etymology.confidence)) {
      errors.push(`${where}: invalid etymology.confidence "${w.etymology.confidence}"`);
    }
    if (w.status && !VALID_STATUS.has(w.status)) {
      errors.push(`${where}: invalid status "${w.status}"`);
    }

    // 8. Question bank (not yet populated before Phase 4, but checked if present).
    for (const q of w.questions ?? []) {
      const correctCount = (q.options ?? []).filter((o) => o.correct === true).length;
      if (correctCount !== 1) {
        errors.push(`${where}: question "${q.id ?? "?"}" has ${correctCount} correct answers (must be exactly 1)`);
      }
      // 10. The blanks must match the options, and no option may appear twice.
      if (q.type) {
        const texts = (q.options ?? []).map((o) => o.text);
        const blanks = (q.text ?? "").split("____").length - 1;
        const wanted = q.type === "two-blank" ? 2 : 1;
        if (blanks !== wanted) errors.push(`${where}: question "${q.id}" has ${blanks} blanks (expected ${wanted})`);
        if (new Set(texts).size !== texts.length || texts.length < 3) errors.push(`${where}: question "${q.id}" needs at least 3 different options`);
        if (texts.some((t) => t.split(" … ").length !== wanted)) errors.push(`${where}: question "${q.id}" has an option that does not fill ${wanted} blank(s)`);
        if (q.text.toLowerCase().includes(w.headword.toLowerCase())) errors.push(`${where}: question "${q.id}" gives away the answer`);
      }
    }
  }

  for (const r of validRoots) {
    const where = `${r.__file} (${r.id ?? "?"})`;
    if (!Array.isArray(r.sources) || r.sources.length === 0) {
      errors.push(`${where}: root sources must be a non-empty array`);
    }
    if (r.confidence && !VALID_CONFIDENCE.has(r.confidence)) {
      errors.push(`${where}: invalid confidence "${r.confidence}"`);
    }
    if (r.confidence === "reconstructed" && !(typeof r.form === "string" && r.form.startsWith("*"))) {
      errors.push(`${where}: confidence is "reconstructed" but form "${r.form}" does not start with "*"`);
    }
  }

  return errors;
}

const [, , wordsDirArg, rootsDirArg] = process.argv;
if (!wordsDirArg || !rootsDirArg) {
  console.error("Usage: node scripts/validate.mjs <wordsDir> <rootsDir>");
  process.exit(2);
}

const errors = validate(wordsDirArg, rootsDirArg);
if (errors.length === 0) {
  console.log(`PASS — 0 errors (words: ${wordsDirArg}, roots: ${rootsDirArg})`);
  process.exit(0);
} else {
  console.log(`FAIL — ${errors.length} error(s):`);
  for (const e of errors) console.log(" - " + e);
  process.exit(1);
}
