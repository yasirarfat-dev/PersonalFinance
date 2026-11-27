/** Spacing, radii, sizes, type and motion (design-system.md § Tokens). 4 dp base; 48 dp minimum targets. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  /** Screen side gutter. */
  gutter: 20,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  full: 999,
} as const;

export const size = {
  /** Minimum touch target (G-A11Y-03). */
  minTarget: 48,
  /** Keypad keys on phones (design-system.md § Amount keypad). */
  keypadKey: 64,
  fab: 56,
  icon: 24,
  iconSmall: 20,
  tabBar: 64,
  hairline: 1,
} as const;

/**
 * Seven type steps, system font (Roboto/Noto with Bengali and Devanagari fallbacks). Line heights are ≥ 1.4× so tall
 * scripts (bn, hi) never clip. Amounts always add `tabular-nums` (see Text `tabular`).
 */
export const typeScale = {
  display: { fontSize: 36, lineHeight: 51, fontWeight: '700', letterSpacing: -0.7 },
  headline: { fontSize: 28, lineHeight: 40, fontWeight: '700', letterSpacing: -0.45 },
  title: { fontSize: 21, lineHeight: 30, fontWeight: '700', letterSpacing: -0.2 },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600', letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '400', letterSpacing: 0.2 },
} as const;

export type TypeVariant = keyof typeof typeScale;

/** 100–200 ms, transform/opacity only. With reduced motion: crossfade or nothing (G-A11Y-06). */
export const motion = {
  fast: 100,
  standard: 150,
  slow: 200,
} as const;
