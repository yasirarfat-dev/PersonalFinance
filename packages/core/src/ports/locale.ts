/** The user's locale facts (architecture.md § Localization). Device adapter: expo-localization; tests: a fixed locale. */
export interface LocaleInfo {
  /** BCP 47 tag of the resolved app language, e.g. `bn-BD`. */
  readonly languageTag: string;
  /** ISO 3166 region, used to default the home currency (A-08). */
  readonly regionCode: string | null;
  readonly textDirection: 'ltr' | 'rtl';
  /** 1 = Monday … 7 = Sunday. */
  readonly firstWeekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly digits: 'latn' | 'beng' | 'deva';
}

export interface Locale {
  current(): LocaleInfo;
}
