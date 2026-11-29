# Global UI/UX redesign

## Scope and source audit

Implemented on `feature/global-ui-ux-redesign`, based on `7c3b6e3` (Phase 14D classroom/import documentation). The working tree was clean before implementation. Existing classroom, bulk management, authentication and learning work is preserved. No backend, Domain entity, schema, API contract, grading, deadline or authorization changes are included. No push, merge, tag, publication or deployment was performed.

The router audit covers all 56 route declarations below, including aliases, redirects and error routes. Shared page modules serve several routes; import, enrollment, transfer, reset-password and bulk-confirmation workflows are embedded panels/dialogs rather than new routes. There are no fabricated analytics pages or decorative backend requests.

The audit found a sticky header competing with exam controls, large repeated padding/radii, mobile desktop tables, filter stacks dominating the page, inactive bulk controls, repeated dashboard styling and weak action hierarchy. Before screenshots were captured before product edits. Visual review additionally found long subject selectors expanding desktop filters, crowded tablet exam tables, and asynchronous classroom lookups failing to retain the selected year/grade. These were corrected and regression-tested.

## Complete route inventory

Every entry uses the revised shared layout/components or global control, typography and rich-content rules. Redirects retain their existing destination. Components listed below are the principal source-level reuse points, not a claim that every route has a dedicated screenshot.

| Route | Screen / handler | Principal shared components |
|---|---|---|
| `/login` | LoginPage | Button, Field |
| `/403` | ForbiddenPage | Button |
| `/404` | NotFoundPage | Button |
| `/change-password` | ChangePasswordPage | Button, Field |
| `/` | RoleHome | Shared layout / redirect |
| `/profile` | ProfilePage | Shared layout / redirect |
| `/admin` | AdminDashboard | ListSkeleton, PageHeader, QueryError |
| `/admin/academic-years` | AcademicYearsPage | Button, DataTable, Dialog, PageHeader, YearForm |
| `/admin/classrooms` | ClassroomsPage | Button, Card, ClassroomForm, DataTable, PageHeader |
| `/admin/classrooms/:id` | ClassroomDetailPage | Button, Card, ClassroomForm, DataTable, PageHeader |
| `/admin/teachers` | TeachersPage | ListSkeleton, PageHeader, QueryError |
| `/admin/teachers/new` | TeacherCreatePage | PageHeader, TeacherForm |
| `/admin/teachers/:id` | TeacherDetailPage | Button, ListSkeleton, PageHeader, QueryError, TeacherForm |
| `/admin/subjects` | SubjectsPage | ListSkeleton, PageHeader, QueryError |
| `/admin/subjects/new` | SubjectCreatePage | PageHeader, SubjectForm |
| `/admin/subjects/:id` | SubjectDetailPage | Button, ListSkeleton, PageHeader, QueryError, SubjectForm |
| `/teacher` | TeacherDashboard | Card, ListSkeleton, PageHeader, QueryError, StatCard |
| `/teacher/classrooms` | ClassroomsPage | Button, Card, ClassroomForm, DataTable, PageHeader |
| `/teacher/classrooms/new` | ClassroomCreatePage | Button, Card, ClassroomForm, DataTable, PageHeader |
| `/teacher/classrooms/:id` | ClassroomDetailPage | Button, Card, ClassroomForm, DataTable, PageHeader |
| `/teacher/students` | StudentsPage | Button, DataTable, Filters, ListSkeleton, PageHeader, QueryError |
| `/teacher/students/new` | StudentCreatePage | PageHeader, StudentForm |
| `/teacher/students/:id` | StudentDetailPage | Button, ListSkeleton, PageHeader, QueryError, StudentForm |
| `/teacher/chapters` | ChaptersPage | DataTable, Filters, ListSkeleton, PageHeader, QueryError |
| `/teacher/chapters/new` | ChapterCreatePage | Button, Card, Field, ListSkeleton, PageHeader, QueryError |
| `/teacher/chapters/:id` | ChapterDetailPage | Card, ListSkeleton, PageHeader, QueryError |
| `/teacher/chapters/:id/content` | ChapterContentPage | Button, Card, ConfirmationDialog, ListSkeleton, PageHeader, QueryError |
| `/teacher/questions` | QuestionBankPage | Card, DataTable, Filters, ListSkeleton, PageHeader, QueryError, QuestionForm, SearchToolbar |
| `/teacher/chapters/:chapterId/questions` | ChapterQuestionsPage | Card, DataTable, Filters, ListSkeleton, PageHeader, QueryError, QuestionForm, SearchToolbar |
| `/teacher/chapters/:chapterId/questions/new` | QuestionCreatePage | Card, DataTable, Filters, ListSkeleton, PageHeader, QueryError, QuestionForm, SearchToolbar |
| `/teacher/questions/:questionId` | QuestionDetailPage | Card, DataTable, Filters, ListSkeleton, PageHeader, QueryError, QuestionForm, SearchToolbar |
| `/teacher/exams` | ExamsPage | Card, DataTable, ExamForm, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/teacher/exams/new` | ExamCreatePage | Card, DataTable, ExamForm, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/teacher/exams/:examId` | ExamDetailPage | Card, DataTable, ExamForm, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/teacher/exams/:examId/permissions` | ExamPermissionsPage | Button, Card, ConfirmationDialog, DataTable, ListSkeleton, PageHeader |
| `/teacher/exams/:examId/results` | ExamResultsPage | Card, DataTable, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/teacher/exams/:examId/attempts/:attemptId` | ExamAttemptPage | Card, DataTable, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/teacher/results` | Navigate | Shared layout / redirect |
| `/student` | StudentDashboard | Card, ListSkeleton, PageHeader, QueryError, StatCard |
| `/student/dashboard` | Navigate | Shared layout / redirect |
| `/student/learning` | Navigate | Shared layout / redirect |
| `/student/subjects` | StudentSubjectsPage | Card, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/student/subjects/:subjectId` | StudentSubjectPage | Card, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/student/chapters/:chapterId` | StudentChapterReader | Card, ListSkeleton, PageHeader, QueryError, SearchToolbar |
| `/student/chapters/:chapterId/practice` | PracticeStart | Button, Card, ListSkeleton, PageHeader, QueryError |
| `/student/practice` | Navigate | Shared layout / redirect |
| `/student/practice/history` | PracticeHistoryPage | DataTable, ListSkeleton, PageHeader, QueryError |
| `/student/practice/:attemptId` | PracticeWorkspace | Button, Card, ConfirmationDialog, ListSkeleton, PageHeader, QueryError, QuestionNavigation |
| `/student/practice/:attemptId/result` | PracticeResultPage | Card, ListSkeleton, PageHeader |
| `/student/exams` | StudentExamsPage | Button, Card, DataTable, ListSkeleton, PageHeader, QueryError |
| `/student/exams/history` | StudentExamHistory | Button, Card, DataTable, ListSkeleton, PageHeader, QueryError |
| `/student/exams/:examId` | StudentExamDetail | Button, Card, DataTable, ListSkeleton, PageHeader, QueryError |
| `/student/exam-attempts/:attemptId` | StudentExamWorkspace | Button, Card, ConfirmationDialog, ListSkeleton, PageHeader, QueryError, QuestionNavigation |
| `/student/exam-attempts/:attemptId/result` | StudentExamResult | Card, ListSkeleton, PageHeader |
| `/student/results` | Navigate | Shared layout / redirect |
| `*` | NotFoundPage | Button |

## Design system and component inventory

`frontend/src/styles/index.css` centralizes canvas, surface, text, borders, primary color, control/card radii and layout dimensions, alongside existing Tailwind utilities. The system font stack supports Vietnamese without downloading a new font. No UI, chart or animation dependency was added; route-level lazy loading remains.

| Token / role | Value |
|---|---|
| Canvas / surface | `#f8fafc` / `#ffffff` |
| Primary / hover | `#2563eb` / `#1d4ed8` |
| Main / secondary text | `#0f172a` / `#475569` |
| Muted text | `#64748b` |
| Decorative border / input boundary | `#e2e8f0` / `#8291a5` |
| Control / card radius | 8px / 12–16px |
| Header / expanded / collapsed sidebar | 64px / 240px / 80px |
| Page padding / content maximum | 16px mobile, 24px desktop / 1440px |
| Page heading / section title | 20–28px / 15–18px, semibold/bold |
| Body / labels / captions | 14–16px / 14px / 12–13px |
| Statistics | Tabular numbers, 28px; compact grids |
| Spacing | Existing 4px-based Tailwind scale, primarily 8/12/16/20/24px |

- **Layout:** AppLayout, Header and Sidebar now provide grouped navigation, desktop collapse, mobile drawer, active routes, a skip link and account menu. The header stays in normal document flow. Existing drawer navigation and logout confirmation remain.
- **Controls/forms:** Button and Field use consistent sizing, focus, loading/disabled behavior and associated validation. Native select, textarea, date/time, file, checkbox and radio controls inherit global styling. Existing form validation and required attributes remain. Card, PageHeader and the new StatCard unify density and hierarchy. Primary create links, secondary import and contextual management controls have distinct treatments.
- **Records:** DataTable selects one mounted representation. MobileRecordList/Card reuse the same rows, column renderers and parent-owned selection; there is no second query. Primary title, identifier, status and priority metadata are visible; additional fields use a disclosure. Infrequent actions use a disclosure, while a single detail link stays directly available. Matrix consumers can explicitly retain bounded tables.
- **Filters:** FilterToolbar consolidates Teacher Filters, Admin ListToolbar, management SearchToolbar and classroom filters. Search stays visible; advanced fields move into a native modal bottom sheet on mobile. Apply, reset, individual active-filter chips, Escape and focus restoration are available. Fields remain in the same form DOM during resizing, retaining server filter semantics.
- **Bulk:** BulkManagement hides destructive controls until a current-page selection exists, then exposes selected count, clear and actions in a contextual toolbar. Student classroom assignment uses that same selection. Confirmations and pending-request locks remain. The small zero-selection count is retained for state feedback.
- **Feedback/dialogs:** Existing Badge/StatusBadge, ListSkeleton, QueryError, EmptyState, ErrorState, Alert, toast, pagination, confirmations and disclosure patterns are reused, rather than introducing a parallel component library. Dialog is centered on desktop and bottom-aligned on narrow screens, with bounded scrolling, safe-area padding, focus trap/restoration and busy locks.

### Responsive rules

- Below 1024px, management/history records use cards; 640–1023px uses two columns where space permits. At 1024px and above they use compact tables with bounded scrolling for wide content.
- Advanced filters use a modal below 768px and an inline toolbar above it. Long native select labels cannot expand the document.
- Sidebar is fixed only at desktop widths; the header is not sticky. Page content has a single main scrolling flow. Rich Markdown images shrink, while code and tables scroll within their own bounded region.
- Exam timer remains the existing single timer, sticky at `top: 0`; its calculation, persistence, auto-submit and server deadline are unchanged. Existing safe-area submit controls and question navigation remain.
- Resizing preserves selection, applied filters and parent form state. Classroom edit year/grade are controlled so asynchronous lookup arrival does not silently replace existing values.
- Choice lists now fetch the first 100 records and expose an explicit “Tải thêm” action for subsequent pages. They no longer automatically download every page. Main lists retain server pagination. Cached choice keys distinguish the paged result shape; current classroom year and applied year/classroom filters have fallback options while lookup pages load.

### Coverage by role

**Admin:** dashboard, teachers/list/create/detail/status/reset, subjects/list/create/detail/status, academic year forms, classroom overview/detail, profile, account/password and bulk dialogs.

**Teacher:** dashboard; students/list/create/detail and class/year/unassigned filters; Excel student preview/results; classrooms/create/detail, enrollment, transfer and assignment; chapters/list/create/detail/content; global and chapter question banks, question create/edit and Excel import; exam list/create/detail, individual/classroom permissions, results/attempt review; profile and confirmations.

**Student:** dashboard, subjects, chapters, lesson content, practice setup/workspace/result/history, available exams/detail/workspace/result/history, profile and password flows. Their specialized learning/answer components remain; all inherit the new layout, typography, surfaces, buttons and feedback styles. No unrelated analytics were added.

## Accessibility verification and limits

Keyboard focus is visible; controls retain accessible names, labels and validation messages. Native filter dialogs and existing application dialogs support Escape and focus restoration; destructive requests retain confirmation and duplicate-request locks. Header/menu, filter, record-action and reduced-height dialog cases exercise keyboard behavior. Important mobile actions and form controls have a 44px minimum target; answer selection remains label-based. Status labels convey meaning without relying solely on color. Reduced-motion preferences suppress unnecessary motion.

Calculated contrast ratios (WCAG relative luminance formula): main text on white **17.85:1**, secondary **7.58:1**, muted on canvas **4.55:1**, white on primary **5.17:1**, input boundary on white **3.21:1**. Existing badges use dark text on pale backgrounds. These checks and browser tests are not a full WCAG certification or a substitute for assistive-technology/device review.

## Before/after visual evidence

Actual Chromium screenshots use synthetic readable fixtures, with 18 screens × three viewports × two states = **108 PNG files**. Before is the original UI; after is the final implementation. Fixture counts illustrate layout, not production statistics. Student Excel screenshots stop at validation preview and contain no generated temporary passwords. Browser interaction tests additionally use long labels and error fixtures.

Review round one checked hierarchy, whitespace, filters, records, actions and alignment. Round two inspected all 54 after screenshots at mobile, tablet and desktop; tablet action density and asynchronous year selection were refined. Final screenshots were recaptured after those fixes and visually reviewed again. Screenshot capture is separate from real API business tests.

| Screen | 440×956 | 768×1024 | 1440×900 |
|---|---|---|---|
| admin-dashboard | [Before](screenshots/ui-redesign/before/admin-dashboard-440x956.png) · [After](screenshots/ui-redesign/after/admin-dashboard-440x956.png) | [Before](screenshots/ui-redesign/before/admin-dashboard-768x1024.png) · [After](screenshots/ui-redesign/after/admin-dashboard-768x1024.png) | [Before](screenshots/ui-redesign/before/admin-dashboard-1440x900.png) · [After](screenshots/ui-redesign/after/admin-dashboard-1440x900.png) |
| chapter-editor | [Before](screenshots/ui-redesign/before/chapter-editor-440x956.png) · [After](screenshots/ui-redesign/after/chapter-editor-440x956.png) | [Before](screenshots/ui-redesign/before/chapter-editor-768x1024.png) · [After](screenshots/ui-redesign/after/chapter-editor-768x1024.png) | [Before](screenshots/ui-redesign/before/chapter-editor-1440x900.png) · [After](screenshots/ui-redesign/after/chapter-editor-1440x900.png) |
| classroom-detail | [Before](screenshots/ui-redesign/before/classroom-detail-440x956.png) · [After](screenshots/ui-redesign/after/classroom-detail-440x956.png) | [Before](screenshots/ui-redesign/before/classroom-detail-768x1024.png) · [After](screenshots/ui-redesign/after/classroom-detail-768x1024.png) | [Before](screenshots/ui-redesign/before/classroom-detail-1440x900.png) · [After](screenshots/ui-redesign/after/classroom-detail-1440x900.png) |
| classrooms | [Before](screenshots/ui-redesign/before/classrooms-440x956.png) · [After](screenshots/ui-redesign/after/classrooms-440x956.png) | [Before](screenshots/ui-redesign/before/classrooms-768x1024.png) · [After](screenshots/ui-redesign/after/classrooms-768x1024.png) | [Before](screenshots/ui-redesign/before/classrooms-1440x900.png) · [After](screenshots/ui-redesign/after/classrooms-1440x900.png) |
| exam-permissions | [Before](screenshots/ui-redesign/before/exam-permissions-440x956.png) · [After](screenshots/ui-redesign/after/exam-permissions-440x956.png) | [Before](screenshots/ui-redesign/before/exam-permissions-768x1024.png) · [After](screenshots/ui-redesign/after/exam-permissions-768x1024.png) | [Before](screenshots/ui-redesign/before/exam-permissions-1440x900.png) · [After](screenshots/ui-redesign/after/exam-permissions-1440x900.png) |
| exam-results | [Before](screenshots/ui-redesign/before/exam-results-440x956.png) · [After](screenshots/ui-redesign/after/exam-results-440x956.png) | [Before](screenshots/ui-redesign/before/exam-results-768x1024.png) · [After](screenshots/ui-redesign/after/exam-results-768x1024.png) | [Before](screenshots/ui-redesign/before/exam-results-1440x900.png) · [After](screenshots/ui-redesign/after/exam-results-1440x900.png) |
| exam-workspace | [Before](screenshots/ui-redesign/before/exam-workspace-440x956.png) · [After](screenshots/ui-redesign/after/exam-workspace-440x956.png) | [Before](screenshots/ui-redesign/before/exam-workspace-768x1024.png) · [After](screenshots/ui-redesign/after/exam-workspace-768x1024.png) | [Before](screenshots/ui-redesign/before/exam-workspace-1440x900.png) · [After](screenshots/ui-redesign/after/exam-workspace-1440x900.png) |
| exams | [Before](screenshots/ui-redesign/before/exams-440x956.png) · [After](screenshots/ui-redesign/after/exams-440x956.png) | [Before](screenshots/ui-redesign/before/exams-768x1024.png) · [After](screenshots/ui-redesign/after/exams-768x1024.png) | [Before](screenshots/ui-redesign/before/exams-1440x900.png) · [After](screenshots/ui-redesign/after/exams-1440x900.png) |
| lesson | [Before](screenshots/ui-redesign/before/lesson-440x956.png) · [After](screenshots/ui-redesign/after/lesson-440x956.png) | [Before](screenshots/ui-redesign/before/lesson-768x1024.png) · [After](screenshots/ui-redesign/after/lesson-768x1024.png) | [Before](screenshots/ui-redesign/before/lesson-1440x900.png) · [After](screenshots/ui-redesign/after/lesson-1440x900.png) |
| login | [Before](screenshots/ui-redesign/before/login-440x956.png) · [After](screenshots/ui-redesign/after/login-440x956.png) | [Before](screenshots/ui-redesign/before/login-768x1024.png) · [After](screenshots/ui-redesign/after/login-768x1024.png) | [Before](screenshots/ui-redesign/before/login-1440x900.png) · [After](screenshots/ui-redesign/after/login-1440x900.png) |
| practice | [Before](screenshots/ui-redesign/before/practice-440x956.png) · [After](screenshots/ui-redesign/after/practice-440x956.png) | [Before](screenshots/ui-redesign/before/practice-768x1024.png) · [After](screenshots/ui-redesign/after/practice-768x1024.png) | [Before](screenshots/ui-redesign/before/practice-1440x900.png) · [After](screenshots/ui-redesign/after/practice-1440x900.png) |
| profile | [Before](screenshots/ui-redesign/before/profile-440x956.png) · [After](screenshots/ui-redesign/after/profile-440x956.png) | [Before](screenshots/ui-redesign/before/profile-768x1024.png) · [After](screenshots/ui-redesign/after/profile-768x1024.png) | [Before](screenshots/ui-redesign/before/profile-1440x900.png) · [After](screenshots/ui-redesign/after/profile-1440x900.png) |
| question-bank | [Before](screenshots/ui-redesign/before/question-bank-440x956.png) · [After](screenshots/ui-redesign/after/question-bank-440x956.png) | [Before](screenshots/ui-redesign/before/question-bank-768x1024.png) · [After](screenshots/ui-redesign/after/question-bank-768x1024.png) | [Before](screenshots/ui-redesign/before/question-bank-1440x900.png) · [After](screenshots/ui-redesign/after/question-bank-1440x900.png) |
| question-editor | [Before](screenshots/ui-redesign/before/question-editor-440x956.png) · [After](screenshots/ui-redesign/after/question-editor-440x956.png) | [Before](screenshots/ui-redesign/before/question-editor-768x1024.png) · [After](screenshots/ui-redesign/after/question-editor-768x1024.png) | [Before](screenshots/ui-redesign/before/question-editor-1440x900.png) · [After](screenshots/ui-redesign/after/question-editor-1440x900.png) |
| student-dashboard | [Before](screenshots/ui-redesign/before/student-dashboard-440x956.png) · [After](screenshots/ui-redesign/after/student-dashboard-440x956.png) | [Before](screenshots/ui-redesign/before/student-dashboard-768x1024.png) · [After](screenshots/ui-redesign/after/student-dashboard-768x1024.png) | [Before](screenshots/ui-redesign/before/student-dashboard-1440x900.png) · [After](screenshots/ui-redesign/after/student-dashboard-1440x900.png) |
| student-import | [Before](screenshots/ui-redesign/before/student-import-440x956.png) · [After](screenshots/ui-redesign/after/student-import-440x956.png) | [Before](screenshots/ui-redesign/before/student-import-768x1024.png) · [After](screenshots/ui-redesign/after/student-import-768x1024.png) | [Before](screenshots/ui-redesign/before/student-import-1440x900.png) · [After](screenshots/ui-redesign/after/student-import-1440x900.png) |
| students | [Before](screenshots/ui-redesign/before/students-440x956.png) · [After](screenshots/ui-redesign/after/students-440x956.png) | [Before](screenshots/ui-redesign/before/students-768x1024.png) · [After](screenshots/ui-redesign/after/students-768x1024.png) | [Before](screenshots/ui-redesign/before/students-1440x900.png) · [After](screenshots/ui-redesign/after/students-1440x900.png) |
| teacher-dashboard | [Before](screenshots/ui-redesign/before/teacher-dashboard-440x956.png) · [After](screenshots/ui-redesign/after/teacher-dashboard-440x956.png) | [Before](screenshots/ui-redesign/before/teacher-dashboard-768x1024.png) · [After](screenshots/ui-redesign/after/teacher-dashboard-768x1024.png) | [Before](screenshots/ui-redesign/before/teacher-dashboard-1440x900.png) · [After](screenshots/ui-redesign/after/teacher-dashboard-1440x900.png) |

## Performance

Production builds use the same installed dependencies and Vite configuration. Values below sum emitted assets (all lazy routes), not the initial page transfer; gzip uses Python gzip level 9 per JS file. No source maps are counted.

| Asset total | Before | After | Change |
|---|---:|---:|---:|
| JavaScript | 985,339 B | 994,319 B | +8,980 B (+0.91%) |
| Gzipped JavaScript | 332,813 B | 336,115 B | +3,302 B (+0.99%) |
| CSS | 42,585 B | 45,565 B | +2,980 B (+7.00%) |

The added code is shared adaptive presentation, filter interactions and paged lookups. There is no new runtime framework, font download or decorative data polling. Builds remain off the production VPS.

## Regression verification — 2026-11-29

| Check | Result |
|---|---|
| .NET restore / Release build | Passed, 0 warnings / errors |
| Backend xUnit + real PostgreSQL | **153 passed, 0 skipped**; required PostgreSQL TRX verifier passed |
| Frontend Vitest | **220 passed**, 16 files |
| Real API/PostgreSQL Chromium E2E | **30 passed**, full final run; temporary database cleanup verified |
| Responsive Chromium | **263 passed**, 27 intentional screenshot-only skips across ten viewports |
| Dedicated visual capture | **9 passed**, 54 final after screenshots; 54 before files preserved |
| ESLint / TypeScript + Vite | Passed |
| actionlint / git diff --check | Passed |
| README / this report relative file links | 41 / 108 valid links |

Responsive breakdown: 26 interaction cases per viewport × ten = 260, plus three legacy screenshot cases at 390px = 263. The other 27 legacy screenshot repetitions are intentionally skipped; no business case is skipped. Eight uninterrupted projects yielded 211 passes and 21 screenshot skips; the complete rerun of 1440×900 and 1920×1080 yielded 52 passes and six screenshot skips. Dedicated visual capture independently covers all 18 requested screens at 440×956, 768×1024 and 1440×900. The full viewport set is 320×568, 375×667, 390×844, 414×896, 440×956, 768×1024, 1024×768, 1280×800, 1440×900 and 1920×1080, with additional resize/landscape/reduced-height cases.

Commands (repository root unless specified):

```sh
dotnet restore SLES.slnx
dotnet build SLES.slnx -c Release --no-restore
# SLES_TEST_POSTGRES_ADMIN points only to a disposable PostgreSQL 18 service.
dotnet test SLES.slnx -c Release --no-build --no-restore --logger 'trx;LogFileName=backend.trx' --results-directory test-results/backend
python3 .github/scripts/verify-backend-results.py
cd frontend
npm run lint
npm run build
npm test -- --run
npm run test:e2e
npx playwright test -c playwright.responsive.config.ts --workers=3
npx playwright test -c playwright.visual.config.ts
# From repository root:
actionlint .github/workflows/*.yml
git diff --check
```

The real API harness creates its own test database on a disposable PostgreSQL 18 Docker service, provisions a generated password, and removes databases/container afterward. No development/production business database is accessed. Run browser suites sequentially when using their default output paths: the root real-API Playwright run clears `test-results`; responsive and visual suites use subdirectories. For concurrent runs, use an output directory outside that tree. An intermediate parallel run lost trace artifacts for this reason; the final real-API run was repeated in full. Earlier responsive runs found long-select overflow and an edit-page readiness race; fixes preserve the business assertions. A stale test process spanning the tablet breakpoint edit was discarded and the complete suite rerun. The last two desktop projects were interrupted by confirmed macOS clamshell sleep (13:38:30–13:55:03); both complete projects and the entire real API suite were rerun after wake, with unchanged timeouts/assertions. Responsive totals below combine the eight unaffected projects and the two complete reruns.

New checks cover adaptive representation, shared selection across resizing, contextual bulk visibility, filter apply/reset/clear and retained state, menu/header geometry, reduced-height dialog actions, delayed classroom lookup selection and explicit next-page choice loading. Existing password, Excel validation/one-time secrets, CRUD, pagination, loading/error recovery, answer persistence, deadlines and submission assertions remain. Only locators were adapted to intentional record-card/action disclosure changes; no business tests were skipped to make the suite pass.

## Remaining limitations and release boundary

- Browser verification uses local Chromium on macOS, including touch emulation, ten viewport sizes, landscape and reduced-height cases. Physical iPhone Safari and Android Chrome were not available. Validate virtual keyboard opening/closing, orientation changes, native date/time and file pickers, focus scrolling, safe areas, timer/submit controls and record/dialog usability on those devices before release.
- Screen-reader behavior needs manual VoiceOver/TalkBack review. Contrast checks cover the principal palette; a complete independent accessibility audit remains outside these results.
- Wide matrix/report content may still require bounded horizontal scrolling. Record metadata/actions are deliberately disclosed on mobile; users may need an extra tap for infrequent fields/actions.
- Visual fixtures verify representative screens; the route inventory/source audit and interaction suites cover the other routes. Screenshots alone do not prove business behavior.
- Hosted Actions, matching GHCR images and physical-device approval have not been verified for this branch. The earlier Phase 14C/14D integration and deployment blockers remain; this work does not declare Phase 13D ready or publish anything.

### Manual device sign-off checklist

- [ ] iPhone Safari: login, forced/voluntary password change, navigation and profile at portrait/landscape widths.
- [ ] Android Chrome: text/search/password keyboards; focused fields and dialog footer remain reachable when the keyboard appears.
- [ ] Native date/time selection, XLSX file selection and import validation; confirm one-time password handling without recording secrets.
- [ ] Classroom/student filters, card selection, details/actions, pagination, transfer and bulk confirmation on both devices.
- [ ] Practice answer selection and reload; exam timer, answer persistence, navigator and submit bar through orientation changes.
- [ ] VoiceOver/TalkBack reading order, checkbox labels, active filter announcements, modal focus containment and return focus.

### Changed-file map

- `frontend/src/styles/index.css`: design tokens, density, responsive records/filters, focus and safe-area rules.
- `frontend/src/components/{ui,layout,feedback}/`: shared adaptive records/filter toolbar/stats, controls, dialogs, navigation and states.
- `frontend/src/features/{admin,teacher,student,auth,shared,bulk,classrooms}/`: shared-component adoption, dashboard/auth simplification, contextual actions, import steps and paged lookup controls.
- `frontend/e2e/responsive/`, `frontend/e2e/visual/`, `frontend/playwright*.config.ts`: ten-viewport regression, separate visual inventory and action locators.
- `frontend/src/**/*.test.tsx`: selection/representation, bulk visibility, lookup retention and pagination regressions.
- `README.md`, this report and `docs/screenshots/ui-redesign/`: reviewed evidence and local verification boundaries.

No package manifests/lockfiles, backend source, migrations, Docker publishing or hosted workflow definitions were changed.
