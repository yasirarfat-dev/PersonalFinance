import i18next, { type i18n, type Module, type Newable } from 'i18next';
import ICU from 'i18next-icu';

import { DEFAULT_NAMESPACE, NAMESPACES, resources } from './resources';
import { FALLBACK_LANGUAGE, type ShippedLanguage } from './locales';

export interface CreateI18nOptions {
  readonly language: ShippedLanguage;
  /** Framework bindings such as react-i18next's `initReactI18next`, supplied by the app's composition root. */
  readonly plugins?: readonly (Module | Newable<Module>)[];
}

/** Builds an isolated i18next instance (never the global singleton) so tests and the app cannot leak state into each other. */
export async function createI18n({ language, plugins = [] }: CreateI18nOptions): Promise<i18n> {
  const instance = i18next.createInstance();
  instance.use(ICU);
  for (const plugin of plugins) instance.use(plugin);
  await instance.init({
    lng: language,
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: Object.keys(resources),
    resources,
    ns: NAMESPACES,
    defaultNS: DEFAULT_NAMESPACE,
    interpolation: { escapeValue: false },
    returnNull: false,
    initAsync: false,
  });
  return instance;
}
