# Test Scenarios and Traceability

Legend: **Type** P = Positive, N = Negative, B = Boundary. **Status:** ✅ automated · 📝 designed (manual / future).
Every automated scenario links to its spec file. The tags make it possible to run subsets (`--grep @negative`).

## 1. UI Scenarios

| ID | Scenario | Type | Spec | Status |
|---|---|---|---|---|
| UI-01 | Search a known public repository from the home page, open it, validate name, owner, URL, visibility, tabs, files and README | P | [repositorySearch.spec.ts](../tests/ui/repositorySearch.spec.ts) | ✅ |
| UI-02 | Public profile: username, full name, profile URL, followers and following | P | [profileValidation.spec.ts](../tests/ui/profileValidation.spec.ts) | ✅ |
| UI-03 | Profile Repositories tab: count > 0 and a known repository is listed | P | [profileValidation.spec.ts](../tests/ui/profileValidation.spec.ts) | ✅ |
| UI-04 | Authenticated dashboard (storage state), then open the dedicated repository | P / Auth | [authenticatedNavigation.spec.ts](../tests/ui/authenticatedNavigation.spec.ts) | ✅ (runs when storage state exists) |
| UI-05 | Dedicated repository: name, owner, visibility, description, default branch, README, files | P | [repositoryValidation.spec.ts](../tests/ui/repositoryValidation.spec.ts) | ✅ |
| UI-06 | Search for a non-existing repository shows the empty state and no unrelated results | N | [negativeSearch.spec.ts](../tests/ui/negativeSearch.spec.ts) | ✅ (DDT) |
| UI-07 | Search with random symbol input shows the empty state | N / B | [negativeSearch.spec.ts](../tests/ui/negativeSearch.spec.ts) | ✅ (DDT) |
| UI-08 | Invalid repository URL returns 404, "Page not found", no repository header | N | [negativeSearch.spec.ts](../tests/ui/negativeSearch.spec.ts) | ✅ |
| UI-09 | Issues, Pull requests and Actions tabs navigate to the correct page | P | [repositoryNavigation.spec.ts](../tests/ui/repositoryNavigation.spec.ts) | ✅ (DDT) |
| UI-10 | Branch selector shows the default branch | P | [repositoryNavigation.spec.ts](../tests/ui/repositoryNavigation.spec.ts) | ✅ |
| UI-11 | Empty search query (boundary: 0 characters) keeps the user on the search page without results | B | — | 📝 |
| UI-12 | Very long search query (boundary: 256+ characters) is handled without error | B | — | 📝 |
| UI-13 | Private repository URL opened anonymously shows 404 (does not reveal that it exists) | N / Security | — | 📝 |
| UI-14 | Logout from an authenticated session | P | — | 📝 *(not automated: logging out invalidates the saved session server-side)* |

## 2. API Scenarios

| ID | Scenario | Type | Spec | Status |
|---|---|---|---|---|
| API-01 | `GET /user`: status, success, login, id, required fields, content type | P | [userApi.spec.ts](../tests/api/userApi.spec.ts) | ✅ |
| API-02 | **Correlation:** login from `GET /user` drives `GET /users/{login}`, ids must match | P | [userApi.spec.ts](../tests/api/userApi.spec.ts) | ✅ |
| API-03 | `GET /users/octocat` anonymous: id, type, required fields | P | [userApi.spec.ts](../tests/api/userApi.spec.ts) | ✅ |
| API-04 | `GET /repos/{owner}/{repo}` for the dedicated repository: name, owner, full_name, visibility, default branch, URL | P | [repositoryApi.spec.ts](../tests/api/repositoryApi.spec.ts) | ✅ |
| API-05 | `GET /repos/octocat/Hello-World` anonymous | P | [repositoryApi.spec.ts](../tests/api/repositoryApi.spec.ts) | ✅ |
| API-06 | Contents API: README is base64 and decodes to the expected text | P | [repositoryApi.spec.ts](../tests/api/repositoryApi.spec.ts) | ✅ |
| API-07 | `GET /user/repos`: array, dedicated repository present, count valid, no duplicates, required fields, ownership | P / B | [repositoryApi.spec.ts](../tests/api/repositoryApi.spec.ts) | ✅ |
| API-08 | `POST /user/repos` creates `aiqe-capstone-<ts>-<id>`, validates the response, GET correlation, cleanup → 404 | P / Cleanup | [createRepository.spec.ts](../tests/api/createRepository.spec.ts) | ✅ |
| API-09 | Non-existing repository, invalid owner, invalid name → 404 + error structure | N | [negativeApi.spec.ts](../tests/api/negativeApi.spec.ts) | ✅ (DDT) |
| API-10 | `GET /user` without credentials → 401 `Requires authentication` | N / Security | [negativeApi.spec.ts](../tests/api/negativeApi.spec.ts) | ✅ |
| API-11 | `GET /user` with an invalid token → 401 `Bad credentials` | N / Security | [negativeApi.spec.ts](../tests/api/negativeApi.spec.ts) | ✅ |
| API-12 | Error response does not echo the supplied credential | Security | [negativeApi.spec.ts](../tests/api/negativeApi.spec.ts) | ✅ |
| API-13 | Create with an empty name → 422, nothing created | N / B | [createRepository.spec.ts](../tests/api/createRepository.spec.ts) | ✅ |
| API-14 | Create with a name that already exists → 422 `name already exists` | N | [createRepository.spec.ts](../tests/api/createRepository.spec.ts) | ✅ |
| API-15 | `GET /rate_limit`: limit/remaining/used are consistent, reset is in the future | P | [negativeApi.spec.ts](../tests/api/negativeApi.spec.ts) | ✅ |
| API-16 | Create with a 101-character name (boundary: max 100) → 422 | B | — | 📝 |
| API-17 | `GET /user/repos?per_page=1` pagination `Link` header | B | — | 📝 |

## 3. Integrated UI + API Scenarios

| ID | Scenario | Spec | Status |
|---|---|---|---|
| INT-01 | API create → capture name/URL → UI validate name, owner, visibility, description, branch, README → API delete → UI 404 | [createAndValidateRepository.spec.ts](../tests/integrated/createAndValidateRepository.spec.ts) | ✅ |
| INT-02 | API `GET /repos` → open `html_url` in the UI → compare name, owner, URL, visibility, description, default branch (two repositories) | [apiUiComparison.spec.ts](../tests/integrated/apiUiComparison.spec.ts) | ✅ |

## 4. Authentication Scenarios
API-01, API-02, API-10, API-11, API-12, UI-04 (above).

## 5. Configuration Scenarios

| ID | Scenario | How it is verified | Status |
|---|---|---|---|
| CFG-01 | Missing `GITHUB_TOKEN` locally → token-based tests are **skipped** with a message naming the variable | Run without `.env`: 11 skipped, 22 passed | ✅ verified |
| CFG-02 | Missing secret in CI (`STRICT_CONFIG=true`) → test **fails** with `ConfigError` instead of passing silently | `requireConfig()` in [fixtures.ts](../src/fixtures/fixtures.ts) | ✅ |
| CFG-03 | Placeholder values from `.env.example` (`your_token`) count as "not configured" | [env.ts](../config/env.ts) | ✅ |
| CFG-04 | Non-https or malformed base URL → `ConfigError` at start-up | [env.ts](../config/env.ts) | ✅ |
| CFG-05 | Global setup prints a masked configuration summary (token shown as `<set, N chars>`) | [globalSetup.ts](../src/setup/globalSetup.ts) | ✅ |
| CFG-06 | `ENABLE_REPO_MUTATION_TESTS=false` skips all create/delete tests | `test.skip` in the mutation specs | ✅ |

## 6. Cleanup Scenarios

| ID | Scenario | Status |
|---|---|---|
| CLN-01 | A repository created by the test is deleted at the end of the test and GET returns 404 | ✅ API-08, INT-01 |
| CLN-02 | Cleanup **refuses** to delete a repository it did not create (the dedicated repository); no DELETE is sent | ✅ [createRepository.spec.ts](../tests/api/createRepository.spec.ts) |
| CLN-03 | Safety-net fixture deletes registered repositories when the test fails before its cleanup step | ✅ [fixtures.ts](../src/fixtures/fixtures.ts) |
| CLN-04 | Manual, read-only listing of leftovers: `npm run cleanup:list` | ✅ |

## 7. CI Execution Scenarios

| ID | Scenario | Status |
|---|---|---|
| CI-01 | Push to `main` runs api, ui and integrated jobs in parallel (matrix) | ✅ [playwright.yml](../.github/workflows/playwright.yml) |
| CI-02 | Pull request runs everything **except** repository create/delete | ✅ |
| CI-03 | Manual trigger with inputs (`suite`, `run_mutation_tests`) | ✅ |
| CI-04 | Weekly scheduled run | ✅ |
| CI-05 | HTML report and JSON/JUnit uploaded on every run; failure diagnostics on failure; job summary table | ✅ |
| CI-06 | Fork PR without secrets: public tests run, token tests are skipped | ✅ |

## 8. Minimum-requirement check (brief, Part 2)

| Requirement | Met by |
|---|---|
| ≥ 5 UI scenarios identified | 14 (UI-01 … UI-14) |
| ≥ 5 API scenarios identified | 17 (API-01 … API-17) |
| ≥ 2 negative scenarios | UI-06/07/08, API-09 … API-14 |
| ≥ 1 correlation example | API-02, API-08, INT-01 |
| ≥ 1 integrated scenario | INT-01, INT-02 |
| ≥ 1 configuration / security scenario | CFG-01 … CFG-06, API-10 … API-12 |
| ≥ 1 cleanup scenario | CLN-01 … CLN-04 |
| ≥ 3 automated UI / ≥ 3 automated API | 10 UI scenarios / 15 API scenarios automated |
