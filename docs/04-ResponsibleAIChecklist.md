# Responsible AI Checklist (Part 16)

Tick each item **yourself** before submission. Items marked ⚠️ can only be confirmed by the participant.

| # | Check | Status | Evidence |
|---|---|---|---|
| 1 | No token was shared with AI | ⚠️ confirm | The token was never part of any prompt. `.env` must never be opened in an AI chat. |
| 2 | No token was committed | ⚠️ confirm with `git log -p \| grep -iE "ghp_\|github_pat_"` (expect no output) | `.env`, `.auth/`, reports and test results are in [.gitignore](../.gitignore) |
| 3 | AI-generated code was reviewed | ☐ | [AI Usage Log](03-AIUsageLog.md) rows 3–14 |
| 4 | AI-generated assertions were validated | ☐ | All public tests executed against live GitHub (22 passed). Token tests: run them yourself. |
| 5 | AI did not invent unsupported requirements | ☐ | Requirement Review §5. Invented scope (GraphQL, visual testing) was removed. |
| 6 | Assumptions were documented | ☐ | Requirement Review §5.2 (A1–A5) |
| 7 | Suggested permissions were minimised | ☐ | Fine-grained token (Administration RW + Metadata R, own account only); workflow `permissions: contents: read` |
| 8 | Sensitive data was removed from logs and reports | ☐ | `Logger.redact()`, masked config summary, traces off where the token is used, job summary contains titles and outcomes only |
| 9 | Destructive actions were controlled | ☐ | `safeDeleteRepository` guards, `ENABLE_REPO_MUTATION_TESTS`, no mutation on pull requests, no prefix sweeper |
| 10 | Final responsibility remained with the participant | ☐ | Participant reviews, runs and explains the code in the viva |
| 11 | Generate → Review → Validate → Use was followed | ☐ | Usage log: rejected and changed suggestions with reasons |

## Before sharing any artifact
- [ ] Open `playwright-report/` and check that no screenshot shows a signed-in page you don't want shared.
- [ ] Delete `.auth/github-storage-state.json` after the demo, or sign out of that session at github.com → Settings → Sessions.
- [ ] Run `npm run cleanup:list` and delete any leftover `aiqe-capstone-*` repositories.
- [ ] Rotate or delete the token after the capstone is graded.
