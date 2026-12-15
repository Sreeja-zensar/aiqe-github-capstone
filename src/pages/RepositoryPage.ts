import type { Locator, Page, Response } from '@playwright/test';
import { BasePage } from './BasePage';

export type RepositoryTab = 'Code' | 'Issues' | 'Pull requests' | 'Actions';

/**
 * Repository landing page: https://github.com/{owner}/{repo}
 *
 * Locators are private; tests read state through intention-revealing
 * methods/getters, so a GitHub markup change is fixed in one place only.
 */
export class RepositoryPage extends BasePage {
  private readonly breadcrumbs: Locator;
  private readonly repositoryNameLink: Locator;
  private readonly visibilityLabel: Locator;
  private readonly repositoryNav: Locator;
  private readonly aboutDescription: Locator;
  private readonly branchSelector: Locator;
  private readonly filesTable: Locator;
  private readonly repositoryFilesNav: Locator;
  private readonly readmeContent: Locator;

  constructor(page: Page) {
    super(page);
    this.breadcrumbs = page.getByRole('navigation', { name: 'Breadcrumbs' });
    this.repositoryNameLink = page.getByTestId('repo-name-link');
    this.visibilityLabel = page.getByTestId('repo-visibility-label');
    this.repositoryNav = page.getByRole('navigation', { name: 'Repository', exact: true });
    this.aboutDescription = page.getByRole('heading', { name: 'About', exact: true }).locator('xpath=following-sibling::p[1]');
    this.branchSelector = page.getByRole('button', { name: /\sbranch$/ });
    this.filesTable = page.getByRole('table', { name: 'Folders and files' });
    this.repositoryFilesNav = page.getByRole('navigation', { name: 'Repository files' });
    this.readmeContent = page.locator('article.markdown-body');
  }

  async open(owner: string, repo: string): Promise<Response | null> {
    return this.navigateTo(`/${owner}/${repo}`);
  }

  async getRepositoryName(): Promise<string> {
    return (await this.repositoryNameLink.innerText()).trim();
  }

  /** The first breadcrumb item is the owner (user or organisation). */
  async getOwnerName(): Promise<string> {
    return (await this.breadcrumbs.getByRole('link').first().innerText()).trim();
  }

  /** "Public" / "Private" / "Public template" ... */
  async getVisibility(): Promise<string> {
    return (await this.visibilityLabel.innerText()).trim();
  }

  async getDescription(): Promise<string> {
    return (await this.aboutDescription.innerText()).trim();
  }

  /** Default branch shown on the branch selector (e.g. "main"). */
  async getCurrentBranch(): Promise<string> {
    return (await this.branchSelector.innerText()).trim();
  }

  async openTab(tab: RepositoryTab): Promise<void> {
    await this.tab(tab).click();
  }

  tab(tab: RepositoryTab): Locator {
    // Issues / Pull requests carry a counter in their accessible name, e.g. "Issues 21 (21)".
    return this.repositoryNav.getByRole('link', { name: new RegExp(`^${tab}(\\s|$)`) });
  }

  /** A file or directory row in the "Folders and files" table. */
  fileEntry(name: string): Locator {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.filesTable.getByRole('link', { name: new RegExp(`^${escaped}, \\((File|Directory)\\)$`) });
  }

  get repositoryName(): Locator {
    return this.repositoryNameLink;
  }

  get visibility(): Locator {
    return this.visibilityLabel;
  }

  get fileListing(): Locator {
    return this.filesTable;
  }

  get readmeLink(): Locator {
    return this.repositoryFilesNav.getByRole('link', { name: 'README', exact: true });
  }

  get readme(): Locator {
    return this.readmeContent;
  }
}
