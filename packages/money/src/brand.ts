/** Nominal typing helper: a `Brand<string, 'X'>` is not assignable from a plain string without a validating constructor. */
declare const brand: unique symbol;
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };
