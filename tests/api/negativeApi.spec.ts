import { ApiUtil } from '../../src/utils/ApiUtil';
import { expect, test } from '../../src/fixtures/fixtures';
import { GitHubUserService } from '../../src/services/GitHubUserService';
import negativeData from '../../testdata/negativeApiData.json';

test.describe('API Scenario 5 - Negative repository requests', { tag: ['@api', '@negative'] }, () => {
  // Data-driven: one test per row in testdata/negativeApiData.json
  for (const lookup of negativeData.repositoryLookups) {
    test(`GET /repos returns ${lookup.expectedStatus} - ${lookup.description}`, async ({ anonymousRepositoryService }) => {
      const response = await anonymousRepositoryService.getRepository(lookup.owner, lookup.repository);

      await ApiUtil.expectStatus(response, lookup.expectedStatus);
      ApiUtil.expectJsonContentType(response);
      ApiUtil.expectErrorStructure(await response.json(), lookup.expectedStatus, lookup.expectedMessage);
    });
  }
});

test.describe('API - Authentication and security', { tag: ['@api', '@negative', '@security'] }, () => {
  test('GET /user without credentials is rejected with 401', async ({ anonymousUserService }) => {
    const expected = negativeData.protectedEndpoint;

    const response = await anonymousUserService.getAuthenticatedUser();

    await ApiUtil.expectStatus(response, expected.expectedStatus);
    ApiUtil.expectErrorStructure(await response.json(), expected.expectedStatus, expected.expectedMessage);
  });

  test('GET /user with an invalid token is rejected with 401 Bad credentials', async ({ playwright }) => {
    const expected = negativeData.invalidToken;
    // Custom request context carrying a deliberately invalid (non-secret) token.
    const invalidContext = await playwright.request.newContext({
      extraHTTPHeaders: ApiUtil.commonHeaders(expected.token),
    });
    try {
      const response = await new GitHubUserService(invalidContext).getAuthenticatedUser();

      await ApiUtil.expectStatus(response, expected.expectedStatus);
      ApiUtil.expectErrorStructure(await response.json(), expected.expectedStatus, expected.expectedMessage);
    } finally {
      await invalidContext.dispose();
    }
  });

  test('error responses do not echo the supplied credentials', async ({ playwright }) => {
    const { token } = negativeData.invalidToken;
    const context = await playwright.request.newContext({ extraHTTPHeaders: ApiUtil.commonHeaders(token) });
    try {
      const response = await new GitHubUserService(context).getAuthenticatedUser();
      expect(await response.text()).not.toContain(token);
    } finally {
      await context.dispose();
    }
  });
});

test.describe('API - Rate limit (bonus)', { tag: ['@api'] }, () => {
  test('GET /rate_limit exposes consistent core limits and headers', async ({ anonymousUserService }) => {
    const response = await anonymousUserService.getRateLimit();

    await ApiUtil.expectStatus(response, 200);
    const body = (await response.json()) as { rate: { limit: number; remaining: number; used: number; reset: number } };
    expect(body.rate.limit).toBeGreaterThan(0);
    expect(body.rate.remaining).toBeGreaterThanOrEqual(0);
    expect(body.rate.remaining).toBeLessThanOrEqual(body.rate.limit);
    expect(body.rate.used + body.rate.remaining).toBe(body.rate.limit);
    expect(body.rate.reset * 1000, 'reset is in the future').toBeGreaterThan(Date.now() - 60_000);
    expect(response.headers()['x-ratelimit-limit']).toBeDefined();
  });
});
