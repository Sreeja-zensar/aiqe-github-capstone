import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';

/**
 * UI Scenario 3 - Authenticated navigation.
 *
 * GitHub login is protected by MFA / CAPTCHA / device verification, so the
 * framework does NOT automate the login form. Instead a storage state is
 * created once through a manual, human login (`npm run auth:save`) and
 * reused here. The file is git-ignored and never uploaded by CI.
 */
// Traces would capture the session cookies from the storage state - keep them off in this file.
test.use({ storageState: env.hasStorageState ? env.storageStatePath : undefined, trace: 'off' });

test.describe('UI Scenario 3 - Authenticated navigation', { tag: ['@ui', '@auth'] }, () => {
  test.skip(!env.hasStorageState, `No storage state at ${env.storageStatePath}. Run "npm run auth:save" first.`);

  test('signed-in user reaches the dashboard and their dedicated repository', async ({
    authenticatedHomePage,
    repositoryPage,
  }, testInfo) => {
    requireConfig('GITHUB_USER_ID', 'GITHUB_TEST_REPO');

    await test.step('Open the authenticated dashboard', async () => {
      await authenticatedHomePage.open();
      await expect(authenticatedHomePage.userMenu, 'user menu is only shown when signed in').toBeVisible();
      await expect(authenticatedHomePage.signIn).toHaveCount(0);
    });

    await test.step('Navigate to the dedicated Capstone repository', async () => {
      await repositoryPage.open(env.username, env.testRepo);
      await expect(repositoryPage.repositoryName).toHaveText(env.testRepo);
      expect((await repositoryPage.getOwnerName()).toLowerCase()).toBe(env.username.toLowerCase());
      await expect(repositoryPage.visibility).toBeVisible();
      // Screenshot is attached only on success; it shows the signed-in header, so review before sharing.
      await repositoryPage.takeScreenshot(testInfo, 'authenticated-repository');
    });
  });
});
