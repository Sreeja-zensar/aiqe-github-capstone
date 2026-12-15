import { defineConfig, devices, type PlaywrightTestProject } from '@playwright/test';
import { env } from './config/env';

/**
 * Security note on traces:
 * Playwright traces record API request headers, which include the
 * `Authorization: Bearer <token>` header. Tracing is therefore DISABLED for
 * projects that use the GitHub token (api, integrated) and enabled only for
 * pure UI projects. UI failures still get screenshots, video and trace.
 */

const uiUse = {
  ...devices['Desktop Chrome'],
  baseURL: env.uiBaseUrl,
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  trace: 'retain-on-failure',
} as const;

const projects: PlaywrightTestProject[] = [
  {
    name: 'api',
    testDir: './tests/api',
    use: { trace: 'off', screenshot: 'off', video: 'off' },
  },
  {
    name: 'chromium-ui',
    testDir: './tests/ui',
    use: uiUse,
  },
  {
    name: 'integrated',
    testDir: './tests/integrated',
    use: { ...uiUse, trace: 'off' },
  },
];

// Bonus: multi-browser execution, opt-in via `npm run test:cross-browser`.
if (process.env.CROSS_BROWSER === 'true') {
  projects.push({
    name: 'firefox-ui',
    testDir: './tests/ui',
    grepInvert: /@chromium-only/,
    use: { ...devices['Desktop Firefox'], baseURL: env.uiBaseUrl, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  });
}

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  globalSetup: './src/setup/globalSetup.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: env.isCI,
  // One retry absorbs GitHub/network slowness; a test that only passes on retry
  // is reported as "flaky" in the summary, so instability stays visible.
  retries: 1,
  // GitHub throttles anonymous page/search traffic - keep concurrency modest.
  workers: env.isCI ? 2 : 3,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ...(env.isCI ? ([['github']] as const) : []),
  ],
  use: {
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    locale: 'en-US',
    timezoneId: 'UTC',
  },
  projects,
});
