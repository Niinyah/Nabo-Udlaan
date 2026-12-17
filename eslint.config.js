// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // The folder name "Naboudlån" contains "å", which macOS can store in a
    // different form than the editor uses. The case check then reports every
    // import as wrongly cased. TypeScript already checks that imports exist.
    rules: {
      'import/no-unresolved': ['error', { caseSensitive: false }],
    },
  },
]);
