/**
 * Module boundaries from docs/architecture.md § Layers and dependency rules (F-PLAT-01.AC6, D-006).
 *
 *   apps/mobile (features, composition)  → anything below, only via package public APIs
 *   packages/ui, packages/i18n           → presentation building blocks (ui may use money + i18n, never the domain)
 *   packages/core                        → ledger, money
 *   packages/ledger                      → money
 *   packages/money                       → nothing internal
 *   packages/db, packages/backup         → adapters: core, ledger, money; never ui
 *
 * A violation fails `pnpm depcruise`. Change a rule only with a decision entry (docs/decisions.md).
 */
const PURE = '^packages/(money|ledger|core)/';
const TEST_FILE = '\\.(test|prop\\.test)\\.(ts|tsx|mts|mjs)$';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Cycles make layers meaningless and break incremental builds.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Every import must resolve (this also catches deep imports blocked by package.json "exports").',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-undeclared-dependencies',
      severity: 'error',
      comment:
        'Hoisted node_modules make undeclared imports work by accident; declare every dependency in the importing package.',
      from: { path: '^(apps|packages|modules|tools)/' },
      to: { dependencyTypes: ['npm-no-pkg', 'unknown'] },
    },
    {
      name: 'pure-domain-no-platform',
      severity: 'error',
      comment:
        'money, ledger and core are pure TypeScript: no React, React Native, Expo or Node built-ins (architecture.md).',
      from: { path: PURE, pathNot: TEST_FILE },
      to: {
        path: '(^|/)node_modules/(react|react-native|react-dom|expo|expo-[^/]+|@expo/[^/]+|@react-native[^/]*)/',
      },
    },
    {
      name: 'pure-domain-no-node-builtins',
      severity: 'error',
      from: { path: PURE, pathNot: TEST_FILE },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'money-imports-nothing-internal',
      severity: 'error',
      from: { path: '^packages/money/' },
      to: { path: '^(packages/(?!money/)|apps/|modules/|tools/)' },
    },
    {
      name: 'ledger-imports-only-money',
      severity: 'error',
      from: { path: '^packages/ledger/' },
      to: { path: '^(packages/(?!(ledger|money)/)|apps/|modules/|tools/)' },
    },
    {
      name: 'core-imports-only-ledger-and-money',
      severity: 'error',
      comment: 'core defines ports; adapters (db, backup, platform) implement them, never the other way round.',
      from: { path: '^packages/core/', pathNot: TEST_FILE },
      to: { path: '^(packages/(?!(core|ledger|money)/)|apps/|modules/|tools/)' },
    },
    {
      name: 'adapters-never-import-presentation',
      severity: 'error',
      from: { path: '^packages/(db|backup)/' },
      to: { path: '^(packages/(ui|i18n|testkit)/|apps/|modules/)' },
    },
    {
      name: 'ui-no-domain',
      severity: 'error',
      comment: 'ui is presentation only: it may format money and use i18n, never the ledger, use cases or adapters.',
      from: { path: '^packages/ui/' },
      to: { path: '^(packages/(ledger|core|db|backup|testkit)/|apps/|modules/)' },
    },
    {
      name: 'i18n-imports-only-money',
      severity: 'error',
      from: { path: '^packages/i18n/' },
      to: { path: '^(packages/(?!(i18n|money)/)|apps/|modules/|tools/)' },
    },
    {
      name: 'testkit-only-in-tests-and-tools',
      severity: 'error',
      comment: 'Fixtures and fakes never ship in the app.',
      from: { path: '^(apps|packages|modules)/', pathNot: [TEST_FILE, '^packages/testkit/', '/testing/'] },
      to: { path: '^packages/testkit/' },
    },
    {
      name: 'nothing-imports-apps',
      severity: 'error',
      from: { path: '^(packages|modules|tools)/' },
      to: { path: '^apps/' },
    },
    {
      name: 'only-public-package-apis',
      severity: 'error',
      comment: 'Another package is imported only through its package.json "exports" entry points.',
      from: { path: '^(?:apps|packages|modules|tools)/([^/]+)/' },
      to: {
        path: '^packages/[^/]+/src/',
        pathNot: ['^packages/[^/]+/src/index\\.ts$', '^packages/db/src/drivers/(node|expo)\\.ts$', '^packages/$1/'],
      },
    },
    {
      name: 'features-only-via-index',
      severity: 'error',
      comment: 'A feature imports another feature only through its index.ts (conventions.md § Module public API).',
      from: { path: '^apps/mobile/src/features/([^/]+)/' },
      to: {
        path: '^apps/mobile/src/features/([^/]+)/',
        pathNot: ['^apps/mobile/src/features/$1/', '^apps/mobile/src/features/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'routes-are-thin',
      severity: 'error',
      comment:
        'Routes render feature screens and contain no logic: they import feature index files and the composition root only.',
      from: { path: '^apps/mobile/app/' },
      to: {
        path: '^apps/mobile/src/',
        pathNot: ['^apps/mobile/src/features/[^/]+/index\\.ts$', '^apps/mobile/src/composition/index\\.ts$'],
      },
    },
    {
      name: 'only-composition-wires-adapters',
      severity: 'error',
      comment: 'Concrete adapters (db, backup, platform wrappers, pf-native) are wired in src/composition only.',
      from: { path: '^apps/mobile/', pathNot: ['^apps/mobile/src/(composition|platform)/', TEST_FILE] },
      to: { path: ['^packages/(db|backup)/', '^apps/mobile/src/platform/', '^modules/pf-native/'] },
    },
    {
      name: 'pf-native-only-via-platform',
      severity: 'error',
      from: { path: '^apps/mobile/src/composition/' },
      to: { path: '^modules/pf-native/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['(^|/)(build|coverage|android|ios|\\.expo)/', '\\.d\\.ts$'] },
    tsPreCompilationDeps: true,
    // Root devDependencies (vitest, fast-check, typescript) are shared test tooling, declared once.
    combinedDependencies: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['react-native', 'import', 'require', 'node', 'default', 'types'],
      mainFields: ['react-native', 'module', 'main', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.d.ts'],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
