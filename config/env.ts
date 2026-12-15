import fs from 'node:fs';
import path from 'node:path';
import { config as loadDotenv } from 'dotenv';

/**
 * Central configuration module.
 *
 * - Reads values from `.env` (local) or real environment variables (CI).
 * - Validates mandatory values lazily and throws meaningful errors.
 * - Never prints secret values; `summary()` masks them.
 */

const PROJECT_ROOT = path.resolve(__dirname, '..');

loadDotenv({ path: path.join(PROJECT_ROOT, '.env'), quiet: true });

/** Variables that may be required by a test, depending on its scope. */
export type ConfigKey = 'GITHUB_TOKEN' | 'GITHUB_USER_ID' | 'GITHUB_TEST_REPO';

/** Placeholder values copied from `.env.example` are treated as "not configured". */
const PLACEHOLDERS = new Set(['your_token', 'your_github_username', 'your_user_id', 'your_test_repository', 'changeme']);

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

/**
 * Project-specific aliases. GitHub Actions reserves the GITHUB_ prefix, so CI
 * provides CAPSTONE_* names; locally the GITHUB_* names from .env are used.
 */
const ALIASES: Record<string, string> = {
  GITHUB_TOKEN: 'CAPSTONE_GH_TOKEN',
  GITHUB_USER_ID: 'CAPSTONE_GH_USER_ID',
  GITHUB_TEST_REPO: 'CAPSTONE_TEST_REPO',
};

function readRaw(name: string): string | undefined {
  const alias = ALIASES[name];
  const value = process.env[name]?.trim() || (alias ? process.env[alias]?.trim() : undefined);
  if (!value || PLACEHOLDERS.has(value.toLowerCase())) {
    return undefined;
  }
  return value;
}

function readRequired(name: ConfigKey): string {
  const value = readRaw(name);
  if (!value) {
    throw new ConfigError(
      `Missing mandatory configuration value "${name}". ` +
        `Copy .env.example to .env and set ${name} locally, ` +
        `or provide ${ALIASES[name]} as a GitHub Actions secret/variable in CI.`,
    );
  }
  return value;
}

function readUrl(name: string, fallback: string): string {
  const value = readRaw(name) ?? fallback;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') {
      throw new ConfigError(`"${name}" must use https, received protocol "${url.protocol}".`);
    }
    // Normalise: no trailing slash so endpoint construction is predictable.
    return value.replace(/\/+$/, '');
  } catch (error) {
    if (error instanceof ConfigError) throw error;
    throw new ConfigError(`"${name}" is not a valid URL: "${value}".`);
  }
}

function readBoolean(name: string, fallback: boolean): boolean {
  const value = readRaw(name);
  if (value === undefined) return fallback;
  if (['true', '1', 'yes'].includes(value.toLowerCase())) return true;
  if (['false', '0', 'no'].includes(value.toLowerCase())) return false;
  throw new ConfigError(`"${name}" must be true or false, received "${value}".`);
}

function mask(value: string | undefined): string {
  if (!value) return '<not set>';
  return `<set, ${value.length} chars>`;
}

const storageStatePath = path.resolve(
  PROJECT_ROOT,
  readRaw('GITHUB_STORAGE_STATE') ?? '.auth/github-storage-state.json',
);

export const env = Object.freeze({
  projectRoot: PROJECT_ROOT,
  uiBaseUrl: readUrl('GITHUB_UI_BASE_URL', 'https://github.com'),
  apiBaseUrl: readUrl('GITHUB_API_BASE_URL', 'https://api.github.com'),
  isCI: readBoolean('CI', false),
  /** In strict mode, missing configuration fails the test instead of skipping it. */
  strictConfig: readBoolean('STRICT_CONFIG', false),
  repoMutationEnabled: readBoolean('ENABLE_REPO_MUTATION_TESTS', true),
  storageStatePath,

  /** GitHub Personal Access Token. Throws ConfigError when missing. */
  get token(): string {
    return readRequired('GITHUB_TOKEN');
  },
  /** GitHub login (username) of the account that owns the token. */
  get username(): string {
    return readRequired('GITHUB_USER_ID');
  },
  /** Dedicated Capstone repository name (owned by `username`). */
  get testRepo(): string {
    return readRequired('GITHUB_TEST_REPO');
  },

  get hasStorageState(): boolean {
    return fs.existsSync(storageStatePath);
  },

  /** Returns the names of the given keys that are not configured. */
  missing(...keys: ConfigKey[]): ConfigKey[] {
    return keys.filter((key) => readRaw(key) === undefined);
  },

  /** Non-secret summary that is safe to print in logs and CI output. */
  summary(): Record<string, string> {
    return {
      GITHUB_UI_BASE_URL: this.uiBaseUrl,
      GITHUB_API_BASE_URL: this.apiBaseUrl,
      GITHUB_USER_ID: readRaw('GITHUB_USER_ID') ?? '<not set>',
      GITHUB_TEST_REPO: readRaw('GITHUB_TEST_REPO') ?? '<not set>',
      GITHUB_TOKEN: mask(readRaw('GITHUB_TOKEN')),
      ENABLE_REPO_MUTATION_TESTS: String(this.repoMutationEnabled),
      STORAGE_STATE: this.hasStorageState ? 'present' : 'absent',
      STRICT_CONFIG: String(this.strictConfig),
    };
  },
});
