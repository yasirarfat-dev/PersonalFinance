export type MoneyResult<T, E> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };
