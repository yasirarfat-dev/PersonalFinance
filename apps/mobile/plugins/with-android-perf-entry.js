// @ts-check
const fs = require('node:fs/promises');
const path = require('node:path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const entryFile = 'index.perf.js';
const entrySource = `import { runPerformanceFixture } from '../src/composition/testing/performance';
import 'expo-router/entry';

void runPerformanceFixture(require('./perf-fixture.db'));
`;

/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) =>
  withAppBuildGradle(
    withDangerousMod(config, [
      'android',
      async (cfg) => {
        await fs.writeFile(path.join(cfg.modRequest.platformProjectRoot, entryFile), entrySource);
        return cfg;
      },
    ]),
    (cfg) => {
      const gradle = cfg.modResults.contents;
      const entry = `entryFile = file("../${entryFile}")`;
      if (gradle.includes(entry)) return cfg;
      const expoEntry = /^ {4}entryFile = .*resolveAppEntry.*$/m;
      if (!expoEntry.test(gradle)) throw new Error('with-android-perf-entry: Expo entryFile was not found');
      cfg.modResults.contents = gradle.replace(expoEntry, `    ${entry}`);
      return cfg;
    },
  );
