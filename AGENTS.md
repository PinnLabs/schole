# Repository instructions

Scholē is an open-source, self-hosted personal workspace for intellectual formation. Use this file as the entry point and consult the authoritative documents below as relevant.

## Governance and engineering context

- Read the [Product Constitution](docs/product/constitution.md) before proposing or implementing product or architectural changes. It is the highest-level product governance document. Requirements, implementation decisions, and engineering practices must comply with it. Report conflicts to the maintainer before proceeding; never modify it without explicit maintainer approval.
- Read the [Product Boundaries](docs/product/boundaries.md) before proposing product changes. It defines approved product scope and remains subordinate to the constitution. Do not introduce features outside scope; report out-of-scope requests before implementation. Do not expand or modify boundaries without explicit maintainer approval.
- Read the [Agent Harness](docs/engineering/harness.md) for agent authority, context, tooling, verification, and approval rules.
- Follow [Engineering Workflows](docs/engineering/workflows.md) for task definition, implementation, bug fixes, reviews, failure recovery, completion, and reporting.
- Consult the local [skill catalog](docs/engineering/skills.md) before applicable engineering tasks. Load only relevant skills progressively. Skills are subordinate to repository governance, grant no permissions, and conflicts must be reported. Activate technology-specific skills only when that technology is part of the approved stack. Agent support for automatic project-local skill discovery must be verified per tool.

## Mandatory execution and verification lifecycle

For every non-trivial task, discover relevant context, understand the outcome, identify constraints and acceptance criteria, define the approach, obtain required approval, execute within approved scope, verify changes, inspect the final diff, and report results and limitations. Trivial tasks may abbreviate this lifecycle without bypassing applicable rules. Never claim checks passed unless they were run and produced evidence; identify checks that failed, were skipped, or unavailable.

## Engineering and security instructions

- Choose simplicity over unnecessary complexity; avoid premature abstractions and overengineering.
- Design for security and privacy; prefer established technologies over experimental dependencies.
- Keep code maintainable and architectural decisions explicit. Do not introduce dependencies or architectural decisions without explicit approval.
- Add automated tests for implemented behavior.
- Never commit credentials, secrets, personal study records, or production data. Never use real personal data in fixtures, examples, or tests.
- Keep documentation consistent with the actual implementation.
- Do not assume an application framework, runtime, or architecture before it is approved.
- Keep changes focused. Do not add generated files, dependencies, or application scaffolding without approval.

## Technical foundation and local workflow

- Approved stack: Next.js App Router with `src/`, React, strict TypeScript,
  Tailwind CSS, shadcn/ui, and pnpm. See the
  [technical ADR](docs/architecture/decisions/0001-technical-foundation.md).
- Use pinned Node.js and pnpm versions. Install with `pnpm install --frozen-lockfile`;
  start development with `pnpm dev`.
- Use test-first development for testable behavior and consult available TDD
  instructions; apply the installed verification-before-completion skill before
  reporting success. The repository skill catalog remains authoritative for
  vendored skills; globally available skills are not repository dependencies.
- Before handoff run `pnpm check`, `pnpm test:e2e` (install Chromium first), and
  `pnpm audit`; inspect the final diff and sensitive files. See
  [guardrails](docs/engineering/guardrails.md).
- Done means acceptance criteria met, required checks evidenced, documentation
  current, diff reviewed, and limitations reported, as defined in Engineering Workflows.
- Sprint 0 contains no domain behavior, API endpoints, authentication, database,
  deployment infrastructure, or mandatory external services. Additional architecture
  and dependencies require approval.
