import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SearchResultsPage extends BasePage {
  private readonly resultCountHeading: Locator;
  private readonly noResultsHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.resultCountHeading = page.getByRole('heading', { name: /^[\d,.]+[kM]?\s+results?$/ });
    this.noResultsHeading = page.getByRole('heading', { name: /your search did not match any repositories/i });
  }

  /** Opens the repository search directly (used for data-driven / negative searches). */
  async openRepositorySearch(query: string): Promise<void> {
    await this.navigateTo(`/search?q=${encodeURIComponent(query)}&type=repositories`);
  }

  /** Result link whose accessible name is exactly "owner/repo". */
  repositoryResult(fullName: string): Locator {
    return this.page.getByRole('link', { name: fullName, exact: true });
  }

  async openRepositoryResult(fullName: string): Promise<void> {
    await this.repositoryResult(fullName).click();
    await this.page.waitForURL(new RegExp(`/${fullName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/?$`, 'i'));
  }

  get resultCount(): Locator {
    return this.resultCountHeading;
  }

  get noResultsMessage(): Locator {
    return this.noResultsHeading;
  }
}
