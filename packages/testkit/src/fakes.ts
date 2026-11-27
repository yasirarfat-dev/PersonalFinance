import type { Clock, IdGenerator } from '@pf/core';
import { isLocalDate, isUuid, type LocalDate, type Uuid } from '@pf/ledger';

/** A clock that never moves unless told to. Tests must not depend on wall-clock time (conventions.md § Tests). */
export function createFixedClock(nowMs: number, today: string): Clock & { advance(ms: number): void } {
  if (!isLocalDate(today)) throw new Error(`Invalid LocalDate: ${today}`);
  let current = nowMs;
  const date: LocalDate = today;
  return {
    now: () => current,
    today: () => date,
    advance(ms) {
      current += ms;
    },
  };
}

/** Deterministic UUID-shaped ids (`00000000-0000-7000-8000-000000000001`, …) for readable fixtures. */
export function createSequentialIds(): IdGenerator {
  let counter = 0;
  return {
    next(): Uuid {
      counter += 1;
      const id = `00000000-0000-7000-8000-${counter.toString(16).padStart(12, '0')}`;
      if (!isUuid(id)) throw new Error('Sequential id generator overflowed');
      return id;
    },
  };
}
