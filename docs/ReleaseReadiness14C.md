# Phase 14C — Integration and release readiness

Audit date: 2026-11-25. **Not ready to start Phase 13D.** Local regressions pass, but the responsive branches have not been integrated or checked on GitHub. Published images currently match the older `origin/main`, not the responsive candidate. No push, merge, workflow dispatch, publication, release tag or deployment was performed.

## Git audit and integration sequence

`git fetch origin --prune` completed. Initial working tree was clean. Current branch is `feature/teacher-admin-mobile-responsive`; its committed Phase 14B tip is `0e0dc497d05c980b0da0a3084f2e08affba1ffa5`. All Phase 14B work is committed:

| Commit | Scope |
|---|---|
| `3175cc2` | Student responsive foundation; tip of `feature/student-mobile-responsive` |
| `56f39af` | Voluntary authenticated password changes |
| `5a0e7ae` | Teacher/Admin responsive layouts |
| `2bf7df9` | Teacher/Admin responsive and real API coverage |
| `0e0dc49` | Phase 14B audit and screenshots |

Remote main remains `302c098765f57c38e9c031ad2a7cb12145a79dc7`. Phase 13C commit `5f1214a` is its ancestor, merged by [PR #2](https://github.com/vinhphuc2903/SLES/pull/2) on November 18. Local `main` remains `07c7184`; it was not reset or advanced. Neither responsive branch exists on origin, and the public PR listing contains only closed PRs #1 and #2.

Student has exactly one commit beyond origin/main's shared ancestry, with 36 changed files. Teacher/Admin adds the four commits above (40 files). The feature diffs contain no new Docker changes. Phase 13C is already shared history, not new feature work. Phase 14C commit `07a1814` adds security assertions to existing E2E case 21; the companion readiness commit updates this report and README; these readiness changes are recorded separately from the original Phase 14B commits and still require review before publishing the candidate.

### PR 1 — prepared locally, not opened

- Source: `feature/student-mobile-responsive`; target: `main`.
- Title: `feat(web): optimize Student Portal for mobile`.
- Body: “Improve Student Portal layouts, accessible dialogs, bounded tables, question navigation, sticky exam controls and long-content handling across six viewports. Add synthetic responsive browser coverage and Before/After evidence. Preserve existing practice/exam persistence and deadlines. The integrated local candidate passes the Phase 14C regression matrix; this PR still requires its own hosted checks.”
- Prefer a normal merge commit so `3175cc2` becomes an ancestor of main. A maintainer must review and merge; no automatic merge is configured by this task.

### PR 2 — only after PR 1 merges

- Source: `feature/teacher-admin-mobile-responsive`; target: `main`.
- Title: `feat(web): improve Teacher/Admin mobile layouts and password changes`.
- Body: “Add Teacher/Admin responsive forms, tables, touch targets and all five bulk-operation flows. Allow voluntary password changes with a fresh session while preserving forced-change behavior. Add six-viewport coverage, real API password/session assertions and release-readiness evidence. No backend business rules or database schema change. See docs/ReleaseReadiness14C.md for local results and outstanding hosted/device checks.”
- Before opening/integrating PR 2: fetch again; verify `git merge-base --is-ancestor 3175cc2 origin/main`; inspect `git log origin/main..feature/teacher-admin-mobile-responsive` and `git diff origin/main...feature/teacher-admin-mobile-responsive`. Require that the diff contains only Phase 14B plus reviewed Phase 14C changes, with no repeated Student/Docker changes.
- If PR 1 is squash-merged, the ancestry check will fail even when its content is present. Do not force-push or rebase the published source branch. Prepare a **new** branch from the updated origin/main and cherry-pick only `56f39af`, `5a0e7ae`, `2bf7df9`, `0e0dc49`, plus the eventual Phase 14C commits; review conflicts/diff and rerun checks. Use that replacement PR source after agreeing the name with the maintainer. The original branch/history remains intact. Keeping the exact original PR 2 source name with clean linear history would otherwise require a history rewrite, which is prohibited.
- A main merge triggers Docker publication in the existing workflow. Any later authorization to merge must account for that side effect; no merge or dispatch was performed here.

## Local verification

All results below are from local macOS/Chromium, not hosted Actions. Tests exercised the committed Phase 14B candidate plus the strengthened Phase 14C password assertions. The real API test count remains 21.

| Check | Result |
|---|---|
| .NET restore / Release build | Passed; 0 warnings/errors |
| Backend xUnit + real PostgreSQL | **136 passed, 0 skipped** |
| Required PostgreSQL TRX verifier | All three required integration tests passed |
| Vitest, `--maxWorkers=2` | **201 passed**, 14 files |
| Real API/PostgreSQL Playwright | **21 passed**, including strengthened case 21 |
| Responsive Playwright, two workers | **123 passed**, 15 intentional screenshot-only skips; 5.1 minutes |
| TypeScript + Vite production build | Passed |
| ESLint | Passed |
| actionlint v1.7.12 | All workflow files passed |
| `git diff --check` | Passed |
| README/readiness local documentation links | 32 checked; zero missing targets |

Responsive checks cover 320×568, 375×667, 390×844, 414×896, 768×1024 and 1440×900. Each viewport runs 15 Teacher/Admin and five Student interaction cases. Three screenshot cases run only at 390px. No business tests were skipped or weakened. Existing [Student](StudentMobileResponsive.md) and [Teacher/Admin](TeacherAdminResponsiveAudit.md) evidence is preserved.

Backend/API checks used disposable PostgreSQL 18 Docker services, generated temporary CI credentials and UUID databases. The verifier checked the real integration cases; E2E database cleanup was checked before removing each owned service/container volume. No development database was accessed. The initial complete run passed; the backend/API suite was rerun successfully after adding real current-password, short-password, old-refresh and old-access assertions. CLI binaries were downloaded into `/tmp/sles14c-tools` from official releases with published SHA256 verification; no project dependencies changed.

## Password-change security review

| Concern | Evidence / behavior |
|---|---|
| Current password | `AuthService.ChangePasswordAsync` verifies the password hash before mutation. Real API assertion: wrong current password returns 401. |
| New-password validation | Controller rejects blank/current missing or new passwords shorter than 12 characters. Real API assertion: short new password returns 400. |
| Refresh revocation | All non-revoked refresh rows for that user are revoked, then the password is saved. Controller deletes the refresh cookie. An independently established old refresh session returns 401 after the browser changes the password. |
| Existing access tokens | **No immediate JWT revocation.** An old, still-valid access token returns 200 at `/api/auth/me` after password change. JWT lifetime validation uses zero clock skew; default access lifetime is 15 minutes (configuration can override it). No token-version/security-stamp blacklist is configured. Endpoint-specific active-account checks remain separate. |
| Voluntary flow | UI removes the incorrect redirect, clears old access/query state and logs in through the existing endpoint with the new password held in memory. Real test confirms profile access after reload, old-password login 401 and new-password login success. |
| Forced flow | Existing E2E case 02 and component/responsive tests retain forced-change handling and return to login; no automatic fresh login in that branch. |
| Login fails after change | Component tests and six-viewport fixtures verify a distinct “password changed, login required” outcome, clear local session, return to login and do not resend the successful PUT. |
| Duplicate requests | Browser case 21 counts exactly one successful voluntary PUT. Component tests lock submit/cancel while pending; responsive tests verify the renewal-failure path does not repeat PUT. Negative API validation probes are deliberate independent requests. |
| Logs/secrets | Reviewed auth code has no password/token logging or request-body logger. Test assertions use HTTP statuses rather than echoing token responses. E2E process-error output masks generated secrets. Retained failure traces may contain synthetic auth headers/password fields; keep diagnostic artifacts access-controlled and never treat them as production-safe public logs. |

The review does not certify immediate logout on other devices. Such devices lose refresh capability, but existing bearer tokens may remain usable until expiry. No authentication policy or backend behavior was changed to hide that limitation.

## Hosted GitHub Actions evidence

GitHub CLI v2.105.0 is installed temporarily, but `gh auth status` reports **not logged in**. `gh run list` cannot run without authentication. Public REST was used as a read-only fallback; the requested authenticated CLI/artifact review remains incomplete. No credentials were printed or requested in chat. Authentication can be completed locally with `/tmp/sles14c-tools/gh auth login`.

Actual successful runs for **origin/main revision `302c098`**:

| Workflow | Hosted result |
|---|---|
| Backend CI | [44341805344](https://github.com/vinhphuc2903/SLES/actions/runs/44341805344): success |
| Frontend CI | [44341805468](https://github.com/vinhphuc2903/SLES/actions/runs/44341805468): success |
| E2E CI | [44341805496](https://github.com/vinhphuc2903/SLES/actions/runs/44341805496): success |
| Docker Build & Publish | [44341805447](https://github.com/vinhphuc2903/SLES/actions/runs/44341805447): success |

The successful Docker run's API and web jobs both passed “SBOM and vulnerability reports” and “Reject fixable HIGH and CRITICAL vulnerabilities”; publication and digest-reference upload also succeeded. Public artifact metadata confirms `container-reports-api` (14443498628), `container-reports-web` (14444730955), and `published-image-digests` (14444631438). Reports expire November 25 at approximately 16:01 UTC; published references expire December 18. SBOM generation/upload is evidenced by job results and artifact metadata, but **archive contents have not been downloaded/validated (download API returned HTTP 401)** without authenticated access. Do not claim an inspected SBOM inventory from metadata alone.

A later-listed run for **revision `5f1214a`**, [44341811211](https://github.com/vinhphuc2903/SLES/actions/runs/44341811211), failed both OCI builds with the public annotation `failed to reserve cache: cache write denied: token has no writable scopes`. Trivy/SBOM steps and publish were skipped; no reports were uploaded. This is a build-cache authorization failure, not a passing security scan or a vulnerability finding. Its separate Backend/Frontend/E2E runs succeeded. Investigate cache scope with authenticated logs and on the eventual PR runs; do not disable security/test gates or change Docker behavior speculatively.

**Neither responsive branch nor the current candidate has hosted CI evidence.** Older main successes cannot satisfy their release gate. After authorized pushes and sequential reviewed integration, verify standalone and Docker-reused tests, both scans, artifact contents and publication at the exact resulting main SHA.

## GHCR evidence

Both repositories exist and permit anonymous tag listing, manifest and configuration-blob downloads. HEAD requests also returned HTTP 200 for all eight API and twelve web layers, establishing anonymous layer-read permission from this machine; complete layer filesystems were not downloaded or executed. Administrative visibility/ACL settings and the future deployment server's network/pull access are not independently verified. OCI labels report source `https://github.com/vinhphuc2903/SLES`, architecture `amd64`, and full revision `302c098765f57c38e9c031ad2a7cb12145a79dc7` for both images. Manifest digests were computed from downloaded manifest bytes.

| Image | Published tags | Manifest digest |
|---|---|---|
| `ghcr.io/vinhphuc2903/sles-api` | `main`, `sha-302c098765f5` | `sha256:a06de057b623e7eb9aff9a58452449971a8578770da96d4bfe22f97a20c10029` |
| `ghcr.io/vinhphuc2903/sles-web` | `main`, `sha-302c098765f5` | `sha256:63ddc94eb7c17e207b58bdb565145216d5dbc6656689d707285b9d73ea961a8a` |

The two tags resolve to the same respective digest for each image. No responsive-candidate SHA tag is present. These are verified **old-main references**, not approved Phase 14C deployment references. No new image was published or release tag created. Repeat digest/revision checks and artifact cross-checks for the final integrated revision; never deploy a mutable `main` tag without recording its resolved digest.

## Manual device checklist — not yet executed

Record device/model, OS/browser version, source SHA, orientation, expected/actual behavior and screenshots for each item.

- [ ] iPhone Safari: 320/375/390-class widths where supported; portrait and landscape, browser toolbar expanded/collapsed, safe areas and rotation without losing selection/answers.
- [ ] Android Chrome: small and large phone, portrait/landscape, browser chrome changes and Android back navigation.
- [ ] Virtual keyboards: login/password, long Student/Teacher/Admin forms, search and Markdown editor; focused fields and submit/cancel stay reachable, no unwanted zoom, validation text wraps.
- [ ] Native date/time inputs: create/edit exam schedule, cancel picker, local-time display, narrow forms; compare saved values without changing existing timezone rules.
- [ ] File input: choose/cancel an actual `.xlsx`, preview long errors, retry invalid file, confirm import once; verify real workbook processing separately from synthetic responsive fixtures.
- [ ] Student exam/practice: sticky timer and submit bar with keyboard and browser chrome, bottom safe area, navigation drawer, reload/resume, portrait/landscape while answering, final confirmation and results.
- [ ] Bulk management: all five operations, table swipe and rightmost actions, row/select-all touch targets, resize/pagination/filter reset, long partial-failure messages and no duplicate requests.
- [ ] Dialogs: long content scroll, buttons reachable at reduced height, Escape/Tab/focus return with hardware keyboard, VoiceOver/TalkBack announcements and one-time password dialogs.
- [ ] Auth: voluntary success/reload, wrong current password, forced flow, offline fresh-login failure and use of the new password afterward.

## Remaining blockers and Phase 13D prerequisites

1. Review Phase 14C changes and authorize branch pushes. Prepare PR 1, obtain its hosted checks and reviewed merge, then verify ancestry and prepare PR 2. No PR was opened because the source branches are local and push is not authorized.
2. Authenticate GitHub CLI; inspect current artifacts/logs and package settings before report expiry. Recheck the cache-scope failure on actual PR checks. If artifacts expire, obtain fresh evidence through an explicitly authorized run; do not infer contents.
3. Run all required hosted checks at the final integrated main SHA. Obtain **both** GHCR images with matching revision labels and successful Trivy/SBOM/publication evidence at that SHA; verify digest references against publication artifacts.
4. Complete the physical-device checklist and resolve failures without changing business assertions. Automated Chromium emulation does not establish mobile Safari/keyboard accessibility.
5. Before Phase 13D: confirm target server amd64 compatibility and pull access, record immutable image digests, approve staging/production scope, validate DNS/TLS, provision external secrets, review migrations and backup/restore/rollback, capacity/network controls and health/smoke checks. Existing staging Compose references local image names; changing deployment configuration belongs to a separately authorized deployment phase.

**Decision: hold Phase 13D.** Existing main publication is real, but it does not contain the release candidate; hosted candidate checks, authenticated artifact review and device sign-off remain outstanding.
