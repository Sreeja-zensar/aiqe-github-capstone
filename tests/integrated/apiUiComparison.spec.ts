import { env } from '../../config/env';
import { expect, test } from '../../src/fixtures/fixtures';
import type { GitHubRepository } from '../../src/models/GitHubModels';
import { ApiUtil } from '../../src/utils/ApiUtil';
import apiData from '../../testdata/apiData.json';
import uiData from '../../testdata/uiData.json';

/**
 * Alternative integrated scenario (Part 7): read-only, needs no token, so it
 * also runs on forks / without secrets. The API response is the source of
 * truth and the UI must display the same values.
 */
const repositories = [
  { owner: apiData.publicRepository.owner, repository: apiData.publicRepository.repository },
  { owner: uiData.publicRepositorySearch.owner, repository: uiData.publicRepositorySearch.repository },
];

test.describe('Integrated - API details match the UI', { tag: ['@integrated'] }, () => {
  for (const { owner, repository } of repositories) {
    test(`API and UI agree on ${owner}/${repository}`, async ({ anonymousRepositoryService, repositoryPage }, testInfo) => {
      const apiRepo = await test.step('API: get repository details', async () => {
        const response = await anonymousRepositoryService.getRepository(owner, repository);
        await ApiUtil.expectStatus(response, 200);
        return (await response.json()) as GitHubRepository;
      });

      await test.step('UI: open the repository using the API html_url', async () => {
        await repositoryPage.navigateTo(apiRepo.html_url);
        await expect(repositoryPage.repositoryName).toBeVisible();
      });

      await test.step('Compare name, owner, URL, visibility, description and default branch', async () => {
        expect(await repositoryPage.getRepositoryName(), 'name').toBe(apiRepo.name);
        expect(await repositoryPage.getOwnerName(), 'owner').toBe(apiRepo.owner.login);
        expect(repositoryPage.getCurrentURL(), 'URL').toBe(apiRepo.html_url);
        expect(apiRepo.html_url.startsWith(env.uiBaseUrl)).toBeTruthy();
        expect((await repositoryPage.getVisibility()).toLowerCase(), 'visibility').toContain(apiRepo.visibility);
        expect(await repositoryPage.getDescription(), 'description').toBe((apiRepo.description ?? '').trim());
        expect(await repositoryPage.getCurrentBranch(), 'default branch').toBe(apiRepo.default_branch);
        await repositoryPage.takeScreenshot(testInfo, 'api-ui-comparison');
      });
    });
  }
});
