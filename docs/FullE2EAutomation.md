# Phase 14QA — Full end-to-end automation

Baseline: `e0b993a`; branch: `feature/full-e2e-automation`. This phase changes tests, execution scripts, CI reporting and documentation only. No application, API, schema, grading or authorization rules change.

## Coverage matrix

| Area | Evidence | Scope |
|---|---|---|
| Connected business journey | `frontend/e2e/z-journey.spec.ts` | Admin creates year/subject/teacher; teacher changes temporary password, creates classroom, imports/enrolls student XLSX, writes lesson, imports/publishes 200 questions, publishes exam and grants classroom access; student changes password, checks classroom, reads lesson, practices, resumes, submits, takes randomized exam, cancels submission, submits, checks history/no retake; teacher reviews answers/score and closes exam; Admin checks records/totals |
| Owner isolation and auth | `frontend/e2e/y-authorization.spec.ts` | Independent fixture with two teachers and separately owned students; invalid/anonymous login, cross-teacher/cross-student access and writes, answer leakage, premature results, role restrictions, refresh/logout revocation |
| Existing functional regression | `frontend/e2e/system.spec.ts` | 30 retained cases: CRUD/status/bulk, XLSX invalid/partial/concurrent imports, grant/revoke, practice/exam persistence, lost submit response, concurrent start/save, deadlines/auto-submit, password change, classrooms/transfer/archive |
| Database upgrade and transactions | `tests/SLES.UnitTests/Integration/` | Four required PostgreSQL tests including migration 002 over existing data, enrollment races/rollback, import, permissions, difficulty upgrade and bulk relationships |
| Component behavior | Vitest | Validation, pending locks, password-change failures, action-menu keyboard/state, routing, filters/pagination and learning workspaces |
| Responsive interaction | `e2e/responsive/` | Ten viewport sizes, long labels, menu bounds/focus, dialogs, touch targets, density, classroom/bulk controls |

The new journey and isolation case each provision their own business records and can run separately with `--grep`. They do not rely on records from the legacy suite. Bootstrap Admin activation supports both a fresh database and an already activated bootstrap account. The existing 30-case serial suite still shares its seed and has internal order dependencies; those existing assertions remain intact. This is a documented legacy limitation, not a claim that every historical case can run alone.

The journey uses separate browser contexts per role, actual UI writes and real XLSX files. API authentication is used only for read-only result verification; database queries in this scenario are SELECTs. Correct exam answers are matched by fixture content, independent of randomized question/option order. Each save waits for the corresponding real HTTP response before proceeding. Submission score is independently calculated from seven correct answers out of ten. Timestamps must parse to finite values before millisecond comparisons.

## Commands

From `frontend/`, with .NET 10, Node 22, Python 3, PostgreSQL client tools, installed Chromium/FFmpeg (`npx playwright install chromium`) and restored dependencies:

```sh
npm run test:smoke       # independent isolation plus complete journey
npm run test:journey     # golden journey only, fresh database
npm run test:headed      # same journey with visible Chromium
npm run test:e2e         # original suite plus new tests
npm run test:responsive  # ten viewports, mocked synthetic responsive fixtures
npm run test:regression  # backend + required DB tests, frontend, E2E, responsive, lint/build/workflows
npm run test:report      # functional HTML report
```

`test:regression` requires `actionlint` on PATH, `SLES_TEST_POSTGRES_ADMIN` pointing to an explicitly isolated PostgreSQL 18 test server, and `SLES_E2E_PGHOST`, `SLES_E2E_PGUSER`, `PGPORT`, `PGPASSWORD` for that same server. Never provide a development/production connection. The integration tests create/drop their own UUID databases; the browser runner creates a separate `sles_e2e_<uuid>` database, applies base schema and migrations 001/002, bootstraps only Admin and starts API/Vite on assigned ports. No business database is reused. It checks PostgreSQL major version 18 and verifies database absence after cleanup.

Playwright filters/options are forwarded through the runner, e.g. `npm run test:e2e -- --grep 'Independent two-owner'`. A failed subcommand stops the regression command. Required PostgreSQL TRX results are checked explicitly and old TRX files are removed first, so skipped tests cannot pass using stale evidence. Run the journey command twice to verify consecutive fresh-database execution; the full regression runs it once to avoid duplicate work in CI.

## Reports and security

Functional HTML: `frontend/playwright-report/functional/`; JSON/JUnit: `frontend/test-results/e2e-results.json` and `e2e.xml`. Responsive output remains in separate directories. Failure traces, screenshots and video are retained, including per-role journey videos; successful journey videos are removed. Report directories are gitignored.

Diagnostics can contain generated test passwords, cookies/tokens and synthetic student data. They are sensitive despite the disposable environment: do not publish/share them, use only test credentials, and remove local reports when no longer needed. No assertions print token/password values. CI masks generated bootstrap credentials and signing keys; server-error logs redact generated secrets. Raw Playwright traces are not claimed to be secret-free. The existing GitHub artifact retention remains three days.

Existing PR/main E2E CI includes the journey and isolation case through `test:e2e`, followed by the existing responsive suite. Backend and frontend checks remain in their existing independent workflows. HTML/JUnit and failure diagnostics upload even when tests succeed, unless cancelled. The Docker publish release gate already depends on this reusable E2E workflow, so the new cases are included without a separate gate. No additional duplicate E2E workflow or dependency is introduced. The E2E job timeout is 35 minutes: the measured local functional plus responsive commands take about 22 minutes, leaving time for hosted dependency/browser installation. Hosted execution is not part of this local verification.

## Verification results

Local run on 2026-12-04, macOS host with a disposable PostgreSQL 18 Docker container. Final regression uses a generated-password LOGIN/CREATEDB role (not superuser), TCP SCRAM authentication and fresh UUID databases. No existing application database was accessed.

| Check | Actual result |
|---|---|
| Golden journey, consecutive fresh run 1 | Passed; test 38.4s, runner 47.9s; cleanup verified |
| Golden journey, consecutive fresh run 2 | Passed; test 45.2s, runner 55.4s; cleanup verified, SCRAM |
| Backend restore / Release build | Passed, 0 warnings/errors; 2.2s / 17.0s |
| Backend tests | 153 passed, 0 failed/skipped; command 19.7s |
| Required PostgreSQL verifier | All four integration tests passed, including migration 002 |
| ESLint / TypeScript + Vite build | Passed; 6.2s / 6.2s |
| Vitest | 222 passed in 17 files; command 21.1s |
| Functional E2E | 32 passed, 0 failed/skipped/flaky, 0 retries; Playwright 119.2s, command 128.9s; cleanup verified |
| Responsive | 293 passed, 27 intentional duplicate screenshot skips, 0 failures/retries; ten viewports, one worker; 1188.1s |
| Failure cleanup | Intentional nonexistent Playwright project: exit 1, database absence verified; runner 9.0s |
| Independent authorization with retained-cookie replay | Targeted final assertion rerun passed on a fresh database; 11.2s, runner 22.4s; cleanup verified |
| Python compile / actionlint / git diff --check | Passed |
| One-command regression | Passed, exit 0; 1389.5s (23m 9.5s) |

All browser retries are disabled. After the 32-case functional run, the logout assertion was strengthened to replay the retained refresh cookie; that entire independent case was rerun successfully, followed by TypeScript and lint. Unchanged expensive suites were not repeated. During targeted development, one run was interrupted to correct the grade locator; subsequent failures exposed test-code issues (dialog settling, incorrect chapter read endpoint, waiting for the exact answer save rather than an already visible sync label, and a nonexistent soft-delete column in the subject count query). These were corrected without changing product code or weakening assertions. The two consecutive successful journey runs occurred after these corrections. No product defect has been established by these runs. Final results were reviewed on 2026-12-05. A final query found zero remaining `sles_%` databases; the owned PostgreSQL container and temporary credential file were removed.

## Limitations

- Legacy serial E2E cases retain internal shared-state dependencies; new cases are independent.
- Browser checks use Chromium, not physical iPhone Safari/Android Chrome or screen readers.
- Responsive tests use synthetic mocked responses; the golden journey uses real HTTP/PostgreSQL.
- SIGTERM/SIGINT and ordinary failures execute cleanup; uncatchable SIGKILL/host failure still requires the disposable server/container lifecycle as the final cleanup boundary.
- Existing issued JWTs are not immediately invalidated by password changes; refresh sessions are revoked. Existing password tests assert this behavior.
- Physical device testing, hosted Actions/GHCR verification and deployment remain outside this task. No push, merge or deploy is performed.
