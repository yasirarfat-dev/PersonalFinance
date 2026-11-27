// @ts-check
/**
 * D-025: debug builds install as `app.personal.finance.debug`, so debug and release can sit side by side on one device.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const SUFFIX = '.debug';
const MARKER = `applicationIdSuffix "${SUFFIX}"`;

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withDebugAppIdSuffix = (config) =>
  withAppBuildGradle(config, (cfg) => {
    const gradle = cfg.modResults.contents;
    if (gradle.includes(MARKER)) return cfg;
    const pattern = /(buildTypes\s*\{\s*debug\s*\{)/;
    if (!pattern.test(gradle)) {
      throw new Error(
        'with-debug-app-id-suffix: could not find buildTypes.debug in app/build.gradle; update the plugin.',
      );
    }
    cfg.modResults.contents = gradle.replace(pattern, `$1\n            ${MARKER}`);
    return cfg;
  });

module.exports = withDebugAppIdSuffix;
