# AGENTS.md — StudyTrack

## Mission and authority
Deliver a small, secure, deployable academic planner for a short university competition. Read README.md and all docs before changes. The owner approves design decisions, scope changes, PR merges and live deployment. This file is the repository agent contract. Follow higher-level environment instructions as applicable.

**Initial state: design review only.** Do not scaffold, install dependencies, implement application code, write migrations, provision Supabase/Vercel or push changes until the owner explicitly authorizes the relevant phase. Design-review suggestions are not approvals.

## Non-negotiable constraints
- Next.js App Router, TypeScript, React, Tailwind, shadcn/ui, Supabase PostgreSQL/Auth/JS; Vercel free-tier target.
- Single deployable web app; no separate API server, Prisma, microservices, AI/ML, planning engine, offline sync, LMS integrations, external calendar sync or reuse of SmartStudyPlanner desktop code.
- Single student role, private data, no admin dashboard. No paid service, billing upgrade, or unnecessary infrastructure.
- Apply KISS/YAGNI. No new direct dependencies outside approved stack without rationale and owner approval. Pin installed versions via lockfile; choose compatible supported versions at setup, avoiding prereleases.
- Keep feature-oriented structure and pure, testable rules; avoid generic repositories, overbuilt abstractions, global state frameworks or speculative extension points.
- Explicitly record changed contracts and assumptions. Never silently alter statuses, deadlines, timezone, RLS, deletion or scope.
- Use SQL migrations tracked in Git; do not rely on undocumented dashboard-only schema changes. RLS and least-privilege grants on every exposed user-data table. Never trust IDs/roles from the browser.
- No service_role/secret key in app runtime or client bundle; no secrets, real credentials, personal records or auth tokens in logs, tests, screenshots or commits.
- Verify session server-side on protected pages and all mutations; RLS is independently required. Validate inputs (Zod + DB constraints). Avoid cache leakage between users.
- Use synthetic fixtures. Do not run destructive tests or resets on a hosted production database.

## Workflow
1. Review applicable FR/NFR, architecture, schema and AC IDs.
2. State phase, scope, contract and tests before implementation. Break work into small commits. Use test-first for deterministic business rules and security/integrity tests when feasible.
3. Only implement the approved phase; avoid unrelated refactors. If a blocking contract conflict arises, record it and ask owner; do not proceed on the conflicting work.
4. Run actual, appropriate tests, lint, typecheck and build; report exact commands and outcomes. No invented results or claim that a skipped test passed.
5. Update relevant docs and README if approved behavior or setup changed. Document exact migrations and deployment steps.
6. Prepare review-ready change summary and PR (if authorized). Do not merge, change branch protections, create external resources or deploy without user authorization. No force push. For each phase report:
   - implementation and touched paths;
   - FR/AC coverage and test results;
   - deviations/limitations, unresolved risks, manual verification;
   - next phase prerequisites and questions for owner.

## Git conventions
- Use `<type>/<branch-name>` for working branch names and commit subjects, such as `feat/semester-crud` or `fix/login-redirect`. Use `chore` for maintenance changes.
- Start working branches from `develop` and set `develop` as the base branch for pull requests.

## Quality gates
- Phase 0: approved review and decisions.
- Phase 1 defines reproducible package scripts (expected: lint, typecheck, test, build), package manager and lockfile; do not imply scripts exist before setup.
- Phase 2 must pass two-user RLS and hostile foreign-key tests on an isolated database before feature work is called complete.
- Each feature must satisfy mapped acceptance criteria; handle empty/loading/error states and accessible interactions.
- Release requires full test suite, responsive checks, deployed smoke test, no critical security defects, valid free-tier configuration and owner sign-off.
- If deadline is at risk, propose dropping P2 features only; no bypassing core security/testing gates.

## Documentation hierarchy
Owner-approved decisions supersede draft proposals. SDD defines scope and decision ledger; REQUIREMENTS defines externally visible behavior; DATABASE defines persistence contract; ARCHITECTURE defines technical boundaries; ACCEPTANCE_CRITERIA verifies them; IMPLEMENTATION_PLAN sequences delivery. If conflicting, stop affected work and propose coordinated updates rather than selecting one silently.
