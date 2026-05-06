import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Current codebase pattern: effects call async loaders that set state.
      'react-hooks/set-state-in-effect': 'off',
      // Codebase intentionally uses `any` in Axios error handling.
      '@typescript-eslint/no-explicit-any': 'off',
      // `toast.tsx` exports hooks + provider; allow fast refresh anyway.
      'react-refresh/only-export-components': 'off',
    },
  },
])
