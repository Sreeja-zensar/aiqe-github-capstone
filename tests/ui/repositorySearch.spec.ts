import { env } from '../../config/env';
import { expect, test } from '../../src/fixtures/fixtures';
import type { RepositoryTab } from '../../src/pages/RepositoryPage';
import uiData from '../../testdata/uiData.json';

const data = uiData.publicRepositorySearch;
const fullName = `${data.owner}/${data.repository}`;

test.describe('UI Scenario 1 - Public repository search', { tag: ['@ui'] }, () => {
  test('user can search for a public repository and open it from the results', { tag: ['@smoke'] }, async ({
    page,
    homePage,
    searchResultsPage,
    repositoryPage,
  }, testInfo) => {
    await test.step('Open GitHub home page', async () => {
      await homePage.open();
      await expect(page).toHaveTitle(/GitHub/);
    });

    await test.step(`Search for "${data.searchKeyword}"`, async () => {
      await homePage.search(data.searchKeyword);
      await expect(page).toHaveURL(/type=repositories/);
      await expect(searchResultsPage.resultCount).toBeVisible();
      await expect(searchResultsPage.repositoryResult(fullName)).toBeVisible();
      await searchResultsPage.takeScreenshot(testInfo, 'search-results');
    });

    await test.step('Open the matching repository', async () => {
      await searchResultsPage.openRepositoryResult(fullName);
    });

    await test.step('Validate repository name, owner and URL', async () => {
      await expect(repositoryPage.repositoryName).toHaveText(data.repository);
      expect(await repositoryPage.getOwnerName(), 'repository owner').toBe(data.owner);
      expect(repositoryPage.getCurrentURL()).toBe(`${env.uiBaseUrl}/${fullName}`);
      expect(await repositoryPage.getPageTitle()).toContain(fullName);
    });

    await test.step('Validate visible repository elements', async () => {
      await expect(repositoryPage.visibility).toHaveText(data.expectedVisibility);
      for (const tab of data.expectedTabs as RepositoryTab[]) {
        await expect(repositoryPage.tab(tab), `${tab} tab`).toBeVisible();
      }
      await expect(repositoryPage.fileListing).toBeVisible();
      for (const file of data.expectedFiles) {
        await expect(repositoryPage.fileEntry(file), `file "${file}" in listing`).toBeVisible();
      }
      await expect(repositoryPage.readme).toBeVisible();
      await repositoryPage.takeScreenshot(testInfo, 'repository-page');
    });
  });
});
