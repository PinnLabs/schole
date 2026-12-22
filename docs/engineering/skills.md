# Engineering skills

## Installed

### verification-before-completion

- Purpose: Require fresh execution evidence before claiming completion or successful verification.
- Activation: Before completion claims, commits, pull requests, or task handoff.
- Upstream: https://github.com/obra/superpowers
- Source path: `skills/verification-before-completion/SKILL.md`
- Pinned commit: `522986dabe61efd8bee711a6ffe30df679cf6195`
- License: MIT; upstream notice retained in the local `LICENSE` file.
- Required resources: `SKILL.md` only. No scripts or executable dependencies.
- Local modifications: None.
- Update: Review the new upstream commit, full skill contents, references, license, and security implications; then replace the local files and update this pin.

## Deferred candidates

- `obra/superpowers` TDD, debugging, planning, and review skills: deferred pending full review of their cross references, bundled resources, and workflow compatibility. Some upstream workflows require commits or agent delegation and need careful reconciliation with local approval rules.
- `vercel-labs/agent-skills` React and Next.js skills: deferred until a technology stack is approved; license and complete resources also require review.
- `openai/skills` and `anthropics/skills`: no skill imported during this pass; candidate relevance, full resources, and redistribution terms require individual review.
- `supabase/agent-skills` and `skills.sh`: no skill imported during this pass; database and registry candidates require source, license, and security review.

## Agent compatibility

The repository exposes skills at `.agents/skills/` and routes agents here through `AGENTS.md`. Automatic discovery by this session's agent tooling has not been verified. Agents should follow the explicit route above where automatic discovery is unavailable.
