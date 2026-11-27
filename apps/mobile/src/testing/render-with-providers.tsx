import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createI18n } from '@pf/i18n';
import { ThemeProvider, type SchemeName } from '@pf/ui';

const SAFE_AREA = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

/** Renders with the same providers as AppRoot, in English, so tests never depend on device locale (conventions.md § Tests). */
export async function renderWithProviders(ui: ReactElement, { scheme = 'light' }: { scheme?: SchemeName } = {}) {
  const i18n = await createI18n({ language: 'en', plugins: [initReactI18next] });
  return render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider scheme={scheme}>{ui}</ThemeProvider>
      </I18nextProvider>
    </SafeAreaProvider>,
  );
}
