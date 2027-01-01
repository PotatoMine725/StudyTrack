# Acceptance criteria & testing — v0.2

Acceptance IDs are stable. Use a deterministic test clock, local isolated DB or owner-approved isolated project. Tests below are specification, not executed results.

## Functional acceptance matrix
| AC | Maps to | Given / When / Then | Priority / Verification |
|---|---|---|---|
| AC-01 | FR-01, NFR-01 | Guest requests protected page/action → redirects or rejects. Valid sign-in survives reload. Logout clears the browser session. Expired/invalid sessions fail securely. In a production build, sign out A and sign in B in the same browser, and verify separate A/B browsers. Private responses and cookie refresh cannot be shared across users. | P0 / E2E+integration |
| AC-02 | FR-02 | First login creates own profile once; subsequent login preserves full_name; edit valid name persists, blank/too-long rejected. | P0 / integration |
| AC-03 | FR-11 | Two pre-created demo users can sign in. The provider rejects public signup and anonymous sign-in. The Vietnamese UI omits registration and recovery. Recovery verification is N/A under D-08. | P0 / E2E+manual |
| AC-04 | FR-03 | A creates first semester → active; creates another → not active; switches → exactly one active persisted; invalid dates rejected; deleting empty active → prompt for new selection; zero semesters empty state. | P0 / integration+E2E |
| AC-05 | FR-04 | Create, view, update, delete an owned empty course; list scoped to selected semester; wrong parent or invalid credits rejected. Reload preserves data. | P0 / integration+E2E |
| AC-06 | FR-05 | Create dated/undated assignments with default status/priority; edit, sort null deadlines last, filter status/course, mark complete/reopen and delete; invalid enum/title/foreign course rejected. | P0 / integration+E2E |
| AC-07 | FR-05, FR-07 | Pending assignment becomes overdue automatically from clock without DB status change; reopening re-evaluates risk; completed overrides time/undated. | P0 / unit |
| AC-08 | FR-06 | Create/update/delete weekly class slot; calendar shows correct weekday within inclusive semester dates, no occurrence outside; rejects end <= start/invalid weekday; overlap renders separately. | P0 / unit+E2E |
| AC-09 | FR-06, FR-07 | Dated assignments appear on local deadline day in calendar (including completed), undated excluded; prev/next/current week works; switching semester never mixes data. | P0 / unit+E2E |
| AC-10 | FR-07 | Dashboard counts courses, pending/completed, upcoming and overdue, 7 daily due counts, progress. Quick completion updates the counts. Show at most the first three classes today in the current semester. Empty total = 0%. Check fixtures below. | P0 / unit+E2E |
| AC-11 | FR-10 | Confirm before delete; parent with children rejected and unchanged; unlink/delete dependencies then delete succeeds; cancelling leaves records. | P0 / integration+E2E |
| AC-12 | NFR-01 | A/B direct Data API with real user JWT: B cannot read/update/delete A; insert owner=A fails; insert owner=B with foreign parent fails; B edits own record to A's parent fails; A unchanged. | P0 / integration |
| AC-13 | NFR-01 | Anonymous access denied on all exposed tables/functions; profile delete denied; RLS enabled and grants scoped; app no service-role key. | P0 / integration+review |
| AC-14 | NFR-02, NFR-05 | Reproduce clean migrations. The DB rejects invalid constraints and protected column writes. Check cross-owner, concurrent first-create/switch, switch/delete races, and rollback behavior with authenticated Data API calls. | P0 / integration |
| AC-15 | NFR-02 | Invalid forms show actionable message; malicious hidden owner/ID ignored/rejected; missing/inaccessible object handled generically, no raw SQL errors or partial saved rows. | P0 / integration+E2E |
| AC-16 | FR-06, FR-07 | Local dates/time display consistent when host/browser timezone differs; exact deadline risk boundaries and 7-day inclusion tested. | P0 / unit+E2E |
| AC-17 | FR-09, NFR-03 | Desktop 1280px and mobile 360/390px: navigate all P0 pages, complete CRUD, no inaccessible offscreen actions; keyboard/focus/labels/status text work; empty/loading/error feedback present. | P0 / E2E+manual |
| AC-18 | FR-08 | Notes CRUD, literal search, optional assignment link, link ownership/course constraints, unlink before deleting an assignment, safe text rendering. | N/A under D-08 |
| AC-19 | NFR-04, NFR-08 | Report warm dashboard timing against the ~3-second target with fixture size, network, and build context. Verify exact counts beyond the Data API row cap, bounded lists, no cache bleed, and logs free of secrets and PII. | P0 / integration+manual |
| AC-20 | NFR-07 | Fresh checkout with lockfile installs; actual lint/typecheck/unit/integration/build results reported and pass; documentation matches code. | P0 / CI/local |
| AC-21 | NFR-06 | Authorized Vercel deployment works over HTTPS against the intended Supabase project. Verify demo-only auth configuration, bundle/repo secret hygiene, and free-tier eligibility and capacity. | P0 / deployed smoke+review |
| AC-22 | NFR-01, NFR-05, NFR-06 | Hosted smoke: two separate synthetic users, create academic data, reload, complete task, calendar consistent, sign out, other account cannot view data; no destructive prod tests. | P0 / deployed smoke |
| AC-23 | NFR-06, NFR-07 | Release report includes URL/commit/migration/test evidence, owner sign-off, auth limits, pausing and rollback plan; N/A only with recorded approved de-scoping. | P0 / review |

## Deterministic domain fixtures
Fixed reference instant: 2026-12-25T03:00:00Z = 25 Dec 2026 10:00 Asia/Ho_Chi_Minh. Test pure risk with millisecond precision.
| State/deadline offset | Expected |
|---|---|
| COMPLETED, null or past | Completed |
| TODO, null | Unscheduled |
| TODO, -1 ms | Overdue |
| IN_PROGRESS, 0 | Overdue |
| TODO, +1 ms | Critical |
| +24h -1ms | Critical |
| exactly +24h | High |
| +72h -1ms | High |
| exactly +72h | Medium |
| +144h -1ms | Medium |
| exactly +144h | Low |
For unspecified status above use TODO. Changing priority must not change risk. Date-only week boundaries: Monday 21 Dec through Sunday 27 Dec local; midnight 25 Dec +07 equals 24 Dec 17:00 UTC. Semester 2026-12-23–2026-12-26 inclusive: Wednesday class appears 23 Dec, Saturday class 26 Dec, Monday/Sunday excluded. Date outside range but assignment due in displayed week still appears.

Dashboard fixture: same now, selected semester has two courses, seven assignments below (include a different semester/user fixture that must be ignored).
| Assignment | Status | Deadline (local) |
|---|---|---|
| A | TODO | Dec 25 09:00 (already overdue) |
| B | IN_PROGRESS | Dec 25 12:00 |
| C | TODO | Dec 26 09:00 |
| D | COMPLETED | Dec 26 10:00 |
| E | TODO | Dec 31 23:59 |
| F | TODO | Jan 1 00:00 |
| G | TODO | none |
Expected: courses=2; pending=6; completed=1; upcoming=3 (B,C,E); overdue=1 (A); progress=1/7 ≈14% displayed; unscheduled pending=1 (G); workload Dec 25..31 = [2,1,0,0,0,0,1]. D excluded workload; F outside. Completing B changes pending to 5, completed to 2, upcoming to 2, workload Dec 25 to 1, progress ≈29%. Validate exactly today+7 midnight excluded. Test list order deterministically and zero assignments case.

## Security/integrity adversarial matrix
Run after migrations with actual anon/authenticated contexts (owner/admin only for setup/inspection), not service-role operations:
| Case | Expected result |
|---|---|
| A own CRUD; B own CRUD | success per allowed operation |
| B lists, fetches A ID by direct API | no A rows |
| B updates or deletes A ID | no affected rows or denial; A unchanged |
| B inserts own owner_id but A semester/course | FK failure |
| B inserts/updates owner_id=A | RLS/grant denial |
| A links note to A other-course assignment or B assignment | composite FK failure |
| anonymous requests | denied/no rows; no mutation |
| malformed status/priority/date/time/title | constraint failure |
| profile create with other user ID / delete own profile | denied |
| concurrent activation on A semesters | at most one active; other owner unaffected; valid state after failure |
| delete semester/course/assignment with children | restricted; no loss |
Check each evaluated table and operation. Protect test tokens; use synthetic data. If notes absent mark note tests deferred, not pass.

## Execution strategy
- Unit: pure clock/risk/progress/workload/week recurrence/form validation. No live service.
- Integration: Supabase local isolated environment, actual migrations, test identities, Data API/RLS, constraints and transaction checks. Test both clean install and migration with existing synthetic rows if relevant. No production destructive reset.
- E2E: Playwright (proposed) run browser with synthetic users. Include main flow, routing, data persistence, mobile and error paths; ensure production build smoke. Avoid screenshots with secrets. Manual accessibility/status and provider checks supplement.
- Each phase log exact scripts/versions, test counts (pass/fail/skipped), failures, environment and evidence. A skipped or unavailable security test is blocking, not pass; owner must resolve environment. Test method may vary only if equivalent evidence approved.
- The release report records PASS/FAIL/BLOCKED/N/A with evidence for FR-01…11 and NFR-01…08. All P0 gates, including two-user isolation and hostile foreign-key cases, must pass before release. Record D-08 for deferred checks.
