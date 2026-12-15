import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class GitHubHomePage extends BasePage {
  private readonly searchButton: Locator;
  private readonly searchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.searchButton = page.getByRole('button', { name: /search or jump to/i });
    this.searchInput = page.getByRole('combobox', { name: /search or jump to/i });
  }

  async open(): Promise<void> {
    await this.navigateTo('/');
  }

  /** Opens the global search dialog, types the query and submits it. */
  async search(query: string): Promise<void> {
    // The search button is visible before GitHub's JavaScript is ready, so an
    // early click may not open the dialog - retry the click until it does.
    await expect(async () => {
      if (!(await this.searchInput.isVisible())) {
        await this.searchButton.click();
      }
      await expect(this.searchInput).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
    await this.page.waitForURL(/\/search\?/);
  }
}
