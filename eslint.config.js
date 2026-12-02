import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  // ── Mimari kural: src/core/ saf TypeScript'tir ──────────────────────
  // React, DOM ve diğer katmanlar core'a sızamaz.
  {
    files: ['src/core/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react/*', 'react-dom', 'react-dom/*', 'framer-motion', 'zustand', 'zustand/*'],
              message: 'src/core saf TypeScript olmalı: UI kütüphanesi import edilemez.',
            },
            {
              group: ['@/ui/*', '@/renderer/*', '@/runtime/*', '@/state/*', '@/modules/*', '**/ui/**', '**/renderer/**', '**/runtime/**', '**/state/**'],
              message: 'src/core üst katmanlara bağımlı olamaz (core → ui/renderer/runtime yasak).',
            },
          ],
        },
      ],
      // Zaman Clock üzerinden akar; core gerçek saate dokunmaz.
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'core içinde DOM yok.' },
        { name: 'document', message: 'core içinde DOM yok.' },
        { name: 'requestAnimationFrame', message: 'Zamanı Clock/tick(dt) yönetir.' },
        { name: 'setTimeout', message: 'Zamanı Clock/tick(dt) yönetir.' },
        { name: 'setInterval', message: 'Zamanı Clock/tick(dt) yönetir.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Zamanı Clock/tick(dt) yönetir.' },
        { object: 'performance', property: 'now', message: 'Zamanı Clock/tick(dt) yönetir.' },
        { object: 'Math', property: 'random', message: 'Seed\'li Rng kullanın (deterministik testler için).' },
      ],
    },
  },
)
