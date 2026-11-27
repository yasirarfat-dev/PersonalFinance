import type { LocalDate } from '@pf/ledger';

/** Time is injected, never read globally (conventions.md § Tests). Adapters: system clock; fixed clock in tests. */
export interface Clock {
  /** Unix epoch milliseconds. */
  now(): number;
  /** Today's calendar date in the user's time zone. */
  today(): LocalDate;
}
