import { darkColors, lightColors, motion, radius, size, space, typeScale, type ColorTokens } from '../tokens';

export type SchemeName = 'light' | 'dark';

export interface Theme {
  readonly scheme: SchemeName;
  readonly colors: ColorTokens;
  readonly space: typeof space;
  readonly radius: typeof radius;
  readonly size: typeof size;
  readonly type: typeof typeScale;
  readonly motion: typeof motion;
}

const base = { space, radius, size, type: typeScale, motion } as const;

/** Exactly two theme objects exist, so style caches keyed by theme identity always hit. High contrast (F-A11Y-04) adds a third. */
export const themes: Readonly<Record<SchemeName, Theme>> = {
  light: { scheme: 'light', colors: lightColors, ...base },
  dark: { scheme: 'dark', colors: darkColors, ...base },
};
