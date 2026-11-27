import { describe, expect, it } from 'vitest';

import { andThen, err, isLocalDate, mapResult, ok } from './index';

describe('Result helpers', () => {
  it('maps and chains only on success', () => {
    expect(mapResult(ok(2), (n) => n * 3)).toEqual(ok(6));
    expect(mapResult(err('E'), (n: number) => n * 3)).toEqual(err('E'));
    expect(andThen(ok(1), () => err('LATER'))).toEqual(err('LATER'));
  });
});

describe('LocalDate', () => {
  it('accepts real calendar dates only', () => {
    expect(isLocalDate('2024-02-29')).toBe(true);
    expect(isLocalDate('2026-02-29')).toBe(false);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('2026-1-01')).toBe(false);
  });
});
