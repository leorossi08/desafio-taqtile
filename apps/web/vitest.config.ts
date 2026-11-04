import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      exclude: ['**/node_modules/**', '**/e2e/**', 'e2e/**'],
      environment: 'jsdom',
      setupFiles: ['./src/setup-tests.ts'],
      globals: true,
      server: {
        deps: {
          inline: ['zod'],
        },
      },
    },
  }),
);
