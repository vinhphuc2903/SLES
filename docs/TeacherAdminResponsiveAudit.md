# Phase 14B — Teacher/Admin responsive audit

## Git audit (before implementation)

- Remote refs refreshed successfully. `origin/main` = `302c098` (PR #2); `5f1214a` / Phase 13C is an ancestor of it. Local main remains unchanged at `07c7184`.
- Student responsive work was uncommitted on `feature/student-mobile-responsive` and has not merged. Preserved it as dependency commit **3175cc2** (`feat(web): optimize student portal for mobile`).
- New branch: `feature/teacher-admin-mobile-responsive`, base **3175cc2**. Use a stacked PR targeting `feature/student-mobile-responsive` until that dependency merges. Do not target old local main or include Docker commits as new feature work. No history was rewritten and no push/merge/deploy was performed.

## Audit matrix recorded before implementation

| Teacher area / routes | Components audited | Finding / intended correction |
|---|---|---|
| Dashboard `/teacher` | TeacherDashboard, Statistics, PageHeader, Card | Responsive grids already exist; arbitrary long text requires shared management wrapping. |
| Students list/new/detail | StudentsPage, StudentForm, Filters, StudentOperations | Select intrinsic widths, fieldsets and long action rows can overflow; checkbox hit areas too small. Table region is bounded but needs readable cell widths and reachable actions. |
| Chapters list/new/detail | ChaptersPage, ChapterCreatePage, ChapterDetailPage, ChapterActions | Long subject select options force width; form fieldsets and radio/select controls need width constraints. Preserve status guards and soft deletion. |
| Chapter editor | ChapterContentPage, Markdown preview | Fixed 28rem minimum editor consumes small screens; shared Markdown containment needs management scope. Unsaved guards must remain. |
| Question bank/chapter questions/new/detail | QuestionPages, QuestionForm, QuestionTable, QuestionClassification, QuestionProgress | Difficulty select left margin plus label overflows narrow cards; full-width text areas and option radios need min-width/touch treatment. Preserve selection/reset semantics. |
| Excel import | QuestionImport, DownloadQuestionTemplate | Native file input can exceed card width; summary touch targets and long row errors need wrapping. Preserve preview/confirm locks. |
| Exams list/new/detail | ExamPages, ExamForm, ChapterPicker, ExamBlueprint | Long chapter radio labels and datetime inputs have intrinsic widths; keep schedule parsing/UTC conversion unchanged. |
| Permissions | ExamPermissions, StudentSelector, Selection | Raw selection checkbox targets are too small; long names/action labels, partial-result details need containment. |
| Exam results/attempts | ExamResults, ExamAttempt, ExamLinks | Long historical content and labels need wrapping; retain readable horizontally scrollable tables. |
| All five bulk operations | BulkManagement + questions/students/teachers/chapters/exams | 13px default checkbox hit areas, potentially long failure text. Confirmation/lock and scope resets already implemented and must remain. |

| Admin area / routes | Components audited | Finding / intended correction |
|---|---|---|
| Dashboard `/admin` | AdminDashboard, Statistics | Three fixed statistics columns in a padded card are too tight at 320px; long greeting lacks wrapping. |
| Teachers list/new/detail | TeachersPage, TeacherTable, TeacherForm, TeacherOperations | 36px row buttons; long names and fieldset intrinsic width; preserve horizontal table scroll and all reset/status actions. |
| Subjects list/new/detail | SubjectsPage, SubjectTable, SubjectForm, SubjectStatusDialog | Status/action row cannot wrap; long subject names and text areas can expand forms. |
| Search/filter/pagination | ListToolbar, Filters, SearchToolbar, Pagination | Search label min-width and unbounded native selects need responsive sizing; pagination already inherited 44px mobile controls. |
| Dialogs and one-time secrets | Dialog, ConfirmationDialog, TemporaryPasswordDialog | Student foundation already provides focus trap, Escape and dynamic-height scroll. Verify long confirmations, keyboard focus return and secret-dialog close; never log real secrets. |

The audit covered every Teacher/Admin route registered in AppRouter, including create/detail/editor/permission/result views. These are initial source findings; browser evidence and final verification are recorded below.

## Password-change diagnosis and security behavior

`ChangePasswordPage` redirects any user with `mustChangePassword=false` to `/profile`. The route guard already supports authenticated voluntary access. Backend PUT `/api/auth/change-password` verifies the old password, validates the new one, clears the forced-change flag, revokes refresh tokens and deletes the refresh cookie.

Remove only the erroneous page redirect. For a voluntary change, use the existing login endpoint with the new password (in memory only) to establish a fresh session, clear old query data and return to profile. Do not preserve the revoked refresh session. Forced changes keep the existing logout/login behavior. If the change succeeds but fresh login fails, tell the user the password was changed and return to login; never resend the password-change PUT automatically. No backend endpoint or validation change is needed.

## Implementation

- `AppLayout` applies management containment only to Teacher/Admin. `styles/index.css` contains intrinsic widths, wraps unbroken labels and keeps table scrolling inside the existing keyboard-focusable region. Mobile table cells remain readable; row buttons and selection labels have 44px targets.
- Admin statistics stack on narrow screens. `ListToolbar`, `SubjectDetailPage`, shared `Field` and Teacher `Filters` constrain inputs and wrap actions.
- `QuestionForm`, `QuestionPages` and `QuestionClassification` stack difficulty selectors; question-answer and chapter-picker radios have larger labels. `QuestionImport` contains the native file input and expandable preview rows.
- `ChapterContentPage` uses a dynamic-viewport editor minimum on mobile and retains the desktop minimum. Markdown containment is reused from the Student foundation.
- `BulkManagement` and `ExamPermissions` enlarge checkbox labels without changing selected IDs, reset rules, requests, confirmation locks or partial-result semantics.
- Auth changes are limited to `authApi`, `AuthContext`, `ChangePasswordPage` and its new component tests. The erroneous redirect is removed; cancellation returns to profile for voluntary changes. Submit/cancel controls lock during the request. New-password login failure has a distinct success-but-login-required notification.
- Browser coverage is in `e2e/responsive/management-fixture.ts`, `management.spec.ts` and the appended case 21 in `e2e/system.spec.ts`. Synthetic fixtures exercise real components/router; real API tests cover backend contracts independently. Auth payloads are excluded from fixture request recording.

## Before/After evidence

Real Chromium captures at 390×844 with synthetic long names; these are viewport screenshots, not mockups. Before captures were taken before the responsive CSS/component edits. They already include the independent auth fix, which does not affect these seven screens.

| Screen | Before | After |
|---|---|---|
| Teacher dashboard | [Before](screenshots/teacher-admin-mobile/before-teacher-390.png) | [After](screenshots/teacher-admin-mobile/after-teacher-390.png) |
| Students | [Before](screenshots/teacher-admin-mobile/before-teacher-students-390.png) | [After](screenshots/teacher-admin-mobile/after-teacher-students-390.png) |
| Question bank | [Before](screenshots/teacher-admin-mobile/before-teacher-questions-390.png) | [After](screenshots/teacher-admin-mobile/after-teacher-questions-390.png) |
| Exams | [Before](screenshots/teacher-admin-mobile/before-teacher-exams-390.png) | [After](screenshots/teacher-admin-mobile/after-teacher-exams-390.png) |
| Admin dashboard | [Before](screenshots/teacher-admin-mobile/before-admin-390.png) | [After](screenshots/teacher-admin-mobile/after-admin-390.png) |
| Teachers | [Before](screenshots/teacher-admin-mobile/before-admin-teachers-390.png) | [After](screenshots/teacher-admin-mobile/after-admin-teachers-390.png) |
| Subjects | [Before](screenshots/teacher-admin-mobile/before-admin-subjects-390.png) | [After](screenshots/teacher-admin-mobile/after-admin-subjects-390.png) |

Regenerate After captures deliberately with:

```bash
cd frontend
MANAGEMENT_SCREENSHOTS=after npm run test:responsive -- --project=390x844 --grep 'visual evidence'
```

Ordinary runs write into ignored test results and do not replace review evidence.

## Verification boundaries and manual follow-up

Responsive tests use synthetic API fixtures, including a synthetic upload payload. They prove layout and interactions, not Excel parsing or server permissions; the real API/PostgreSQL suite supplies that coverage. Browser checks cover document overflow, dialog bounds, validation, mutations, selection across resize/page/filter changes, partial failures and duplicate-request counts. The bulk dialog also checks Tab wrapping, Escape cancellation and focus restoration.

All automated browser checks run in local Chromium. Physical iOS Safari/Android keyboards, browser chrome/safe-area changes, screen readers and native date/file pickers still need device checks. Review 320px long forms with the virtual keyboard open, both landscape orientations, table keyboard scrolling and touch access to rightmost row actions. No backend validation, database schema, grading/deadline behavior or business permissions changed. Backend unit tests are not required by this task because backend code is unchanged; the E2E runner builds the API and exercises it against an isolated PostgreSQL service.

GitHub-hosted Actions have not been run by this task. No push, merge, deployment or development-database access was performed.

## Local verification — 2026-11-25

| Viewport | Teacher/Admin interaction cases | Student regression cases | Screenshot cases |
|---|---|---|---|
| 320×568 | 15 passed | 5 passed | 3 intentionally skipped |
| 375×667 | 15 passed | 5 passed | 3 intentionally skipped |
| 390×844 | 15 passed | 5 passed | 3 passed (seven management + three student captures) |
| 414×896 | 15 passed | 5 passed | 3 intentionally skipped |
| 768×1024 | 15 passed | 5 passed | 3 intentionally skipped |
| 1440×900 | 15 passed | 5 passed | 3 intentionally skipped |

- `npm ci`: passed; optional native package installation required a retry with `--include=optional` after a registry download failure. No dependency or lockfile changes; npm reported zero vulnerabilities.
- `npm run lint`: passed.
- `npm run build`: passed (TypeScript + Vite).
- `npm test -- --run --maxWorkers=2`: **201 passed**, 14 files, including eight new auth tests.
- `npm run test:responsive`: **123 passed**, 15 intentional screenshot-only skips, 9.9 minutes. All 120 interaction cases ran. Student coverage remains 30 interaction checks plus its screenshot case.
- Follow-up explicit empty-state heading assertions: **12 passed** (Teacher/Admin × six viewports); these verify empty content after loading finishes, rather than only checking table absence.
- `npm run test:e2e`: **21 passed**, including all 20 existing cases and the added voluntary password/session test. Ran against a disposable PostgreSQL 18 Docker service with a generated CI-only role/password. UUID test database cleanup was verified, then the service container/volume was removed.
- `dotnet restore SLES.slnx`: passed; the real E2E runner also built the API. No backend source/schema files changed, so no extra backend unit-test run was needed.
- `git diff --check`: passed. No workflow changes in Phase 14B, so actionlint was not rerun.

Initial responsive test failures were corrected in the new tests: Admin search uses the `searchbox` role, chapter validation text is part of the select's accessible name, subject editing must wait for the destination form, and request counts use an exact API path. No business behavior was weakened to make the tests pass.

The complete matrix above is local macOS/Chromium evidence, not a GitHub-hosted Actions result. Physical-device testing remains outstanding as described above.
