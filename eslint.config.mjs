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
  ...cassioss.configs.recommended,
  {
    // mulberry32 is the canonical PRNG name; the digit suffix is the algorithm,
    // not an ordinal.
    rules: {
      '@cassioss/no-number-suffix': ['error', { allow: ['mulberry32'] }],
    },
  },
];
