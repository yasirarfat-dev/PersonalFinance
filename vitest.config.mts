import { defineConfig } from 'vitest/config';

/**
 * Vitest runs the pure packages, adapters and tools in Node (D-026). React Native code (packages/ui, apps/mobile) runs under jest-expo.
 * Tests must not touch the network, wall-clock time or device locale (conventions.md § Tests).
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'domain',
          environment: 'node',
          include: ['packages/{money,ledger,core}/src/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'adapters',
          environment: 'node',
          include: ['packages/{db,backup,i18n,testkit}/src/**/*.test.ts', 'modules/pf-native/src/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'tools',
          environment: 'node',
          include: ['tools/*/src/**/*.test.ts', 'tools/scripts/**/*.test.mjs'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/{money,ledger,core,db,backup,i18n}/src/**'],
      exclude: ['**/*.test.ts', '**/index.ts'],
    },
  },
});
