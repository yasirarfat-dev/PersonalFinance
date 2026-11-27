# Data model

> Owns: the SQLite schema (tables, columns, constraints, indexes), caches and how they are verified, revisions and deletion,
> ID and date rules, and the migration policy. Meaning and invariants come from [financial-rules.md](financial-rules.md),
> which wins on any conflict. The encrypted file and key handling is in [security-and-recovery.md](security-and-recovery.md), and the
> backup/export formats are in [data-formats.md](data-formats.md).

## Storage engine

- **SQLite with SQLCipher** (full-database AES-256 encryption) through `expo-sqlite` with `useSQLCipher: true` (D-009, spike R-01).
  - The key is applied with `PRAGMA key` immediately after opening.
  - `PRAGMA key` **silently does nothing on a non-SQLCipher build**, so startup asserts that `PRAGMA cipher_version` is non-empty. If it is empty, the app
    refuses to continue (gate G-PRIV-02).
  - The storage startup checks the on-disk header before exposing a repository. A database with a newer schema stays readable with writes disabled.
- Pragmas on every open: `foreign_keys=ON`, `journal_mode=WAL`, `synchronous=NORMAL` (FULL during migrations and restore swaps),
  `busy_timeout=5000`, `temp_store=MEMORY`.
- **One database file per installation** (`ledger.db`), holding all books. Attachments (M5) are separate encrypted files.
- In tests, the same SQL runs on Node's built-in `node:sqlite` (unencrypted) through the `SqlDriver` port ([architecture.md](architecture.md#ports-and-adapters)).

## Identifiers, time and money columns

| Concern | Rule |
|---|---|
| IDs | **UUIDv7** as 26-char Crockford base32 `TEXT` (time-ordered, merge- and import-safe; stable in exports forever). |
| Calendar date | `TEXT 'YYYY-MM-DD'`, validated by `CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')`. |
| Local time of day | `TEXT 'HH:MM'`, nullable. |
| Instants | `created_at`/`updated_at` as `INTEGER` Unix ms UTC, plus `created_offset_min INTEGER` (the device offset at creation). |
| Money | `amount INTEGER NOT NULL` (minor units) + `currency TEXT NOT NULL` (ISO code or custom commodity code). Never `REAL`. |
| Rates | `TEXT` decimal string (`CHECK (rate GLOB '[0-9]*' )` + app validation). Never `REAL`. |
| Booleans | `INTEGER CHECK (x IN (0,1))`. |
| Enumerations | `TEXT` with `CHECK (x IN (...))`. Values are English snake_case and never translated. |

## Tables

`STRICT` tables are used throughout. Columns marked † are introduced by the milestone shown. Every table has `created_at` and `updated_at`
unless noted.

### Core ledger (M0/M1)

**`books`**: `id` PK · `name` · `kind` (`personal`|`business`) · `base_currency` · `fiscal_year_start_month` (1–12) ·
`sort_order` · `archived_at` NULL

**`commodities`**: user-defined currencies and units (ISO currencies come from the bundled registry and are not stored):
`code` PK (e.g. `XAU-g`, `BTC`) · `name` · `minor_units` (0–8) · `kind` (`currency`|`metal`|`crypto`|`security`|`other`)

**`accounts`**: `id` PK · `book_id` FK · `parent_id` FK NULL (category tree) · `kind`
(`asset`|`liability`|`income`|`expense`|`equity`|`trading`) · `subtype` (asset: `cash`|`bank`|`mobile_wallet`|`savings`|
`receivable`|`investment`|`property`|`book_stake`|`other`; liability: `credit_card`|`loan`|`payable`|`other`; income/expense:
`category`|`adjustment`|`book_link`; equity: `opening_balance`|`owner_contributions`|`owner_draws`; trading: `trading`) · `name` ·
`currency` NULL (required for asset, liability and trading; NULL for categories and equity) · `is_spendable` · `is_essential` (categories; runway breakdown) ·
`exclude_from_budgets` · `institution` NULL · `number_hint` NULL (last 4 only) · `credit_limit` NULL · `icon` · `color_token` ·
`system_key` NULL (stable key for system accounts, e.g. `trading:USD`, `unrecorded_expense`) · `sort_order` · `archived_at` NULL
- `UNIQUE (book_id, system_key)`; trading accounts are created lazily per currency.

**`entries`**: `id` UNIQUE (logical key) · `fts_id` INTEGER PK (persistent FTS5 row key) · `book_id` FK · `date` · `time` NULL · `kind`
(`expense`|`income`|`transfer`|`split`|`refund`|`adjustment`|`opening`|`exchange`|`book_link`|`investment`) · `payee_id` NULL ·
`note` NULL · `refund_of` FK→entries NULL · `link_group_id` NULL · `schedule_id`† NULL (M2) · `is_one_off` · `source`
(`manual`|`template`|`schedule`|`import`|`sms_text`|`restore`) · `import_batch_id`† NULL · `revision` INTEGER · `deleted_at` NULL ·
`created_offset_min`

`kind` is a **UI hint** for rendering and editing. Reports never use `kind`; they use account kinds (financial-rules.md).

**`postings`**: `id` PK · `entry_id` FK ON DELETE CASCADE · `position` · `account_id` FK · `amount` · `currency` · `memo` NULL ·
`date` (**denormalized copy of `entries.date`** for index-only range scans; maintained by the repository and checked by the health check) ·
`reconciliation_id`† NULL (M2)
- `CHECK (amount <> 0)`.

**`entry_revisions`**: `id` UNIQUE (logical key) · `sequence` INTEGER PK (local audit order) · `entry_id` · `revision` · `change` (`create`|`update`|`delete`|`restore`|`reconciled_edit`) ·
`snapshot` (JSON of the entry and its postings *before* the change; NULL for `create`) · `changed_at`. Append-only.

**`payees`**: `id` · `book_id` · `name` · `default_account_id` NULL · `default_category_id` NULL · `archived_at`

**`tags`** / **`entry_tags`**: free tags per book (P1).

**`rates`**: `id` · `date` · `base` · `quote` · `rate` TEXT · `source` (`manual`|`implied`|`imported`) · `entry_id` NULL (for implied) ·
`UNIQUE(date, base, quote, source, entry_id)`

**`settings`**: `key` PK · `value` (JSON). App preferences that must survive restore, e.g. locale overrides and report options.
Device-specific settings (backup folder URI, lock timeout) live outside the DB ([architecture.md](architecture.md#device-local-state)) so that a
restore onto another phone doesn't import a dead folder grant.

**`backup_events`**: `id` · `kind` (`backup`|`verify`|`restore`|`fresh_restore`|`pre_migration_snapshot`|`pre_restore_snapshot`) ·
`started_at` · `finished_at` · `status` (`ok`|`failed`|`cancelled`) · `failed_step` NULL · `error_code` NULL · `destination_label` ·
`file_name` · `size_bytes` · `sha256` · `format_version` · `schema_version` · `manifest_summary` (JSON: counts, date range).
This table is **copied into backups**, so a restored ledger remembers its own backup history. The *current device's* status UI
also reads device-local state.

### Planning (M2–M3) †

**`schedules`**: `id` · `book_id` · `template` (JSON of the entry and its postings) · `rule` (RFC 5545 RRULE subset: DAILY/WEEKLY/MONTHLY/YEARLY,
INTERVAL, BYMONTHDAY incl. −1, BYDAY, COUNT/UNTIL) · `start_date` · `next_due` · `amount_mode` (`fixed`|`average_last_3`|`ask`) ·
`remind_days_before` · `is_income` · `paused_at`

**`schedule_occurrences`**: `schedule_id` · `due_date` · `status` (`pending`|`confirmed`|`skipped`) · `entry_id` NULL

**`budgets`**: `id` · `book_id` · `category_id` · `period` (`month`) · `amount` · `currency` · `rollover` (`none`|`positive`|`all`) ·
`start_month` · `end_month` NULL

**`goals`**: `id` · `book_id` · `name` · `target_amount` · `currency` · `target_date` NULL · `protect` · `archived_at`

**`earmarks`**: `id` · `goal_id` NULL · `account_id` · `amount` · `note` (reservations that move no money; financial-rules § glossary)

**`reconciliations`**: `id` · `account_id` · `statement_date` · `statement_balance` · `finished_at`

**`counterparties`** (people for IOUs and shared expenses, M3): `id` · `book_id` · `name` · `note`

**`debt_terms`** (M3): `account_id` PK (a loan/payable/receivable account) · `principal` · `annual_rate_bp` (basis points, INTEGER) ·
`start_date` · `payment_amount` · `payment_schedule_id` NULL · `counterparty_id` NULL

### Assets, imports, rules (M4–M5) †

**`valuations`**: `account_id` · `date` · `value` · `currency` · `source` (asset and property marks)

**`holdings_lots`** (M5): `account_id` (investment) · `commodity` · `units` (INTEGER, 8 dp) · `cost` · `cost_currency` · `acquired_on` · `entry_id`

**`prices`** (M5): `commodity` · `date` · `price` TEXT · `currency` · `source`

**`import_batches`**: `id` · `source_kind` (`csv`|`ofx`|`qif`|`sms_text`) · `profile_id` · `file_name` · `imported_at` · `row_count` · `status`

**`import_profiles`**: column mappings, date format, decimal separator, sign convention (JSON)

**`rules`**: auto-categorisation (`match` JSON: payee/memo contains, amount range, account → `set` JSON: category, payee, tags) and SMS-text templates

**`attachments`** (M5): `id` · `entry_id` · `file_name` · `mime` · `size_bytes` · `sha256` · `stored_path` (encrypted file under app storage)

## Indexes (performance with 10+ years)

```sql
CREATE INDEX ix_postings_account_date   ON postings(account_id, date, entry_id);     -- account ledger, balance-as-of
CREATE INDEX ix_postings_entry          ON postings(entry_id);
CREATE INDEX ix_entries_book_date       ON entries(book_id, date DESC, id DESC) WHERE deleted_at IS NULL; -- Activity keyset paging
CREATE INDEX ix_entries_refund_of       ON entries(refund_of) WHERE refund_of IS NOT NULL;
CREATE INDEX ix_entries_link_group      ON entries(link_group_id) WHERE link_group_id IS NOT NULL;
CREATE INDEX ix_rates_pair_date         ON rates(base, quote, date DESC);
CREATE VIRTUAL TABLE entries_fts USING fts5(note, payee_name, memo, content='', tokenize='unicode61 remove_diacritics 2');
```

Search uses FTS5. `entries_fts.rowid` maps to the explicit `entries.fts_id`, which survives `VACUUM` and physical snapshots.
Bengali and Devanagari tokenization with `unicode61` is checked in R-04, which falls back to prefix `LIKE` on a normalized column.
FTS5 availability in the SQLCipher build is checked in R-01.

## Caches (derived, verifiable, disposable)

| Cache | Contents | Maintained | Verified |
|---|---|---|---|
| `balance_cache` | `(account_id, currency) → balance, as_of_revision` | Same transaction as every entry write | Health check recomputes from postings (I5); a mismatch is logged, the cache rebuilt and the user told only if a *visible* number changed |
| `monthly_totals` | `(book_id, account_id, currency, yyyymm) → sum, count` | Same transaction as entry writes (old month −, new month +) | Same health check; powers reports and budgets without scanning 100k postings |

Caches are **never** exported or used as a source of truth. Restore and migration rebuild them.
`balance_cache.as_of_revision` records the latest contributing local revision row. Monthly `count` counts live postings. Cache changes are
summed exactly before binding to SQLite. A balance or monthly total outside the JS safe-integer range rejects the entire write.

## Revisions and deletion

- Every write increments `entries.revision` and appends an `entry_revisions` row containing the previous state. History is viewable per entry (F-CAP-06).
- **Delete** sets `deleted_at` (excluded from all queries via partial indexes and views). Undo clears it. Items appear in *Recently deleted*.
  A purge after 90 days removes the entry and its postings but keeps a `delete` revision snapshot for audit until the user clears history.
- **Editing a reconciled posting** requires confirmation and writes `change='reconciled_edit'` (I8).

## Integrity checks (the "health check", F-PLAT-08)

These run after migrations, after restore, in every restore drill, on demand from Diagnostics, and weekly at app start (time-boxed, resumable):

1. `PRAGMA integrity_check` = `ok`; `PRAGMA foreign_key_check` empty.
2. I2: `SELECT entry_id, currency FROM postings JOIN entries … WHERE deleted_at IS NULL GROUP BY entry_id, currency HAVING SUM(amount) <> 0` → empty.
3. I1: entries with fewer than 2 postings → empty. I3 and I4: currency and book mismatches → empty.
4. `postings.date = entries.date` for all rows.
5. Caches equal recomputation.

The result is recorded in the diagnostics log. A failure blocks nothing silently: the user sees "We found a problem in your records" with
export and backup still available.

## Migrations

- `packages/db/migrations/NNNN_description.sql`: **forward-only**, numbered, never edited after release (an edit is caught by its
  **SHA-256 checksum** stored in `schema_migrations(version, name, checksum, applied_at)`).
- Run `node tools/scripts/generate-migrations.mjs` after adding a SQL migration. The generated TypeScript bundles the exact SQL for Metro and Node.
- **Before migrating**, the app writes an encrypted local snapshot (`pre-migration-v{from}.db`, `backup_events` kind
  `pre_migration_snapshot`). The runner calls a snapshot callback under its writer lock while the old committed state is readable from a separate
  connection. A fresh, empty database skips this step. The snapshot is kept until 7 days after the next successful launch, and never fewer than 1.
- All pending migrations run in **one transaction** with `synchronous=FULL`, followed by the health check. On failure they roll back,
  the app keeps running on the old schema read-only where possible, and a recovery screen offers export or restore of the snapshot.
- **Downgrade protection:** if `user_version` > the highest version the app knows, the app opens read-only and asks the user to update. It
  never writes (G-MIG-03).
- Data migrations that need code (e.g. splitting a column) are `NNNN_description.ts` steps registered in the same sequence and
  tested with fixtures from every released schema (G-MIG-01).
- `schema_version` (DB) and `format_version` (backup container) are separate numbers. Their mapping is in
  [data-formats.md § Versioning](data-formats.md#versioning).
