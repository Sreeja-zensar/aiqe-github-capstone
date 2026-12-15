import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';
import { REQUIRED_REPOSITORY_FIELDS, type GitHubRepository, type GitHubUser } from '../../src/models/GitHubModels';
import { ApiUtil } from '../../src/utils/ApiUtil';
import apiData from '../../testdata/apiData.json';
import repositoryData from '../../testdata/repositoryData.json';

test.describe('API Scenario 2 - Get repository details', { tag: ['@api'] }, () => {
  test('GET /repos/{owner}/{repo} returns the dedicated Capstone repository', { tag: ['@smoke'] }, async ({
    repositoryService,
  }) => {
    requireConfig('GITHUB_USER_ID', 'GITHUB_TEST_REPO');

    const response = await repositoryService.getRepository(env.username, env.testRepo);

    await ApiUtil.expectStatus(response, 200);
    ApiUtil.expectJsonContentType(response);
    const repo = (await response.json()) as GitHubRepository;
    ApiUtil.expectRequiredFields(repo, REQUIRED_REPOSITORY_FIELDS, 'GET /repos/{owner}/{repo}');
    expect(repo.name).toBe(env.testRepo);
    expect(repo.owner.login.toLowerCase()).toBe(env.username.toLowerCase());
    expect(repo.full_name.toLowerCase()).toBe(`${env.username}/${env.testRepo}`.toLowerCase());
    expect(repo.visibility).toBe(repositoryData.dedicatedRepository.expectedVisibility.toLowerCase());
    expect(repo.private).toBe(repo.visibility === 'private');
    expect(repo.default_branch).toBe(repositoryData.dedicatedRepository.expectedDefaultBranch);
    expect(repo.html_url).toBe(`${env.uiBaseUrl}/${repo.full_name}`);
  });

  test('GET /repos/{owner}/{repo} returns a stable public repository without authentication', async ({
    anonymousRepositoryService,
  }) => {
    const expected = apiData.publicRepository;

    const response = await anonymousRepositoryService.getRepository(expected.owner, expected.repository);

    await ApiUtil.expectStatus(response, 200);
    const repo = (await response.json()) as GitHubRepository;
    ApiUtil.expectRequiredFields(repo, REQUIRED_REPOSITORY_FIELDS, 'public repository');
    expect(repo.full_name).toBe(expected.expectedFullName);
    expect(repo.owner.login).toBe(expected.owner);
    expect(repo.visibility).toBe(expected.expectedVisibility);
    expect(repo.default_branch).toBe(expected.expectedDefaultBranch);
    expect(repo.html_url).toBe(expected.expectedHtmlUrl);
  });

  test('Contents API returns the README of a public repository (bonus)', async ({ anonymousRepositoryService }) => {
    const { owner, repository } = apiData.publicRepository;

    const response = await anonymousRepositoryService.getContents(owner, repository, 'README');

    await ApiUtil.expectStatus(response, 200);
    const file = (await response.json()) as { type: string; name: string; encoding: string; content: string };
    expect(file.type).toBe('file');
    expect(file.name).toBe('README');
    expect(file.encoding).toBe('base64');
    expect(Buffer.from(file.content, 'base64').toString('utf8')).toContain('Hello World');
  });
});

test.describe('API Scenario 3 - List authenticated user repositories', { tag: ['@api'] }, () => {
  test('GET /user/repos returns an array that contains the dedicated repository', { tag: ['@smoke'] }, async ({
    repositoryService,
    userService,
  }) => {
    requireConfig('GITHUB_USER_ID', 'GITHUB_TEST_REPO');

    const firstPage = await repositoryService.listRepositories({ perPage: apiData.listRepositories.perPage });
    await ApiUtil.expectStatus(firstPage, 200);
    ApiUtil.expectJsonContentType(firstPage);
    expect(Array.isArray(await firstPage.json()), 'response is an array').toBeTruthy();

    const repositories = await repositoryService.listAllRepositories();

    await test.step('Dedicated Capstone repository exists', async () => {
      const names = repositories.map((repo) => repo.name);
      expect(names, `"${env.testRepo}" should be listed`).toContain(env.testRepo);
    });

    await test.step('Repository count is valid', async () => {
      expect(repositories.length).toBeGreaterThanOrEqual(1);
      const uniqueIds = new Set(repositories.map((repo) => repo.id));
      expect(uniqueIds.size, 'no duplicate repositories across pages').toBe(repositories.length);

      const me = (await (await userService.getAuthenticatedUser()).json()) as GitHubUser & {
        owned_private_repos?: number;
      };
      const maxOwned = me.public_repos + (me.owned_private_repos ?? 0);
      expect(repositories.length, 'cannot exceed public + owned private repositories').toBeLessThanOrEqual(maxOwned);
    });

    await test.step('Every repository has the required fields and is owned by the user', async () => {
      for (const repo of repositories) {
        ApiUtil.expectRequiredFields(repo, REQUIRED_REPOSITORY_FIELDS, repo.full_name);
        expect(repo.owner.login.toLowerCase()).toBe(env.username.toLowerCase());
      }
    });
  });
});
