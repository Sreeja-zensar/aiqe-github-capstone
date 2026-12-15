import { expect, type APIResponse } from '@playwright/test';
import { Logger } from './Logger';

const logger = new Logger('ApiUtil');

export class ApiUtil {
  /** Headers recommended by the GitHub REST API documentation. */
  static commonHeaders(token?: string): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'aiqe-github-capstone-tests',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  /** Parses JSON without throwing; returns undefined for empty / non-JSON bodies. */
  static async safeJson<T>(response: APIResponse): Promise<T | undefined> {
    const text = await response.text();
    if (!text) return undefined;
    try {
      return JSON.parse(text) as T;
    } catch {
      logger.warn(`Response from ${response.url()} is not valid JSON (status ${response.status()}).`);
      return undefined;
    }
  }

  /** One-line operation log: method, path, status, rate-limit remaining. No headers, no bodies. */
  static logResponse(operation: string, method: string, response: APIResponse): void {
    const url = new URL(response.url());
    const remaining = response.headers()['x-ratelimit-remaining'] ?? 'n/a';
    logger.info(`${operation}: ${method} ${url.pathname} -> ${response.status()} (rate-limit remaining: ${remaining})`);
  }

  /** Asserts the status code with a helpful message that includes the GitHub error text. */
  static async expectStatus(response: APIResponse, expected: number): Promise<void> {
    if (response.status() !== expected) {
      const body = await ApiUtil.safeJson<{ message?: string }>(response);
      expect(
        response.status(),
        `Expected HTTP ${expected} from ${new URL(response.url()).pathname} but got ${response.status()}` +
          (body?.message ? ` - GitHub says: "${body.message}"` : ''),
      ).toBe(expected);
    }
  }

  static expectJsonContentType(response: APIResponse): void {
    expect(response.headers()['content-type'], 'Content-Type header').toContain('application/json');
  }

  /** Asserts that every listed field exists (value may be null) on the object. */
  static expectRequiredFields(body: object, fields: readonly string[], context = 'response'): void {
    const missing = fields.filter((field) => !(field in body));
    expect(missing, `Missing required fields in ${context}`).toEqual([]);
  }

  /** Asserts the standard GitHub error structure: { message, documentation_url, status }. */
  static expectErrorStructure(body: unknown, expectedStatus: number, expectedMessage: string | RegExp): void {
    expect(body, 'Error response body').toBeTruthy();
    const error = body as Record<string, unknown>;
    expect(typeof error.message, 'error.message type').toBe('string');
    if (typeof expectedMessage === 'string') {
      expect(error.message).toBe(expectedMessage);
    } else {
      expect(error.message).toMatch(expectedMessage);
    }
    expect(error.documentation_url, 'error.documentation_url').toEqual(expect.stringContaining('docs.github.com'));
    expect(error.status, 'error.status').toBe(String(expectedStatus));
  }
}
