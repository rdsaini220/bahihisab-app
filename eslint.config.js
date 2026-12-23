/* eslint-env node */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      'refs/**',
      'android/**',
      'ios/**',
      'blogs/**',
      '.expo/**',
      '.agents/**',
      'node_modules/**',
      '.tmp-test/**',
      '*.aab',
    ],
  },
  {
    files: ['scripts/*.cjs', 'scripts/**/*.js', 'plugins/**/*.js', 'tests/setup.cjs'],
    languageOptions: {
      globals: {
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'readonly',
        require: 'readonly',
        process: 'readonly',
        console: 'readonly',
      },
    },
  },
  {
    rules: {
      'react/display-name': 'off',
    },
  },
]);
