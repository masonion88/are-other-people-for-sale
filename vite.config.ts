import { defineConfig } from 'vitest/config';
import { requireVerified } from './scripts/require-verified.ts';

export default defineConfig({
  plugins: [requireVerified()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { environment: 'jsdom', setupFiles: './tests/setup.ts' },
});
