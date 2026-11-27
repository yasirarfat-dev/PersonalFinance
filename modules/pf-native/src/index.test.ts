import { describe, expect, it, vi } from 'vitest';

vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));

const { getAndroidApiLevel, isBridgeCompatible } = await import('./index');

describe('pf-native JS facade', () => {
  it('degrades to null when the native module is missing', () => {
    expect(getAndroidApiLevel()).toBeNull();
    expect(isBridgeCompatible()).toBe(false);
  });
});
