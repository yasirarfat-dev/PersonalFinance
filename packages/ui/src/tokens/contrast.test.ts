import { describe, expect, it } from '@jest/globals';

import { contrastRatio, darkColors, lightColors, type ColorTokens } from './index';

type Role = keyof ColorTokens;
const TEXT_ROLES: Role[] = ['text', 'textMuted', 'primary', 'positive', 'negativeStrong', 'warning', 'info'];
const SURFACES: Role[] = ['bg', 'surface', 'surfaceRaised', 'surfaceMuted'];
const ON_PAIRS: [Role, Role][] = [
  ['onPrimary', 'primaryFill'],
  ['onPrimarySoft', 'primarySoft'],
  ['onNegativeStrong', 'negativeStrong'],
  ['positive', 'positiveSoft'],
  ['warning', 'warningSoft'],
  ['info', 'infoSoft'],
  ['negativeStrong', 'negativeSoft'],
  ['text', 'primarySoft'],
];
const NON_TEXT: Role[] = ['borderStrong', 'focus', 'primary', 'primaryFill'];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
] as const)('%s theme contrast (G-A11Y-04)', (_name, colors) => {
  it.each(TEXT_ROLES.flatMap((t) => SURFACES.map((s) => [t, s] as const)))('%s on %s ≥ 4.5:1', (text, surface) => {
    expect(contrastRatio(colors[text], colors[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(ON_PAIRS)('%s on %s ≥ 4.5:1', (text, surface) => {
    expect(contrastRatio(colors[text], colors[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NON_TEXT.flatMap((r) => (['surface', 'bg'] as const).map((s) => [r, s] as const)))(
    'non-text %s on %s ≥ 3:1',
    (role, surface) => {
      expect(contrastRatio(colors[role], colors[surface])).toBeGreaterThanOrEqual(3);
    },
  );

  it('accent on tab bar surface and onAccent on accent ≥ 3:1', () => {
    expect(contrastRatio(colors.accent, colors.surface)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(3);
  });
});
