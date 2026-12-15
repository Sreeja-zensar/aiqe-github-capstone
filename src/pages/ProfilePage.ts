import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Public user profile: https://github.com/{username} */
export class ProfilePage extends BasePage {
  private readonly username: Locator;
  private readonly fullName: Locator;
  private readonly profileNav: Locator;
  private readonly repositoriesTabLink: Locator;
  private readonly followersLink: Locator;
  private readonly followingLink: Locator;
  private readonly repositoryList: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.locator('[itemprop="additionalName"]');
    this.fullName = page.locator('h1 [itemprop="name"]');
    this.profileNav = page.getByRole('navigation', { name: /user profile/i });
    this.repositoriesTabLink = this.profileNav.getByRole('link', { name: /^Repositories/ });
    this.followersLink = page.getByRole('link', { name: /\bfollowers?$/ });
    this.followingLink = page.getByRole('link', { name: /\bfollowing$/ });
    this.repositoryList = page.locator('#user-repositories-list');
  }

  async open(username: string): Promise<void> {
    await this.navigateTo(`/${username}`);
  }

  async getUsername(): Promise<string> {
    return (await this.username.innerText()).trim();
  }

  async getFullName(): Promise<string> {
    return (await this.fullName.innerText()).trim();
  }

  /** Repository count from the Repositories tab counter (title holds the exact number). */
  async getRepositoryCount(): Promise<number> {
    const title = await this.repositoriesTabLink.locator('.Counter').getAttribute('title');
    return Number((title ?? '').replace(/,/g, ''));
  }

  async openRepositoriesTab(): Promise<void> {
    await this.repositoriesTabLink.click();
    await this.page.waitForURL(/[?&]tab=repositories/);
  }

  /** Repository link inside the "Repositories" tab list. */
  repositoryInList(name: string): Locator {
    return this.repositoryList.getByRole('link', { name, exact: true });
  }

  get repositoriesTab(): Locator {
    return this.repositoriesTabLink;
  }

  get followers(): Locator {
    return this.followersLink;
  }

  get following(): Locator {
    return this.followingLink;
  }
}
