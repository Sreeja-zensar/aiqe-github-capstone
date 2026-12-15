import type { APIRequestContext, APIResponse } from '@playwright/test';
import { env } from '../../config/env';
import { ApiUtil } from '../utils/ApiUtil';

/**
 * Shared plumbing for all GitHub services: base URL, endpoint construction
 * and operation logging. Authentication and common headers are applied once
 * on the APIRequestContext (see src/fixtures/fixtures.ts), so services never
 * handle the token directly.
 */
/** GitHub write operations (e.g. repository creation) can take well over 15 s. */
const REQUEST_TIMEOUT_MS = 30_000;

export abstract class BaseApiService {
  protected constructor(
    protected readonly request: APIRequestContext,
    protected readonly baseUrl: string = env.apiBaseUrl,
  ) {}

  /** Builds an absolute endpoint URL, URL-encoding every dynamic path segment. */
  protected endpoint(template: string, ...segments: string[]): string {
    let index = 0;
    const path = template.replace(/\{[^}]+\}/g, () => encodeURIComponent(segments[index++] ?? ''));
    return `${this.baseUrl}${path}`;
  }

  protected async get(operation: string, url: string, params?: Record<string, string | number>): Promise<APIResponse> {
    const response = await this.request.get(url, { params, timeout: REQUEST_TIMEOUT_MS });
    ApiUtil.logResponse(operation, 'GET', response);
    return response;
  }

  protected async post(operation: string, url: string, data: unknown): Promise<APIResponse> {
    const response = await this.request.post(url, { data, timeout: REQUEST_TIMEOUT_MS });
    ApiUtil.logResponse(operation, 'POST', response);
    return response;
  }

  protected async delete(operation: string, url: string): Promise<APIResponse> {
    const response = await this.request.delete(url, { timeout: REQUEST_TIMEOUT_MS });
    ApiUtil.logResponse(operation, 'DELETE', response);
    return response;
  }
}
