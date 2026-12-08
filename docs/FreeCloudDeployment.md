# Phase 13D.1 — Free cloud deployment assessment

Assessed **2026-12-07**. Assessment only: no service provisioned, paid plan enabled, application changed, database accessed or regression rerun. **Recommendation: conditional GO for an isolated, supervised pilot after the gates below; NO-GO for deployment now or high-stakes timed exams on unmeasured Free infrastructure.** Provider facts are linked; sizing and proposed changes are engineering assumptions, not measured capacity.

## 1. Verified repository/release state

After fetching, local `main` and `origin/main` both equal `0ba62d2f695bbe01078fcc6fe9d6e12af84e9095` ([PR #5](https://github.com/vinhphuc2903/SLES/pull/5)). Working tree was clean before this report. Reused [Phase 14QA evidence](FullE2EAutomation.md): 700 local passes (153 backend + 222 Vitest + 32 functional E2E + 293 responsive), 27 screenshot-only skips; journey twice; regression 23m09.5s. This does not prove cloud compatibility or concurrent capacity.

| Hosted evidence for this main SHA | Status |
|---|---|
| [Backend CI](https://github.com/vinhphuc2903/SLES/actions/runs/47459794043) / [Frontend CI](https://github.com/vinhphuc2903/SLES/actions/runs/47459794004) | Success |
| [E2E CI](https://github.com/vinhphuc2903/SLES/actions/runs/47459794012) | Failure; previous job inspection identified responsive failure after functional E2E succeeded |
| [Docker Build & Publish](https://github.com/vinhphuc2903/SLES/actions/runs/47459794099) | Failure; previous job inspection identified Web Trivy gate failure, API scan success, publication skipped |

Public GHCR pulls still resolve `main` to **older revision `302c098765f57c38e9c031ad2a7cb12145a79dc7`**, not current main:

```text
sles-api sha256:a06de057b623e7eb9aff9a58452449971a8578770da96d4bfe22f97a20c10029
sles-web sha256:63ddc94eb7c17e207b58bdb565145216d5dbc6656689d707285b9d73ea961a8a
```

Do not deploy those mutable tags as the Phase 14QA release. Resolve failures without bypassing gates, then require approved digest(s), SBOM/security reports and matching OCI revision. Detailed GitHub logs previously returned 403 without CLI authentication; no CVE/root cause is inferred here.

## 2. Recommended architecture and free limits

```text
Browser → HTTPS <pilot>.pages.dev
           ├─ React static files: Pages CDN
           └─ /api/*: thin Pages Function → HTTPS Render .NET 10 API
                                            └─ verified TLS → Neon PostgreSQL 18
GitHub required checks + security gates → immutable GHCR API digest
                                      → matching static assets + Pages Function deployment
```

The edge function only proxies HTTP; it does not reimplement SLES or replace PostgreSQL with D1. Pages cannot run the Nginx Docker image. Prefer extracting static files from the approved Web image, then deploying them with the versioned Function through Wrangler; alternatively build static files from the same exact approved commit and lockfile and record a checksum. Existing Web scan failure remains a release blocker even though Pages does not execute Nginx.

| Service | Verified free allowance / consequence |
|---|---|
| Cloudflare Pages | 500 builds/month, one concurrent build, 20-minute build timeout; 20,000 files and 25 MiB per asset. [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) |
| Pages Functions | Shares Workers Free's 100,000 requests/day (reset UTC); static requests are free/unlimited. Route only API traffic into Functions. [Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/) |
| Edge runtime | 10 ms CPU/request, 128 MB/isolate, 50 subrequests/request. Network waiting is not CPU work; stream bodies rather than buffer Excel/JSON. Free request body ceiling is 100 MB, but retain SLES's smaller endpoint limits. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Render Free | 0.1 CPU, 512 MB. [Compute plans](https://render.com/docs/compute-plans). 750 instance-hours/workspace/month; idle sleep after 15 minutes, wake about one minute; ephemeral disk, no persistent disk; Free is not recommended for production. [Free services](https://render.com/docs/free) |
| Render Hobby | 5 GB outbound/month, counting API responses and outbound database traffic; with a payment method, extra public egress costs $0.15/GB; without one, services suspend at quota. [Bandwidth](https://render.com/docs/outbound-bandwidth). 500 Starter pipeline minutes/month; prefer prebuilt GHCR images. [Build pipeline](https://render.com/docs/build-pipeline) |
| Neon Free | $0, 100 projects; 100 CU-hours/project/month; 1 GB storage/project; 10 included branches; 5 GB public transfer/project; compute up to 2 CU; sleep after 5 idle minutes. Restore history up to 6 hours or 1 GB of changes; one snapshot. [Current pricing](https://neon.com/pricing) |
| GitHub | Standard hosted Actions runners for public repositories are free; larger runners are not. [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions). GHCR container storage/bandwidth currently free; avoid assuming Actions artifacts/cache are unlimited. [Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages) |

**PostgreSQL 18:** Neon's official [PG18 announcement](https://neon.com/blog/postgres-18) explicitly offers it on Free, but retains preview wording. Availability is verified; current GA designation/availability in the intended account and region is **not** established by that dated announcement. Confirm the version selector and `SHOW server_version_num` on the future isolated project. Do not silently select 17 or 19; if 18 is unavailable, this architecture is blocked.

**Cost estimate (assumption): $0/month**, using provider hostnames, existing operator backup storage, one Free API and a Free database, within all quotas. Custom domain registration, paid backup storage and paid compute are excluded. Do not attach billing/enable auto-upgrades to make a quota failure disappear. Render documents that no-payment-method accounts pause builds/suspend traffic instead of charging overage ([FAQ](https://render.com/docs/faq)); confirm actual account settings before provisioning. Budget alerts alone are not a spending cap.

Illustrative budget, not a capacity result: 30 learners × 250 API calls × 2 sessions/day = 15,000 calls/day; at 5 KiB mean API response and 22 days ≈1.6 GiB/month before imports, admin traffic, database traffic and retries. Measure actual 200-question payloads. Neon 0.25 CU × 8 active hours × 22 days = 44 CU-hours; always-active 0.25 CU × 744 hours = 186 CU-hours, above Free. Health polling and backups can prevent sleep. Stop admissions before quotas are exhausted; do not spread one workload across accounts/projects to evade limits.

## 3. Same-origin proxy and authentication design

Keep `VITE_API_BASE_URL` empty so existing `/api/...` calls remain same-origin. Do not point browsers at `onrender.com`: that changes cookie/CORS behavior. A Pages `_redirects` rule cannot proxy to an external host ([redirect limitations](https://developers.cloudflare.com/pages/configuration/redirects/)); use a small `functions/api/[[path]].ts` handler and `_routes.json` including `/api` and `/api/*` only ([routing](https://developers.cloudflare.com/pages/functions/routing/)). Unknown API paths must remain API 404s, never SPA HTML.

Proposed handler contract:

- Fixed, server-configured HTTPS Render origin; preserve API path/query, method, body, status, Content-Type, Authorization and Cookie. Never accept an upstream URL from the client. Stream multipart without modifying its boundary. No automatic retries of mutations.
- Preserve each `Set-Cookie` separately, including expiry/deletion; never combine cookies into a comma-separated string. Current cookie has no Domain, so browsers bind it to the visible Pages host. Preserve `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/auth`; do not widen Domain/Path or expose tokens to JavaScript.
- Disable caching for all API responses and auth/error responses (`Cache-Control: no-store`), including CDN cache rules. Do not log bodies, Cookie, Authorization, proxy secrets or import temporary passwords. Handle upstream redirects manually and reject unexpected off-origin redirects.
- For browser mutation requests, validate exact Origin against the selected pilot origin; reject cross-origin requests before forwarding. CORS is unnecessary for this topology and is not an authorization control. Do not introduce wildcard credentialed CORS or `SameSite=None`.
- Strip caller-supplied forwarding/proxy-auth headers. Add a high-entropy, server-only edge-to-origin credential; send trusted client IP from Cloudflare's connection metadata in a separate header. Add a future API ingress check before consuming that metadata: reject `/api/*` without the valid credential, redact it, and normalize scheme/client IP only for authenticated edge requests. This prevents clients bypassing the proxy at Render's public URL. It supplements existing JWT/role checks, never replaces them.

**Forwarding blocker:** `DeploymentHosting.cs` currently trusts loopback/configured exact IPs and only one hop, appropriate for Compose's static Nginx IP. Do not copy that IP to Render or clear allowlists to trust everyone. Render terminates TLS before the container; Cloudflare is not the immediate TCP peer. Confirm Render's actual header chain and stable trust boundary. If exact trusted ingress cannot be configured, implement the authenticated edge-metadata approach above before HTTPS redirection. Test spoofed IP/proto/secret headers and direct-origin requests. Default auth limit is 30/minute/IP outside Development; collapsing all students onto one proxy IP would break logins/refreshes. Do not fix this by disabling the limiter.

Serve HTTPS only. Use the Render hostname for upstream Host/SNI; configure `AllowedHosts` for actual container request hosts and necessary probes. Set `ASPNETCORE_HTTPS_PORT=443` only alongside correct verified scheme handling; it alone cannot fix redirect loops. Keep Staging/Production environment so cookies remain Secure. Preserve existing 15-minute JWT and seven-day refresh semantics; password changes revoke refresh sessions, not issued JWTs immediately.

Pages supplies SPA fallback if no top-level 404 page ([serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)); explicitly test nested routes and API isolation. Mirror Nginx security headers using `_headers` for static content **and Function response headers** for API content. Immutable caching only for hashed assets; index HTML should revalidate/not cache. Stage CSP/HSTS changes separately after verifying content and HTTPS rather than silently changing behavior.

## 4. Compatibility and proposed configuration/files

| Area / affected files (future changes only) | Assessment / required work |
|---|---|
| `deploy/Dockerfile.api`, `.github/workflows/docker-publish.yml` | Existing unprivileged .NET 10 Linux amd64 image fits Render's [image requirements](https://render.com/docs/deploying-an-image); select approved digest, not tag. Keep listening on 8080 and explicitly configure/verify Render port 8080; current built-in probe is hard-coded to 8080. No native .NET runtime support is needed on Render. |
| `deploy/Dockerfile.web`, `deploy/nginx/*` | Not executable on Pages; extract `/usr/share/nginx/html` or build matching `frontend/dist`. Translate routing/headers rather than deploy Compose to Render. |
| New `frontend/functions/api/[[path]].ts`, `frontend/public/_routes.json`, `_headers`, Wrangler configuration | Thin proxy, server-only binding, API-only routing and security headers. Define deployment root explicitly; Functions source must be included in Wrangler deployment, not merely upload `dist` through dashboard drag-and-drop. |
| `frontend/src/lib/api/apiClient.ts` | Keep same-origin URL and credentials. Current 20-second timeout is incompatible with a ~60-second cold wake. Future explicit service-starting/recovery UX may be necessary; no blanket mutation retries or deadline extension. |
| `src/SLES.Api/Hosting/DeploymentHosting.cs`, `Program.cs`, hosting tests | Add/validate authenticated ingress and trusted forwarding; retain auth limiter. `/health/ready` currently checks questions/difficulty, not migration 002, so a green probe alone does not establish schema readiness. |
| Render environment / future `deploy/render.yaml` | `ASPNETCORE_ENVIRONMENT=Staging`, port 8080, `AllowedHosts`, JWT issuer/audience/signing key, app connection string; bootstrap username/password/full name only once. No development settings, Compose secret paths or owner credentials. Remove bootstrap secrets after first forced password change. |
| `.github/workflows/` | Future manually approved deployment job after all existing checks/security gates; record commit, digest, static checksum and Pages deployment ID. Disable provider auto-deploy that could outrun checks. Secrets must not reach fork jobs or Vite variables. |
| `deploy/scripts/backup.sh`, `verify-restore.sh`, `smoke-https.py`, new managed-DB adapter | Existing scripts assume Compose containers. Reuse checks, adapt transport/credentials; do not run them unchanged against Neon. |

**Database compatibility is probable, not executed:** base schema, 001 and 002 use standard UUID/JSONB, constraints, indexes, PL/pgSQL triggers and transactions; no required superuser extension was found. Old base-file header says PostgreSQL 16+, but current repository/deployment contract is 18. Managed Neon is not a PostgreSQL superuser host: adapt owner/app grants from `deploy/postgres/init.sh`, not its Docker entrypoint, secret mounts or privileged assumptions.

Use Npgsql TLS with certificate/hostname verification (`SSL Mode=VerifyFull`, no trust-server-certificate bypass). Start with a small client pool, e.g. `Minimum Pool Size=0;Maximum Pool Size=10;Timeout=15;Command Timeout=30` (**tuning assumptions**). Use Neon's pooled hostname for request traffic, direct hostname for migrations/dumps/restores. Transaction pooling does not preserve session state; validate EF/Npgsql transaction and prepared-statement behavior, and avoid session-level SET/advisory-lock dependence ([Neon pooling](https://neon.com/docs/connect/connection-pooling), [Npgsql parameters](https://www.npgsql.org/doc/connection-string-parameters)). Ten thousand pooler clients is not ten thousand simultaneous query capacity. Keep owner credentials offline; runtime role receives only needed schema/table/sequence privileges.

## 5. Performance gates and operational risks

512 MB/0.1 CPU capacity is **unmeasured**. EF tracking, password hashing, XLSX decompression and concurrent imports can consume substantially more memory than compressed upload size. Startup registers singleton import-preview stores; process restart/sleep can lose previews. Treat an interrupted preview as requiring a new preview; never blindly resubmit an uncertain confirmation. API lifespan and local disk are not durable storage.

Proposed pilot admission test: begin with 10–20 concurrent synthetic students and one import at a time; test the intended class size before admitting it. Exercise maximum allowed XLSX files, 200-question practice start/submit, simultaneous exam starts/answer saves/submits, duplicate requests and an interrupted network response. Measure RSS, CPU throttling, database connections, p95 latency and 429/5xx rates. Proposed gates: no OOM/restarts or missing/duplicate attempts; peak RSS below ~400 MiB (headroom assumption); warmed answer-save p95 under 2s and submit p95 under 5s; all scores/deadlines exact. If missed, reduce pilot size or reject Free, without changing grading/deadlines or weakening tests.

Test true idle → cold API + cold Neon. The existing 20s client timeout can expire before Render starts; a delayed write may still commit. Provide explicit readiness/recovery and result reconciliation before timed sessions. A supervised pre-session warm-up is acceptable operational preparation, not an uptime guarantee or continuous keep-alive scheme. Do not run imports/deployments during exams. No automatic retry that creates duplicate student imports/submissions.

Render can also suspend Free services for unusually high service-initiated traffic, explicitly including external databases; the threshold is unspecified ([policy](https://render.com/docs/free#service-initiated-traffic-threshold)). Staying below 5 GB alone does not guarantee availability with Neon. Free has no shell/one-off jobs: run authorized migrations/backups from a protected operator machine or controlled workflow.

Select `/health/live` for frequent Render process probes and separately check database readiness/schema at controlled deployment and pre-session times. Polling `/health/ready` continuously issues SQL and can keep Neon awake. Confirm actual Render probe/sleep behavior rather than assume it saves compute. Database sleep, process restarts, outages and quota suspension make this unsuitable for mandatory exams with strict availability requirements.

## 6. Setup, validation, backup and rollback plan — not executed

1. **Release:** fix hosted responsive/Web scan failures; require green checks and approved digest/source revision. Preserve old immutable release references for rollback. No deployment until these gates and ingress review pass.
2. **Neon:** choose Free and a region close to Render; explicitly select PostgreSQL 18. Create a dedicated empty pilot project and a separate synthetic staging project/branch with distinct credentials. Confirm version and quota dashboard. Via protected direct owner connection, apply base → 001 → 002 once with `psql -X -v ON_ERROR_STOP=1`. Scripts have their own transactions and are not idempotent; never rerun base on populated data. Grant runtime DML/default privileges, verify triggers and all classroom tables, then remove migration credentials from runtime.
3. **Render:** create Free image-backed web service using the approved API digest; disable automatic deployment, configure secrets/port/health path and bootstrap. Choose the same/nearest available region as Neon. Validate startup/readiness against staged schema before exposing API through Pages. Render image-backed deployments support digest references and require the old image to remain in the registry for rollback ([prebuilt deployment](https://render.com/docs/deploying-an-image)).
4. **Cloudflare:** create Pages Free project and use `pages.dev` for strict $0. Configure a fixed upstream and proxy secret as server bindings, never `VITE_*`. Deploy matching static assets plus Function via Wrangler only after gates; preview deployments use staging bindings, never pilot credentials. Verify API route exclusions and fail-closed behavior when Functions quota is exceeded; never expose a fallback direct API URL.
5. **Reuse QA:** retain the 700-test local evidence; use existing isolated Docker/PostgreSQL CI for full regression. Existing `run.py` creates its own DB/servers and is **not a remote smoke runner**. A future hosted harness must reuse journey/assertions with explicit allowlisted staging URLs, synthetic accounts, remote version/schema checks and cleanup restricted to a tagged disposable Neon project/branch. Do not point destructive DB helpers or the serial suite at a shared pilot database. Run targeted forwarding/cookie/Pages smoke tests and cloud resource/load tests; only rerun broad suites when relevant changes justify it.
6. **Smoke:** HTTPS and deep-link reload; API JSON 401/404 (not SPA HTML); bootstrap/forced change; HttpOnly/Secure/Lax/Path cookie issuance, refresh rotation, logout replay rejection; no token in browser storage/logs; direct Render origin and spoofed forwarding rejected; roles/cross-owner isolation; import preview/confirm; golden practice/exam persistence, timer, cancellation, score/history; DB reconnect after idle; memory and quota checks. Preserve separate security diagnostics privately with short retention.
7. **Backups:** before each schema/release change and daily during pilot, use PostgreSQL 18 `pg_dump -Fc --no-owner` through direct TLS; encrypt and save outside Neon/Render to existing operator storage, with checksum/time/version/schema manifest. Suggested seven daily copies, subject to available disk. No public Actions artifacts for database dumps. Free Neon history is not a daily off-provider backup. Restore to a new disposable project/database using `pg_restore --no-owner --no-acl --exit-on-error`; reapply explicit grants and verify all table counts, FK/trigger behavior, login and exam results. Suggested RPO ≤24h, RTO ≤2h are **targets requiring a drill**.
8. **Rollback:** stop new sessions and drain/stop writes; select previous Pages deployment and approved API digest as a compatible pair. Prefer code rollback without schema rollback. If schema reversal is necessary, use documented 002 down/archive and restore procedures only with a backup and compatible API, never blindly rerun up; 001 rollback requires separate review. For corruption, restore to a fresh database, verify, then switch connection secret and recycle the API; retain the original DB for investigation. Document possible loss of writes after the backup; avoid switching mid-exam. No production actions are authorized by this assessment.

## 7. Oracle Always Free VPS + Cloudflare comparison

Current Oracle official allowance is **1,500 A1 OCPU-hours and 9,000 GB-hours/month**, equivalent to **2 OCPUs / 12 GB** for Always Free tenancies, plus 200 GB total boot/block storage; do not budget using older 4-OCPU/24-GB tutorials. Home-region capacity can be unavailable and idle resources can be reclaimed. [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm). Oracle advertises up to 10 TB outbound/month ([Free Tier](https://www.oracle.com/cloud/free/)); confirm the tenancy's actual quota and Always Free eligibility, not trial credits, before creating anything.

| Criterion | Pages + Render + Neon | Oracle VPS + Cloudflare |
|---|---|---|
| Operations | Managed TLS/DB; several quotas, two cold-start layers | Operate Linux, firewall, PostgreSQL 18, patching, TLS, monitoring and backups yourself |
| Memory/availability | 512 MB API, idle suspension; managed DB | More RAM on A1, no Render-style idle sleep; capacity/reclamation risk remains |
| Existing packaging | amd64 API reusable; new Pages proxy/static deployment | Compose/Nginx model reusable, but current GHCR is amd64-only and A1 is ARM64: rebuild/test/scan multi-arch images and verify pinned base-image support first |
| Same origin | Thin Pages Function, API requests consume quota | Cloudflare proxy → existing Nginx serves static + API on one domain; no Function needed, but a registered domain may add cost |
| Data protection | Managed storage, short Free restore window, external backup required | Own disk and database; off-VM backups essential, one VM is one failure domain |
| Zero-cost condition | Free quotas and no paid overage; platform hostnames | Always Free resources only; no paid upgrade/trial dependency; existing domain/backup storage if needed |

Prefer the managed architecture for a small supervised learning/demo pilot once gates pass. Oracle is a viable alternative when ARM image validation and sustained operations are acceptable; it is not a guaranteed free-capacity or maintenance-free upgrade.

## Decision

**NO-GO now:** hosted CI/security failures and stale GHCR revision; trusted forwarding/origin protection not implemented; Neon 18 selected-region status and migrations untested on Neon; cold-start handling, 512 MB concurrency and backup restore not validated. **Conditional GO later:** all those gates pass, costs/quotas are confirmed in the actual accounts, and users accept a supervised low-stakes pilot with interruptions. No guarantee of zero-cost reliable high-stakes exams is made.
