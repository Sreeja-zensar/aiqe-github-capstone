# Requirement Review – GitHub UI + API Automation Capstone

| Item | Value |
|---|---|
| Application under test | GitHub UI `https://github.com`, GitHub REST API `https://api.github.com` |
| API version | `X-GitHub-Api-Version: 2022-11-28` |
| Source documents | Capstone brief (Parts 1–24), GitHub REST API docs (Users, Repositories, Contents, Rate limit) |
| Review method | AI-assisted review (see [AI Usage Log](03-AIUsageLog.md)), followed by human review and live verification against github.com |

---

## 1. Business Objective

Provide a maintainable, secure, CI-executable automation framework that verifies the core GitHub flows a developer relies on: finding a repository, viewing profiles and repositories, and managing repositories through the REST API. It also proves that the UI and API show consistent data for the same resource.

## 2. Features in Scope

| Area | Feature |
|---|---|
| UI | Global repository search and search results; repository landing page (name, owner, URL, visibility, description, README, file listing, default branch, tabs); public user profile; 404 / empty-state handling; authenticated dashboard via storage state |
| API | `GET /user`, `GET /users/{username}`, `GET /repos/{owner}/{repo}`, `GET /user/repos`, `POST /user/repos`, `DELETE /repos/{owner}/{repo}`, `GET /repos/{owner}/{repo}/contents/{path}`, `GET /rate_limit` |
| Integration | Create via API, then validate in the UI, then delete via API. Compare API details with what the UI shows. |
| Non-functional | Secret handling, configuration, reporting and diagnostics, CI execution, safe cleanup |

## 3. Features out of Scope

- Automating the GitHub login form, MFA, CAPTCHA or SSO. A manual login creates a storage state instead (brief, UI Scenario 3).
- Organisation, enterprise and billing settings, and any account-level destructive UI operations (brief, Part 3).
- Issues, pull requests, Actions runs and other **write** operations through the UI.
- GitHub GraphQL API, webhooks, GitHub Apps, and performance or load testing.
- Visual regression testing.

## 4. Preconditions

1. A personal GitHub account owned by the participant.
2. A dedicated, **public** Capstone repository (default name `aiqe-github-capstone`) with a README and the expected description.
3. A fine-grained personal access token, limited to that account (see §9).
4. Node.js 20+ and network access to github.com and api.github.com.
5. For UI Scenario 3 only: a storage state created by `npm run auth:save`.

## 5. Facts, Assumptions, Questions, Recommendations

### 5.1 Facts (verified)
- F1: `GET /user` without credentials returns **401** `"Requires authentication"`. With an invalid token it returns **401** `"Bad credentials"`. *(verified by automated test)*
- F2: Unknown repositories and owners return **404** `{ message: "Not Found", documentation_url, status: "404" }`. *(verified)*
- F3: Anonymous API traffic is limited to 60 requests/hour per IP. `GET /rate_limit` does not count towards it. *(GitHub docs + verified)*
- F4: The current github.com repository header has no `itemprop="name"` element. The repository name is exposed as `data-testid="repo-name-link"`, and the owner appears in a `Breadcrumbs` navigation. *(verified with live DOM probe, Dec 2026)*
- F5: The Actions tab page title does not include the repository name ("All workflows · GitHub"). *(verified)*
- F6: GitHub Actions secret names may not start with `GITHUB_`. *(GitHub docs)*

### 5.2 Assumptions
- A1: `GITHUB_USER_ID` in the brief means the **login (username)**, not the numeric id. The numeric id is validated from `GET /user` instead.
- A2: Repositories created with `auto_init: true` get `main` as their default branch (the account default). If the account default differs, `testdata/repositoryData.json` must be updated.
- A3: `octocat/Hello-World`, `octocat` and `microsoft/playwright` are stable public fixtures. Their names, owners and default branches change very rarely.
- A4: The dedicated Capstone repository is public, so it can be validated in the UI without a browser session.
- A5: The participant is allowed to create and delete repositories under their own account.

### 5.3 Questions (raised; resolved by the assumptions above unless answered)
- Q1: Is the "dedicated Capstone repository" the repository that holds this framework, or a separate fixture repository? *(A4: either works; the default is this repository)*
- Q2: Must authenticated UI tests run in CI? *(Assumed no: a session cookie in CI secrets is a higher risk than the value it adds. See Risk R5.)*
- Q3: What does "repository count is valid" mean? *(Interpreted as: ≥ 1, no duplicates across pages, and ≤ `public_repos + owned_private_repos`.)*
- Q4: Should the cleanup also sweep repositories that a crashed earlier run left behind? *(No. The brief says "delete only resources created by the current test". Leftovers are listed read-only by `npm run cleanup:list`.)*

### 5.4 Recommendations
- R-1: Use a fine-grained token limited to the participant's own account.
- R-2: Keep tracing off wherever the token is used, because traces record request headers.
- R-3: Gate repository creation and deletion behind `ENABLE_REPO_MUTATION_TESTS`, and never run it for pull requests.
- R-4: Prefer user-facing locators, and fall back to `data-testid` where GitHub exposes no accessible name.

## 6. Dependencies

| Dependency | Impact if unavailable |
|---|---|
| github.com / api.github.com availability | All tests fail. Check githubstatus.com. |
| GitHub UI markup | UI locators may break. They are centralised in the page objects. |
| Personal access token and its permissions | Authenticated API and integrated tests are skipped (local) or fail (CI strict mode). |
| GitHub rate limits and anonymous throttling | Intermittent 403/429 responses or slow pages. Mitigated by retries, modest worker count and authenticated API calls. |
| Corporate TLS inspection (local networks) | Node API calls fail with `unable to get local issuer certificate`. Fix: `NODE_OPTIONS=--use-system-ca` (see README). |

## 7. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Token leaked through code, logs, traces, reports or AI prompts | Medium | High | `.env` git-ignored; `Logger` redaction; traces off for token projects; token never pasted in AI chat |
| R2 | A test deletes a real repository | Low | Critical | `safeDeleteRepository`: only names registered by this test + naming-pattern check + never the dedicated repository + live owner check. Raw delete is `private`. |
| R3 | Orphan test repositories after a crash | Medium | Low | Unique names, safety-net fixture cleanup, `npm run cleanup:list` |
| R4 | GitHub UI changes break locators | High | Medium | POM, locators in one place, live DOM verification |
| R5 | Session cookies (storage state) exposed | Low | High | File git-ignored; not used in CI; traces off in that spec |
| R6 | Rate limiting or throttling makes tests flaky | Medium | Medium | CI retries = 1, 2 workers, authenticated API calls where possible |
| R7 | Public fixture data changes (e.g. description) | Low | Low | Expected values in JSON. The API-vs-UI comparison reads live values instead of hard-coding them. |
| R8 | AI-generated code contains outdated locators or invented API behaviour | High | Medium | Generate → Review → Validate → Use. Every locator and assertion was executed against live GitHub. |

## 8. Testable Acceptance Criteria

| ID | Acceptance criterion |
|---|---|
| AC-UI-1 | Searching `microsoft/playwright` from the home page lists a result named exactly `microsoft/playwright`. Opening it shows name `playwright`, owner `microsoft`, URL `https://github.com/microsoft/playwright`, visibility `Public`, Code/Issues/Pull requests/Actions tabs, a file listing with `README.md` and a rendered README. |
| AC-UI-2 | `https://github.com/octocat` shows username `octocat`, full name `The Octocat`, Followers and Following links, a Repositories count > 0, and `Hello-World` in the Repositories tab. |
| AC-UI-3 | With a valid storage state, the dashboard shows the user menu and no "Sign in" link, and the dedicated repository opens with matching name and owner. |
| AC-UI-4 | The dedicated repository shows the configured name, owner, visibility, description, default branch, README and expected files. |
| AC-UI-5 | A search with no matches shows "Your search did not match any repositories" and "0 results", and no unrelated result. An invalid repository URL returns HTTP 404 with title "Page not found" and no repository header. |
| AC-API-1 | `GET /user` → 200, JSON, login = configured user, positive integer id, required fields present. |
| AC-API-2 | `GET /repos/{owner}/{repo}` → 200 with matching name, owner, full_name, visibility, default branch and html_url. |
| AC-API-3 | `GET /user/repos` → 200 array, contains the dedicated repository, valid count, required fields, all owned by the user. |
| AC-API-4 | `POST /user/repos` → 201 with the requested name, owner, visibility, URL, default branch `main` and description. The repository is readable afterwards and deleted by cleanup (later GET → 404). |
| AC-API-5 | Unknown repository or owner, or an invalid name → 404 with standard error structure. No or invalid credentials → 401. An invalid create → 422, and no repository is created. |
| AC-INT-1 | For a repository created through the API, the UI shows the same name, owner, visibility, description and default branch. After API deletion the UI returns 404. |

## 9. Authentication Requirements

| Consumer | Mechanism |
|---|---|
| API tests | `Authorization: Bearer <token>` from `GITHUB_TOKEN` (local `.env`) or the `CAPSTONE_GH_TOKEN` secret (CI). It is applied once on the `APIRequestContext`. |
| Token permissions (least privilege) | Fine-grained token for the participant's account: **Administration: Read and write** (create/delete repositories) and **Metadata: Read** (automatic). Classic alternative: `public_repo` + `delete_repo`. |
| Authenticated UI | Playwright storage state from a manual login (`npm run auth:save`). Credentials are never typed by automation. |
| Public UI / API | Anonymous. These tests run with no configuration at all. |

## 10. Test Data Requirements

- **Static, non-secret data** lives in `testdata/*.json`: public repository, owner and user names, search keywords, negative inputs, expected values, and the deliberately fake token.
- **Dynamic data:** repository names are generated as `aiqe-capstone-<UTC timestamp>-<6 hex>` by `DataUtil`.
- **Secrets** live only in `.env` or CI secrets, never in JSON.

## 11. Cleanup Requirements

- Delete only repositories created by the current test, after checking the name pattern, that it is not the dedicated repository, and that the live owner matches.
- Cleanup never throws, so the original test failure stays visible. The result is always logged.
- A fixture-level safety net deletes anything the test registered but did not delete (for example, after an assertion failure).
- Manual fallback: `npm run cleanup:list` lists leftovers read-only, and a human deletes them.

## 12. Automation Opportunities

**UI:** repository search, repository details, profile, tabs, branch selector, file listing, README, empty state / 404, authenticated dashboard.
**API:** user, repository details, list with pagination, create, delete, contents, rate limit, negative and authentication checks, data-driven error cases.
**UI + API integration:** create → UI validate → delete → UI 404; API-vs-UI comparison of read-only repository details.
