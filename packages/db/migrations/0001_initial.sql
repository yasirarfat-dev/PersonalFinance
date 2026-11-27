CREATE TABLE books (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('personal', 'business')),
  base_currency TEXT NOT NULL,
  fiscal_year_start_month INTEGER NOT NULL DEFAULT 1 CHECK (fiscal_year_start_month BETWEEN 1 AND 12),
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE commodities (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  minor_units INTEGER NOT NULL CHECK (minor_units BETWEEN 0 AND 8),
  kind TEXT NOT NULL CHECK (kind IN ('currency', 'metal', 'crypto', 'security', 'other')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES books(id),
  parent_id TEXT REFERENCES accounts(id),
  kind TEXT NOT NULL CHECK (kind IN ('asset', 'liability', 'income', 'expense', 'equity', 'trading')),
  subtype TEXT NOT NULL CHECK (
    (kind = 'asset' AND subtype IN ('cash', 'bank', 'mobile_wallet', 'savings', 'receivable', 'investment', 'property', 'book_stake', 'other')) OR
    (kind = 'liability' AND subtype IN ('credit_card', 'loan', 'payable', 'other')) OR
    (kind IN ('income', 'expense') AND subtype IN ('category', 'adjustment', 'book_link')) OR
    (kind = 'equity' AND subtype IN ('opening_balance', 'owner_contributions', 'owner_draws')) OR
    (kind = 'trading' AND subtype = 'trading')
  ),
  name TEXT NOT NULL,
  currency TEXT CHECK ((currency IS NOT NULL) = (kind IN ('asset', 'liability', 'trading'))),
  is_spendable INTEGER NOT NULL DEFAULT 0 CHECK (is_spendable IN (0, 1)),
  is_essential INTEGER NOT NULL DEFAULT 0 CHECK (is_essential IN (0, 1)),
  exclude_from_budgets INTEGER NOT NULL DEFAULT 0 CHECK (exclude_from_budgets IN (0, 1)),
  institution TEXT,
  number_hint TEXT CHECK (length(number_hint) <= 4),
  credit_limit INTEGER CHECK (credit_limit BETWEEN 0 AND 9007199254740991),
  icon TEXT NOT NULL,
  color_token TEXT NOT NULL,
  system_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (book_id, system_key)
) STRICT;

CREATE TABLE payees (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES books(id),
  name TEXT NOT NULL,
  default_account_id TEXT REFERENCES accounts(id),
  default_category_id TEXT REFERENCES accounts(id),
  archived_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE entries (
  fts_id INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  book_id TEXT NOT NULL REFERENCES books(id),
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  time TEXT CHECK (time GLOB '[0-2][0-9]:[0-5][0-9]' AND time < '24:00'),
  kind TEXT NOT NULL CHECK (kind IN ('expense', 'income', 'transfer', 'split', 'refund', 'adjustment', 'opening', 'exchange', 'book_link', 'investment')),
  payee_id TEXT REFERENCES payees(id),
  note TEXT,
  refund_of TEXT REFERENCES entries(id),
  link_group_id TEXT,
  is_one_off INTEGER NOT NULL DEFAULT 0 CHECK (is_one_off IN (0, 1)),
  source TEXT NOT NULL CHECK (source IN ('manual', 'template', 'schedule', 'import', 'sms_text', 'restore')),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  deleted_at INTEGER,
  created_offset_min INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK ((kind = 'refund') = (refund_of IS NOT NULL)),
  CHECK ((kind = 'book_link') = (link_group_id IS NOT NULL)),
  CHECK (refund_of <> id)
) STRICT;

CREATE TABLE postings (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  amount INTEGER NOT NULL CHECK (amount <> 0 AND amount BETWEEN -9007199254740991 AND 9007199254740991),
  currency TEXT NOT NULL,
  memo TEXT,
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (entry_id, position)
) STRICT;

-- No entry FK so a purged entry retains its audit history.
CREATE TABLE entry_revisions (
  sequence INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  entry_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  change TEXT NOT NULL CHECK (change IN ('create', 'update', 'delete', 'restore', 'reconciled_edit')),
  snapshot TEXT CHECK (json_valid(snapshot) AND json_type(snapshot) = 'object'),
  changed_at INTEGER NOT NULL,
  CHECK ((snapshot IS NULL) = (change = 'create')),
  UNIQUE (entry_id, revision)
) STRICT;

CREATE TABLE tags (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES books(id),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (book_id, name)
) STRICT;

CREATE TABLE entry_tags (
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tags(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (entry_id, tag_id)
) STRICT;

CREATE TABLE rates (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  base TEXT NOT NULL,
  quote TEXT NOT NULL CHECK (quote <> base),
  rate TEXT NOT NULL CHECK (rate GLOB '[0-9]*'),
  source TEXT NOT NULL CHECK (source IN ('manual', 'implied', 'imported')),
  entry_id TEXT REFERENCES entries(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (date, base, quote, source, entry_id)
) STRICT;

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL CHECK (json_valid(value)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE backup_events (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('backup', 'verify', 'restore', 'fresh_restore', 'pre_migration_snapshot', 'pre_restore_snapshot')),
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  status TEXT NOT NULL CHECK (status IN ('ok', 'failed', 'cancelled')),
  failed_step TEXT,
  error_code TEXT,
  destination_label TEXT,
  file_name TEXT,
  size_bytes INTEGER CHECK (size_bytes >= 0),
  sha256 TEXT,
  format_version INTEGER,
  schema_version INTEGER,
  manifest_summary TEXT CHECK (json_valid(manifest_summary) AND json_type(manifest_summary) = 'object'),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE balance_cache (
  account_id TEXT NOT NULL REFERENCES accounts(id),
  currency TEXT NOT NULL,
  balance INTEGER NOT NULL CHECK (balance BETWEEN -9007199254740991 AND 9007199254740991),
  as_of_revision INTEGER NOT NULL CHECK (as_of_revision >= 1),
  PRIMARY KEY (account_id, currency)
) STRICT;

CREATE TABLE monthly_totals (
  book_id TEXT NOT NULL REFERENCES books(id),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  currency TEXT NOT NULL,
  yyyymm TEXT NOT NULL CHECK (yyyymm GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  sum INTEGER NOT NULL CHECK (sum BETWEEN -9007199254740991 AND 9007199254740991),
  count INTEGER NOT NULL CHECK (count > 0),
  PRIMARY KEY (book_id, account_id, currency, yyyymm)
) STRICT;

CREATE INDEX ix_postings_account_date ON postings(account_id, date, entry_id);
CREATE INDEX ix_postings_entry ON postings(entry_id);
CREATE INDEX ix_entries_book_date ON entries(book_id, date DESC, id DESC) WHERE deleted_at IS NULL;
CREATE INDEX ix_entries_refund_of ON entries(refund_of) WHERE refund_of IS NOT NULL;
CREATE INDEX ix_entries_link_group ON entries(link_group_id) WHERE link_group_id IS NOT NULL;
CREATE INDEX ix_rates_pair_date ON rates(base, quote, date DESC);
CREATE UNIQUE INDEX ux_rates_without_entry ON rates(date, base, quote, source) WHERE entry_id IS NULL;
CREATE INDEX ix_monthly_totals_book_month ON monthly_totals(book_id, yyyymm);

CREATE VIRTUAL TABLE entries_fts USING fts5(note, payee_name, memo, content='', tokenize='unicode61 remove_diacritics 2');
