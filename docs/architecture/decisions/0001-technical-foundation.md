# 0001 — Technical foundation

Status: Accepted by the maintainer for Sprint 0.

## Context

Scholē needs a reproducible application foundation while preserving its existing
constitution, boundaries, and engineering harness. No business behavior is approved
for this sprint.

## Decisions and rationale

Use Node.js 26.15.1 LTS and pnpm 12.30.1, pinned in repository configuration.
Use Next.js 16.5.3 with App Router, `src/`, React 19.3.1, strict TypeScript,
`@/*` imports, and the default Turbopack bundler. The official create-next-app CLI
was run in a temporary directory and application files selectively integrated.
Tailwind CSS uses its supported Turbopack loader. shadcn/ui was initialized with
its default neutral base-nova style, CSS tokens, utility, and generated button.
Automatic Next.js agent-file generation and upgrade prompts are disabled to preserve
repository-owned instructions. The landing page is a server component with system fonts and no external requests.

Use ESLint's supported Next.js presets, Prettier, Vitest with React Testing Library
and jsdom, and Playwright with Chromium. ESLint 9.39.5 is retained for compatibility
with the framework's plugin peer requirements; it is deprecated upstream and should
be revisited when the framework supports ESLint 10 throughout its dependency tree.
No coverage threshold is imposed. GitHub Actions runs the same local checks and E2E.

## Alternatives considered

Scaffolding directly into the repository risks collisions with governance files;
temporary scaffolding preserves them. Other frameworks and package managers were
not selected because the maintainer approved Next.js and pnpm. Webpack was not
selected because the approved default bundler is sufficient. Remote fonts add a
build-time network requirement with no value to the minimal foundation.

## Consequences

The project gains repeatable installation, static checks, component testing, and
production-server browser verification. Framework and tool versions need deliberate
maintenance. pnpm 12 requires a compatible launcher; the existing machine's older
Corepack launcher could not run it, so verification used temporary local binaries.
No global machine configuration was changed. Unit tests do not establish browser
behavior; the separate E2E command covers the current root route in Chromium only.

## Deferred technologies

Databases (including PostgreSQL and Drizzle), authentication (including Better Auth),
Zod, TipTap, FSRS, Redis, workers, Docker, deployment infrastructure, and AI
integrations are not adopted. Their use requires later approved requirements.
