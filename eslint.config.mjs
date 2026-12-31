import js from '@eslint/js';
import globals from 'globals';
import cassioss from '@cassioss/eslint-plugin';

export default [
  {
    ignores: ['_site/', 'node_modules/', '.quarto/', 'coverage/', 'dist/', '_extensions/'],
  },
  js.configs.recommended,
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    // Browser scripts loaded via include-after-body run in the page, not Node.
    files: ['assets/**/*.mjs'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  ...cassioss.configs.recommended,
  {
    // Specs use node:test + node:assert; the rule only recognizes expect().
    files: ['**/*.spec.mjs'],
    rules: {
      '@cassioss/no-unasserted-actions': 'off',
    },
  },
  {
    // mulberry32 is the canonical PRNG name; the digit suffix is the algorithm,
    // not an ordinal.
    rules: {
      '@cassioss/no-number-suffix': ['error', { allow: ['mulberry32'] }],
      // Toolchain discovery in pdf-specs: PATH is platform-injected, QUARTO/TYPST
      // are documented overrides for non-standard installs.
      '@cassioss/no-undeclared-env-var': [
        'error',
        { allow: ['PATH', 'QUARTO', 'TYPST'] },
      ],
    },
  },
];
