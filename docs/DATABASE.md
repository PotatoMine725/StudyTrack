# PostgreSQL Schema — v0.3

Phase 2 implements P-02, P-03 and P-04 in [20261227150237_studytrack_schema.sql](../supabase/migrations/20261227150237_studytrack_schema.sql). The migration creates the five release tables, indexes, grants, owner policies, update timestamp triggers, and semester workflow functions in one transaction.

Phase 4 uses this migration for calendar CRUD and dashboard reads. Apply it using the existing setup procedure when creating a new stack.

## 1. Model
```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : identifies
  PROFILES ||--o{ SEMESTERS : owns
  SEMESTERS ||--o{ COURSES : contains
  COURSES ||--o{ ASSIGNMENTS : contains
  COURSES ||--o{ CLASS_SCHEDULES : schedules
  COURSES ||--o{ NOTES : contains
  ASSIGNMENTS o|--o{ NOTES : references
```
Every business record belongs to exactly one authenticated user. The redundant `owner_id` on descendants is deliberate: straightforward RLS plus composite FKs ensure structural isolation. No public read, no orphan writes, no custom password table.

## 2. Shared conventions
- UUID PK (DB-generated UUID for business entities; profiles.id = auth.users.id).
- owner_id UUID NOT NULL on every entity except profiles, where id is owner.
- created_at timestamptz NOT NULL DEFAULT now() on all tables. updated_at timestamptz NOT NULL DEFAULT now() for mutable tables, maintained by DB trigger (or equivalent approved consistent mechanism); do not trust client timestamp.
- All required name/title values trimmed nonblank; limits below in chars via DB CHECK/length and Zod. Optional strings normalize blank to null.
- DB stores absolutes as timestamptz, semester dates as date, class times as time without time zone. No persisted risk/progress/workload columns.
- Foreign keys use ON UPDATE NO ACTION and ON DELETE RESTRICT for academic relations. Make owner, primary key, creation/update timestamps, and required semester/course parent references immutable to authenticated updates. RLS WITH CHECK and composite references still apply.
- `public` denotes the schema. D-08 defers Notes, so omit its table, grants, policies and note-specific assignment unique key from initial migrations.
- Enforce finite date/deadline bounds consistent with the supported four-digit UI date range. Reject `24:00:00` for class slots, and use millisecond precision for deadline math.

## 3. Tables

### profiles
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK, FK auth.users(id) ON DELETE RESTRICT |
| full_name | VARCHAR(100) | NOT NULL; trimmed nonblank |
| created_at / updated_at | timestamptz | shared convention |

Use idempotent, verified server-side profile bootstrap upon first authenticated access: insert own row if absent with sanitized display name (fallback "Sinh viên"), preserve existing row if conflict. User cannot bootstrap for others. No duplicate email across application tables; Supabase Auth owns email/password. Self-service account deletion not in scope. An authorized operator must remove academic records and profile in dependency order before deleting Auth account; document procedure, do not introduce exposed admin route. Do not leave orphan-profile accounts.

### semesters
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK |
| owner_id | UUID | FK profiles(id) NOT NULL |
| name | VARCHAR(100) | NOT NULL nonblank |
| start_date | date | NOT NULL |
| end_date | date | NOT NULL, >= start_date |
| is_active | boolean | NOT NULL DEFAULT false |
| created_at / updated_at | timestamptz | shared convention |
Use UNIQUE(owner_id,id) for composite references and a partial UNIQUE(owner_id) WHERE is_active=true. The database invariant is at most one active per owner. In the application, create with zero existing semesters activates the new row. Use SECURITY INVOKER RPCs for transactional create and switch. Derive owner from auth.uid(), serialize per owner with a profile row lock, and verify and lock the owned target before clearing the previous selection. Failed switches roll back. Test a concurrent delete before and after target lock. If the target has already been deleted, switching fails and retains any previous active row. If deletion follows a committed switch and succeeds, selection becomes empty. Grant EXECUTE only to authenticated. Validate the lock against actual authenticated privileges. Direct authenticated writes to the caller's own `is_active` can bypass the application workflow and are still subject to the partial unique index.

### courses
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK |
| owner_id | UUID | FK profiles(id) NOT NULL |
| semester_id | UUID | NOT NULL |
| name | VARCHAR(150) | NOT NULL nonblank |
| course_code | VARCHAR(30) | nullable |
| credits | smallint | nullable, 0..30 when provided |
| instructor | VARCHAR(100) | nullable |
| description | TEXT | nullable, <= 2000 chars |
| created_at / updated_at | timestamptz | shared convention |
FK (owner_id, semester_id) → semesters(owner_id,id). UNIQUE(owner_id,id). Names/codes need not be unique.

### assignments
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK |
| owner_id | UUID | FK profiles(id) NOT NULL |
| course_id | UUID | NOT NULL |
| title | VARCHAR(200) | NOT NULL nonblank |
| description | TEXT | nullable, <= 4000 chars |
| deadline | timestamptz | nullable |
| priority | TEXT | NOT NULL DEFAULT MEDIUM, CHECK LOW/MEDIUM/HIGH |
| status | TEXT | NOT NULL DEFAULT TODO, CHECK TODO/IN_PROGRESS/COMPLETED |
| created_at / updated_at | timestamptz | shared convention |
FK (owner_id,course_id) → courses(owner_id,id). Add UNIQUE(owner_id,course_id,id) only with the deferred Notes migration. Deadline may be past or outside semester dates. Derive risk on read.

### class_schedules
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK |
| owner_id | UUID | FK profiles(id) NOT NULL |
| course_id | UUID | NOT NULL |
| day_of_week | smallint | NOT NULL, 1..7 ISO Monday=1 |
| start_time | time | NOT NULL |
| end_time | time | NOT NULL, > start_time |
| location | VARCHAR(100) | nullable |
| created_at / updated_at | timestamptz | shared convention |
FK (owner_id,course_id) → courses(owner_id,id). Local wall times, no overnight. Overlap allowed; user manages conflicts.

### notes (deferred under D-08)
| Column | Type | Rule |
|---|---|---|
| id | UUID | PK |
| owner_id | UUID | FK profiles(id) NOT NULL |
| course_id | UUID | NOT NULL |
| assignment_id | UUID | nullable |
| title | VARCHAR(200) | NOT NULL nonblank |
| content | TEXT | nullable, <= 10000 chars |
| created_at / updated_at | timestamptz | shared convention |
FK (owner_id,course_id) → courses(owner_id,id). FK (owner_id,course_id,assignment_id) → assignments(owner_id,course_id,id) with default MATCH SIMPLE (nullable assignment skips this check; owner/course FK still enforced). Non-null assignment must belong to same user and course. Delete referenced assignment blocked; unlink note first.

## 4. Delete policy
- Delete individual assignment/class/note with confirmation. Assignment referenced by notes cannot delete until unlink/delete notes.
- Course deletion blocked while assignments, schedules or notes exist.
- Semester deletion blocked while courses exist. When empty and active, deletion leaves no active; show selection prompt.
- Profile/auth deletion excluded from UI; restrict direct profile DELETE grant. If administrative deletion needed, authorized cleanup bottom-up then profile/auth. No silent CASCADE of academic data.
- All delete errors converted to safe UX indicating dependencies when record is owned. No cross-user existence leakage.

## 5. RLS and privileges
Enable RLS on all exposed tables at creation in migration; default deny anon and unauthenticated requests. No policies for anonymous/public access. Grant authenticated only required operations; no profile DELETE, no TRUNCATE/DDL. Review actual default grants; revoke unneeded grants rather than relying on defaults. Do not expose admin schemas or security-definer views/RPC. RPC only for narrowly scoped atomic active change, SECURITY INVOKER, explicitly authorized. No service-role bypass in app.

Use column grants for writes. Profile INSERT takes `id` and `full_name`, and UPDATE takes `full_name`. Academic INSERT takes owner and required parent references plus writable domain fields. UPDATE takes writable domain fields, including `is_active` for semesters. IDs and timestamps are generated or maintained by the database. The deferred note's `assignment_id` would remain writable for unlinking.

| Table | SELECT using | INSERT with check | UPDATE using + with check | DELETE using |
|---|---|---|---|---|
| profiles | id = auth.uid() | id = auth.uid() | id = auth.uid() (both) | deny |
| semesters | owner_id = auth.uid() | owner_id = auth.uid() | owner_id = auth.uid() (both) | owner_id = auth.uid() |
| courses | same owner | same owner | same owner (both) | same owner |
| assignments | same owner | same owner | same owner (both) | same owner |
| class_schedules | same owner | same owner | same owner (both) | same owner |
| notes (if enabled) | same owner | same owner | same owner (both) | same owner |

All policies TO authenticated with verified JWT-sub auth.uid(); auth.uid() null fails comparison. Composite FKs reject references to other owners even when malicious request supplies its own owner_id. Child FK owner checks must be structural because RLS alone on child insert does not protect foreign parent references. UI filters are convenience only.
Index owner_id and composite relation keys. Prefer index patterns: courses(owner_id,semester_id), assignments(owner_id,course_id,deadline), class_schedules(owner_id,course_id,day_of_week), notes(owner_id,course_id,assignment_id). Unique(owner_id,id) indexes support FKs; avoid redundant indexes until review. Dashboard queries by course scope and deadline; profile PK already indexed.

## 6. Migrations and validation gates
In the isolated local project, start the stack or apply pending migrations with `npx supabase db push`. `npx supabase db reset --no-seed` verifies clean application on the disposable test database. Refresh `lib/supabase/database.types.ts` with `npx supabase gen types --schema public` after schema changes. The integration harness creates transient Auth users and obtains real user JWTs through password sign-in. Fixture setup and cleanup are local only. Passwords are held in memory during the tests.

Test with normal authenticated/anon roles and real user contexts, not only postgres/admin:
1. A CRUD own row at each level; B cannot select/update/delete A rows. Unauthorized update/delete may return zero rows, verify A unchanged.
2. B cannot insert/update owner_id=A; B owner with A's semester/course/assignment references fails; note cross-course same owner fails.
3. Guests cannot select/mutate any academic rows; profile deletion not granted.
4. invalid enum, blank name/title, too-long text, date range, time range, null mandatory fields rejected at DB level.
5. Active selection: two concurrent activations never yield two active rows; ownership scoped; transaction failure keeps previous valid state. First create rule and delete active behavior tested.
6. Parent delete blocked with dependencies; note unlink then assignment delete succeeds.
7. Confirm standard user cannot call privileged undeclared functions or mutate protected PK/owner where explicitly locked.
8. Confirm RLS enabled and required grants on all deployed exposed tables; migration drift reported. Do not treat UI-only tests as RLS proof.

Run `npm run test:integration` for the Data API and catalog checks. Before any authorized account deletion, remove class schedules and assignments, then courses, semesters, and profile in one transaction scoped to that owner. Delete the Auth identity only after the transaction commits. The tracked migration targets PostgreSQL 17 locally. Phase 6 must confirm the hosted version and apply the reviewed migration to the approved project.
