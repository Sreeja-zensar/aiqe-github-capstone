import type { Page, Response, TestInfo } from '@playwright/test';
import { env } from '../../config/env';
import { ScreenshotUtil } from '../utils/ScreenshotUtil';

/**
 * Common, feature-agnostic page behaviour shared by every page object.
 * Feature-specific actions (search, profile checks, ...) belong in the
 * concrete page classes, not here.
 */
export abstract class BasePage {
  protected constructor(protected readonly page: Page) {}

  /**
   * Navigates to a path relative to GITHUB_UI_BASE_URL (or an absolute URL).
   * GitHub pages keep long-lived connections open, so we wait for
   * DOMContentLoaded and rely on web-first assertions for readiness.
   */
  async navigateTo(pathOrUrl = '/'): Promise<Response | null> {
    const url = /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${env.uiBaseUrl}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
    return this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }

  getCurrentURL(): string {
    return this.page.url();
  }

  /** Saves an evidence screenshot and attaches it to the HTML report. */
  async takeScreenshot(testInfo: TestInfo, step: string): Promise<string> {
    return ScreenshotUtil.capture(this.page, testInfo, step);
  }
}
