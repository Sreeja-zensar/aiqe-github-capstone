import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Signed-in GitHub dashboard. Requires a storage state created by
 * `npm run auth:save` (manual login - MFA/CAPTCHA are never automated).
 */
export class AuthenticatedHomePage extends BasePage {
  private readonly userMenuButton: Locator;
  private readonly signInLink: Locator;

  constructor(page: Page) {
    super(page);
    this.userMenuButton = page.getByRole('button', { name: /open user (navigation )?menu|user navigation|account menu/i });
    this.signInLink = page.getByRole('link', { name: 'Sign in', exact: true });
  }

  async open(): Promise<void> {
    await this.navigateTo('/');
  }

  /** The avatar/user menu is only rendered for signed-in sessions. */
  get userMenu(): Locator {
    return this.userMenuButton;
  }

  /** Visible only for anonymous sessions - must be absent once authenticated. */
  get signIn(): Locator {
    return this.signInLink;
  }
}
