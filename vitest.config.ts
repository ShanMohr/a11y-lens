import { mergeConfig, defineConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./tests/setup.ts'],
      coverage: {
        provider: 'v8',
        include: ['src/core/**', 'src/content/**', 'src/sidepanel/**'],
        exclude: ['**/*.test.*', '**/index.ts'],
        reporter: ['text', 'html', 'json-summary'],
      },
    },
  }),
);
