/**
 * Colour roles (design-system.md § Tokens). Layered monochrome surfaces, soft ink and inverted-ink pill buttons.
 * Green, red and yellow carry status or destructive meaning.
 * Spending is neutral `text`, never red. Every pair is contrast-tested in contrast.test.ts (F-PLAT-07.AC1, G-A11Y-04).
 */
export interface ColorTokens {
  readonly bg: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly surfaceMuted: string;
  readonly text: string;
  readonly textMuted: string;
  /** Accent for text and icons (links, selected states). */
  readonly primary: string;
  /** Fill for primary buttons; `onPrimary` is the text on it. */
  readonly primaryFill: string;
  readonly onPrimary: string;
  readonly primarySoft: string;
  readonly onPrimarySoft: string;
  readonly positive: string;
  readonly positiveSoft: string;
  readonly negativeStrong: string;
  readonly onNegativeStrong: string;
  readonly negativeSoft: string;
  readonly warning: string;
  readonly warningSoft: string;
  readonly info: string;
  readonly infoSoft: string;
  readonly border: string;
  readonly borderStrong: string;
  /** The raised + button fill (inverted ink); `onAccent` is the icon on it. */
  readonly accent: string;
  readonly onAccent: string;
  readonly focus: string;
  readonly ripple: string;
  readonly scrim: string;
}

export const lightColors: ColorTokens = {
  bg: '#F2F2F5',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#E9E9EE',
  text: '#17171A',
  textMuted: '#56565D',
  primary: '#17171A',
  primaryFill: '#17171A',
  onPrimary: '#FFFFFF',
  primarySoft: '#E9E9EE',
  onPrimarySoft: '#17171A',
  positive: '#006C48',
  positiveSoft: '#E5F8F1',
  negativeStrong: '#B81E2D',
  onNegativeStrong: '#FFFFFF',
  negativeSoft: '#FDE8EA',
  warning: '#715A00',
  warningSoft: '#FFF8D6',
  info: '#45454E',
  infoSoft: '#E9E9EE',
  border: '#DEDEE5',
  borderStrong: '#7E7E88',
  accent: '#17171A',
  onAccent: '#FFFFFF',
  focus: '#17171A',
  ripple: '#17171A1A',
  scrim: '#0D0D0F66',
};

/** Near-black canvas with graphite surfaces, the default theme. */
export const darkColors: ColorTokens = {
  bg: '#0D0D0F',
  surface: '#1B1B1F',
  surfaceRaised: '#232327',
  surfaceMuted: '#2B2B31',
  text: '#F2F2F4',
  textMuted: '#ABABB3',
  primary: '#F2F2F4',
  primaryFill: '#F2F2F4',
  onPrimary: '#17171A',
  primarySoft: '#2B2B31',
  onPrimarySoft: '#F2F2F4',
  positive: '#00BA7C',
  positiveSoft: '#0B2A21',
  negativeStrong: '#FF777C',
  onNegativeStrong: '#17171A',
  negativeSoft: '#2D1215',
  warning: '#FFD400',
  warningSoft: '#2B2610',
  info: '#B4B4BD',
  infoSoft: '#29292E',
  border: '#34343B',
  borderStrong: '#787883',
  accent: '#F2F2F4',
  onAccent: '#17171A',
  focus: '#F2F2F4',
  ripple: '#F2F2F41F',
  scrim: '#00000099',
};
