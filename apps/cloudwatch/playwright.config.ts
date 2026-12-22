import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:4817/cloudwatch/',
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'pnpm build && pnpm preview --host 127.0.0.1 --port 4817 --strictPort',
    url: 'http://127.0.0.1:4817/cloudwatch/',
    reuseExistingServer: !process.env.CI,
  },
});
