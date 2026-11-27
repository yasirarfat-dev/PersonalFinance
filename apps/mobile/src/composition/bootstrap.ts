import { initReactI18next } from 'react-i18next';
import type { i18n } from 'i18next';

import { createI18n, resolveLanguage } from '@pf/i18n';

import { getPreferredLanguageTags } from '../platform';

export interface AppServices {
  readonly i18n: i18n;
}

/**
 * The startup sequence, kept within the G-PERF-01 budget (architecture.md § Performance design).
 * F-SEC-03 will obtain the DEK from KeyVault and hand it to openLedgerStorage. F-BAK-07 supplies the snapshot callback.
 * F-PLAT-10 adds the lock gate.
 */
export async function bootstrap(): Promise<AppServices> {
  const language = resolveLanguage(getPreferredLanguageTags());
  const i18n = await createI18n({ language, plugins: [initReactI18next] });
  return { i18n };
}
