import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

const allowed = new Set([
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'ISC',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  'Python-2.0',
  'Unlicense',
  // Each expression offers at least one already-allowed licence.
  '(BSD-3-Clause OR GPL-2.0)',
  '(MIT OR Apache-2.0)',
  '(MIT OR CC0-1.0)',
]);

// These clauses cover upstream data in tooling dependencies and retain their attribution terms.
const dataLicences = new Map([
  ['caniuse-lite', 'CC-BY-4.0'],
  ['spdx-exceptions', 'CC-BY-3.0'],
  ['spdx-ranges', '(MIT AND CC-BY-3.0)'],
]);

const inventory = JSON.parse(
  execFileSync('pnpm', ['exec', 'license-checker-rseidelsohn', '--json', '--unknown', '--relativeModulePath'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  }),
);
// The checker includes the workspace root and reports private roots as UNLICENSED.
const dependencies = Object.entries(inventory).filter(([, entry]) => entry.path !== '');
if (dependencies.length === 0) throw new Error('Dependency licence inventory is empty.');

const violations = dependencies.filter(([id, { licenses }]) => {
  const name = id.slice(0, id.lastIndexOf('@'));
  return !allowed.has(licenses) && dataLicences.get(name) !== licenses;
});

if (violations.length > 0) {
  for (const [id, { licenses }] of violations) console.error(`${id}: ${licenses}`);
  console.error('FAIL: dependency licences differ from the allowlist in tools/scripts/license-check.mjs.');
  process.exitCode = 1;
} else {
  console.log(`PASS: ${dependencies.length} dependency licences are allow-listed.`);
}
