import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/decide-verification.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    ...[
      { name: 'viewport-1440x900', width: 1440, height: 900 },
      { name: 'viewport-1280x720', width: 1280, height: 720 },
      { name: 'viewport-1024x768', width: 1024, height: 768 },
      { name: 'viewport-853x450', width: 853, height: 450 },
      { name: 'viewport-768x1024', width: 768, height: 1024 },
      { name: 'viewport-390x844', width: 390, height: 844 },
    ].map(({ name, width, height }) => ({
      name,
      testMatch: '**/decide-verification.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width, height },
        deviceScaleFactor: 1,
      },
    })),
  ],
});
