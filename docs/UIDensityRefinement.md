# Phase 14UI.2 — UI density and design system refinement

## Source and scope

On 2026-11-30, the working tree was clean on `main` at `d537e57` (merged global UI redesign). `git fetch origin` completed and `main` matched `origin/main`; no merge or reset was necessary. Work continues on `feature/ui-density-refinement`. Existing Phase 14D/classroom/import work is preserved. This change is frontend-only: no API, database, authentication/authorization, grading, deadlines or development data changes, and no new dependencies.

The architecture, route-level lazy loading and mobile record-card/filter-drawer patterns are retained. All 56 route declarations from the [complete route inventory](GlobalUIUXRedesign.md#complete-route-inventory) were reviewed against the current router and shared components. Redirect/error routes remain unchanged. The audit focused on excessive 44px desktop controls, tall multi-action table rows, wrapping statuses/identifiers, zero-selection bulk text, standalone import actions and inconsistent desktop spacing.

## Shared system

| Element | Desktop | Mobile/tablet |
|---|---|---|
| Button XS / SM / MD / LG | 28 / 32 / 36 / 40px; 12 / 13 / 14 / 14px text | At least 44×44px |
| Button icon / radius | 16px / 8px; 6px icon gap | Same visual system, larger hit target |
| Input / select | 36px, 14px text, 13px labels | 16px text, existing 44px controls |
| Header / sidebar item | 56px / 38px | Existing 64px header and touch navigation |
| Table header / ordinary row | 42px / 52px; content can expand | Existing record cards below 1024px |
| Table text / checkbox | 13px / 17px with 32px label hit area | 44px selection hit area retained |
| Badge | At least 22px, 12px text, 8px horizontal padding, no wrapping | Same |
| Page / card padding | 20–24px / existing 16–20px | Existing compact touch spacing |

The existing palette and 4px spacing scale remain. Button now has explicit sizes and primary/secondary/outline/ghost/danger variants, active/focus/disabled/loading states and `aria-busy`. Shadows were removed from normal buttons. Table action triggers use small ghost buttons; menu destructive actions use dark red text. Ordinary forms and filter controls get desktop density through shared CSS, not page-by-page width patches. Textareas remain content-oriented rather than being forced to input height.

DataTable normalizes table alignment, cell padding, non-wrapping identifiers/dates/statuses and bounded scrolling. Long names/content can still increase row height, avoiding clipped business data. Existing direct detail/history links remain directly accessible and do not wrap one word per line. Shared Badge is reused by chapter, classroom and academic-year status displays.

### Action disclosure

`ActionMenu` replaces multi-button row clusters on desktop and mobile. The ellipsis has a record-specific accessible name, `aria-expanded` and `aria-controls`. Content is portalled to the document body with viewport-bounded width/height, avoiding table overflow clipping. It uses native button/link semantics in a named group (a disclosure, not a partially implemented ARIA menu).

Keyboard support: Enter/Space or ArrowDown/ArrowUp opens; arrows/Home/End move through enabled actions; Escape closes and restores focus. Tab follows native controls and closes when focus leaves. Outside pointer interaction and resize close the disclosure. Confirmations remain above the menu and preserve their own focus trap, Escape, scroll lock and busy state. Action children stay mounted when closed so mutation locks, errors and local state are not lost. Escape also works if pressed before the opening animation-frame focus handoff.

### Filters and bulk actions

Search gains a decorative icon and compact desktop sizing. Search/select/buttons share a row when space permits; long labels remain bounded. Existing mobile advanced-filter drawer, active count/chips, clear/reset, query parameters and pagination remain.

No `Đã chọn: 0` or empty bulk toolbar is rendered. With a selection, the count, clear action and eligible actions appear; classroom selection now also has an explicit clear control. Confirmation, pending locks and partial-result feedback remain unchanged. The independent “Xuất bản mọi bản nháp hợp lệ trong chương” action remains available without a selection because it targets the whole chapter, not selected records.

Student import's existing stateful workflow is preserved; only its trigger is portalled into PageHeader beside “Thêm học sinh”. Opening/closing, preview, authorization, confirmation and one-time password handling are unchanged.

## Screen review

| Area | Reviewed screens and behavior |
|---|---|
| Admin | Dashboard, teachers/list/create/detail/reset/status, subjects/list/create/detail/status, academic years, classroom overview/detail, profile, auth and confirmations |
| Teacher | Dashboard, students/list/create/detail and filters, student import, classrooms/create/detail/enrollment/transfer, chapters/content, question bank/create/edit/import, exams/create/detail/permissions/classroom assignment/results/attempts, profile and bulk workflows |
| Student | Dashboard, subjects/chapters/lesson reader, practice setup/workspace/history/results, exams/detail/workspace/history/results, profile and password flows |
| Shared | Login, forced/voluntary password change, logout, navigation, feedback/loading/errors, pagination and dialogs |

Student lesson typography, answer target areas, question navigation, timer and submit hierarchy remain specialized for learning. Compact management table density is not imposed on answer workspaces. No timer/persistence/submission implementation was modified.

## Visual evidence

Actual Chromium captures use synthetic data, not application databases. There are 54 before and 54 after screenshots: 18 representative screens at 440×956, 768×1024 and 1440×900. Student import screenshots stop at preview; temporary passwords are not captured. Screenshots were reviewed for hierarchy, row density, action grouping, text wrapping, filter sizing and mobile touch layout. A second review corrected narrow direct-link wrapping and retained mobile controls. The 1024px ordinary-name column initially wrapped to four lines (91px row height); a shared 160px minimum name-column width and revised filter flex allocation correct that case without truncation. Table row density was measured with readable fixtures; long stress fixtures remain in the existing regression suite.

| Screen | Mobile 440×956 | Tablet 768×1024 | Desktop 1440×900 |
|---|---|---|---|
| admin-dashboard | [Before](screenshots/ui-density/before/admin-dashboard-440x956.png) · [After](screenshots/ui-density/after/admin-dashboard-440x956.png) | [Before](screenshots/ui-density/before/admin-dashboard-768x1024.png) · [After](screenshots/ui-density/after/admin-dashboard-768x1024.png) | [Before](screenshots/ui-density/before/admin-dashboard-1440x900.png) · [After](screenshots/ui-density/after/admin-dashboard-1440x900.png) |
| chapter-editor | [Before](screenshots/ui-density/before/chapter-editor-440x956.png) · [After](screenshots/ui-density/after/chapter-editor-440x956.png) | [Before](screenshots/ui-density/before/chapter-editor-768x1024.png) · [After](screenshots/ui-density/after/chapter-editor-768x1024.png) | [Before](screenshots/ui-density/before/chapter-editor-1440x900.png) · [After](screenshots/ui-density/after/chapter-editor-1440x900.png) |
| classroom-detail | [Before](screenshots/ui-density/before/classroom-detail-440x956.png) · [After](screenshots/ui-density/after/classroom-detail-440x956.png) | [Before](screenshots/ui-density/before/classroom-detail-768x1024.png) · [After](screenshots/ui-density/after/classroom-detail-768x1024.png) | [Before](screenshots/ui-density/before/classroom-detail-1440x900.png) · [After](screenshots/ui-density/after/classroom-detail-1440x900.png) |
| classrooms | [Before](screenshots/ui-density/before/classrooms-440x956.png) · [After](screenshots/ui-density/after/classrooms-440x956.png) | [Before](screenshots/ui-density/before/classrooms-768x1024.png) · [After](screenshots/ui-density/after/classrooms-768x1024.png) | [Before](screenshots/ui-density/before/classrooms-1440x900.png) · [After](screenshots/ui-density/after/classrooms-1440x900.png) |
| exam-permissions | [Before](screenshots/ui-density/before/exam-permissions-440x956.png) · [After](screenshots/ui-density/after/exam-permissions-440x956.png) | [Before](screenshots/ui-density/before/exam-permissions-768x1024.png) · [After](screenshots/ui-density/after/exam-permissions-768x1024.png) | [Before](screenshots/ui-density/before/exam-permissions-1440x900.png) · [After](screenshots/ui-density/after/exam-permissions-1440x900.png) |
| exam-results | [Before](screenshots/ui-density/before/exam-results-440x956.png) · [After](screenshots/ui-density/after/exam-results-440x956.png) | [Before](screenshots/ui-density/before/exam-results-768x1024.png) · [After](screenshots/ui-density/after/exam-results-768x1024.png) | [Before](screenshots/ui-density/before/exam-results-1440x900.png) · [After](screenshots/ui-density/after/exam-results-1440x900.png) |
| exam-workspace | [Before](screenshots/ui-density/before/exam-workspace-440x956.png) · [After](screenshots/ui-density/after/exam-workspace-440x956.png) | [Before](screenshots/ui-density/before/exam-workspace-768x1024.png) · [After](screenshots/ui-density/after/exam-workspace-768x1024.png) | [Before](screenshots/ui-density/before/exam-workspace-1440x900.png) · [After](screenshots/ui-density/after/exam-workspace-1440x900.png) |
| exams | [Before](screenshots/ui-density/before/exams-440x956.png) · [After](screenshots/ui-density/after/exams-440x956.png) | [Before](screenshots/ui-density/before/exams-768x1024.png) · [After](screenshots/ui-density/after/exams-768x1024.png) | [Before](screenshots/ui-density/before/exams-1440x900.png) · [After](screenshots/ui-density/after/exams-1440x900.png) |
| lesson | [Before](screenshots/ui-density/before/lesson-440x956.png) · [After](screenshots/ui-density/after/lesson-440x956.png) | [Before](screenshots/ui-density/before/lesson-768x1024.png) · [After](screenshots/ui-density/after/lesson-768x1024.png) | [Before](screenshots/ui-density/before/lesson-1440x900.png) · [After](screenshots/ui-density/after/lesson-1440x900.png) |
| login | [Before](screenshots/ui-density/before/login-440x956.png) · [After](screenshots/ui-density/after/login-440x956.png) | [Before](screenshots/ui-density/before/login-768x1024.png) · [After](screenshots/ui-density/after/login-768x1024.png) | [Before](screenshots/ui-density/before/login-1440x900.png) · [After](screenshots/ui-density/after/login-1440x900.png) |
| practice | [Before](screenshots/ui-density/before/practice-440x956.png) · [After](screenshots/ui-density/after/practice-440x956.png) | [Before](screenshots/ui-density/before/practice-768x1024.png) · [After](screenshots/ui-density/after/practice-768x1024.png) | [Before](screenshots/ui-density/before/practice-1440x900.png) · [After](screenshots/ui-density/after/practice-1440x900.png) |
| profile | [Before](screenshots/ui-density/before/profile-440x956.png) · [After](screenshots/ui-density/after/profile-440x956.png) | [Before](screenshots/ui-density/before/profile-768x1024.png) · [After](screenshots/ui-density/after/profile-768x1024.png) | [Before](screenshots/ui-density/before/profile-1440x900.png) · [After](screenshots/ui-density/after/profile-1440x900.png) |
| question-bank | [Before](screenshots/ui-density/before/question-bank-440x956.png) · [After](screenshots/ui-density/after/question-bank-440x956.png) | [Before](screenshots/ui-density/before/question-bank-768x1024.png) · [After](screenshots/ui-density/after/question-bank-768x1024.png) | [Before](screenshots/ui-density/before/question-bank-1440x900.png) · [After](screenshots/ui-density/after/question-bank-1440x900.png) |
| question-editor | [Before](screenshots/ui-density/before/question-editor-440x956.png) · [After](screenshots/ui-density/after/question-editor-440x956.png) | [Before](screenshots/ui-density/before/question-editor-768x1024.png) · [After](screenshots/ui-density/after/question-editor-768x1024.png) | [Before](screenshots/ui-density/before/question-editor-1440x900.png) · [After](screenshots/ui-density/after/question-editor-1440x900.png) |
| student-dashboard | [Before](screenshots/ui-density/before/student-dashboard-440x956.png) · [After](screenshots/ui-density/after/student-dashboard-440x956.png) | [Before](screenshots/ui-density/before/student-dashboard-768x1024.png) · [After](screenshots/ui-density/after/student-dashboard-768x1024.png) | [Before](screenshots/ui-density/before/student-dashboard-1440x900.png) · [After](screenshots/ui-density/after/student-dashboard-1440x900.png) |
| student-import | [Before](screenshots/ui-density/before/student-import-440x956.png) · [After](screenshots/ui-density/after/student-import-440x956.png) | [Before](screenshots/ui-density/before/student-import-768x1024.png) · [After](screenshots/ui-density/after/student-import-768x1024.png) | [Before](screenshots/ui-density/before/student-import-1440x900.png) · [After](screenshots/ui-density/after/student-import-1440x900.png) |
| students | [Before](screenshots/ui-density/before/students-440x956.png) · [After](screenshots/ui-density/after/students-440x956.png) | [Before](screenshots/ui-density/before/students-768x1024.png) · [After](screenshots/ui-density/after/students-768x1024.png) | [Before](screenshots/ui-density/before/students-1440x900.png) · [After](screenshots/ui-density/after/students-1440x900.png) |
| teacher-dashboard | [Before](screenshots/ui-density/before/teacher-dashboard-440x956.png) · [After](screenshots/ui-density/after/teacher-dashboard-440x956.png) | [Before](screenshots/ui-density/before/teacher-dashboard-768x1024.png) · [After](screenshots/ui-density/after/teacher-dashboard-768x1024.png) | [Before](screenshots/ui-density/before/teacher-dashboard-1440x900.png) · [After](screenshots/ui-density/after/teacher-dashboard-1440x900.png) |

### Opened action-menu evidence

Twenty additional screenshots capture Admin/Teacher menus with long synthetic labels at every viewport. The mobile and desktop examples were inspected visually in addition to keyboard/bounds assertions.

| Viewport | Admin | Teacher |
|---|---|---|
| 320x568 | [Menu](screenshots/ui-density/after/menu-admin-320x568.png) | [Menu](screenshots/ui-density/after/menu-teacher-320x568.png) |
| 375x667 | [Menu](screenshots/ui-density/after/menu-admin-375x667.png) | [Menu](screenshots/ui-density/after/menu-teacher-375x667.png) |
| 390x844 | [Menu](screenshots/ui-density/after/menu-admin-390x844.png) | [Menu](screenshots/ui-density/after/menu-teacher-390x844.png) |
| 414x896 | [Menu](screenshots/ui-density/after/menu-admin-414x896.png) | [Menu](screenshots/ui-density/after/menu-teacher-414x896.png) |
| 440x956 | [Menu](screenshots/ui-density/after/menu-admin-440x956.png) | [Menu](screenshots/ui-density/after/menu-teacher-440x956.png) |
| 768x1024 | [Menu](screenshots/ui-density/after/menu-admin-768x1024.png) | [Menu](screenshots/ui-density/after/menu-teacher-768x1024.png) |
| 1024x768 | [Menu](screenshots/ui-density/after/menu-admin-1024x768.png) | [Menu](screenshots/ui-density/after/menu-teacher-1024x768.png) |
| 1280x800 | [Menu](screenshots/ui-density/after/menu-admin-1280x800.png) | [Menu](screenshots/ui-density/after/menu-teacher-1280x800.png) |
| 1440x900 | [Menu](screenshots/ui-density/after/menu-admin-1440x900.png) | [Menu](screenshots/ui-density/after/menu-teacher-1440x900.png) |
| 1920x1080 | [Menu](screenshots/ui-density/after/menu-admin-1920x1080.png) | [Menu](screenshots/ui-density/after/menu-teacher-1920x1080.png) |

## Verification — 2026-11-30 to 2026-12-01

| Check | Result |
|---|---|
| ESLint | Passed |
| TypeScript / Vite production build | Passed (`npm run build` runs `tsc -b`) |
| Vitest | **222 passed**, 17 files |
| Real API/PostgreSQL E2E | **30 passed**, isolated database cleanup verified |
| Responsive regression | **293 passed**, 27 intentional screenshot-only skips; final full run on 2026-12-01 |
| Dedicated visual capture | **9 passed**, 54 before and 54 after images |
| Open action-menu capture | 20 additional images across all ten viewports |
| actionlint / git diff --check | Passed |
| Backend suite | Not rerun: no backend changes; prior 153-test baseline remains documented separately |

Responsive coverage is 29 interaction cases × ten viewports plus three legacy screenshot cases = 293 passes. The 27 skipped cases are duplicate legacy screenshot captures outside their designated 390px viewport; no business test is skipped. The final full run used frozen UI source, four workers and zero retries. An earlier full run had one geometry failure at 1024px (292 pass); it was fixed and the entire suite rerun, not just the failed assertion. The resumption followed a temporary automatic-approval service quota interruption; no sandbox restriction was bypassed.

Commands from `frontend/`:

```sh
npm run lint
npm run build  # tsc -b, then Vite production build
npm test -- --run
npm run test:e2e
DENSITY_MENU_SCREENSHOTS=1 npx playwright test -c playwright.responsive.config.ts --workers=4
UI_SCREENSHOT_SET=ui-density UI_CAPTURE=after npx playwright test -c playwright.visual.config.ts
```

Real API E2E uses an isolated PostgreSQL 18 Docker service, generated credentials and a unique disposable database; cleanup is verified. Concurrent browser suites use separate output directories so a root Playwright cleanup cannot delete another run's artifacts. No development or production database is used.

Existing business assertions remain: only intentional zero-selection presentation and desktop geometry expectations changed, with explicit unchecked-selection assertions added. Row actions are opened through the visible ellipsis before existing confirmation/status assertions. Two added unit tests cover retained child state and loading locks; three new browser cases run per viewport for Admin/Teacher keyboard/focus/bounds and measured density/contextual controls.

The original desktop 44px checkbox-label check now asserts 32px at desktop and 44px below 1024px; the actual checkbox is 17px on desktop. This is the specified desktop density change, not removal of the mobile touch guarantee. Normal-row height is tested with readable fixture data; long-label tests still exercise expansion and overflow.

## Footprint

No framework, dependency, external font or new data request was added. The final production assets total 998,175 bytes of JavaScript (337,508 bytes gzip per-file) and 50,028 bytes CSS. The preceding redesign baseline was 994,319 / 336,115 / 45,565 bytes respectively: gzipped JavaScript increases by 1,393 bytes (0.41%). These totals include lazy routes, not only initial-page transfer.

## Accessibility and remaining limitations

The existing accessible palette remains: body text on white 17.85:1, secondary 7.58:1, muted on canvas 4.55:1, white on primary 5.17:1 and input boundary 3.21:1. Focus indicators, labels, semantic button/link behavior, non-color status text and reduced-motion rules remain. This is not a full independent WCAG audit.

Validation uses local Chromium emulation. Physical iPhone Safari/Android Chrome, virtual keyboards/native pickers and VoiceOver/TalkBack need manual release review. Browser checks include ten existing viewports (320, 375, 390, 414, 440, 768, 1024, 1280, 1440 and 1920px widths), resizing, landscape and reduced-height dialogs. Wide tables remain bounded horizontal scrollers; long content can legitimately make rows taller than 52px.

Hosted CI/GHCR, push, merge and deployment were not performed by this task. Existing release prerequisites remain.

## Changed components and files

- `components/ui`: Button, Badge, DataTable, FilterToolbar, new ActionMenu and focused tests.
- `styles/index.css`: shared density tokens, desktop controls/table/spacing and touch-preserving rules.
- `features/bulk`, `features/classrooms`: contextual selection bars, shared statuses, import trigger placement.
- `features/admin/components/TeacherTable`, `features/teacher/components/ChapterActions`, `features/teacher/pages/StudentsPage`: action hierarchy, badge reuse and header grouping.
- Unit/browser test helpers and specs: visible action-disclosure interactions, selection reset and keyboard/geometry checks.
- This report, README and `docs/screenshots/ui-density/`: reviewed evidence and verification results.
