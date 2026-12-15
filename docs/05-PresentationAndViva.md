# Presentation Outline and Viva Preparation

## Part A – Demo / presentation flow (≈ 15 minutes)

| # | Slide / demo step | What to show | Key message |
|---|---|---|---|
| 1 | Problem and scope | Requirement Review §2–3 | What is and isn't tested, and why |
| 2 | Risks and assumptions | Requirement Review §5, §7 | Risks drove the design: token leakage and accidental deletion |
| 3 | Scenario selection | [02-TestScenarios.md](02-TestScenarios.md) traceability table | 33 scenarios designed, 25+ automated, mapped to specs |
| 4 | Framework architecture | Diagram in README | Tests → fixtures → pages / services → utils / config |
| 5 | **Live run (public, no token)** | `npm run test:ui` (headed for one test: `npx playwright test tests/ui/repositorySearch.spec.ts --headed`) | Search → open → validate |
| 6 | Page Object Model | `RepositoryPage.ts` | Private readonly locators, role-based, one place to fix |
| 7 | Service layer | `GitHubRepositoryService.ts` → `safeDeleteRepository` | Tests never build URLs or touch the token |
| 8 | **Live run (token)** | `npm run test:api`, then `npm run test:integrated` | Create → UI validate → delete → 404 |
| 9 | Configuration and secrets | `config/env.ts`, `.env.example`, masked global-setup log | Skip locally, fail in CI (`STRICT_CONFIG`) |
| 10 | Reporting | `npm run report`: steps, screenshots, video, trace for a UI failure | Diagnostics without leaking secrets |
| 11 | CI | Actions run: 3 matrix jobs, job summary table, artifacts | `permissions: contents: read`, `CAPSTONE_*` secrets |
| 12 | AI usage | [03-AIUsageLog.md](03-AIUsageLog.md) rows 3, 7, 9 | Rejected: stale locators, disabling TLS, prefix sweeper |
| 13 | Challenges and solutions | Table below | |
| 14 | Next improvements | Viva Q "next improvement" | |

### Challenges and solutions

| Challenge | Solution |
|---|---|
| GitHub UI markup differs from tutorials and AI training data | Probed the live DOM; role-based locators; `data-testid` fallback |
| GitHub home page never fires the `load` event | `domcontentloaded` + web-first assertions |
| Corporate TLS inspection broke Node API calls | `NODE_OPTIONS=--use-system-ca` instead of disabling TLS |
| Traces would record the Bearer token | Traces off for token projects |
| Flaky tab assertion (repository tab bar not always rendered) | Assert URL + page title |
| Anonymous throttling after many fast page loads | 2–3 workers, CI retry = 1 |
| Safe deletion | Per-test registry + 3 further guards, private raw delete |

---

## Part B – Viva questions and model answers

**Why did you select this UI scenario?** The search → repository flow is the most common user journey on GitHub. It exercises several pages (home, search, repository) and needs no credentials, so it is stable and runs in CI on forks.

**Why did you select this API scenario?** `POST /user/repos` + `DELETE` cover the full resource lifecycle, need authentication, and enable the integrated UI check and the cleanup requirement.

**Why POM?** Locators and page actions live in one class per page. When GitHub changes its markup, one file changes and the tests stay readable as business steps.

**Why BasePage?** It holds behaviour that every page shares (`navigateTo`, `getPageTitle`, `getCurrentURL`, `takeScreenshot`), with one waiting strategy (`domcontentloaded`). Feature methods stay in the concrete pages.

**Why private readonly locators?** *Private* means tests can't build their own selectors, so all selectors stay in the page. *Readonly* means a locator can't be reassigned after the constructor. Tests get them only through intention-revealing getters and methods.

**Why a service layer?** Endpoint construction, URL encoding, base URL, headers and logging are written once. Tests describe the scenario and assert business data. It also lets us make the raw `DELETE` private, so tests can only delete through the safety guards.

**Why is configuration externalised?** The same code runs locally, in CI and against GitHub Enterprise (`GITHUB_API_BASE_URL`) without changes, and secrets stay out of the source code.

**How is the token secured?** It lives in `.env` (git-ignored) or the `CAPSTONE_GH_TOKEN` Actions secret. It is applied once as an HTTP header on the request context. `Logger` redacts token patterns. The config summary only shows `<set, N chars>`. Traces are disabled where it is used. It is a fine-grained token scoped to my account with minimal permissions, and it was never pasted into an AI tool.

**What is correlation?** Using a value captured from one response as input to the next step. Examples: the login from `GET /user` drives `GET /users/{login}`, and the `html_url` returned by `POST /user/repos` is the URL the UI test opens.

**How does the integrated test work?** API creates `aiqe-capstone-<ts>-<id>` (public, auto-init). The test captures the name, owner and `html_url`. The UI opens that URL (retrying until GitHub routes it) and checks name, owner, visibility, description, branch and README. The API then deletes the repository through the guards, and the UI confirms a 404.

**What happens if an API request fails?** `ApiUtil.expectStatus` fails with the endpoint, expected vs actual status, and GitHub's error message. If it happens after a repository was created, the fixture safety net still deletes it, and the cleanup result is logged.

**How is cleanup performed?** `safeDeleteRepository` deletes only if: (1) this service instance created the repository, (2) the name matches `aiqe-capstone-<timestamp>-<hex>`, (3) it isn't the dedicated repository, and (4) the live owner equals the configured user. It never throws, and the result is logged. Leftovers from killed runs are listed by `npm run cleanup:list` for manual deletion.

**Why did you accept an AI suggestion?** Example: the `--use-system-ca` fix. It solved the corporate TLS problem *without* weakening security. I verified it by re-running the API suite.

**Why did you reject an AI suggestion?** Example: the AI's initial locators (`strong[itemprop=name]`) didn't exist in the current GitHub DOM. Another: a teardown that deletes every `aiqe-capstone-*` repository breaks the rule "delete only what the current test created".

**How does GitHub Actions execute the tests?** On push, pull request, schedule or manual dispatch, a 3-job matrix (api / ui / integrated) checks out the code, sets up Node 22 with an npm cache, runs `npm ci` and the type check, installs Chromium (UI jobs), and runs `playwright test --project=<x>`. It then writes a job summary and uploads the HTML/JSON/JUnit reports, plus diagnostics on failure.

**How would you debug a CI-only failure?** Download the `test-results-<suite>` artifact (screenshot, video, UI trace) and read the job log (masked config summary, API operation logs with status and rate-limit). Then compare environments: Node version, `CI=true` retries and workers, missing secret (`STRICT_CONFIG` error), anonymous IP rate limits on shared runners, GitHub UI A/B differences. Reproduce locally with `CI=true npx playwright test --project=...`.

**Next improvement?** (1) Run the authenticated UI scenario in CI through a dedicated bot account with short-lived storage state. (2) Schema validation of API responses (e.g. zod) instead of field lists. (3) Mobile viewport project for the repository page.

### Quick technical refreshers
- **`let` / `const` / `var`**: block scope vs function scope; `const` prevents rebinding, not mutation.
- **Arrow functions**: lexical `this`; used for callbacks in `test.step`.
- **async/await**: every Playwright action returns a Promise. A missing `await` causes race conditions.
- **TypeScript**: `interface` for API models, `as const` for literal tuples (`REQUIRED_REPOSITORY_FIELDS`), union types (`RepositoryTab`), access modifiers (`private readonly`, `protected`).
- **Web-first assertions** (`await expect(locator).toHaveText()`) retry until timeout. Plain `expect(value)` does not.
- **Fixtures**: dependency injection with setup and teardown around `use()`. Our `repositoryService` fixture adds the cleanup safety net.
- **Projects**: `api`, `chromium-ui`, `integrated` (+ `firefox-ui` with `CROSS_BROWSER=true`).
