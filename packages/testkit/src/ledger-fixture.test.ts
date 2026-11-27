import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

import { createNodeSqliteDriver } from '@pf/db/node';

import { buildFixtureDatabase } from './fixture-database';
import { createLedgerFixture, heavy10y } from './ledger-fixture';

it('F-PLAT-06.AC1 generates a repeatable heavy-10y timeline with the promised ledger shape', () => {
  const fixture = createLedgerFixture(heavy10y);
  const { accounts, categories, transactions } = fixture;
  const entries = transactions();
  const repeat = transactions();
  const counts = new Map<string, number>();
  const originals = new Map<string, string>();
  const currencies = new Set<string>();
  const seenAccounts = new Set<string>();
  let previousDate = fixture.start;
  let count = 0;
  for (const { entry } of entries) {
    if (entry.date < previousDate) throw new Error('Fixture entries are out of date order');
    previousDate = entry.date;
    if (entry.note !== undefined) counts.set(entry.note, (counts.get(entry.note) ?? 0) + 1);
    if (entry.kind === 'split') originals.set(entry.id, entry.date);
    if (entry.refundOf !== undefined && (originals.get(entry.refundOf) ?? fixture.end) >= entry.date) {
      throw new Error('Fixture refund has no preceding purchase');
    }
    for (const posting of entry.postings) {
      currencies.add(posting.currency);
      seenAccounts.add(posting.accountId);
    }
    if (count < 50) expect(repeat.next().value).toMatchObject({ entry });
    count += 1;
  }

  expect(fixture.start).toBe('2016-01-01');
  expect(previousDate).toBe('2025-12-31');
  expect(count).toBe(100_000);
  expect(accounts).toHaveLength(12);
  expect(categories).toHaveLength(45);
  expect(accounts.every(({ id }) => seenAccounts.has(id))).toBe(true);
  expect(categories.every(({ id }) => seenAccounts.has(id))).toBe(true);
  expect([...currencies].sort()).toEqual(['BDT', 'JPY', 'USD']);
  for (const scheduled of [
    'Monthly salary',
    'Monthly rent',
    'Credit card statement payment',
    'Travel money exchange',
    'Weekly market receipt',
    'Returned market order',
    'Cash withdrawal',
  ]) {
    expect(counts.get(scheduled), scheduled).toBe(120);
  }
});

it('F-PLAT-06.AC1 accepts different seeds, sizes and year counts', () => {
  const options = { seed: 'small-01', entries: 300, years: 2 };
  const rows = [...createLedgerFixture(options).transactions()];
  const otherRows = [...createLedgerFixture({ ...options, seed: 'rec-01' }).transactions()];
  expect(rows).toHaveLength(300);
  expect(rows[0]?.entry.date).toBe('2016-01-01');
  expect(rows.at(-1)?.entry.date).toBe('2017-12-31');
  expect(otherRows).not.toEqual(rows);
  expect([...createLedgerFixture({ ...options, entries: 0 }).transactions()]).toEqual([]);
});

it('F-PLAT-06.AC1 persists a fixture with balanced postings, search, revisions and recomputable caches', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'pf-fixture-'));
  const path = join(temp, 'fixture.db');
  try {
    const fixture = createLedgerFixture({ seed: 'test', entries: 720, years: 1 });
    expect(await buildFixtureDatabase(path, fixture)).toBe(720);
    const db = createNodeSqliteDriver(path);
    try {
      expect(await db.query('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);
      expect(await db.query('PRAGMA foreign_key_check')).toEqual([]);
      expect(
        await db.query('SELECT entry_id FROM postings GROUP BY entry_id, currency HAVING sum(amount) <> 0'),
      ).toEqual([]);
      expect(await db.query('SELECT count(*) AS count FROM entry_revisions')).toEqual([{ count: 720 }]);
      const search = (
        await db.query<{ count: number }>("SELECT count(*) AS count FROM entries_fts WHERE entries_fts MATCH 'market'")
      )[0];
      expect(search?.count).toBeGreaterThan(0);
      expect(
        await db.query('SELECT account_id, currency, balance FROM balance_cache ORDER BY account_id, currency'),
      ).toEqual(
        await db.query(
          'SELECT account_id, currency, sum(amount) AS balance FROM postings GROUP BY account_id, currency ORDER BY account_id, currency',
        ),
      );
      expect(
        await db.query(
          'SELECT account_id, currency, yyyymm, sum, count FROM monthly_totals ORDER BY account_id, currency, yyyymm',
        ),
      ).toEqual(
        await db.query(`SELECT account_id, currency, substr(date, 1, 7) AS yyyymm, sum(amount) AS sum, count(*) AS count
                        FROM postings GROUP BY account_id, currency, yyyymm ORDER BY account_id, currency, yyyymm`),
      );
    } finally {
      await db.close();
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
