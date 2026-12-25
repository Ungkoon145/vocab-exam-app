#!/usr/bin/env node
// Bundles data/words/*.json and data/roots/*.json into two flat arrays
// consumed by the app's content layer (src/content). Run before build/dev.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function bundle(srcDir, outFile) {
  const dir = join(root, srcDir);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const items = files.map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(items, null, 2) + '\n');
  console.log(`wrote ${items.length} items -> ${outFile}`);
}

bundle('data/words', join(root, 'app/public/data/words.json'));
bundle('data/roots', join(root, 'app/public/data/roots.json'));
