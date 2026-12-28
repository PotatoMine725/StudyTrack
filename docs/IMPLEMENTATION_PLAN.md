# Implementation plan — v0.2

## Delivery strategy
Estimate ~5–6 focused working days, single developer, not a guarantee; actual deadline unknown. Phase 0 may take extra time depending on owner feedback. Do not parallelize conflicting schema/contract work. Deploy one application; keep change sets small. P0 before P2. Each phase is separately authorized and reviewable; open PR only when requested, never auto-merge.

| Phase | Est. | Dependencies | Deliverable | Gate |
|---|---:|---|---|---|
| 0 — Review | 0.5 day | Starter docs | design review and decision ledger | Approved under D-06–D-09 |
| 1 — Foundation | 0.5 day | 0 | scaffold, UI shell, Supabase client config, test scripts, README | lint/typecheck/test/build green |
| 2 — Persistence/auth | 1 day | 1 | tracked migration, local Supabase, demo auth, session/profile, fixtures | AC-01–03, AC-12–14; `npm run test:integration` and `npm run test:e2e` |
| 3 — Academic CRUD | 1 day | 2 | semesters, courses, assignments | AC-04–06, AC-11, AC-15 |
| 4 — Calendar/dashboard | 1 day | 3 | schedule CRUD, week view, deterministic calculations | AC-07–10, AC-16 |
| 5 — Polish | 0.5 day | 4 | mobile, errors, UX, dashboard timing | AC-17/19; AC-18 N/A under D-08 |
| 6 — Release | 1 day | 2–5 | full tests, authorized deploy, smoke/demo | AC-20–23, owner sign-off |
Total approximate 5.5 days. No fake estimates for actual waiting/hosting.

## Phase 0: Design review (only initial authorized task)
- Trace FR/NFR → AC → phase.
- Review schema including composite FKs, nullable note link, deletes, profile creation and active semester atomicity; verify RLS and privilege model.
- Check exact timezone boundary cases, dashboard scope and consistency with SSR.
- Check auth delivery and current supported free-tier provider conditions; identify scope/cost constraints, contest eligibility questions.
- Propose project tree, dependency/version strategy, test tooling and concrete manual setup requirements. No source/migrations/scaffolding.
- Submit decision ledger/questions, recommended fixes with severity and acceptance consequences. Stop for owner approval.

## Phase 1: Project foundation
- Initialize Next App Router with TypeScript, Tailwind, shadcn; pin package manager, Node, dependencies.
- Set up feature layout and accessible shell, minimal routes/placeholder only within approved phase.
- Add .gitignore, .env.example (no real keys), Supabase SSR client config, agreed test tooling.
- Add reproducible scripts: lint, typecheck, test, build; integration/e2e scripts after setup. Configure CI if approved and free eligible; no dependence on paid runner.
- Document install/start/test; verify a clean build without credentials. Verify Docker server availability before the Phase 2 local Supabase run.

## Phase 2: Database and auth
- Write ordered SQL migrations with constraints, index, grants/RLS and optional atomic activation RPC. Generate types. Document local Supabase setup; do not provision hosted project until authorized.
- Implement demo-only auth session, route protection, and profile bootstrap under D-06. Verify two pre-created users can sign in and that public signup and anonymous sign-in are disabled.
- Establish synthetic two-user fixtures and direct Data API tests. Test DB constraints against authenticated JWT contexts, including malicious references.
- Stop if local runtime cannot run DB integration. Do not claim RLS tested from SQL inspection alone. Arrange owner-approved isolated test project if local Docker unavailable.

## Phase 3: Core academic features
- Semester CRUD and active switch; course CRUD (parent prerequisite) then assignment CRUD.
- Validate inputs and scoped reads/mutations; filters/sort, status transitions, delete confirmation and dependency errors.
- Test flows with owner-scoped fixtures; verify persistence/reload and other-account exclusion. Use existing phase 2 fixtures.
- Omit the Notes schema and feature under D-08.

## Phase 4: Calendar and dashboard
- Add schedules CRUD and recurrence for selected week/semester.
- Verify AC-07 with the risk calculation tests in this phase.
- Implement pure risk/time/progress/workload rules test-first using fixed clock.
- Connect dashboard derived counts/lists and weekly calendar; invalidate data after mutations. Test exact boundaries and timezone independence.
- No recommendation engine, notification scheduling, or external calendar integration.

## Phase 5: Polish and conditional scope
- Empty/error/loading, mobile navigation, table/list reflow, keyboard/focus, label contrast.
- Record Notes and password recovery as deferred under D-08. Any further scope cut requires owner approval and must preserve all mandatory gates.
- Validate representative synthetic demo data.

## Phase 6: Release
- Re-run all gates from clean checkout/lockfile/migrations. Capture results and evidence.
- Owner approves actual target, migrations, provider resources and deploy. Follow ARCHITECTURE release checklist incl. Auth redirects/SMTP status, production HTTPS smoke, two-account isolation, free-tier health.
- README: actual setup/deploy commands, demo access instructions without credentials, production URL, known limitations, support/recovery path.
- Release report: scope status + evidence per AC, commit/migration version, URL, manual tests, deviations, blocker/rollback notes.

## Deadline contingency
If time < plan: preserve login, tenant isolation, semester/course/assignment, deadline/progress dashboard and basic weekly view. First propose dropping P2 notes/recovery and decorative landing polish; use simple accessible list/calendar and counts/bar with no extra chart dependency. No deletion of security tests, or moving DB/auth into localStorage as fake backend. Document missing requirements and get owner decision. If hosting paused/blocked, report actual status and use local/synthetic recording as backup, not deployed-success claim.

## PR/report template
- Phase/FR/AC coverage:
- Changes/commit(s):
- Tests (command, environment, pass/fail/skip, evidence):
- Security and dependency review:
- Deviations/assumptions/open decisions:
- Manual checks and limitations:
- Next phase and owner approval required:
