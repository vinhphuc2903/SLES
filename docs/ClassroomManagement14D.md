# Phase 14D — Classroom Management & Student Excel Import

## Source and Git audit

Implementation branch: `feature/classroom-management`, stacked on reviewed Phase 14C candidate `cc46da4`. At the 2026-11-26 fetch, `origin/main` remained `302c098765f57c38e9c031ad2a7cb12145a79dc7` (Phase 13C); the responsive candidates and Phase 14C were not merged. The feature preserves their work and documentation. It does not rewrite history, push, merge, publish images or deploy. Local verification was completed on 2026-11-27.

The audit found teacher-owned student accounts (`CreatedByTeacherId`), grade lookup UUIDs (`GRADE_10`–`GRADE_12`), existing individual exam permissions, SQL migration scripts, EF Core mapping and OpenXML question import. There was no classroom relationship or StudentCode. This feature adds a dedicated historical enrollment relation rather than altering student identity or examination tables. Authentication, practice, grading and existing bulk management remain in place.

## Business rules and authorization

| Capability | Admin | Teacher | Student |
|---|---|---|---|
| Academic-year read | Yes | Yes | No |
| Academic-year create/edit/status | Yes | No | No |
| Classroom overview/statistics | Read-only, all teachers | Own classes | No |
| Classroom create/edit/archive | No | Own only | No |
| Enrollment, transfer, import | No | Own students/classes only | No |
| Classroom exam permissions | No | Own exam/classes, matching grade | No |
| Current classroom profile | No student roster endpoint | Own roster | Own metadata only |

Academic years require a nonblank unique normalized name and start date before end date. They support Active/Archived status, with no delete endpoint. Classrooms belong to one teacher, year and grade. Names are unique ignoring case within that scope. Names/descriptions may be edited; year/grade cannot change after any enrollment history exists. Archive retains history and current memberships, but blocks new enrollments and classroom exam grants. Existing students without a classroom remain usable.

Only active, undeleted, teacher-owned students of the matching grade may enroll. A partial unique index enforces one active enrollment per student/teacher/year. Add/remove accepts up to 100 IDs, deduplicates them and reports individual validation failures; transfer is all-or-nothing between different active-compatible target classes in the same year/grade. An archived source may release students. Removal sets `RemovedAt`, without deleting/deactivating the student or touching exam/practice records. Grade/owner changes are blocked while a current enrollment exists. Teacher row locks serialize enrollment/import/archive operations; database row locks and constraints protect competing enrollment writes.

## Database ERD

```mermaid
erDiagram
    USERS ||--o{ CLASSROOMS : owns
    GRADES ||--o{ CLASSROOMS : categorizes
    ACADEMIC_YEARS ||--o{ CLASSROOMS : contains
    CLASSROOMS ||--o{ CLASSROOM_STUDENTS : records
    USERS ||--o{ CLASSROOM_STUDENTS : enrolls
    USERS ||--o{ EXAM_PERMISSIONS : receives
    EXAMS ||--o{ EXAM_PERMISSIONS : grants
    ACADEMIC_YEARS {
        uuid id PK
        string name
        date start_date
        date end_date
        string status
    }
    CLASSROOMS {
        uuid id PK
        uuid teacher_id FK
        uuid academic_year_id FK
        uuid grade_id FK
        string name
        string status
    }
    CLASSROOM_STUDENTS {
        uuid id PK
        uuid classroom_id FK
        uuid student_id FK
        uuid teacher_id FK
        uuid academic_year_id FK
        timestamptz enrolled_at
        timestamptz removed_at
    }
```

Migration 002 creates three tables, restrictive foreign keys, scoped unique names, active-enrollment uniqueness, lookup indexes and grade/owner/history guards. The composite classroom foreign key prevents enrollment scope mismatches. Existing user/exam columns are unchanged; the users table gains an enrollment guard trigger.

[Database setup, forward migration, rollback and restore commands](../database/README.md). Upgrade tests create base + 001, insert existing users/exam, apply 002, exercise concurrent enrollment, roll back to an archive schema and restore all classroom history. Fresh E2E databases and a fresh Docker volume apply all three scripts. No development/production database was migrated.

## API inventory and contracts

UUIDs are required for identifiers. List responses use `{items,page,pageSize,totalCount}`; default page size 20, maximum 100. Classroom list filters: `search,academicYearId,gradeId,status`. Errors use `{error:{code,message}}`; ownership failures return 404 and wrong roles are rejected by authorization.

| Method | Path | Request / response |
|---|---|---|
| GET | `/api/academic-years` | Paginated years; optional status |
| GET | `/api/academic-years/{id}` | Year detail |
| GET | `/api/academic-years/grades` | Active grade lookup |
| POST / PUT | `/api/admin/academic-years[/{id}]` | `{name,startDate,endDate}` |
| PATCH | `/api/admin/academic-years/{id}/status` | `{status:"Active" or "Archived"}` |
| GET | `/api/teacher/classrooms[/{id}]` | Own paginated list/detail and student counts |
| POST / PUT | `/api/teacher/classrooms[/{id}]` | `{academicYearId,gradeId,name,description}` |
| POST | `/api/teacher/classrooms/{id}/archive` | Archive one |
| POST | `/api/teacher/classrooms/bulk-archive` | `{ids:[UUID]}` |
| GET | `/api/teacher/classrooms/{id}/students` | Paged roster; `history=true` includes removed rows; `search` |
| GET | `/api/teacher/classrooms/{id}/eligible-students` | Paged active matching unassigned students; `search` |
| POST | `/api/teacher/classrooms/{id}/students/bulk-add` | `{studentIds:[UUID]}` |
| POST | `/api/teacher/classrooms/{id}/students/bulk-remove` | `{studentIds:[UUID]}` |
| POST | `/api/teacher/classrooms/{id}/students/bulk-transfer` | `{studentIds:[UUID],targetClassroomId:UUID}` |
| GET | `/api/admin/classrooms[/{id}]` | Read-only list/detail |
| GET | `/api/admin/classrooms/statistics` | Total/active classes, current enrollment count |
| GET | `/api/student/classrooms` | Own class name/year/grade/status only |
| POST | `/api/teacher/exams/{examId}/classrooms/preview` | `{classroomIds:[UUID]}`; student eligibility/permission/attempt snapshot |
| POST | `/api/teacher/exams/{examId}/classrooms/grant` | Same request; batch results |
| POST | `/api/teacher/exams/{examId}/classrooms/revoke` | Same request; batch results |

Batch responses include `requestedCount,successCount,failedCount,skippedCount,errorCount,results`. For compatibility, `failedCount` includes skipped rows; UI displays success/skipped/errors separately. Each result has `id,success,code,message`. Transfers with any invalid row return a conflict without moving anyone. Lists/counts are projected in SQL, with filtering/order before DTO construction and no per-class count query.

Existing `/api/teacher/students` adds `classroomId,academicYearId,unassigned` filters and `currentClassrooms` metadata. Unassigned means no current enrollment in the selected year, independently of the classroom selector; without a year it means no current enrollment at all.

Student-import endpoints, template, row validation, transaction boundaries and one-time-password handling are documented in [Student Excel Import](StudentExcelImport.md).

## Exam snapshots

Select up to 100 owned active classrooms in active years; at most 500 distinct students per operation. Preview and confirmation enforce exam ownership and matching chapter grade. Draft and Published exams retain existing permission behavior; Closed/Cancelled exams reject classroom mutations. Confirmation re-reads current membership, deduplicates students and delegates to existing individual permission services. Existing grants and ineligible students are skipped; permissions cannot be revoked after an attempt starts. Per-student delegation is bounded but is not a single bulk SQL mutation.

Membership at confirmation determines the grant. Future enrollments do not inherit rights; moving/removing students does not remove rights already granted. Revoke uses current selected membership, so use the existing individual permission screen for students no longer in the classroom. There is no attempt reset, deadline change, grading change or dynamic linkage between enrollment and exam permissions.

## Frontend and screenshots

Admin has academic-year forms/status and a read-only classroom overview. Teachers have list/search/filter/pagination, create/edit/detail, archive/bulk archive, current/history/eligible student lists, add/remove/transfer, student-list bulk assignment, Excel preview/confirmation and classroom-based exam permission controls. Students can display their own class/year in Profile. Existing individual exam permission controls remain available.

Selection resets when filters/pages change. Confirmations lock while pending. Import results never enter persistent browser or query storage. Tables remain bounded horizontally; controls use 44px touch targets, dialogs remain reachable, and long errors wrap.

Synthetic screenshots at 390×844:

- [Academic years](screenshots/classrooms/academic-years-390.png)
- [Admin classroom overview](screenshots/classrooms/admin-classrooms-390.png)
- [Teacher classroom detail](screenshots/classrooms/teacher-classroom-390.png)
- [Import validation](screenshots/classrooms/student-import-390.png)
- [Classroom exam selection](screenshots/classrooms/classroom-exam-390.png)

## Verification — 2026-11-27

Final local regression results: The preceding baseline was 136 backend, 201 frontend, 21 real API E2E, and 123 responsive passes plus 15 intentional screenshot-only skips.

| Check | Result |
|---|---|
| Backend xUnit + PostgreSQL 18 | 153 passed, 0 skipped; all four required integration tests verified in TRX |
| Vitest | 212 passed in 15 files, `npm test -- --run --maxWorkers=2` |
| Real API/PostgreSQL Playwright | 30 passed; isolated database removed afterward |
| Responsive Playwright | 141 passed, 15 intentional screenshot-only skips; all six viewports |
| .NET restore / Release build | Passed; final build 0 warnings, 0 errors |
| ESLint / TypeScript + Vite | Passed |
| actionlint / Python syntax / git diff --check | Passed |
| Fresh schema + existing-data upgrade + down/restore | Passed using isolated PostgreSQL 18 |
| Docker API and web builds | Passed with existing pinned Dockerfiles; local tags only |
| Production-topology Compose smoke | Passed: fresh DB, non-root/read-only containers, HTTPS/API proxy; disposable containers/network/volume removed |

The responsive run used `CLASSROOM_SCREENSHOTS=1 npm run test:responsive -- --workers=2`. Backend and real E2E used an ephemeral PostgreSQL 18 container provisioned with `.github/scripts/prepare-postgres.py`; normal `.NET` commands and `npm run test:e2e` consumed its generated connection settings. No business data or persistent deployment secrets were used. Docker builds used `docker build -f deploy/Dockerfile.api -t sles-api:local .` and its web equivalent, then `python3 deploy/tests/container_smoke.py`. No hosted CI, GHCR publication, Trivy or SBOM result is claimed for this unpushed feature.

Initial real E2E exposed an EF DTO ordering translation failure and overlapping import dialogs; both were fixed and all 30 scenarios reran successfully. A parallel Vitest run under simultaneous browser/Docker load timed out on two existing lazy-route queries; the full unchanged assertions passed with two workers. No business tests were skipped or weakened.

## Source inventory

- `database/002_classrooms_*.sql`, `database/README.md`: schema and reversible archive rollback.
- `src/SLES.Domain/Entities/ClassroomEntities.cs`, `src/SLES.Infrastructure/Persistence/SlesDbContext.cs`: entities/mappings.
- `src/SLES.Application/Classrooms/`, `src/SLES.Infrastructure/Classrooms/`, classroom/import controllers and Program registrations: APIs/services/import.
- UserManagement contracts/service: classroom filters, display and grade safety.
- `frontend/src/features/classrooms/`: admin/teacher/student UI, shared controls and Vitest; router/navigation and teacher/profile integration.
- PostgreSQL/unit authorization/import tests; real and responsive Playwright cases and fixtures.
- Docker initialization/test runners and backend result verifier: apply migration and require the new integration test.
- README, this guide, import guide, downloadable template and synthetic screenshots.

## Limitations and Phase 14E prerequisites

Physical iPhone Safari/Android Chrome, native date/file pickers, keyboards and orientation still need device sign-off; Chromium emulation does not prove native behavior. Import preview state is per process and memory-only. Secret result loss uses account inspection/password reset, not replay. Access JWTs retain the existing expiration behavior; this phase does not introduce immediate revocation. Archived classes preserve current memberships until explicitly removed/transferred.

Before Phase 14E: review this feature and the stacked responsive changes; integrate the prior PRs in order; recheck ancestry after squash merges; run hosted checks on the integrated revision; review database backup/upgrade/rollback procedures and manual-device results. Production/multi-replica import requires the operational decisions above. Phase 13D deployment still requires matching hosted CI/GHCR images and security artifacts described in [Phase 14C](ReleaseReadiness14C.md). Local Docker verification is not hosted publication evidence. Learning Analytics, advanced reporting and Smart Practice are outside this phase.
