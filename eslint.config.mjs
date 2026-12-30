import js from '@eslint/js';
import playwright from 'eslint-plugin-playwright';

export default [
  { ignores: ['playwright-report/', 'test-results/', 'blob-report/', 'playwright/'] },
  js.configs.recommended,
  {
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
  {
    // Claude Code runs the hooks directly with Node, which treats .js files here as CommonJS.
    files: ['.claude/hooks/*.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.js', 'page-object/**/*.js'],
  },
  {
    // Setup logs in and saves the session; it has nothing to assert.
    files: ['tests/*.setup.js'],
    rules: { 'playwright/expect-expect': 'off' },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: { globals: { Buffer: 'readonly', URL: 'readonly' } },
  },
  {
    files: ['api-client/**/*.js'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@playwright/test',
          importNames: ['expect'],
          message: 'Assertions belong in the spec files, not in API clients.',
        }],
      }],
    },
  },
  {
    files: ['page-object/**/*.js'],
    // waitForFunction() callbacks run in the browser.
    languageOptions: { globals: { document: 'readonly' } },
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@playwright/test',
          importNames: ['expect'],
          message: 'Assertions belong in the spec files, not in page objects.',
        }],
      }],
    },
  },
];
