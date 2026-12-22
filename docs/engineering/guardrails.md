# Engineering guardrails

## Declarative controls

The [constitution](../product/constitution.md), [boundaries](../product/boundaries.md),
[harness](harness.md), [workflows](workflows.md), and root AGENTS.md define scope,
authority, privacy, approval, and completion requirements. They remain authoritative;
this document describes enforcement rather than duplicating their policies.

## Implemented executable controls

| Control                          | Enforcement                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| Runtime and package manager pins | `.node-version`, `.nvmrc`, package.json engines and packageManager                               |
| Repeatable dependencies          | pnpm lockfile and CI frozen installation                                                         |
| Formatting and LF                | EditorConfig, Git attributes, Prettier and format:check                                          |
| Framework lint rules             | ESLint Next.js core-web-vitals and TypeScript presets                                            |
| Type safety                      | strict TypeScript; typecheck generates route types then runs tsc                                 |
| Component behavior               | Vitest, Testing Library, jsdom                                                                   |
| Browser behavior                 | Playwright against a fresh production server; Chromium                                           |
| Build validity                   | next build with default Turbopack                                                                |
| Environment and data exclusion   | Existing .gitignore excludes env, secrets, databases and personal data directories               |
| CI permissions                   | contents: read, no persisted checkout credentials, no deployment secrets, no pull_request_target |
| Action integrity                 | Full upstream-verified commit SHAs                                                               |
| Dependency advisories            | pnpm audit locally and in CI                                                                     |

## Required checks

Run `pnpm install --frozen-lockfile`, then `pnpm check` (formatting, linting,
type checking, tests, production build, in that order). Install Chromium with
`pnpm exec playwright install chromium` and run `pnpm test:e2e`. Run `pnpm audit`.
All commands propagate failures. `pnpm test:watch` supports local iteration.
CI installs Chromium with its Linux dependencies and runs these checks for pull
requests and pushes to main. Required status check: **Verify** (workflow **CI**).
Enabling branch protection is a separate maintainer action after the first CI run.

Inspect `git diff --check`, the full diff and untracked files, and candidate files
for secrets or personal data before review. An ignored file is not protection
against forced staging, and ignore rules do not remove already tracked files.

## Limitations and deferred controls

Governance and scope rules are enforced by review, not an automated architecture
policy engine. Secret inspection is manual; automated secret scanning is deferred.
Dependency audits detect known advisories only. No coverage threshold, cross-browser
matrix, accessibility audit, dependency update bot, deployment protection, or production
security certification is implemented. The initial tests cover only the landing page.
CI is configured locally; remote execution and branch protection remain unverified
until a maintainer publishes the changes and configures protection.
Vendored skills, generated Next.js type declarations, and dependency lockfiles are
excluded from formatting; installed skills are preserved verbatim.
