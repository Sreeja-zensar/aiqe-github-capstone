import { expect, test } from '../../src/fixtures/fixtures';
import uiData from '../../testdata/uiData.json';

test.describe('UI Scenario 5 - Negative repository search', { tag: ['@ui', '@negative'] }, () => {
  // Data-driven: one test per negative input in testdata/uiData.json
  for (const searchCase of uiData.negativeSearches) {
    test(`empty state is shown - ${searchCase.description}`, async ({ searchResultsPage }, testInfo) => {
      await searchResultsPage.openRepositorySearch(searchCase.query);

      await expect(searchResultsPage.noResultsMessage).toBeVisible();
      await expect(searchResultsPage.resultCount).toHaveText(/^\s*0 results\s*$/);
      // Unrelated repository details must not be rendered.
      await expect(searchResultsPage.repositoryResult(uiData.publicRepositorySearch.searchKeyword)).toHaveCount(0);
      await searchResultsPage.takeScreenshot(testInfo, 'empty-state');
    });
  }

  test('invalid repository URL shows the 404 page and no repository details', async ({ repositoryPage }, testInfo) => {
    const { owner, repository } = uiData.invalidRepositoryUrl;
    const response = await repositoryPage.open(owner, repository);

    expect(response?.status(), 'HTTP status of invalid repository URL').toBe(404);
    expect(await repositoryPage.getPageTitle()).toMatch(/Page not found/i);
    await expect(repositoryPage.repositoryName).toHaveCount(0);
    await expect(repositoryPage.fileListing).toHaveCount(0);
    await repositoryPage.takeScreenshot(testInfo, '404-page');
  });
});
