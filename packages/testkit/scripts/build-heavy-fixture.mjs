import { open, rm } from 'node:fs/promises';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(specifier + '.ts', context);
    return next(specifier, context);
  },
});

const { createLedgerFixture, heavy10y } = await import('../src/ledger-fixture.ts');
const { buildFixtureDatabase } = await import('../src/fixture-database.ts');

const output = process.argv[2];
if (output === undefined)
  throw new Error('Usage: node packages/testkit/scripts/build-heavy-fixture.mjs /path/to/new.db');
// Never overwrite a caller's file. The empty, exclusively created file is initialized by SQLite.
await (await open(output, 'wx')).close();
try {
  const started = performance.now();
  const saved = await buildFixtureDatabase(output, createLedgerFixture(heavy10y));
  if (saved !== heavy10y.entries) throw new Error(`Expected ${heavy10y.entries} fixture entries, got ${saved}`);
  process.stdout.write(
    `${heavy10y.seed}: ${saved} entries persisted in ${(performance.now() - started).toFixed(0)} ms\n`,
  );
} catch (error) {
  await rm(output, { force: true });
  throw error;
}
