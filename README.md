# Scholē

Scholē is an open-source, self-hosted personal workspace for intellectual formation. It is intended to support study, reading, reflection, knowledge retention, and cultural studies over time.

## Principles

- Respect privacy and personal ownership of study records.
- Favor thoughtful, sustainable learning over feature volume.
- Keep the project simple, maintainable, and open.

## Development status

Sprint 0 provides a minimal Next.js application foundation and a Scholē landing page. Business functionality is not implemented.

## Product governance

The [Product Constitution](docs/product/constitution.md) establishes Scholē's mission, principles, and product governance.
The [Product Boundaries](docs/product/boundaries.md) define the approved product scope and its limits, subordinate to the constitution.

## Engineering documentation

- [Agent Harness](docs/engineering/harness.md): agent governance, execution, tooling, and verification principles.
- [Engineering Workflows](docs/engineering/workflows.md): task, implementation, review, recovery, and reporting workflows.

## License

Scholē is licensed under the GNU Affero General Public License v3.0. See [LICENSE](LICENSE).

## Technical foundation

Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 5.9.3
(strict mode), Tailwind CSS 4.3.5, and shadcn/ui 4.24.1.
ESLint, Prettier, Vitest, React Testing Library, and Playwright provide verification.
The lockfile records exact installed versions.

## Local development

Install Node.js **26.15.1 LTS** and pnpm **12.30.1** using your preferred version
manager. The runtime pins are in `.node-version` and `.nvmrc`; the package manager
pin is in `package.json`. Older Corepack installations may not support pnpm 12's
native executable; install the pinned pnpm release using its official installer
if necessary. No environment variables or services are required.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. For production locally, run `pnpm build`, then `pnpm start`.
The page uses system fonts and does not fetch fonts from external services.

## Verification and testing

```sh
pnpm check
pnpm exec playwright install chromium
pnpm test:e2e
pnpm audit
```

`pnpm check` runs formatting, lint, type checking, unit/component tests, and a
production build in order, stopping at the first failure. E2E tests start a fresh
production server on port 3100, so run `pnpm build` or `pnpm check` first.
On Linux, browser system dependencies can be installed with
`pnpm exec playwright install --with-deps chromium`.

Individual commands: `pnpm format` (writes formatting), `pnpm format:check`,
`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm test:watch`.
The component test checks the accessible application heading. The Chromium E2E
test checks root-route HTTP success, document title, and visible identity.
Tests require no credentials or personal data.

See the [technical decision](docs/architecture/decisions/0001-technical-foundation.md)
and [guardrails](docs/engineering/guardrails.md). After CI has run, a maintainer
should require its **Verify** status check for `main`. Remote protection settings
are not configured by this sprint.
