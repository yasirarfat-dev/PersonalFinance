/** Launch languages (D-003, A-01). A language is shipped only once its catalogs pass the coverage check. */
export const LAUNCH_LANGUAGES = ['en', 'bn', 'hi', 'es', 'fr', 'de', 'pt'] as const;

/** Languages with catalogs in this build. Grows as F-L10N-01 adds catalogs. */
export const SHIPPED_LANGUAGES = ['en'] as const;
export type ShippedLanguage = (typeof SHIPPED_LANGUAGES)[number];

export const FALLBACK_LANGUAGE: ShippedLanguage = 'en';

const RTL_LANGUAGES = new Set(['ar', 'fa', 'he', 'ur']);

function isShipped(language: string): language is ShippedLanguage {
  return (SHIPPED_LANGUAGES as readonly string[]).includes(language);
}

/**
 * Device locale → best shipped match → English (architecture.md § Localization). Matches on the language subtag;
 * region-specific catalogs (e.g. `pt-BR`) can be added later without changing callers.
 */
export function resolveLanguage(preferredTags: readonly string[]): ShippedLanguage {
  for (const tag of preferredTags) {
    const language = tag.toLowerCase().split(/[-_]/)[0] ?? '';
    if (isShipped(language)) return language;
  }
  return FALLBACK_LANGUAGE;
}

export function isRtlLanguage(tag: string): boolean {
  return RTL_LANGUAGES.has(tag.toLowerCase().split(/[-_]/)[0] ?? '');
}
