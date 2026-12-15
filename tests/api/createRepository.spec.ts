import { env } from '../../config/env';
import { expect, requireConfig, test } from '../../src/fixtures/fixtures';
import { REQUIRED_REPOSITORY_FIELDS, type GitHubError, type GitHubRepository } from '../../src/models/GitHubModels';
import { ApiUtil } from '../../src/utils/ApiUtil';
import { DataUtil } from '../../src/utils/DataUtil';
import repositoryData from '../../testdata/repositoryData.json';

const payload = repositoryData.testRepository;

/**
 * API Scenario 4 + Cleanup scenario.
 * Flow: create -> capture name -> validate owner -> execute checks -> delete
 * only the repository created by this test (see safeDeleteRepository guards).
 */
test.describe('API Scenario 4 - Create a test repository', { tag: ['@api', '@mutation'] }, () => {
  test.skip(!env.repoMutationEnabled, 'ENABLE_REPO_MUTATION_TESTS=false - repository create/delete tests disabled.');

  test('POST /user/repos creates a uniquely named repository and cleanup deletes it', async ({ repositoryService }) => {
    requireConfig('GITHUB_USER_ID');
    const repositoryName = DataUtil.uniqueRepositoryName();

    const created = await test.step(`Create repository "${repositoryName}"`, async () => {
      const response = await repositoryService.createRepository({
        name: repositoryName,
        description: payload.repositoryDescription,
        private: payload.private,
        auto_init: payload.autoInit,
      });
      await ApiUtil.expectStatus(response, 201);
      ApiUtil.expectJsonContentType(response);
      return (await response.json()) as GitHubRepository;
    });

    await test.step('Validate the creation response', async () => {
      ApiUtil.expectRequiredFields(created, REQUIRED_REPOSITORY_FIELDS, 'POST /user/repos');
      expect(created.name).toBe(repositoryName);
      expect(created.owner.login.toLowerCase(), 'owner').toBe(env.username.toLowerCase());
      expect(created.visibility).toBe(payload.expectedVisibility);
      expect(created.private).toBe(payload.private);
      expect(created.html_url).toBe(`${env.uiBaseUrl}/${created.owner.login}/${repositoryName}`);
      expect(created.default_branch).toBe(payload.expectedDefaultBranch);
      expect(created.description).toBe(payload.repositoryDescription);
    });

    await test.step('Correlation: the created repository can be fetched by its captured name', async () => {
      await expect
        .poll(async () => (await repositoryService.getRepository(created.owner.login, created.name)).status(), {
          message: 'repository becomes readable after creation',
          timeout: 15_000,
        })
        .toBe(200);
    });

    await test.step('Cleanup: delete only the repository created by this test', async () => {
      const result = await repositoryService.safeDeleteRepository(env.username, repositoryName);
      expect(result.deleted, `cleanup result: ${result.reason}`).toBeTruthy();
      await expect
        .poll(async () => (await repositoryService.getRepository(env.username, repositoryName)).status(), {
          message: 'repository is gone after cleanup',
          timeout: 15_000,
        })
        .toBe(404);
    });
  });

  test('cleanup guard refuses to delete a repository the test did not create', { tag: ['@negative'] }, async ({
    repositoryService,
  }) => {
    requireConfig('GITHUB_USER_ID', 'GITHUB_TEST_REPO');

    // No HTTP DELETE is sent - the guard rejects before any request is made.
    const result = await repositoryService.safeDeleteRepository(env.username, env.testRepo);

    expect(result.deleted).toBeFalsy();
    expect(result.reason).toContain('not created by this test');
  });
});

test.describe('API - Negative repository creation', { tag: ['@api', '@negative', '@mutation'] }, () => {
  test.skip(!env.repoMutationEnabled, 'ENABLE_REPO_MUTATION_TESTS=false - repository create/delete tests disabled.');

  test('creating a repository with an empty name fails with 422 and creates nothing', async ({ repositoryService }) => {
    // Other tests create aiqe-capstone-* repos in parallel, so compare only the remaining names.
    const nonTestRepositoryNames = async () =>
      (await repositoryService.listAllRepositories())
        .map((repo) => repo.name)
        .filter((name) => !DataUtil.isTestRepositoryName(name))
        .sort();
    const before = await nonTestRepositoryNames();

    const response = await repositoryService.createRepository({ name: '' });

    await ApiUtil.expectStatus(response, 422);
    const error = (await response.json()) as GitHubError;
    expect(error.message).toBeTruthy();
    expect(error.documentation_url).toContain('docs.github.com');
    expect(repositoryService.pendingCleanup(), 'nothing registered for cleanup').toEqual([]);
    expect(await nonTestRepositoryNames(), 'no unexpected repository was created').toEqual(before);
  });

  test('creating a repository whose name already exists fails with 422', async ({ repositoryService }) => {
    requireConfig('GITHUB_TEST_REPO');

    const response = await repositoryService.createRepository({ name: env.testRepo });

    await ApiUtil.expectStatus(response, 422);
    const error = (await response.json()) as GitHubError;
    expect(error.message).toBe('Repository creation failed.');
    expect(JSON.stringify(error.errors)).toContain('name already exists');
  });
});
