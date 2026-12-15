import { expect, test } from '../../src/fixtures/fixtures';
import type { RepositoryTab } from '../../src/pages/RepositoryPage';
import uiData from '../../testdata/uiData.json';

const { owner, repository } = uiData.publicRepositorySearch;

/** Bonus: Issues / Pull requests / Actions tab validation (data-driven). */
// The page title is used as the "tab opened" signal: the repository tab bar is
// not always rendered on every sub-page for anonymous users (flaky on Actions).
const tabs: Array<{ tab: RepositoryTab; urlSuffix: RegExp; title: RegExp }> = [
  { tab: 'Issues', urlSuffix: /\/issues\/?(\?.*)?$/, title: new RegExp(`^Issues · ${owner}/${repository}`, 'i') },
  { tab: 'Pull requests', urlSuffix: /\/pulls\/?(\?.*)?$/, title: new RegExp(`^Pull requests · ${owner}/${repository}`, 'i') },
  // The Actions page title does not include the repository ("All workflows · GitHub").
  { tab: 'Actions', urlSuffix: /\/actions\/?(\?.*)?$/, title: /^All (workflows|workflow runs) · /i },
];

test.describe('UI - Repository tab navigation', { tag: ['@ui', '@regression'] }, () => {
  test.beforeEach(async ({ repositoryPage }) => {
    await repositoryPage.open(owner, repository);
    await expect(repositoryPage.repositoryName).toHaveText(repository);
  });

  for (const { tab, urlSuffix, title } of tabs) {
    test(`${tab} tab opens the ${tab.toLowerCase()} page of the repository`, async ({ page, repositoryPage }, testInfo) => {
      await repositoryPage.openTab(tab);

      await expect(page).toHaveURL(urlSuffix);
      await expect(page).toHaveURL(new RegExp(`/${owner}/${repository}/`, 'i'));
      await expect(page).toHaveTitle(title);
      await repositoryPage.takeScreenshot(testInfo, `${tab}-tab`);
    });
  }

  test('default branch is shown on the branch selector', async ({ repositoryPage }) => {
    expect(await repositoryPage.getCurrentBranch()).toBe('main');
  });
});
