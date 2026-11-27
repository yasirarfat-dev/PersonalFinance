import { initReactI18next } from 'react-i18next';
import type { i18n } from 'i18next';

import { createI18n, resolveLanguage } from '@pf/i18n';

import { getPreferredLanguageTags } from '../platform';

export interface AppServices {
  readonly i18n: i18n;
}

/**
 * The startup sequence, kept within the G-PERF-01 budget (architecture.md § Performance design).
 * F-PLAT-05/F-SEC-03 add here, in order: unwrap the DEK (KeyVault) → open the SQLCipher DB and assert `cipher_version`
 * → run pending migrations (snapshot first) → build repositories and use cases. F-PLAT-10 adds the lock gate.
 */
export async function bootstrap(): Promise<AppServices> {
  const language = resolveLanguage(getPreferredLanguageTags());
  const i18n = await createI18n({ language, plugins: [initReactI18next] });
  return { i18n };
}
