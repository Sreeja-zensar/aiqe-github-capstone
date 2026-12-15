import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';
import type { GitHubRepository } from '../../src/models/GitHubModels';
import { ApiUtil } from '../../src/utils/ApiUtil';
import { DataUtil } from '../../src/utils/DataUtil';
import repositoryData from '../../testdata/repositoryData.json';

const payload = repositoryData.testRepository;

/**
 * Integrated scenario (Part 7):
 * API create -> capture name + URL -> UI navigate -> validate name / owner /
 * visibility / README -> API delete -> UI confirms the repository is gone.
 */
test.describe('Integrated - Create repository via API, validate via UI', { tag: ['@integrated', '@mutation'] }, () => {
  test.skip(!env.repoMutationEnabled, 'ENABLE_REPO_MUTATION_TESTS=false - repository create/delete tests disabled.');

  test('repository created through the API is displayed correctly in the GitHub UI', { tag: ['@smoke'] }, async ({
    repositoryService,
    repositoryPage,
  }, testInfo) => {
    requireConfig('GITHUB_USER_ID');
    const repositoryName = DataUtil.uniqueRepositoryName();

    // ---- API setup with dynamic test data ----
    const created = await test.step('API: create repository', async () => {
      const response = await repositoryService.createRepository({
        name: repositoryName,
        description: payload.repositoryDescription,
        private: false, // public, so the UI check does not depend on a browser session
        auto_init: true, // creates README.md and the default branch
      });
      await ApiUtil.expectStatus(response, 201);
      return (await response.json()) as GitHubRepository;
    });

    // ---- Correlation: values captured from the API drive the UI test ----
    const capturedName = created.name;
    const capturedOwner = created.owner.login;
    const capturedUrl = created.html_url;
    testInfo.annotations.push({ type: 'created-repository', description: created.full_name });

    await test.step('UI: open the captured repository URL', async () => {
      // Newly created repositories can take a moment to become routable in the UI.
      await expect(async () => {
        const response = await repositoryPage.navigateTo(capturedUrl);
        expect(response?.status()).toBe(200);
      }).toPass({ timeout: 30_000, intervals: [1_000, 2_000, 5_000] });
      expect(repositoryPage.getCurrentURL()).toBe(capturedUrl);
    });

    await test.step('UI: validate name, owner, visibility, description and README', async () => {
      await expect(repositoryPage.repositoryName).toHaveText(capturedName);
      expect((await repositoryPage.getOwnerName()).toLowerCase()).toBe(capturedOwner.toLowerCase());
      expect((await repositoryPage.getVisibility()).toLowerCase()).toBe(created.visibility);
      expect(await repositoryPage.getDescription()).toBe(payload.repositoryDescription);
      expect(await repositoryPage.getCurrentBranch()).toBe(created.default_branch);
      await expect(repositoryPage.fileEntry('README.md')).toBeVisible();
      await expect(repositoryPage.readme).toContainText(capturedName);
      await repositoryPage.takeScreenshot(testInfo, 'created-repository');
    });

    await test.step('API: delete the repository created by this test', async () => {
      const result = await repositoryService.safeDeleteRepository(env.username, capturedName);
      expect(result.deleted, `cleanup result: ${result.reason}`).toBeTruthy();
    });

    await test.step('UI: deleted repository is no longer available', async () => {
      await expect(async () => {
        const response = await repositoryPage.navigateTo(capturedUrl);
        expect(response?.status()).toBe(404);
      }).toPass({ timeout: 30_000, intervals: [1_000, 2_000, 5_000] });
    });
  });
});
