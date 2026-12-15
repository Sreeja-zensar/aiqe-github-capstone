import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';
import repositoryData from '../../testdata/repositoryData.json';

const expected = repositoryData.dedicatedRepository;

/**
 * UI Scenario 4 - validates the participant's own dedicated Capstone
 * repository. Owner and name come from .env (GITHUB_USER_ID / GITHUB_TEST_REPO);
 * expected properties come from testdata/repositoryData.json.
 * The repository must be public, otherwise use the authenticated scenario.
 */
test.describe('UI Scenario 4 - Dedicated Capstone repository validation', { tag: ['@ui'] }, () => {
  test.beforeEach(async ({ repositoryPage }) => {
    requireConfig('GITHUB_USER_ID', 'GITHUB_TEST_REPO');
    await repositoryPage.open(env.username, env.testRepo);
  });

  test('dedicated repository shows the expected name, owner, visibility, description, README and default branch', async ({
    repositoryPage,
  }, testInfo) => {
    await expect(repositoryPage.repositoryName).toHaveText(env.testRepo);
    expect((await repositoryPage.getOwnerName()).toLowerCase(), 'owner').toBe(env.username.toLowerCase());
    expect(await repositoryPage.getVisibility(), 'visibility').toBe(expected.expectedVisibility);
    expect(await repositoryPage.getDescription(), 'description').toBe(expected.expectedDescription);
    expect(await repositoryPage.getCurrentBranch(), 'default branch').toBe(expected.expectedDefaultBranch);

    await expect(repositoryPage.readmeLink).toBeVisible();
    await expect(repositoryPage.readme).toBeVisible();
    for (const file of expected.expectedFiles) {
      await expect(repositoryPage.fileEntry(file), `file "${file}"`).toBeVisible();
    }
    await repositoryPage.takeScreenshot(testInfo, 'dedicated-repository');
  });
});
