import { defineConfig } from 'vitest/config'

// vite.config.ts の federation をテストに持ち込まないよう、テスト用の設定を分ける
export default defineConfig({
  test: {
    environment: 'node',
    include: ['{src,scripts}/**/__tests__/**/*.test.ts'],
  },
})
