# Codex bootstrap prompt — Phase 0 (design review only)

Copy from below into a new Codex task after extracting this kit into a new repository.

---

You are the software engineering agent for StudyTrack, a small independent web-based academic productivity manager for university students. It inherits academic domain knowledge from SmartStudyPlanner, not its desktop code, ML engine, offline architecture or sync.

The owner needs a practical competition MVP with minimal implementation risk and a zero-cost deployment target.

## Task: design review only

1. Read AGENTS.md, README.md and every document under docs/. Treat LOCKED decisions as requirements, PROPOSED content as review baseline, and OPEN items as requiring owner approval. Do not assume a proposal has already been approved.
2. Identify inconsistencies, omissions, implementation traps, unnecessary abstractions and security issues. Trace functional and nonfunctional requirements to acceptance criteria and phase gates.
3. Critically review:
   - exact proposed PostgreSQL schema, composite FKs, optional note reference, deletion restrictions, indexes, profile initialization, active semester transaction/concurrency;
   - RLS policy coverage and grants for every entity and operation, authenticated versus anonymous, malicious parent/owner IDs, no service-role key in app;
   - Next.js App Router/Supabase SSR session verification, per-user queries, mutation validation/cache isolation, redirect and email delivery limitations;
   - fixed academic timezone, calendar recurrence, nullable deadline, risk boundary conditions, workload/progress fixture arithmetic;
   - practical free-tier hosting eligibility/quotas, project pausing, signup/recovery options and backup demo strategy; verify current official documentation if available, report unverified items;
   - achievable phase breakdown, test tooling, security integration tests with actual normal-role identities and two-user isolation, realistic minimum scope.
4. Propose a simple implementation project tree and compatible stable dependency/version strategy. Recommend the minimal scope and any changes with explicit tradeoffs; do not expand MVP.
5. Produce a structured review in the response:
   - Executive summary and readiness verdict (ready / ready with decisions / blocked).
   - Findings table: ID, severity, file/section, impact, proposed correction and affected FR/AC IDs.
   - Proposed architecture/schema corrections, if any.
   - Requirement coverage gaps and refined phase gate/test strategy.
   - Decision ledger: approved constraints vs proposals vs owner questions, including O-01…O-05; prioritize blocking ones.
   - Explicit dependencies on owner account/configuration and current verification status.
   - Recommended next prompt after approval.
6. Stop and wait for explicit owner authorization. Do not implement application code, scaffold, install packages, create migrations, edit documents, provision services, touch other repos, commit/push/open PRs or deploy during this review. Do not spawn additional agents unless the owner requests them.

## Fixed stack / exclusions
Next.js App Router, TypeScript, React, Tailwind CSS, shadcn/ui, Supabase PostgreSQL/Auth/JS, Vercel free tier. No Prisma, separate backend, paid service, AI/ML, adaptive planning, offline sync, external integrations or e-portfolio generator. Any optional dependency or scope change must be approved.

If documents conflict, state the issue, suggest a specific resolution and stop affected work — do not silently rewrite a contract. Do not claim commands/tests ran unless they actually ran. The initial review is a design task, not an implementation or deployment task.

---
