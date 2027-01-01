# Requirements — v0.2

All IDs are stable for traceability. P0 unless noted. See the SDD decision ledger for release and phase approvals.

## Actors and routing
Guests can see the landing and login. Signed-in students can see their private dashboard and academic records. The UI is Vietnamese.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-01 | Sign in with a pre-created demo account by email/password. Sign out, verify identity/session, redirect guests from protected pages, and deny guest data access. |
| FR-02 | Ensure profile exists (Auth UUID + display name); allow owner to edit display name; no password/token stored in app tables. |
| FR-03 | CRUD semesters: name, start/end date; show all owned semesters; choose one active semester, persisted across sessions. Dates inclusive, end >= start. |
| FR-04 | CRUD courses under owned semester: name, optional code, credits, instructor, description. Filter by selected semester. |
| FR-05 | CRUD assignments under owned course: title, optional description/deadline, priority, status; mark completed and reopen; list filters course/status and deadline sorting. |
| FR-06 | CRUD recurring class slots: assigned course, weekday, start/end, optional location. Calendar shows weekly class occurrences and dated assignments for selected semester. |
| FR-07 | Dashboard shows counts, upcoming and overdue views with quick completion, derived completion, risk, daily workload and a preview of today's first three classes. Same selected semester and same reference time. |
| FR-08 | Notes (deferred, D-08): CRUD plain text + case-insensitive search on title/content; required course, optional assignment within same course. |
| FR-09 | Responsive navigation: dashboard, semesters, courses, assignments, calendar; notes/settings as applicable; loading, empty, validation and error states. |
| FR-10 | Delete confirmation; block parent delete when dependent rows exist, explain steps to delete/unlink; do not perform silent destructive cascade. |
| FR-11 | Disable public signup and anonymous sign-in at the provider. Demo accounts are pre-created. Public signup and recovery are excluded from the release UI under D-06 and D-08. |

## Domain contract

### Semester and course
- Creating a semester when the owner has zero semesters activates it. A user can select only an owned semester as active. Selecting it again is idempotent. If semesters exist but none is active, prompt the user to select one. If there are zero semesters, guide the user to create one.
- Dashboard, calendar and assignment/course lists use the persisted active semester. The semester page lists all owned semesters. Direct detail reads verify ownership and can show an owned record in another semester.
- Semester dates are local calendar dates. Credits optional (null) or non-negative integer 0–30 proposed. No requirement for unique names/codes; IDs authoritative.
- Edit date range changes recurring class occurrences but does not truncate existing assignments. Assignment deadlines may fall outside semester dates; still visible when dated in the chosen week.
- Assignment title required, trim nonempty. Priority: LOW/MEDIUM/HIGH, default MEDIUM. Status: TODO/IN_PROGRESS/COMPLETED, default TODO. Explicit user transition between any statuses, including reopen. No automatic status change for overdue.
- The quick reopen action sets status to TODO. The edit form allows each explicit status transition.
- Deadline optional. New past deadlines allowed (e.g. imported/manual history); overdue calculated not stored. Sorting asc deadline, null last; tie by id. No auto scheduling.

### Deadline and time
User UI and all reporting time zone: Asia/Ho_Chi_Minh (UTC+07:00 for current dates, use IANA zone data; device timezone must not change business results). User enters local date/time; convert to UTC instant for persistence; display local date/time. Class times are local wall time, not instants; date-only fields remain ISO dates. No timezone settings in MVP.

Accept finite four-digit CE dates and deadlines the UI can round-trip. Use millisecond precision for deadline comparisons. A class slot may begin at 00:00 and must end within the same local date, before 24:00.

If a historical timezone change repeats a local deadline time, new deadline entry uses its earlier instant. Editing other fields preserves the stored deadline. Entry rejects local times skipped by a timezone change.

Capture one reference instant now per dashboard calculation; define remaining = deadline - now in absolute time. Order of evaluation:
| Condition | Indicator |
|---|---|
| status = COMPLETED | Completed (regardless of deadline) |
| deadline null | Unscheduled |
| remaining <= 0 | Overdue |
| 0 < remaining < 24h | Critical |
| 24h <= remaining < 72h | High |
| 72h <= remaining < 144h | Medium |
| remaining >= 144h | Low |

Priority/status do not weight time buckets apart from COMPLETED. Boundary at exactly due is Overdue. Use deterministic rules; no persisted risk field or ML. Keep priority separate from risk, label clearly.

### Weekly calendar
- Monday–Sunday grid, local dates, prev/next and current week. A class slot repeats on ISO weekday (1=Monday … 7=Sunday) if local date falls within semester start/end inclusive. End strictly later than start, no overnight slot. Overlap allowed, render separate entries; no conflict detector required.
- Dated assignments appear on deadline local date in the selected week, including completed/overdue (with status), no-deadline excluded. Filter by selected semester. Calendar is a view, not auto-planner. No holiday exceptions.

### Dashboard calculations
Using only selected semester:
- Total courses = count courses; pending = TODO + IN_PROGRESS assignments; completed = count COMPLETED.
- Upcoming deadlines card/list = pending dated tasks with deadline > now and local date from today through today+6 inclusive. Ordered ascending, UI may show top 5; count represents all matching. Overdue list/count = pending dated deadline <= now; provide separate access to overdue items (not included in upcoming).
- Workload = pending due count per local date from today through today+6, including already overdue tasks due today. Earlier overdue and undated assignments are outside the bars. Show overdue separately and show the count of pending undated assignments as specified in AC-10. Label units as assignments.
- Progress = completed / total assignments × 100, including unscheduled; zero total -> 0%, display rounded whole percent (use exact ratio internally).
- No active semester: prompt create/select, zero/empty widgets, no mixing across semesters.

### Notes (deferred under D-08)
Plain text only; when linked assignment is deleted, user must first unlink/delete notes; do not automatically delete notes. Search case-insensitive substring within own selected semester; escape wildcard characters if SQL pattern used. No rich text or file attachment.

## Non-functional requirements
| ID | Requirement |
|---|---|
| NFR-01 | RLS and owner-scoped composite FKs enforce multi-tenant privacy; validate session server-side; no app admin credential. See DATABASE. |
| NFR-02 | Zod validation server-side (client optional UX) + DB not-null/check/FK/unique constraints; actionable error, no raw sensitive database messages. |
| NFR-03 | Desktop ≥1280px and mobile 360px (test 390px too); keyboard accessible forms, visible focus, semantic labels, contrast and status text not color alone. |
| NFR-04 | Aim dashboard ≤3 seconds under ordinary small demo data/warm environment; measure and report context, not SLA; avoid unbounded query/overfetch and cross-user cache. |
| NFR-05 | Durable data across reload/sessions; SQL migrations reproducible on empty local DB; no production reset. |
| NFR-06 | Zero-cost deployment target; HTTPS, documented env/config, known free-tier limitations and recovery checklist. |
| NFR-07 | Feature-oriented code, lockfile, lint/typecheck/test/build and README; no hidden requirements changes. |
| NFR-08 | No unnecessary student personal data; store only academic records + minimal profile; do not log secrets or user data. |

## Main scenario
Student signs in → creates semester → creates course → adds assignment with deadline → adds weekly class → sees deadline and class in calendar → sees dashboard risk/progress/workload → completes task → dashboard recalculates → signs out and cannot access private page. Secondary scenario: another account cannot read/write those records even by direct API calls.

## Deferred
Notes and recovery are deferred under D-08. Mark their acceptance checks N/A with that decision ID. Other scope exclusions are listed in SDD.
