import activity from '../locales/en/activity.json';
import capture from '../locales/en/capture.json';
import common from '../locales/en/common.json';
import errors from '../locales/en/errors.json';
import home from '../locales/en/home.json';
import plan from '../locales/en/plan.json';
import settings from '../locales/en/settings.json';
import shell from '../locales/en/shell.json';

/**
 * English is the source catalog (conventions.md § i18n). Every other locale must have exactly these keys
 * (`pnpm i18n:check`, G-L10N-01). Catalogs are ICU MessageFormat: plurals and selects live in the message, never in code.
 */
export const sourceResources = { activity, capture, common, errors, home, plan, settings, shell } as const;

export type Namespace = keyof typeof sourceResources;
export const NAMESPACES = Object.keys(sourceResources) as Namespace[]; // keys of a const object literal: safe by construction
export const DEFAULT_NAMESPACE: Namespace = 'common';

/** Catalogs shipped in this build, keyed by language tag. Lazy loading per locale arrives with F-L10N-01. */
export const resources = { en: sourceResources } as const;
