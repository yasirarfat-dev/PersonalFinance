import type { AccountId, BookId } from '@pf/ledger';

/**
 * After every committed command, the use case emits what changed. Subscribed queries whose declared dependencies
 * intersect re-run (architecture.md § Command and query flow). Ledger data is never kept in a global store.
 */
export interface ChangeSet {
  readonly tables: readonly string[];
  readonly bookId?: BookId;
  readonly accountIds?: readonly AccountId[];
  /** `YYYY-MM` months whose totals changed. */
  readonly months?: readonly string[];
}

export type ChangeListener = (change: ChangeSet) => void;

export interface ChangeBus {
  emit(change: ChangeSet): void;
  subscribe(listener: ChangeListener): () => void;
}

export function createChangeBus(): ChangeBus {
  const listeners = new Set<ChangeListener>();
  return {
    emit(change) {
      for (const listener of [...listeners]) listener(change);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
