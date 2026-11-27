/**
 * ESLint flat config. Encodes the project rules from docs/conventions.md that a type checker can't see:
 * money (no float ops), dates (no Date in the domain), i18n (no literal UI text), RTL (logical start/end only),
 * tokens (no raw colours outside packages/ui/src/tokens) and accessibility (every pressable has a role).
 * Plugin choice: D-027 (eslint-plugin-react-native-a11y and eslint-plugin-react don't support ESLint 10, so these are in-repo selectors).
 */
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { exactMoney } from './tools/scripts/eslint-exact-money.mjs';

const TS_FILES = ['**/*.{ts,tsx,mts,cts}'];

/** conventions.md § Money: common floating-point APIs are forbidden on amounts. */
const MONEY_RULES = [
  {
    selector: "CallExpression[callee.name='parseFloat']",
    message: 'No parseFloat on money. Parse with @pf/money (financial-rules.md R3).',
  },
  {
    selector: "MemberExpression[object.name='Number'][property.name='parseFloat']",
    message: 'No parseFloat on money. Parse with @pf/money.',
  },
  {
    selector: "MemberExpression[property.name='toFixed']",
    message: 'No toFixed on money. Format with @pf/money / <Amount>.',
  },
  {
    selector: "MemberExpression[object.name='Math'][property.name='round']",
    message: 'No Math.round on money. Use @pf/money half-even rounding (R1).',
  },
];

/** conventions.md § Dates: calendar dates are LocalDate; Date only in Clock adapters and formatting. */
const DATE_RULES = [
  {
    selector: "NewExpression[callee.name='Date']",
    message: 'No Date in the domain. Use LocalDate / epoch ms via the Clock port.',
  },
  {
    selector: "MemberExpression[object.name='Date'][property.name='now']",
    message: 'No Date.now() in the domain. Inject the Clock port.',
  },
];

/** conventions.md § i18n: every user-visible string goes through t(). */
const I18N_RULES = [
  { selector: 'JSXText[value=/\\p{L}/u]', message: 'User-visible text must come from i18n: t("namespace:key").' },
  {
    selector:
      'JSXAttribute[name.name=/^(accessibilityLabel|accessibilityHint|title|placeholder|label|body|eyebrow)$/] > Literal[value=/\\p{L}/u]',
    message: 'Labels must come from i18n: t("namespace:key").',
  },
];

/** conventions.md § Styling: logical start/end only, so layouts mirror in RTL. */
const RTL_RULES = [
  {
    selector:
      'Property[key.name=/^(margin|padding|border)(Left|Right)(Width|Color)?$|^border(Top|Bottom)?(Left|Right)Radius$/]',
    message: 'Use logical properties (marginStart/End, paddingStart/End, borderStart…/End…) so RTL mirrors.',
  },
  { selector: 'Property[key.name=/^(left|right)$/]', message: 'Use start/end instead of left/right so RTL mirrors.' },
  {
    selector: "Property[key.name='textAlign'][value.value=/^(left|right)$/]",
    message: 'Use <Text align="start|end"> instead.',
  },
];

/** design-system.md: colours come from tokens only. */
const TOKEN_RULES = [
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
    message: 'Raw colour. Use a @pf/ui colour token.',
  },
  { selector: 'Literal[value=/^rgba?\\(/]', message: 'Raw colour. Use a @pf/ui colour token.' },
];

/** conventions.md § Accessibility in code: every interactive element has a role. */
const A11Y_RULES = [
  {
    selector:
      "JSXOpeningElement[name.name=/^(Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback)$/]:not(:has(JSXAttribute[name.name='accessibilityRole']))",
    message: 'Pressables need accessibilityRole (and a translated accessibilityLabel when there is no visible text).',
  },
  {
    selector: 'JSXOpeningElement[name.name=/^Touchable/]',
    message: 'Use Pressable (with android_ripple) instead of Touchable*.',
  },
];

const restrict = (...groups) => ['error', ...groups.flat()];

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/build/**',
      '**/coverage/**',
      '**/.expo/**',
      'apps/mobile/android/**',
      'apps/mobile/ios/**',
      '**/expo-env.d.ts',
      'docs/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['**/*.cjs', 'apps/mobile/*.js', 'apps/mobile/plugins/**/*.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
  ...tseslint.configs.strictTypeChecked.map((config) => ({ ...config, files: TS_FILES })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({ ...config, files: TS_FILES })),
  {
    files: TS_FILES,
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['vitest.config.mts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: false }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
    },
  },
  {
    files: ['**/*.tsx', 'apps/mobile/src/**/*.ts', 'packages/ui/src/**/*.ts'],
    ...reactHooks.configs.flat['recommended-latest'],
  },

  // Domain purity: money, ledger, core (architecture.md § Layers). Imports are also enforced by dependency-cruiser.
  {
    files: ['packages/{ledger,core}/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { 'no-restricted-syntax': restrict(MONEY_RULES, DATE_RULES) },
  },
  {
    files: ['packages/money/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    plugins: { 'pf-money': { rules: { exact: exactMoney } } },
    rules: {
      'no-restricted-syntax': restrict(MONEY_RULES, DATE_RULES),
      'pf-money/exact': 'error',
    },
  },
  {
    files: ['packages/{db,backup}/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { 'no-restricted-syntax': restrict(MONEY_RULES) },
  },

  // Presentation: features and the UI kit.
  {
    files: ['apps/mobile/{app,src}/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}', 'apps/mobile/src/features/dev/**', 'apps/mobile/src/testing/**'],
    rules: { 'no-restricted-syntax': restrict(MONEY_RULES, I18N_RULES, RTL_RULES, TOKEN_RULES, A11Y_RULES) },
  },
  {
    files: ['apps/mobile/src/features/dev/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': restrict(RTL_RULES, TOKEN_RULES, A11Y_RULES) },
  },
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}', 'packages/ui/src/tokens/**'],
    rules: { 'no-restricted-syntax': restrict(I18N_RULES, RTL_RULES, TOKEN_RULES, A11Y_RULES) },
  },

  // Tests may use literals and non-null assertions freely.
  {
    files: ['**/*.test.{ts,tsx}', '**/*.prop.test.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
  prettier,
);
