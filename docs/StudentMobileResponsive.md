# Student Portal — Responsive UI audit

Date: 2026-11-19. Branch: `feature/student-mobile-responsive`, based on the existing Phase 13C branch. No API, schema, grading, deadline calculation or answer persistence rules were changed.

## Audit and implemented fixes

| Screen/component | Finding and change |
|---|---|
| Login | Password toggle could overlap entered text; reserved input padding and a 44px toggle target. Dynamic viewport height; inputs use 16px on mobile. |
| Dashboard, subjects, chapters | Unbroken names could expand cards/grid and page headings. Constrained intrinsic widths, allowed wrapping, kept desktop heading sizes and expanded link touch targets in Student Portal. |
| Lesson reader | Wide Markdown code/tables/images needed local containment. Images scale; code and tables scroll within their own boundaries, without scrolling the entire article horizontally. |
| Practice setup | Start/history actions no longer rely on inline left margins at small widths. |
| Practice/exam workspace | Answer labels remain full-area targets; radios have visible 20px controls. Long question/answer content wraps. The shared question navigator starts collapsed below 1280px, has 44px buttons and a bounded scrolling area (especially important for 200 questions). |
| Question navigation | Previous/next and numbered navigation focus/scroll to question content. Presentation changes do not remount attempts or reset selections on resize. |
| Exam timer and submit | One existing timer is displayed in a compact sticky strip below the header, visible from initial load even with long exam metadata. Submit stays in a bottom bar with safe-area padding; existing confirmation, pending-save guards and submission locks are retained. |
| Results and history | Long result text wraps; action rows wrap. History tables retain desktop layout with a bounded, labeled, keyboard-focusable horizontal scroll region. |
| Profile | Long names wrap and avatar does not collapse. |
| Menu/dialogs | Mobile navigation reuses the shared modal: Escape, focus trapping/restoration, scroll lock, bounded height and internal scrolling. Confirmation action rows wrap. |
| Shared feedback/search/pagination | Checked loading, empty and long error messages; search input cannot exceed available width and mobile pagination targets are 44px. |

The student does not have a separate question-bank browse route. Questions are exposed in practice, exams and answer review; no teacher-only bank was exposed or new endpoint added.

## Changed files

- Shared layout/UI: `frontend/src/components/layout/{AppLayout,Header}.tsx`; `frontend/src/components/ui/{Card,Dialog,ConfirmationDialog,DataTable,Field,PageHeader,Pagination}.tsx`; `frontend/src/styles/index.css`.
- Student UI: `features/student/components/QuestionNavigation.tsx`, `practice/{PracticeStart,PracticeWorkspace}.tsx`, `exams/{ExamPages,ExamResult,ExamWorkspace}.tsx`, `learning/LearningPages.tsx` (all under `frontend/src/`).
- Supporting forms: `features/auth/pages/LoginPage.tsx`, `features/shared/pages/ProfilePage.tsx`, `features/teacher/management/ui.tsx` (shared search input).
- Browser coverage/config: `frontend/e2e/responsive/{fixture,mobile.spec}.ts`, `frontend/playwright.responsive.config.ts`, existing `playwright.config.ts`, `tsconfig.node.json`, `package.json`, `.github/workflows/e2e-ci.yml`.
- Documentation: this report, `README.md`, `docs/CI.md`, and six PNGs under `docs/screenshots/student-mobile/`.

## Scope of verification

Playwright Chromium runs with touch enabled at **320×568, 375×667, 390×844, 414×896, 768×1024 and 1440×900**. Stateful API fixtures use long unbroken names/questions/options, a wide Markdown table, code block and oversized image. The browser uses the actual frontend components/router; responses are synthetic. These tests complement, rather than replace, the real API/PostgreSQL E2E suite.

At each viewport the suite checks:

1. Login → dashboard → subject → chapter/lesson, mobile menu and profile; document overflow and contained Markdown content.
2. Start practice → tap a label → save → resize and return → next/previous/numbered navigation → cancel submit → confirm submit → result → history → result.
3. The same exam flow, including timer visibility and exactly one submission after confirmation.
4. Shared loading, empty, error and retry UI through the subject list.
5. Login/form validation → forced password change with a reduced-height viewport → login → cancel logout → confirm logout.

Assertions include document width, navigation area height, selected-answer persistence, submission counts and actual interaction with the controls. The 1440px project exercises desktop layout and workflows; no pixel-perfect desktop baseline is claimed.

The existing 20 E2E cases exercise real API permissions, auth, practice/exam submission, histories, Excel import and bulk management against a disposable PostgreSQL container. The container and UUID databases were removed afterward. The development database was not used.

## Screenshots at 390×844

Actual Chromium captures with the same synthetic long-content fixture; no generated mockups. Before captures were taken before production-source edits. They intentionally stress overflow with unusually long names.

| Screen | Before | After |
|---|---|---|
| Dashboard | [Before](screenshots/student-mobile/before-dashboard-390.png) | [After](screenshots/student-mobile/after-dashboard-390.png) |
| Lesson | [Before](screenshots/student-mobile/before-lesson-390.png) | [After](screenshots/student-mobile/after-lesson-390.png) |
| Exam | [Before](screenshots/student-mobile/before-exam-390.png) | [After](screenshots/student-mobile/after-exam-390.png) |

## Run locally and in CI

```bash
cd frontend
npm run lint
npm run build
npm test -- --run --maxWorkers=2
npx playwright install chromium
npm run test:responsive
# Real backend suite, with isolated PostgreSQL settings as documented in CI.md:
npm run test:e2e
```

The responsive runner starts its own loopback Vite server on port 5187, rejects unexpected API requests and requires no database or credentials. Routine responsive runs store captures under `test-results/responsive/` and do not overwrite the review screenshots. To refresh the After review captures deliberately, run `UPDATE_MOBILE_SCREENSHOTS=1 npm run test:responsive -- --project=390x844 --grep "capture representative"`. The regular E2E configuration excludes the fixture suite. The existing E2E workflow runs the responsive suite after real API tests and uploads failure diagnostics through the existing artifact step. No dependencies were added.

## Results and limitations

- Frontend lint and TypeScript/Vite build passed.
- Existing Vitest suite: **193 passed** (2 workers).
- Real API/PostgreSQL Chromium E2E: **20 passed**, cleanup verified.
- Responsive suite: **30 flow checks across six viewports plus one screenshot test**. Five intentional skips are the screenshot test at non-390px viewports, not skipped business flows.
- Workflow actionlint and whitespace checks passed.
- Real iOS/Android software keyboards, browser address-bar animation, device safe-area insets and Safari/WebKit have **not** been verified on physical devices. Reducing viewport height verifies scrollability/reachability but does not emulate a native keyboard. These remain manual release checks.
- Existing functional limitation: `/change-password` redirects non-forced users back to `/profile`, although profile offers a change-password link. This pre-existing rule was preserved to honor the no-business-logic-change requirement. The tested password flow uses `mustChangePassword=true`.
- Loading/empty/error coverage uses shared components and the subject list; it is not an exhaustive combination of every network state on every route.
- No GitHub-hosted run, push or deployment was performed.

### Phase 14B follow-up

The voluntary password-change redirect noted above is resolved by [Teacher/Admin responsive work](TeacherAdminResponsiveAudit.md). Forced password changes retain their login requirement; voluntary changes establish a fresh session through the existing login endpoint. The dated Phase 14A results above remain historical.
