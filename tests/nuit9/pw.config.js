import { defineConfig, devices } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: '**/*.spec.js', workers: 1, reporter: 'list', timeout: 120000,
  use: { trace: 'off' }, projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } }] });
