import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/**
 * ESLint (flat config) do monorepo.
 *  - apps/api: Node.js, ESM, sem framework de UI.
 *  - apps/web: React (JSX) no navegador.
 * A formatação (aspas, vírgulas, quebras de linha...) é do Prettier: `eslint-config-prettier`
 * desliga as regras de ESLint que brigariam com ele.
 */
export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'apps/api/prisma/migrations/**'],
  },

  js.configs.recommended,

  {
    languageOptions: { ecmaVersion: 2023, sourceType: 'module' },
    rules: {
      // Parâmetros iniciados por "_" são intencionalmente ignorados.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },

  // Backend: Node.js
  {
    files: ['apps/api/**/*.js', '*.config.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },

  // Frontend: React + navegador
  {
    files: ['apps/web/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: '18.3' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      'react/prop-types': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  // Os testes do web usam as globais do Vitest (globals: true em vitest.config.js).
  {
    files: ['apps/web/src/tests/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node, vi: 'readonly' } },
  },

  // Sempre por último: desliga regras de estilo que conflitam com o Prettier.
  prettier,
];
