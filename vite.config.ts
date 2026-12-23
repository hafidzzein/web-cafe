import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    rolldownOptions: {
      input: ['index.html', 'meja/index.html', 'menu/index.html', 'info/index.html'],
    },
  },
  test: { environment: 'jsdom', setupFiles: ['tests/siapkan.ts'] },
});
