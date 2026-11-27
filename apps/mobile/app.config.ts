import type { ConfigContext, ExpoConfig } from 'expo/config';

import { version } from './package.json';

/**
 * All native configuration lives here and in ./plugins (CNG: android/ is generated and never committed).
 * Build variants and IDs: docs/architecture.md § Build variants and configuration.
 */

// D-025: permanent once published. Debug builds get the `.debug` suffix via ./plugins/with-debug-app-id-suffix.
const APPLICATION_ID = 'app.personal.finance';
const isPerf = process.env['PF_PERF'] === '1';

// Changesets versions the app package. Reserve three decimal places each for the minor and patch numbers.
const [major, minor, patch] = version.split('.').map(Number);
if (
  !/^\d+\.\d+\.\d+$/.test(version) ||
  major === undefined ||
  minor === undefined ||
  patch === undefined ||
  major > 2099 ||
  minor > 999 ||
  patch > 999 ||
  version === '0.0.0'
) {
  throw new Error('The app version must be a stable SemVer that fits in Android versionCode.');
}
const versionCode = major * 1_000_000 + minor * 1_000 + patch;

// Native splash/icon backgrounds can't read JS tokens; keep these in sync with @pf/ui tokens (`bg`).
// The app defaults to dark, including the splash in both system themes.
const SPLASH_BACKGROUND = '#0D0D0F';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isPerf ? 'PersonalFinance Perf' : 'PersonalFinance', // working display name (A-02, Q-01)
  slug: 'personal-finance',
  version,
  scheme: isPerf ? 'personalfinance-perf' : 'personalfinance',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  platforms: ['android'],
  backgroundColor: SPLASH_BACKGROUND,
  android: {
    package: isPerf ? `${APPLICATION_ID}.perf` : APPLICATION_ID,
    versionCode,
    adaptiveIcon: {
      backgroundColor: SPLASH_BACKGROUND,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: true,
    // Default Expo permissions we never need. INTERNET is removed from release only (R-12), see ./plugins.
    blockedPermissions: [
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_NETWORK_STATE',
    ],
  },
  experiments: {
    typedRoutes: true,
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: SPLASH_BACKGROUND,
        dark: { backgroundColor: SPLASH_BACKGROUND },
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // Expo SDK 58 modules require compileSdk 37 (AAR metadata, research.md PF-25, D-030). Runtime behaviour follows targetSdk,
          // which stays 36 as Google Play requires from 2026-08-31 (PF-20). minSdk stays the Expo default (A-03).
          compileSdkVersion: 37,
          targetSdkVersion: 36,
          buildToolsVersion: '37.0.0',
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          usesCleartextTraffic: false,
        },
      },
    ],
    // D-009: SQLCipher-encrypted SQLite. PRAGMA key silently no-ops without it (PF-19), so startup asserts cipher_version (F-PLAT-05).
    ['expo-sqlite', { useSQLCipher: true, enableFTS: true }],
    ['expo-localization', { supportsRTL: true }],
    ['expo-local-authentication', { faceIDPermission: false }],
    './plugins/with-release-no-internet',
    './plugins/with-debug-app-id-suffix',
    './plugins/with-android-abi-splits',
    ...(isPerf ? ['./plugins/with-android-perf-entry'] : []),
  ],
});
