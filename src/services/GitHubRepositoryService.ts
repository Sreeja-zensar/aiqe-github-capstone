import type { APIRequestContext, APIResponse } from '@playwright/test';
import { env } from '../../config/env';
import type { CreateRepositoryRequest, GitHubRepository } from '../models/GitHubModels';
import { ApiUtil } from '../utils/ApiUtil';
import { DataUtil } from '../utils/DataUtil';
import { Logger } from '../utils/Logger';
import { BaseApiService } from './BaseApiService';

const logger = new Logger('GitHubRepositoryService');

export interface CleanupResult {
  repository: string;
  deleted: boolean;
  reason: string;
}

export class GitHubRepositoryService extends BaseApiService {
  /**
   * Repositories created through THIS service instance. Deletion is only
   * allowed for names in this set, so the framework can never delete a
   * repository it did not create during the current test.
   */
  private readonly createdRepositories = new Set<string>();

  constructor(request: APIRequestContext) {
    super(request);
  }

  /** GET /repos/{owner}/{repo} */
  async getRepository(owner: string, repo: string): Promise<APIResponse> {
    return this.get('Get repository', this.endpoint('/repos/{owner}/{repo}', owner, repo));
  }

  /** GET /user/repos - one page of the authenticated user's repositories. */
  async listRepositories(options: { perPage?: number; page?: number; affiliation?: string } = {}): Promise<APIResponse> {
    return this.get('List authenticated user repositories', this.endpoint('/user/repos'), {
      per_page: options.perPage ?? 100,
      page: options.page ?? 1,
      affiliation: options.affiliation ?? 'owner',
      sort: 'created',
    });
  }

  /** Follows pagination so lookups also work for accounts with more than 100 repositories. */
  async listAllRepositories(maxPages = 10): Promise<GitHubRepository[]> {
    const all: GitHubRepository[] = [];
    for (let page = 1; page <= maxPages; page++) {
      const response = await this.listRepositories({ page });
      await ApiUtil.expectStatus(response, 200);
      const items = (await response.json()) as GitHubRepository[];
      all.push(...items);
      if (items.length < 100) break;
    }
    return all;
  }

  /** GET /repos/{owner}/{repo}/contents/{path} */
  async getContents(owner: string, repo: string, filePath: string): Promise<APIResponse> {
    const url = `${this.endpoint('/repos/{owner}/{repo}/contents', owner, repo)}/${filePath
      .split('/')
      .map(encodeURIComponent)
      .join('/')}`;
    return this.get('Get repository contents', url);
  }

  /** POST /user/repos - creates a repository under the authenticated user. */
  async createRepository(request: CreateRepositoryRequest): Promise<APIResponse> {
    let response: APIResponse;
    try {
      response = await this.post('Create repository', this.endpoint('/user/repos'), request);
    } catch (error) {
      // A timeout/network error does NOT mean GitHub didn't create the repository.
      // Register the (unique, test-generated) name so cleanup checks and removes it if it exists.
      if (request.name) {
        this.createdRepositories.add(request.name);
        logger.warn(`Create request for "${request.name}" failed (${(error as Error).message.split('\n')[0]}); registered for cleanup anyway.`);
      }
      throw error;
    }
    if (response.status() === 201) {
      this.createdRepositories.add(request.name);
      logger.info(`Registered "${request.name}" for cleanup.`);
    }
    return response;
  }

  /**
   * DELETE /repos/{owner}/{repo} - raw call, used only by safeDeleteRepository.
   * Kept private so tests cannot bypass the safety checks.
   */
  private async deleteRepository(owner: string, repo: string): Promise<APIResponse> {
    return this.delete('Delete repository', this.endpoint('/repos/{owner}/{repo}', owner, repo));
  }

  /**
   * Deletes a repository ONLY when every safety condition holds:
   *  1. it was created by this service instance (current test),
   *  2. its name matches the generated test naming convention,
   *  3. it is not the dedicated Capstone repository,
   *  4. the live repository owner equals the expected owner (token owner).
   * The result is always logged and returned - cleanup never throws, so a
   * cleanup problem cannot hide the original test failure.
   */
  async safeDeleteRepository(expectedOwner: string, repo: string): Promise<CleanupResult> {
    const refuse = (reason: string): CleanupResult => {
      logger.warn(`Cleanup refused for "${expectedOwner}/${repo}": ${reason}`);
      return { repository: `${expectedOwner}/${repo}`, deleted: false, reason };
    };

    if (!this.createdRepositories.has(repo)) {
      return refuse('repository was not created by this test');
    }
    if (!DataUtil.isTestRepositoryName(repo)) {
      return refuse('name does not match the aiqe-capstone-<timestamp>-<id> convention');
    }
    if (env.missing('GITHUB_TEST_REPO').length === 0 && repo === env.testRepo) {
      return refuse('the dedicated Capstone repository is never deleted');
    }

    try {
      const lookup = await this.getRepository(expectedOwner, repo);
      if (lookup.status() === 404) {
        this.createdRepositories.delete(repo);
        return refuse('repository no longer exists (already cleaned up)');
      }
      const details = (await lookup.json()) as GitHubRepository;
      if (details.owner.login.toLowerCase() !== expectedOwner.toLowerCase()) {
        return refuse(`owner mismatch (actual owner "${details.owner.login}")`);
      }

      const response = await this.deleteRepository(expectedOwner, repo);
      if (response.status() === 204) {
        this.createdRepositories.delete(repo);
        logger.info(`Cleanup succeeded: deleted "${expectedOwner}/${repo}".`);
        return { repository: `${expectedOwner}/${repo}`, deleted: true, reason: 'deleted' };
      }
      const body = await ApiUtil.safeJson<{ message?: string }>(response);
      return refuse(
        `DELETE returned ${response.status()} (${body?.message ?? 'no message'}). ` +
          `Check that the token has delete permission; delete the repository manually if needed.`,
      );
    } catch (error) {
      return refuse(`unexpected error during cleanup: ${(error as Error).message}`);
    }
  }

  /** Names still registered for cleanup (used by fixtures as a safety net). */
  pendingCleanup(): string[] {
    return [...this.createdRepositories];
  }
}
