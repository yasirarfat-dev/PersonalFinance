/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/android',
  // Jest can't transform lucide's .mjs entry; tests use its CommonJS build (Metro keeps the tree-shaken ESM build).
  moduleNameMapper: {
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|expo-router|react-native-svg|lucide-react-native|i18next-icu|intl-messageformat|@formatjs/.*|@pf/.*|pf-native))',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/e2e/'],
};
