/**
 * Thin TypeScript wrappers over Expo and native modules that implement @pf/core ports (architecture.md § Repository layout).
 * Only src/composition imports from here. pf-native wrappers (KeyVault, BackupDestination, Scheduler) arrive with F-PLAT-09.
 */
export { createDeviceLocale, getPreferredLanguageTags } from './locale';
