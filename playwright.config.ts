import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './',
  // Specs live in tests/ and in src/tests/ (one file per testspec.pdf category).
  testMatch: ['tests/**/*.spec.ts', 'src/tests/**/*.spec.ts'],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: false,
  },
  use: { baseURL: 'http://localhost:5173' },
});
