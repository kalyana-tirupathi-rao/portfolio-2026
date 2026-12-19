import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['_site/', 'node_modules/'] },
  js.configs.recommended,
  {
    files: ['src/assets/js/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['eleventy.config.js', 'eslint.config.js', 'vitest.config.js', 'src/_data/**/*.js', 'tests/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Theme script inlined in <head>: plain ES5 so it runs before anything else
    files: ['src/_includes/partials/theme-init.js'],
    languageOptions: { ecmaVersion: 5, sourceType: 'script', globals: globals.browser },
    rules: { 'no-unused-vars': ['error', { caughtErrors: 'none' }] },
  },
  {
    // Google Apps Script runtime
    files: ['apps-script/**/*.gs', 'apps-script/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { MailApp: 'readonly', Session: 'readonly', ContentService: 'readonly', CacheService: 'readonly', LockService: 'readonly', Utilities: 'readonly', SpreadsheetApp: 'readonly', console: 'readonly' },
    },
    rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^do(Get|Post)$', caughtErrors: 'none' }] },
  },
];
