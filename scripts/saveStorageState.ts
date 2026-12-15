/**
 * Approved manual authentication process for UI Scenario 3.
 *
 *   npm run auth:save
 *
 * Opens a real (headed) browser on the GitHub login page. YOU sign in by hand,
 * including MFA / device verification. Once the dashboard is reached the
 * session is saved as a Playwright storage state at GITHUB_STORAGE_STATE
 * (default .auth/github-storage-state.json - git-ignored).
 *
 * No password is ever read, typed or stored by this script.
 * The file contains live session cookies: never commit or share it, and
 * delete it (or sign out of the session on github.com) after the demo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { env } from '../config/env';

const LOGIN_TIMEOUT_MS = 5 * 60_000;

async function main(): Promise<void> {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${env.uiBaseUrl}/login`);
  console.log('Sign in to GitHub in the opened browser window (MFA included). Waiting up to 5 minutes...');

  // Signed-in pages carry <meta name="user-login" content="<login>">.
  await page.waitForFunction(
    () => (document.querySelector('meta[name="user-login"]') as HTMLMetaElement | null)?.content?.length,
    undefined,
    { timeout: LOGIN_TIMEOUT_MS, polling: 1_000 },
  );

  fs.mkdirSync(path.dirname(env.storageStatePath), { recursive: true });
  await context.storageState({ path: env.storageStatePath });
  console.log(`Storage state saved to ${path.relative(env.projectRoot, env.storageStatePath)} (git-ignored).`);

  await browser.close();
}

main().catch((error: Error) => {
  console.error(`Could not save storage state: ${error.message}`);
  process.exit(1);
});
