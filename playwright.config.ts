import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.ts', fullyParallel: true, 
  // GitHub's machines have no graphics card, so there the street is drawn slowly, in software
  workers: process.env.CI ? 1 : 4, timeout: process.env.CI ? 150000 : 45000, retries: process.env.CI ? 1 : 0,
  expect: { timeout: process.env.CI ? 20000 : 5000 }, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4321/sitesh-dev/', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: { command: 'npx astro preview --port 4321 --host 127.0.0.1', url: 'http://127.0.0.1:4321/sitesh-dev/', reuseExistingServer: !process.env.CI },
});
