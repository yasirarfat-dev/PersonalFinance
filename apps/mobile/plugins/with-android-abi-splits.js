// @ts-check
const { withAppBuildGradle } = require('expo/config-plugins');

const SPLITS = `    splits {
        abi {
            enable providers.gradleProperty("pfReleaseAbiSplits").orElse("false").get().toBoolean()
            reset()
            include "arm64-v8a", "x86_64"
            universalApk false
        }
    }`;

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withAndroidAbiSplits = (config) =>
  withAppBuildGradle(config, (cfg) => {
    const gradle = cfg.modResults.contents;
    if (gradle.includes(SPLITS)) return cfg;
    const android = /^android \{$/m;
    if (!android.test(gradle)) {
      throw new Error('with-android-abi-splits: could not find the android block in app/build.gradle.');
    }
    cfg.modResults.contents = gradle.replace(android, `$&\n${SPLITS}`);
    return cfg;
  });

module.exports = withAndroidAbiSplits;
