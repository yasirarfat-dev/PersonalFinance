import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

import { migrateDatabase } from '@pf/db';
import { createNodeSqliteDriver } from '@pf/db/node';

import { seedLedgerContract } from './ledger-repository-contract';

it('F-PLAT-05.AC3 rolls everything back when the Node writer process is killed', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'pf-ledger-crash-'));
  const path = join(directory, 'fixture.db');
  try {
    const seed = createNodeSqliteDriver(path);
    try {
      await seed.executeScript('PRAGMA journal_mode = WAL');
      await migrateDatabase(seed, {
        sha256: (sql) => Promise.resolve(createHash('sha256').update(sql).digest('hex')),
        now: () => 1,
        snapshot: () => Promise.reject(new Error('Fresh databases have nothing to snapshot')),
      });
      await seedLedgerContract(seed);
    } finally {
      await seed.close();
    }
    const entrypoint = new URL('./ledger-crash-fixture.ts', import.meta.url).href;
    const child = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
      import { registerHooks } from 'node:module';
      registerHooks({ resolve(specifier, context, next) {
        if (specifier.startsWith('.') && !/\\.\\w+$/.test(specifier)) return next(specifier + '.ts', context);
        return next(specifier, context);
      }});
      const { killDuringLedgerWrite } = await import(${JSON.stringify(entrypoint)});
      await killDuringLedgerWrite(process.argv[1]);
    `,
        path,
      ],
      { encoding: 'utf8', timeout: 10_000 },
    );
    expect(child.stderr).toBe('');
    expect(child.stdout).toContain('Interrupted after the first monthly cache write');
    expect(child.signal).toBe('SIGKILL');

    const recovered = createNodeSqliteDriver(path);
    try {
      expect(
        await recovered.query(`SELECT
        (SELECT count(*) FROM entries) AS entries, (SELECT count(*) FROM postings) AS postings,
        (SELECT count(*) FROM entry_revisions) AS revisions, (SELECT count(*) FROM balance_cache) AS balances,
        (SELECT count(*) FROM monthly_totals) AS months,
        (SELECT count(*) FROM entries_fts WHERE entries_fts MATCH 'green') AS matches,
        (SELECT count(*) FROM books) AS books`),
      ).toEqual([{ entries: 0, postings: 0, revisions: 0, balances: 0, months: 0, matches: 0, books: 2 }]);
      expect(await recovered.query('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);
    } finally {
      await recovered.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
