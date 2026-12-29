# Architecture & Deployment — v0.2

## 1. Technology stack and boundaries
| Layer | Component | Purpose |
|---|---|---|
| Web runtime | Next.js App Router + React + TypeScript | full-stack modular monolith |
| UI | Tailwind CSS, shadcn/ui, Lucide React | accessible responsive UI |
| Forms | Zod + React Hook Form (proposed) | schema parsing + UX |
| Server | Server Components, Server Actions, minimal Route Handlers | authenticated reads and mutations, auth callback only when needed |
| Data/identity | Supabase JS, @supabase/ssr, PostgreSQL, Supabase Auth | cookie session, managed DB, RLS |
| Hosting/source | Vercel Hobby, Supabase Free, GitHub | one application deployment and managed service |
| Tests | Vitest, Playwright, Supabase CLI/local Postgres (proposed) | unit, browser, real persistence/RLS |

No ORM, custom REST server, queue, realtime, object storage or cron jobs required. Exact package versions chosen and pinned during Phase 1 based on current stable compatibility; use supported Node LTS, record version, choose npm unless owner changes. Use normal managed session refresh flow for installed Next.js version (middleware/proxy nomenclature may vary). Do not assume libraries or scripts are installed in this starter kit.

## 2. Deployment topology
```mermaid
flowchart LR
    B[Student browser] -->|HTTPS| N[Next.js on Vercel]
    N -->|Verified user session / cookie| A[Supabase Auth]
    N -->|Publishable key and user JWT| S[Supabase Data API]
    S -->|RLS, FK, CHECK, transaction| P[(PostgreSQL)]
    A --> P
    G[GitHub repository] -->|CI and approved deployment| N
```
Browser may use Supabase Auth client if needed; no business-data mutations directly from UI components. RLS must still protect the Data API even if a user bypasses the UI and server actions. Project URL/key are identifiers, not a security barrier.

## 3. Suggested repository layout (after authorized scaffold)
```text
app/
  (public)/             # landing/auth forms
  (protected)/          # layout and academic pages
    dashboard/
    semesters/
    courses/
    assignments/
    calendar/
    settings/           # minimal profile
components/
  ui/                   # shadcn components
features/
  semesters/            # feature UI, validation, server actions, queries
  courses/
  assignments/
  calendar/
  dashboard/            # pure calculation functions
lib/
  supabase/             # browser/server clients, refresh handling
  auth/                 # server-side verified identity
  time/                 # local date/instant logic, shared pure utilities
  validation/
supabase/
  migrations/
  tests/
tests/
  unit/
  e2e/
docs/
```
Use a `src/` prefix only if chosen consistently in Phase 1. Avoid duplicated database types; generate Supabase DB types after migration; keep generated types version-controlled/documented. Use server-only imports for query/action implementation where appropriate. No generic CRUD abstraction until repetition justifies it.

## 4. Request lifecycle and security

### Auth and protected reads
1. Sign-in through Supabase Auth, establishing session cookies using supported SSR integration.
2. The request boundary refreshes cookies where required and forwards private cache headers. Verify the session with the supported Supabase SSR integration and a trusted `getUser` or `getClaims` call. Use `getUser` when current server-side session state is needed.
3. Verify identity at each protected data entry point and Server Action, including direct requests. Layout redirects provide navigation feedback.
4. Server reads with user's JWT and publishable key; RLS applies. Never share a Supabase client/session globally across requests.
5. Return the minimum necessary data. Render private pages dynamically and keep protected and cookie-refresh responses private and uncached. Verify account switching against a production build. Clearing the browser session at logout leaves any previously issued access token valid until its expiry.

### Example: Create assignment
Form → optional client validation → Server Action → server verification → Zod parse/normalize → ensure parent course in user's scope → insert with owner_id derived from verified Auth ID → RLS + composite FK/constraints → return typed success or safe failure → revalidate affected private routes and refresh UI.
Do not accept client-supplied owner ID as trusted. Treat Server Actions as callable endpoint surfaces; check authorization per action. Query not found or foreign ID returns generic unavailable error, not other user's data or existence details. Do not expose raw Postgres errors to client.

### Business calculations
Use one fixed IANA zone and server-supplied reference instant for risk, recurrence and local date ranges. Keep rule calculations pure. Use exact filtered dashboard counts, a bounded upcoming list, and paginated access to overdue items. Test with more assignments than the configured Data API row limit. A date library requires separate approval.

## 5. Authentication modes (O-03)
- D-06 selects demo-only email/password. The owner creates two synthetic demo identities in the approved environment and distributes credentials privately if judging requires access.
- Disable public signup and anonymous sign-in in each target's Auth settings. Exclude signup and recovery screens and email callbacks under D-06 and D-08. A future public release would need a new decision and verified delivery for its approved auth flows.
- Configure the production Site URL as the approved HTTPS origin. Use safe internal post-sign-in navigation. Test session expiry and logout.
- Phase 2 uses Server Actions at `/login` and `/settings`, a protected `/dashboard` entry, and Next.js `proxy.ts` for cookie refresh and private cache headers. Server reads and mutations verify identity with `getUser()`. The request-scoped session cookie is HTTP-only, SameSite Lax, and Secure in production mode. Add later protected routes to the proxy matcher when they are implemented.
- The first verified profile read creates the row if absent. User metadata supplies the initial display name only. A conflict preserves the existing name. All profile writes run with the student's JWT and derive the row ID from verified Auth.
- Phase 3 adds proxy matching and server verification for `/semesters`, `/courses`, `/assignments`, and their detail routes. The semester create action also ensures the verified student's profile exists before calling the existing RPC.
- Course and assignment lists use the persisted active semester. Owner-scoped detail routes can show a record from another semester. Create forms use the semester shown when the form was rendered and validate the parent again on submission.
- Phase 4 adds `/calendar` and owner-scoped `/calendar/[id]` to the protected routes and proxy. Schedule creation checks the course against the rendered semester and verified owner. Editing updates weekday, start time, end time and location. The existing column grants protect the parent course reference.
- Calendar queries scope records to the active semester. The view filters class occurrences by the inclusive semester dates and queries assignment deadlines within the displayed week in the academic timezone.
- Dashboard takes one server timestamp per render and issues owner- and semester-scoped reads. Exact filtered counts use the Data API count metadata. The data lists return at most five upcoming and five overdue rows per page, ordered by deadline then ID. Course, assignment and semester actions revalidate the affected views.

## 6. Deployment/free-tier plan

### Prerequisites and environment variables
Owner approves resources and confirms contest terms/hosting suitability. Vercel Hobby is intended for personal/non-commercial use; confirm account/repo eligibility (especially organization/team usage). Supabase Free can pause inactive projects after about a week and has limits. Do not assume availability or upgrade automatically.
- Use a local isolated Supabase instance for dev and integration tests. Prefer a separate hosted demo project if free-tier capacity allows; otherwise only test locally and deploy to one approved hosted project after review. Never share production DB with untrusted preview deployments.
- Track migrations in Git. Apply them to hosted project only with owner approval and reviewed target; no reset/seed destructive writes. Use synthetic, repeatable demo fixture creation via controlled local/admin setup, never public seed route.
- Environment variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. These are safe to expose as intended, protected by RLS. No service role key required in app runtime. CLI/deployment credentials stay outside repo; use .env.local and .env.example (placeholders only) after scaffold. Never commit secrets or put them in NEXT_PUBLIC_ vars.
- Record node/package manager versions, exact commands, migration revision, build commit and live URL in README/release report.

### Release checklist
1. Owner confirms hosted project/ref and Vercel plan. Check provider pricing/quotas and status; no billing upgrade.
2. Clean install (e.g. npm ci after lockfile), lint, typecheck, unit/integration tests and production build. CLI commands/scripts defined in Phase 1; report actual run.
3. Review migrations, grants, RLS and direct access tests. Apply authorized migration to chosen hosted project. Verify auth config and demo fixtures.
4. Import GitHub repo into Vercel with Next.js preset; configure production env vars and supported Node version; only approved commit. Check build logs for secret leakage.
5. Configure Supabase Site URL and demo-only Auth settings, then verify URL and HTTPS.
6. Smoke test from production URL: login, CRUD, schedule, calendar, dashboard, session logout, two separate test users; verify no cross-account exposure. Test desktop/mobile. Capture commit, URL, result and known limitations.
7. Before judging, confirm DB not paused, sign-in works, quota/status normal; if paused, restore via owner dashboard and re-test. Prepare video/screenshots with synthetic data as backup.
8. Rollback app to previously known working deployment if needed, only if DB compatibility confirmed. No automatic destructive down migration. Record DB recovery plan and preserve data; use forward fix or owner-reviewed rollback. If no earlier working deployment, disable broken release and report blocker.

### Verification references
Official references checked 2026-12-25 for hosting/auth assumptions; verify again at deployment:
- Vercel Hobby: https://vercel.com/docs/plans/hobby
- Vercel terms: https://vercel.com/legal/terms
- Vercel plans: https://vercel.com/docs/plans
- Supabase Free limits: https://supabase.com/pricing
- Supabase pausing: https://supabase.com/docs/guides/platform/free-project-pausing
- Supabase email delivery: https://supabase.com/docs/guides/auth/auth-smtp
- Supabase verified auth claims: https://supabase.com/docs/reference/javascript/auth-getclaims
- Supabase production checklist: https://supabase.com/docs/guides/deployment/going-into-prod
