#!/usr/bin/env node
// Lists the tests that prove a feature's acceptance criteria (conventions.md § Tests: `it('F-CAP-03.AC2 …')`).
// Usage: pnpm trace F-CAP-03
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const id = process.argv[2];
if (id === undefined || !/^F-[A-Z0-9]+-\d{2}$/.test(id)) {
  console.error('Usage: pnpm trace F-AREA-NN');
  process.exit(2);
}
const repo = new URL('../../', import.meta.url).pathname;
const SKIP = new Set(['node_modules', 'build', 'android', 'ios', '.expo', '.git', 'coverage', 'docs']);
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.test\.(ts|tsx|mts|mjs)$/.test(name) ? [path] : [];
  });

let count = 0;
for (const file of walk(repo)) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      if (line.includes(`${id}.AC`)) {
        count += 1;
        console.log(`${relative(repo, file)}:${index + 1}  ${line.trim()}`);
      }
    });
}
console.log(`\n${count} test(s) reference ${id}.`);
