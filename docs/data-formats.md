# Data formats

> Owns: the backup container spec, the export formats, versioning and compatibility promises, and how to read your data **without
> this app**. Why and when backups happen is in [security-and-recovery.md](security-and-recovery.md), and table meanings are in
> [data-model.md](data-model.md). A copy of the "read without the app" section is shipped as `README.txt` inside every backup.

## The promise

Your records must stay readable even if this app, its developers or Android itself are gone. So every format here is built from
long-lived open standards with independent implementations:

| Layer | Standard | Independent tools |
|---|---|---|
| Encryption | **age v1** ([C2SP spec](https://github.com/C2SP/C2SP/blob/main/age.md)), scrypt passphrase recipient | `age` (Go), `rage` (Rust), typage (TypeScript) |
| Container | **ZIP** (deflate) | Every operating system |
| Database | **SQLite 3** file | `sqlite3`, DB Browser for SQLite, Python, … |
| Records | **JSON Lines** (UTF-8) and **CSV** (RFC 4180, UTF-8 with BOM) | Any text editor, spreadsheet or language |

## Backup file

**Name:** `PersonalFinance-backup-YYYY-MM-DDTHHmmssZ.zip.age`

```
age v1 envelope (one scrypt stanza; passphrase = Recovery Key, canonical form XXXX-XXXX-…-XXXX)
└── ZIP
    ├── README.txt            how to read this backup without the app (this file's last section)
    ├── manifest.json         see below — always the first entry
    ├── ledger.sqlite         plaintext SQLite (schema = data-model.md at schema_version), caches excluded
    ├── export/
    │   ├── books.jsonl  accounts.jsonl  entries.jsonl  rates.jsonl  payees.jsonl  tags.jsonl
    │   ├── schedules.jsonl  budgets.jsonl  goals.jsonl  …   (one file per exported table that exists at this version)
    │   └── csv/transactions.csv   (one row per posting; for spreadsheets)
    └── attachments/          (M5) <attachment-id>.<ext>, referenced from entries.jsonl
```

`ledger.sqlite` is the authoritative copy. `export/` exists so the data is readable even without SQLite tooling, and it is generated from the same
snapshot transaction.

### manifest.json (format_version 1)

```json
{
  "format": "personalfinance-backup",
  "format_version": 1,
  "schema_version": 1,
  "app": { "id": "app.personal.finance", "version": "1.0.0", "build": 100 },
  "created_at": "2026-11-18T09:30:00.000Z",
  "ledger_id": "01JD…",                       // stable per ledger, survives restores
  "counts": { "books": 1, "accounts": 14, "entries": 4812, "postings": 10234 },
  "date_range": { "first": "2021-01-01", "last": "2026-11-17" },
  "balances": [ { "book": "01JD…", "account": "01JD…", "currency": "BDT", "amount": 265000 } ],
  "members": [ { "path": "ledger.sqlite", "bytes": 3145728, "sha256": "…" }, { "path": "export/entries.jsonl", "bytes": 912345, "sha256": "…" } ],
  "health_check": "ok"
}
```

The manifest contains no device identifiers or user names. Amounts are integers in minor units, together with the currency code.

## Export formats (F-IO-01): unencrypted, user-initiated

### `transactions.csv` (posting-level, the spreadsheet-friendly view)

| Column | Example | Notes |
|---|---|---|
| `entry_id` | `01JD3…` | Stable ID |
| `date` | `2026-11-17` | ISO 8601 calendar date |
| `time` | `18:40` | Optional |
| `book` | `Personal` | |
| `account` | `bKash` | Account or category name |
| `account_kind` | `asset` | `asset`/`liability`/`income`/`expense`/`equity`/`trading` |
| `amount` | `-1018.50` | **Always `.` as decimal separator, no grouping, sign = debit-positive convention** |
| `currency` | `BDT` | |
| `payee` | `Agent 23` | |
| `note` | `cash out` | |
| `tags` | `family;eid` | `;`-separated |
| `entry_kind` | `transfer` | UI hint |
| `refund_of` | | Entry ID |
| `link_group_id` | | Cross-book pairs |

A simpler "one row per transaction" CSV (date, description, category, account, amount in account currency) is offered for spreadsheet users. It can be
lossy for splits and exchanges, and the export screen says so.

### JSON Lines

One object per line with snake_case keys mirroring data-model.md. Entries embed their postings:

```json
{"id":"01JD…","book_id":"01JD…","date":"2026-11-17","kind":"transfer","note":"cash out","postings":[{"account_id":"…","amount":-101850,"currency":"BDT"},{"account_id":"…","amount":100000,"currency":"BDT"},{"account_id":"…","amount":1850,"currency":"BDT"}]}
```

## Import formats (M4)

CSV with saved mapping profiles, OFX 1.x/2.x, QIF, and our own JSONL (round-trip). Imports land in a review screen as drafts with duplicate detection
(F-IO-03…05). Nothing is posted without confirmation.

<a id="versioning"></a>
## Versioning and compatibility

- `format_version` (container layout and manifest) and `schema_version` (SQLite schema) are **independent integers**. Both are written in every backup.
- **Read-forever:** every app version can restore **every older** `format_version` and `schema_version` it has ever shipped (staged migration), and
  fixtures for each are kept in `packages/testkit/formats/` (G-MIG-02).
- **Newer than known:** the app refuses with "Update the app to restore this backup". It never attempts a partial read.
- **Breaking changes** bump `format_version` and add a reader for the old version. Old readers are never removed.

| format_version | schema_version | First app version | Notes |
|---|---|---|---|
| 1 | 1 | 1.0.0 (R1) | Initial |

## Read your data without this app

*(Shipped as README.txt inside every backup and as `tools/recovery-cli/README.md`.)*

You need the backup file and your **Recovery Key** (the 32 characters in your Recovery Kit, written like `K7QM-2HX9-…`).

1. Install `age` (https://age-encryption.org: packages exist for Windows, macOS and Linux) and `sqlite3`.
2. Decrypt by typing the Recovery Key **exactly as printed, in capitals and with the hyphens**:
   `age -d -o backup.zip PersonalFinance-backup-2026-11-18T093000Z.zip.age`
3. Unzip: `unzip backup.zip -d mydata`
4. Open it in a spreadsheet: `mydata/export/csv/transactions.csv` (UTF-8). Or query it:
   `sqlite3 mydata/ledger.sqlite "SELECT date, note FROM entries ORDER BY date DESC LIMIT 20;"`
5. Amounts are stored in the smallest unit of each currency (e.g. poisha, cents): divide by 10^(decimals) for that currency
   (BDT/USD/EUR: 100, JPY: 1, KWD: 1000).

Or use the project's recovery CLI, which does all of the above: `npx`-free, single-file Node script
`node recovery-cli.mjs decrypt <file> --out mydata` (built by F-IO-02, published with every release).
