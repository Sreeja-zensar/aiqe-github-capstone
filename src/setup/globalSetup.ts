import type { FullConfig } from '@playwright/test';
import { env } from '../../config/env';
import { Logger } from '../utils/Logger';

const logger = new Logger('globalSetup');

/**
 * Runs once before all tests: prints a NON-SECRET configuration summary so
 * a CI log immediately shows what was (not) configured. Token values are
 * masked by env.summary(); only "set / not set" and length are shown.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  logger.info(`Projects: ${config.projects.map((p) => p.name).join(', ')}`);
  for (const [key, value] of Object.entries(env.summary())) {
    logger.info(`${key.padEnd(28)} ${value}`);
  }

  const missing = env.missing('GITHUB_TOKEN', 'GITHUB_USER_ID', 'GITHUB_TEST_REPO');
  if (missing.length > 0) {
    const consequence = env.strictConfig ? 'tests that need them will FAIL (STRICT_CONFIG=true)' : 'tests that need them will be skipped';
    logger.warn(`Not configured: ${missing.join(', ')} - ${consequence}.`);
  }
}
