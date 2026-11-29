import { mergeConfig, defineConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // globals behövs för att Testing Library ska städa bort komponenten efter varje test.
      globals: true,
      setupFiles: ['./src/test-setup.ts'],
    },
  }),
)
