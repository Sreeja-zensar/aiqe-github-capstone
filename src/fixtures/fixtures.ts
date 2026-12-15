import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { ConfigError, env, type ConfigKey } from '../../config/env';
import { AuthenticatedHomePage } from '../pages/AuthenticatedHomePage';
import { GitHubHomePage } from '../pages/GitHubHomePage';
import { ProfilePage } from '../pages/ProfilePage';
import { RepositoryPage } from '../pages/RepositoryPage';
import { SearchResultsPage } from '../pages/SearchResultsPage';
import { GitHubRepositoryService } from '../services/GitHubRepositoryService';
import { GitHubUserService } from '../services/GitHubUserService';
import { ApiUtil } from '../utils/ApiUtil';
import { Logger } from '../utils/Logger';

const logger = new Logger('fixtures');

/**
 * Skips the current test when configuration is missing (local runs), or fails
 * it with a meaningful error when STRICT_CONFIG=true (CI), so a missing CI
 * secret can never turn into a silently "green" pipeline.
 */
export function requireConfig(...keys: ConfigKey[]): void {
  const missing = env.missing(...keys);
  if (missing.length === 0) return;
  const message = `Missing configuration: ${missing.join(', ')}. See .env.example.`;
  if (env.strictConfig) {
    throw new ConfigError(message);
  }
  base.info().skip(true, message);
}

type CapstoneFixtures = {
  homePage: GitHubHomePage;
  searchResultsPage: SearchResultsPage;
  repositoryPage: RepositoryPage;
  profilePage: ProfilePage;
  authenticatedHomePage: AuthenticatedHomePage;
  /** API context with Bearer token + GitHub headers applied once. */
  apiContext: APIRequestContext;
  /** API context without any credentials (negative / public tests). */
  anonymousApiContext: APIRequestContext;
  userService: GitHubUserService;
  repositoryService: GitHubRepositoryService;
  anonymousUserService: GitHubUserService;
  anonymousRepositoryService: GitHubRepositoryService;
};

export const test = base.extend<CapstoneFixtures>({
  homePage: async ({ page }, use) => {
    await use(new GitHubHomePage(page));
  },
  searchResultsPage: async ({ page }, use) => {
    await use(new SearchResultsPage(page));
  },
  repositoryPage: async ({ page }, use) => {
    await use(new RepositoryPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  authenticatedHomePage: async ({ page }, use) => {
    await use(new AuthenticatedHomePage(page));
  },

  apiContext: async ({ playwright }, use) => {
    requireConfig('GITHUB_TOKEN');
    const context = await playwright.request.newContext({
      extraHTTPHeaders: ApiUtil.commonHeaders(env.token),
    });
    await use(context);
    await context.dispose();
  },

  anonymousApiContext: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      extraHTTPHeaders: ApiUtil.commonHeaders(),
    });
    await use(context);
    await context.dispose();
  },

  userService: async ({ apiContext }, use) => {
    await use(new GitHubUserService(apiContext));
  },

  /**
   * Repository service with a cleanup safety net: anything the test created
   * but did not delete (e.g. because an assertion failed first) is removed
   * here, still through safeDeleteRepository and all of its guards.
   */
  repositoryService: async ({ apiContext }, use) => {
    const service = new GitHubRepositoryService(apiContext);
    await use(service);
    const leftovers = service.pendingCleanup();
    if (leftovers.length > 0) {
      requireConfig('GITHUB_USER_ID');
      for (const name of leftovers) {
        const result = await service.safeDeleteRepository(env.username, name);
        logger.info(`Safety-net cleanup for ${result.repository}: ${result.reason}`);
      }
    }
  },

  anonymousUserService: async ({ anonymousApiContext }, use) => {
    await use(new GitHubUserService(anonymousApiContext));
  },
  anonymousRepositoryService: async ({ anonymousApiContext }, use) => {
    await use(new GitHubRepositoryService(anonymousApiContext));
  },
});

export { expect };
