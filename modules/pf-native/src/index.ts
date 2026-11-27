import { requireOptionalNativeModule } from 'expo';

/**
 * Typed JS face of the pf-native Kotlin module. Only `apps/mobile/src/platform` imports this package; it adapts these
 * calls to @pf/core ports (KeyVault, BackupDestination, Scheduler, …). Owner feature: F-PLAT-09.
 */
interface PfNativeModule {
  getBridgeVersion(): number;
  getApiLevel(): number;
}

/** The JS side expects this bridge version; a mismatch means a stale native build. */
export const EXPECTED_BRIDGE_VERSION = 1;

const native = requireOptionalNativeModule<PfNativeModule>('PfNative');

/** `null` when the native module is absent (tests, Expo Go). Callers must handle that instead of crashing. */
export function getAndroidApiLevel(): number | null {
  return native?.getApiLevel() ?? null;
}

export function isBridgeCompatible(): boolean {
  return native !== null && native.getBridgeVersion() === EXPECTED_BRIDGE_VERSION;
}
