import type { APIRequestContext, APIResponse } from '@playwright/test';
import { BaseApiService } from './BaseApiService';

export class GitHubUserService extends BaseApiService {
  constructor(request: APIRequestContext) {
    super(request);
  }

  /** GET /user - requires authentication. */
  async getAuthenticatedUser(): Promise<APIResponse> {
    return this.get('Get authenticated user', this.endpoint('/user'));
  }

  /** GET /users/{username} - public profile. */
  async getUser(username: string): Promise<APIResponse> {
    return this.get('Get user', this.endpoint('/users/{username}', username));
  }

  /** GET /rate_limit - does not count against the rate limit. */
  async getRateLimit(): Promise<APIResponse> {
    return this.get('Get rate limit', this.endpoint('/rate_limit'));
  }
}
