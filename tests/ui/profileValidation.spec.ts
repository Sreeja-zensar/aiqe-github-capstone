import { env } from '../../config/env';
import { expect, test } from '../../src/fixtures/fixtures';
import uiData from '../../testdata/uiData.json';

const data = uiData.publicProfile;

test.describe('UI Scenario 2 - Public user profile validation', { tag: ['@ui'] }, () => {
  test.beforeEach(async ({ profilePage }) => {
    await profilePage.open(data.username);
  });

  test('public profile shows username, profile URL and social sections', { tag: ['@smoke'] }, async ({
    profilePage,
  }, testInfo) => {
    expect(await profilePage.getUsername(), 'username').toBe(data.username);
    expect(await profilePage.getFullName(), 'full name').toBe(data.expectedFullName);
    expect(profilePage.getCurrentURL(), 'profile URL').toBe(`${env.uiBaseUrl}/${data.username}`);
    await expect(profilePage.followers).toBeVisible();
    await expect(profilePage.following).toBeVisible();
    await profilePage.takeScreenshot(testInfo, 'profile');
  });

  test('repositories tab shows a valid count and lists a known public repository', async ({ profilePage }, testInfo) => {
    await expect(profilePage.repositoriesTab).toBeVisible();
    const repositoryCount = await profilePage.getRepositoryCount();
    expect(repositoryCount, 'public repository count').toBeGreaterThan(0);

    await profilePage.openRepositoriesTab();
    await expect(profilePage.repositoryInList(data.knownPublicRepository)).toBeVisible();
    await profilePage.takeScreenshot(testInfo, 'repositories-tab');
  });
});
