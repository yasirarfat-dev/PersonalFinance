#!/usr/bin/env node
// G-QA-02: every F-, D-, A-, Q-, R-, G- ID referenced in docs/ is defined, and no feature is `verified` without evidence.
// Usage: pnpm docs:check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const docs = new URL('../../docs/', import.meta.url).pathname;
const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : name.endsWith('.md') ? [path] : [];
  });

const all = files(docs).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const corpus = all.map((f) => f.text).join('\n');
const problems = [];

// Definitions: headings (### F-CAP-01 · …), table rows (| D-001 |), and bold table cells.
const defined = new Set(
  [
    ...corpus.matchAll(
      /(?:^#{2,4} |^\| ?\*{0,2})((?:F-[A-Z0-9]+|G-[A-Z0-9]+)-\d{2}|[DAQR]-\d{2,3}|PF-\d{2}|RQ-\d{3})\b/gm,
    ),
  ].map((m) => m[1]),
);
const referenced = new Set(
  [...corpus.matchAll(/(?<![A-Z0-9"-])((?:F-[A-Z0-9]+|G-[A-Z0-9]+)-\d{2}|[DAQR]-\d{2,3})(?![\w"-])/g)].map((m) => m[1]),
);
// IDs inside double quotes are examples, not references (e.g. a log quoting a regex false positive).
for (const id of referenced) if (!defined.has(id)) problems.push(`Referenced but not defined: ${id}`);

const features = all.find((f) => f.path.endsWith('features.md'));
for (const line of features?.text.split('\n') ?? []) {
  const cells = line.split('|').map((c) => c.trim());
  if (/^F-[A-Z0-9]+-\d{2}$/.test(cells[1] ?? '') && cells[7] === 'verified' && !/evidence\//.test(cells[8] ?? '')) {
    problems.push(`${cells[1]} is verified without an evidence link`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\ndocs check failed: ${problems.length} problem(s).`);
  process.exit(1);
}
console.log(
  `docs check passed: ${all.length} files, ${referenced.size} IDs referenced, all defined; no unevidenced "verified".`,
);
