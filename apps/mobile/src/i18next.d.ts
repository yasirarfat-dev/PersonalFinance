import 'i18next';

import type { sourceResources } from '@pf/i18n';

// Typed translation keys: `t('shell:tabs.home')` is checked at compile time against the English source catalogs.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof sourceResources;
  }
}
