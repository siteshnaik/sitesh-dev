import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.ts', fullyParallel: true, workers: 4, timeout: 45000, retries: process.env.CI ? 2 : 0,
  use: { baseURL: 'http://127.0.0.1:4321/sitesh-dev/', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: { command: 'npx astro preview --port 4321 --host 127.0.0.1', url: 'http://127.0.0.1:4321/sitesh-dev/', reuseExistingServer: !process.env.CI },
});
