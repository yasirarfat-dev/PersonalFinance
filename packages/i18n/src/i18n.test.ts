import { describe, expect, it } from 'vitest';

import { createI18n, isRtlLanguage, resolveLanguage } from './index';

describe('locale resolution', () => {
  it('falls back to English when no shipped language matches', () => {
    expect(resolveLanguage(['bn-BD', 'xx'])).toBe('en');
    expect(resolveLanguage(['en-IN'])).toBe('en');
    expect(resolveLanguage([])).toBe('en');
  });

  it('knows right-to-left languages', () => {
    expect(isRtlLanguage('ar-XB')).toBe(true);
    expect(isRtlLanguage('bn')).toBe(false);
  });
});

describe('createI18n', () => {
  it('resolves namespaced keys and ICU placeholders', async () => {
    const i18n = await createI18n({ language: 'en' });
    expect(i18n.t('shell:tabs.home')).toBe('Home');
    expect(i18n.t('shell:a11y.tabHint', { name: 'Activity' })).toBe('Shows the Activity tab');
  });
});
