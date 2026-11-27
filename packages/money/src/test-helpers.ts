import type { MoneyResult } from './money-result';

export function checked<T, E extends string>(result: MoneyResult<T, E>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
