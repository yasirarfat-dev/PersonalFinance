import { File } from 'expo-file-system';
import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';

const key = '11'.repeat(32); // Disposable fixture key. Never use for real data.
const nonce = Date.now();
const fileName = `pf-r01-${nonce}.db`;
const snapshot = `pf-r01-${nonce}-snapshot.db`;

function report(metrics: object) {
  console.info(`PF_SQLCIPHER ${JSON.stringify(metrics)}`);
}

async function readHeader(path: string): Promise<string> {
  const handle = new File(`file://${path}`).open();
  try {
    return String.fromCharCode(...(await handle.readBytes(16)));
  } finally {
    handle.close();
  }
}

async function samples(work: () => Promise<unknown>, count = 30) {
  const times: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const start = performance.now();
    await work();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return { medianMs: times[Math.ceil(count / 2) - 1], p90Ms: times[Math.ceil(count * 0.9) - 1] };
}

export async function runProbe() {
  const db = await openDatabaseAsync(fileName, { useNewConnection: true });
  try {
    await db.execAsync(`PRAGMA key = "x'${key}'"`);
    const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (!cipher?.cipher_version) throw new Error('Missing SQLCipher support');
    const build = await db.getFirstAsync('SELECT sqlite_version() AS sqlite');
    const compileOptions = await db.getAllAsync<{ compile_options: string }>('PRAGMA compile_options');
    const journal = await db.getFirstAsync('PRAGMA journal_mode = WAL');
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL; PRAGMA temp_store = MEMORY;');
    const begin = performance.now();
    await db.execAsync(`
      CREATE TABLE entries(id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL, date TEXT NOT NULL,
        note TEXT, deleted_at INTEGER, refund_of INTEGER, revision INTEGER NOT NULL DEFAULT 1) STRICT;
      CREATE TABLE postings(entry_id INTEGER NOT NULL REFERENCES entries(id), position INTEGER NOT NULL,
        account_id INTEGER NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL, date TEXT NOT NULL,
        PRIMARY KEY(entry_id, position), CHECK(amount <> 0)) STRICT;
      CREATE TABLE revisions(entry_id INTEGER NOT NULL, revision INTEGER NOT NULL, PRIMARY KEY(entry_id, revision)) STRICT;
      CREATE TABLE monthly_totals(account_id INTEGER, currency TEXT, month TEXT, total INTEGER NOT NULL,
        count INTEGER NOT NULL, PRIMARY KEY(account_id, currency, month)) STRICT;
      CREATE INDEX activity ON entries(book_id, date DESC, id DESC) WHERE deleted_at IS NULL;
      CREATE INDEX ledger ON postings(account_id, date, entry_id);
      CREATE VIRTUAL TABLE search USING fts5(note, content='', tokenize='unicode61 remove_diacritics 2');
      BEGIN IMMEDIATE;
      WITH RECURSIVE ids(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM ids WHERE n < 100000)
      INSERT INTO entries(id, book_id, date, note, deleted_at, refund_of)
        SELECT n, 1, date('2017-01-01', '+' || ((n - 1) * 3652 / 100000) || ' days'),
          CASE WHEN n % 47 = 0 THEN 'tea market' WHEN n % 23 = 0 THEN 'card repayment' ELSE 'daily fixture' END,
          NULL, CASE WHEN n % 20 = 2 AND n > 2 THEN n - 1 END FROM ids;
      INSERT INTO postings
        SELECT id, 0, 1 + (coalesce(refund_of,id) % 12),
          CASE WHEN refund_of IS NOT NULL OR id % 11 = 0 THEN 100 + coalesce(refund_of,id) % 1000
               ELSE -(300 + id % 1000) END,
          CASE coalesce(refund_of,id) % 3 WHEN 0 THEN 'BDT' WHEN 1 THEN 'USD' ELSE 'JPY' END, date FROM entries;
      INSERT INTO postings
        SELECT p.entry_id, 1, CASE WHEN e.id % 23 = 0 THEN 1 + ((p.account_id + 2) % 12)
          ELSE 13 + (coalesce(e.refund_of,e.id) % 45) END,
          -p.amount - CASE WHEN e.id % 19 = 0 THEN 50 ELSE 0 END, p.currency, p.date
        FROM postings p JOIN entries e ON e.id = p.entry_id WHERE p.position = 0;
      INSERT INTO postings SELECT entry_id, 2, 57, 50, currency, date
        FROM postings WHERE position = 0 AND entry_id % 19 = 0;
      PRAGMA user_version = 7;
      INSERT INTO revisions SELECT id, revision FROM entries;
      INSERT INTO search(rowid, note) SELECT id, note FROM entries;
      INSERT INTO monthly_totals SELECT account_id, currency, substr(date,1,7), sum(amount), count(*)
        FROM postings GROUP BY account_id, currency, substr(date,1,7);
      COMMIT;
    `);
    report({ step: 'load', ...cipher, ...build, ...journal,
      fts5: compileOptions.some((row) => row.compile_options === 'ENABLE_FTS5'), loadMs: performance.now() - begin,
      entries: await db.getFirstAsync('SELECT count(*) AS count FROM entries'),
      postings: await db.getFirstAsync('SELECT count(*) AS count FROM postings'),
      imbalance: await db.getFirstAsync('SELECT count(*) AS count FROM (SELECT entry_id FROM postings GROUP BY entry_id,currency HAVING sum(amount) <> 0)'),
      wal: new File(`file://${db.databasePath}-wal`).size > 0,
      encryptedHeader: await readHeader(db.databasePath) !== 'SQLite format 3\0' });
    let id = 100000;
    const save = await samples(async () => {
      id += 1;
      await db.execAsync('BEGIN IMMEDIATE');
      try {
        await db.runAsync("INSERT INTO entries(id,book_id,date,note) VALUES (?,1,'2026-12-30','tea')", [id]);
        await db.runAsync("INSERT INTO postings VALUES (?,0,1,-450,'BDT','2026-12-30'), (?,1,13,450,'BDT','2026-12-30')", [id, id]);
        await db.runAsync('INSERT INTO revisions VALUES (?,1)', [id]);
        await db.runAsync("INSERT INTO search(rowid,note) VALUES (?,'tea')", [id]);
        await db.runAsync(`INSERT INTO monthly_totals VALUES (1,'BDT','2026-12',-450,1),(13,'BDT','2026-12',450,1)
          ON CONFLICT(account_id,currency,month) DO UPDATE SET total=total+excluded.total,count=count+1`);
        await db.execAsync('COMMIT');
      } catch (error) {
        await db.execAsync('ROLLBACK');
        throw error;
      }
    });
    const activity = await samples(() => db.getAllAsync(`SELECT id,date,note FROM entries WHERE book_id=1 AND deleted_at IS NULL
      AND (date,id)<('2025-12-31',100000) ORDER BY date DESC,id DESC LIMIT 50`));
    const categorySql = `SELECT account_id,currency,month,total FROM monthly_totals WHERE account_id > 12
      AND month BETWEEN '2026-01' AND '2026-12' ORDER BY month,account_id,currency`;
    const categories = await samples(() => db.getAllAsync(categorySql));
    const uncached = await samples(() => db.getAllAsync(`SELECT account_id,currency,substr(date,1,7) AS month,sum(amount) AS total
      FROM postings WHERE account_id > 12 AND date BETWEEN '2026-01-01' AND '2026-12-31' GROUP BY account_id,currency,substr(date,1,7)`));
    const search = await samples(() => db.getAllAsync("SELECT rowid FROM search WHERE search MATCH 'tea' ORDER BY rank LIMIT 50"));
    const matchCount = await db.getFirstAsync("SELECT count(*) AS count FROM search WHERE search MATCH 'tea'");
    report({ step: 'timing', samples: 30, save, activity, categories, uncached, search, matchCount });
    const alternate = await openDatabaseAsync(fileName, { useNewConnection: true });
    try {
      await alternate.execAsync(`PRAGMA key = "x'${'22'.repeat(32)}'"`);
      let rejected = false;
      try {
        await alternate.getFirstAsync('SELECT count(*) FROM entries');
      } catch {
        rejected = true;
      }
      report({ step: 'wrong-key', rejected });
    } finally {
      await alternate.closeAsync();
    }
    const output = db.databasePath.replace(fileName, snapshot);
    const exportStart = performance.now();
    await db.runAsync("ATTACH DATABASE ? AS snapshot KEY ''", [output]);
    try {
      await db.getFirstAsync("SELECT sqlcipher_export('snapshot')");
    } finally {
      await db.execAsync('DETACH DATABASE snapshot');
    }
    const exportMs = performance.now() - exportStart;
    const exported = await openDatabaseAsync(snapshot, { useNewConnection: true });
    try {
      const version = await db.getFirstAsync('PRAGMA user_version');
      const exportedVersion = await exported.getFirstAsync('PRAGMA user_version');
      report({ step: 'export', exportMs, version, exportedVersion, plaintextHeader: await readHeader(output) === 'SQLite format 3\0',
        entries: await exported.getFirstAsync('SELECT count(*) AS count FROM entries'),
        postings: await exported.getFirstAsync('SELECT count(*) AS count FROM postings'),
        integrity: await exported.getFirstAsync('PRAGMA integrity_check'),
        fts: await exported.getFirstAsync("SELECT count(*) AS count FROM search WHERE search MATCH 'tea'"),
        bytes: new File(`file://${output}`).size });
    } finally {
      await exported.closeAsync();
    }
    const boundary = await db.getFirstAsync('SELECT ? AS max, ? AS min', [Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER]);
    report({ step: 'integer', boundary });
  } finally {
    await db.closeAsync();
    await deleteDatabaseAsync(fileName);
    const snapshotFile = new File(`file://${db.databasePath.replace(fileName, snapshot)}`);
    if (snapshotFile.exists) await deleteDatabaseAsync(snapshot);
  }
  report({ step: 'complete' });
}
