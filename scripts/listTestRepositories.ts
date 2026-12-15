/**
 * READ-ONLY helper for manual cleanup.
 *
 *   npm run cleanup:list
 *
 * Lists repositories owned by GITHUB_USER_ID whose names match the test
 * naming convention (aiqe-capstone-<timestamp>-<id>). These can be left
 * behind if a run is killed before cleanup. Nothing is deleted here: review
 * the list and delete leftovers manually (Settings -> Danger Zone), so a
 * human always confirms destructive actions outside a running test.
 */
import { request } from '@playwright/test';
import { env } from '../config/env';
import { GitHubRepositoryService } from '../src/services/GitHubRepositoryService';
import { ApiUtil } from '../src/utils/ApiUtil';
import { DataUtil } from '../src/utils/DataUtil';

async function main(): Promise<void> {
  const context = await request.newContext({ extraHTTPHeaders: ApiUtil.commonHeaders(env.token) });
  try {
    const repositories = await new GitHubRepositoryService(context).listAllRepositories();
    const leftovers = repositories.filter(
      (repo) =>
        DataUtil.isTestRepositoryName(repo.name) && repo.owner.login.toLowerCase() === env.username.toLowerCase(),
    );

    if (leftovers.length === 0) {
      console.log('No leftover test repositories found.');
      return;
    }
    console.log(`Found ${leftovers.length} leftover test repositories (delete manually after review):`);
    for (const repo of leftovers) {
      console.log(`  - ${repo.full_name}  created ${repo.created_at}  ${repo.html_url}/settings`);
    }
  } finally {
    await context.dispose();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
