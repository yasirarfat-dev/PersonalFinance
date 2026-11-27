import type { DomainError, Entry, EntryId, Result, Uuid } from '@pf/ledger';

export type EntrySource = 'manual' | 'template' | 'schedule' | 'import' | 'sms_text' | 'restore';

export interface StoredEntry {
  readonly entry: Entry;
  readonly payeeId: Uuid | null;
  readonly source: EntrySource;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly createdOffsetMin: number;
}

export interface NewEntry {
  readonly entry: Entry;
  readonly payeeId?: Uuid | null;
  readonly source?: EntrySource;
  readonly createdOffsetMin: number;
  readonly confirmOverRefund?: boolean;
}

export interface EntryUpdate {
  readonly entry: Entry;
  readonly expectedRevision: number;
  readonly payeeId?: Uuid | null;
  readonly confirmOverRefund?: boolean;
  readonly confirmReconciledEdit?: boolean;
}

export type EntryWrite = NewEntry | EntryUpdate;

export interface LedgerRepository {
  get(id: EntryId): Promise<StoredEntry | null>;
  /** Submit both sides of a book link in a single write. Edits carry the revision read by the caller. */
  write(first: EntryWrite, second?: EntryWrite): Promise<Result<readonly StoredEntry[], DomainError>>;
}
