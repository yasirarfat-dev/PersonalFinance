import { getCalendars, getLocales } from 'expo-localization';

import type { Locale, LocaleInfo } from '@pf/core';

/** expo-localization numbers weekdays 1 = Sunday … 7 = Saturday; the port uses ISO 1 = Monday … 7 = Sunday. */
const ISO_WEEKDAY: Readonly<Record<number, LocaleInfo['firstWeekday']>> = { 1: 7, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6 };

/** expo-localization adapter for the @pf/core `Locale` port. Digits follow the user setting later (F-L10N-02). */
export function createDeviceLocale(): Locale {
  return {
    current(): LocaleInfo {
      const [primary] = getLocales();
      const [calendar] = getCalendars();
      const weekday = calendar.firstWeekday;
      return {
        languageTag: primary.languageTag,
        regionCode: primary.regionCode,
        textDirection: primary.textDirection,
        firstWeekday: weekday === null ? 1 : (ISO_WEEKDAY[weekday] ?? 1),
        digits: 'latn',
      };
    },
  };
}

/** Device language tags, most preferred first, for @pf/i18n `resolveLanguage`. */
export function getPreferredLanguageTags(): string[] {
  return getLocales().map((locale) => locale.languageTag);
}
