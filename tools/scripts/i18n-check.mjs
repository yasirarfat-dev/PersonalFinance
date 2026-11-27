#!/usr/bin/env node
// G-L10N-01: every shipped locale has exactly the keys of the English source catalogs, and every message parses as ICU.
// Usage: pnpm i18n:check
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from '@formatjs/icu-messageformat-parser';

const root = new URL('../../packages/i18n/locales/', import.meta.url).pathname;
const SOURCE = 'en';
const META_KEYS = new Set(['_review']);

function flatten(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) => {
    if (META_KEYS.has(key)) return [];
    const path = prefix === '' ? key : `${prefix}.${key}`;
    return value !== null && typeof value === 'object' ? flatten(value, path) : [[path, value]];
  });
}

const load = (locale, ns) => new Map(flatten(JSON.parse(readFileSync(join(root, locale, ns), 'utf8'))));
const locales = readdirSync(root).filter((d) => !d.startsWith('.'));
const namespaces = readdirSync(join(root, SOURCE)).filter((f) => f.endsWith('.json'));
const problems = [];

for (const ns of namespaces) {
  const source = load(SOURCE, ns);
  for (const [key, message] of source) {
    try {
      parse(String(message));
    } catch (error) {
      problems.push(`${SOURCE}/${ns}: ${key} is not valid ICU (${error.message})`);
    }
  }
  for (const locale of locales.filter((l) => l !== SOURCE)) {
    if (!existsSync(join(root, locale, ns))) {
      problems.push(`${locale}: missing namespace ${ns}`);
      continue;
    }
    const target = load(locale, ns);
    for (const key of source.keys()) if (!target.has(key)) problems.push(`${locale}/${ns}: missing ${key}`);
    for (const key of target.keys())
      if (!source.has(key)) problems.push(`${locale}/${ns}: extra ${key} (not in ${SOURCE})`);
  }
}

const keyCount = namespaces.reduce((n, ns) => n + load(SOURCE, ns).size, 0);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\ni18n check failed: ${problems.length} problem(s).`);
  process.exit(1);
}
console.log(
  `i18n check passed: ${locales.length} locale(s) [${locales.join(', ')}], ${namespaces.length} namespaces, ${keyCount} keys.`,
);
