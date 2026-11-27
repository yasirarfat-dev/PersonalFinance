/**
 * @pf/i18n: catalogs, locale resolution and the i18next factory (architecture.md § Localization).
 * Owner features: F-L10N-01 (catalogs, 7 launch locales, pseudo-locales en-XA / ar-XB), F-L10N-02 (amount entry/formatting, with @pf/money).
 */
export { createI18n } from './create-i18n';
export type { CreateI18nOptions } from './create-i18n';
export { FALLBACK_LANGUAGE, LAUNCH_LANGUAGES, SHIPPED_LANGUAGES, isRtlLanguage, resolveLanguage } from './locales';
export type { ShippedLanguage } from './locales';
export { DEFAULT_NAMESPACE, NAMESPACES, resources, sourceResources } from './resources';
export type { Namespace } from './resources';
