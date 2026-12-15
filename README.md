# AIQE GitHub Capstone – UI + API Automation Framework

[![Playwright Tests](https://github.com/<your-username>/aiqe-github-capstone/actions/workflows/playwright.yml/badge.svg)](https://github.com/<your-username>/aiqe-github-capstone/actions/workflows/playwright.yml)

> Replace `<your-username>` in the badge URL after pushing the repository.

## Project Objective
A scalable, secure Playwright + TypeScript framework that automates **GitHub UI** and **GitHub REST API** workflows. It combines the two in an integrated scenario and runs locally and in **GitHub Actions**. AI was used as an assistant throughout, with every suggestion reviewed and validated (see [AI Usage Log](docs/03-AIUsageLog.md)).

## Application Under Test
| | URL |
|---|---|
| UI | https://github.com |
| REST API | https://api.github.com (`X-GitHub-Api-Version: 2022-11-28`) |

## Scope
**In scope:** repository search, repository page, user profile, tab navigation, 404 / empty state, authenticated dashboard (storage state), user and repository API (get, list, create, delete, contents, rate limit), negative and auth API cases, API ↔ UI integration, safe cleanup, CI.
**Out of scope:** automating login, MFA or CAPTCHA, account or organisation settings, UI write operations, GraphQL, performance. Details: [Requirement Review](docs/01-RequirementReview.md).

## Core Features (Part 17 checklist)
| Requirement | Where |
|---|---|
| Requirement analysis, assumptions and risks | [docs/01-RequirementReview.md](docs/01-RequirementReview.md) |
| UI and API test design (33 scenarios, traceability) | [docs/02-TestScenarios.md](docs/02-TestScenarios.md) |
| 12 automated UI tests (≥ 3 required), 3 negative | [tests/ui](tests/ui) |
| 18 automated API tests (≥ 3 required), 9 negative | [tests/api](tests/api) |
| 3 integrated UI + API tests | [tests/integrated](tests/integrated) |
| Page Object Model + BasePage | [src/pages](src/pages) |
| API service layer | [src/services](src/services) |
| Configuration using `.env` | [config/env.ts](config/env.ts), [.env.example](.env.example) |
| JSON test data | [testdata](testdata) |
| Utility classes | [src/utils](src/utils): `DataUtil`, `ScreenshotUtil`, `ApiUtil`, `Logger` |
| Reporting and screenshots | HTML + JSON + JUnit reports, screenshot/video on failure, evidence screenshots |
| GitHub Actions workflow | [.github/workflows/playwright.yml](.github/workflows/playwright.yml) |
| AI usage evidence | [docs/03-AIUsageLog.md](docs/03-AIUsageLog.md) |
| Responsible AI checklist | [docs/04-ResponsibleAIChecklist.md](docs/04-ResponsibleAIChecklist.md) |
| Presentation and viva prep | [docs/05-PresentationAndViva.md](docs/05-PresentationAndViva.md) |

## Bonus Enhancements Implemented
- **UI:** Issues / Pull requests / Actions tab validation, branch selector, repository file listing, README validation, storage-state authentication, multi-browser execution (opt-in Firefox project).
- **API:** create, delete, Contents API, API data-driven tests, correlation, custom API request contexts (anonymous / invalid token), reusable headers, rate-limit validation, additional negative scenarios (422 create cases).
- **Framework:** custom fixtures (page objects, services, cleanup safety net), tagging (`@smoke @negative @security @mutation @integrated`), parallel execution, retry configuration, global setup with masked config summary, custom logger with secret redaction, screenshot attachment, reusable assertion utilities (`ApiUtil`), separate request/response models.
- **CI:** separate jobs via a matrix (api / ui / integrated), scheduled execution, workflow inputs, test summary in GitHub Actions, report publishing as artifacts, status badge.

## Prerequisites
- Node.js **20+** (developed with Node 24, CI uses Node 22)
- Git
- A GitHub account and a dedicated **public** Capstone repository (e.g. `aiqe-github-capstone`, the repository holding this code)
- A **fine-grained personal access token** (github.com → Settings → Developer settings → Fine-grained tokens):
  - Resource owner: *your account* · Repository access: *All repositories*
  - Permissions: **Administration: Read and write** (create/delete repos), **Metadata: Read-only** (automatic)
  - Classic-token alternative: `public_repo` + `delete_repo`

## Installation
```bash
git clone https://github.com/<your-username>/aiqe-github-capstone.git
cd aiqe-github-capstone
npm ci
npx playwright install chromium        # add "firefox" for cross-browser runs
```

## Environment Variable Setup
```bash
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
```
| Variable | Required for | Description |
|---|---|---|
| `GITHUB_UI_BASE_URL` | – | Defaults to `https://github.com` |
| `GITHUB_API_BASE_URL` | – | Defaults to `https://api.github.com` |
| `GITHUB_USER_ID` | API, integrated, UI Scenario 3/4 | Your GitHub **login** (username) |
| `GITHUB_TOKEN` | API, integrated | Personal access token (**never commit or share it**) |
| `GITHUB_TEST_REPO` | API, UI Scenario 3/4 | Name of your dedicated repository |
| `ENABLE_REPO_MUTATION_TESTS` | – | `false` disables create/delete tests (default `true`) |
| `GITHUB_STORAGE_STATE` | UI Scenario 3 | Path of the saved login session (default `.auth/github-storage-state.json`) |
| `STRICT_CONFIG` | – | `true` makes missing config **fail** tests instead of skipping (set automatically in CI) |

Also update `testdata/repositoryData.json → dedicatedRepository` (description, visibility, default branch, files) to match your repository.

**Behaviour without configuration:** public UI/API tests always run. Token-dependent tests are **skipped** with a message naming the missing variable.

### Authenticated UI (Scenario 3), optional
```bash
npm run auth:save
```
A browser opens. Sign in **manually** (MFA included) and the session is saved to `.auth/` (git-ignored). No password is read or stored by the framework. Delete the file after the demo.

## Test Execution Commands
| Command | Runs |
|---|---|
| `npm test` | Everything |
| `npm run test:ui` | UI tests |
| `npm run test:api` | API tests |
| `npm run test:integrated` | Integrated UI + API tests |
| `npm run test:capstone` | ui + api + integrated |
| `npm run test:smoke` | `@smoke` tagged tests |
| `npm run test:negative` | `@negative` tagged tests |
| `npm run test:headed` | UI tests in a visible browser |
| `npm run test:cross-browser` | UI tests on Chromium + Firefox |
| `npm run typecheck` | TypeScript type check |
| `npm run report` | Open the last HTML report |
| `npm run cleanup:list` | List leftover test repositories (read-only) |

### Troubleshooting
- **`unable to get local issuer certificate`** in API tests on a corporate network: the network inspects TLS traffic. Let Node trust the Windows/OS certificate store instead of disabling validation:
  - PowerShell: `$env:NODE_OPTIONS="--use-system-ca"; npm test`
  - bash: `NODE_OPTIONS=--use-system-ca npm test`
  - Never use `NODE_TLS_REJECT_UNAUTHORIZED=0` or `ignoreHTTPSErrors`: the token would be sent over an unverified connection.
- **Page load timeouts after many runs:** GitHub throttles anonymous traffic. Wait a few minutes or reduce `--workers`.

## Framework Architecture
```
tests/ (ui | api | integrated)        what to test - readable steps + assertions
   │ uses
src/fixtures/fixtures.ts              DI: page objects, API contexts, services, cleanup safety net
   │
   ├── src/pages/   BasePage ← GitHubHomePage, SearchResultsPage, RepositoryPage, ProfilePage, AuthenticatedHomePage
   ├── src/services/ BaseApiService ← GitHubUserService, GitHubRepositoryService (safeDeleteRepository)
   ├── src/models/  GitHubModels (request/response types, required-field lists)
   └── src/utils/   DataUtil, ScreenshotUtil, ApiUtil, Logger (secret redaction)
config/env.ts                         .env / CI env → validated, frozen config object
testdata/*.json                       non-secret, reusable test data
```
```
aiqe-github-capstone
├── .github/workflows/playwright.yml
├── config/env.ts
├── docs/                      requirement review, scenarios, AI log, RAI checklist, viva
├── scripts/                   saveStorageState, listTestRepositories, writeJobSummary
├── src/
│   ├── fixtures/fixtures.ts
│   ├── models/GitHubModels.ts
│   ├── pages/                 BasePage + 5 page objects
│   ├── services/              BaseApiService + 2 services
│   ├── setup/globalSetup.ts
│   └── utils/                 ApiUtil, DataUtil, Logger, ScreenshotUtil
├── testdata/                  uiData, repositoryData, apiData, negativeApiData
├── tests/
│   ├── ui/                    repositorySearch, profileValidation, authenticatedNavigation,
│   │                          repositoryValidation, negativeSearch, repositoryNavigation
│   ├── api/                   userApi, repositoryApi, createRepository, negativeApi
│   └── integrated/            createAndValidateRepository, apiUiComparison
├── screenshots/               evidence screenshots (git-ignored)
├── .env.example  .gitignore  package.json  playwright.config.ts  tsconfig.json
```

### UI Test Structure
Each spec maps to one brief scenario, uses page objects from fixtures (no locators in tests), groups actions in `test.step`, and attaches evidence screenshots through `takeScreenshot()`. Locators are `private readonly`, initialised in the constructor, and role-based where GitHub exposes accessible names (`getByRole('navigation', { name: 'Breadcrumbs' })`, `getByRole('table', { name: 'Folders and files' })`). `data-testid` is the fallback.

### API Test Structure
Tests prepare data, call the service layer, and validate status, content type, required fields and business data through `ApiUtil`. Services build endpoints (URL-encoded segments), send requests and log `METHOD /path -> status (rate-limit remaining)`. Authentication and common headers are applied once on the `APIRequestContext`. Negative cases are data-driven from `negativeApiData.json`.

## Reporting
- **HTML report:** `playwright-report/` (`npm run report`), with steps, evidence screenshots, and video/screenshot on failure
- **Trace:** retained on failure for **UI projects only**. Disabled for `api`, `integrated` and the storage-state spec because traces record request headers (the Bearer token) and cookies.
- **JSON / JUnit:** `reports/results.json`, `reports/junit.xml`
- **Logs:** API operation logs and a masked configuration summary in the console. The custom `Logger` redacts token patterns.
- ⚠️ Review screenshots and reports before sharing: authenticated screenshots show your account.

## GitHub Actions Execution
Workflow: [.github/workflows/playwright.yml](.github/workflows/playwright.yml)
- **Triggers:** push to `main`, pull requests to `main`, weekly schedule, manual dispatch (inputs: `suite`, `run_mutation_tests`)
- **Jobs:** matrix `api` / `ui` / `integrated` → checkout → Node 22 (npm cache) → `npm ci` → type check → `npx playwright install --with-deps chromium` → `npx playwright test --project=<x>` → job summary → upload report (always) and diagnostics (on failure)
- **Security:** `permissions: contents: read`. Create/delete never runs on pull requests.
- **Setup** (repository → Settings → Secrets and variables → Actions):
  - Secret **`CAPSTONE_GH_TOKEN`**: your token. Secret names can't start with `GITHUB_`, so `config/env.ts` reads `CAPSTONE_*` aliases.
  - Optional variables `CAPSTONE_GH_USER_ID`, `CAPSTONE_TEST_REPO`. They default to the repository owner and name.

## AI Usage
AI (Claude Code) was used for requirement review, scenario design, code generation, debugging and review. The full log with accepted and rejected suggestions is in [docs/03-AIUsageLog.md](docs/03-AIUsageLog.md). Examples: stale AI locators were rejected after a live DOM probe; disabling TLS validation was rejected in favour of `--use-system-ca`; a prefix-based "delete all test repos" teardown was rejected.

## Responsible AI Precautions
No token, password or cookie in any prompt · `.env` and `.auth/` git-ignored · secrets redacted from logs · traces off where secrets flow · least-privilege token and workflow permissions · destructive actions guarded and opt-out-able · all AI output executed against live GitHub before use. Checklist: [docs/04-ResponsibleAIChecklist.md](docs/04-ResponsibleAIChecklist.md).

## Known Limitations
- **Verification status:** all 22 tests that need no credentials were executed and pass against live GitHub (Dec 2026). The 11 token- or session-dependent tests (API Scenarios 1, 3, 4, dedicated-repo checks, create/delete, the integrated create flow, authenticated UI) are implemented and type-checked but **must be run by the participant with their own token** before submission.
- GitHub UI markup changes frequently. Locators were verified in Dec 2026 and are centralised in `src/pages`.
- Authenticated UI (Scenario 3) is local-only. It is not run in CI, to avoid storing session cookies as secrets.
- Logout is not automated: it would invalidate the saved session server-side.
- Anonymous GitHub traffic is rate-limited (60 API requests/hour/IP; page throttling), so heavy repeated runs may time out.
- New repositories need a few seconds before the UI serves them. The integrated test retries for up to 30 s.
- The `default_branch` of auto-initialised repositories follows your account setting (assumed `main`).

## Cleanup Instructions
- Tests delete the repositories they create automatically (`safeDeleteRepository` + fixture safety net). The result is logged as `Cleanup succeeded: deleted "<owner>/<repo>"`.
- If a run is killed: `npm run cleanup:list` lists leftover `aiqe-capstone-*` repositories. Delete them manually via *Settings → Danger Zone*.
- To disable all create/delete activity: `ENABLE_REPO_MUTATION_TESTS=false`.
- After the capstone: delete `.auth/`, revoke the token, and remove the `CAPSTONE_GH_TOKEN` secret.

## Project Contributors
Individual capstone. Add your name here.
