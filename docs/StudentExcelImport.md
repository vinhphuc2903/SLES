# Student Excel import — Phase 14D

Teachers can download the template from Student Management or Classroom Detail, preview an XLSX, and explicitly confirm account creation. This reuses OpenXML and the existing account/password service; no new Excel dependency was added.

## Template and validation

[Download the blank student template](templates/SLES_Student_Import_Template.xlsx). The runtime endpoint produces the same five-column layout. Worksheet name: **Students**; row 1 must contain exactly these headers in columns A–E:

| Column | Rule |
|---|---|
| FullName | Required, 1–255 characters |
| Username | Required, 3–100 characters; unique within file and database |
| Grade | Required: 10, 11 or 12 |
| Email | Optional; valid email when supplied |
| Classroom | Optional; if nonempty, must match the classroom selected before uploading |

The existing account model has no StudentCode, so it is not invented here. Username comparisons follow the existing case-sensitive account policy. Cell values are trimmed. Password columns are forbidden. Select a target classroom to resolve its teacher/year/grade unambiguously; importing without a target creates unassigned students and requires blank Classroom cells. A target must be owned, active, in an active year, and grade-compatible.

Limits: 5 MiB compressed XLSX, 500 student rows, at most 255 characters per cell. Corrupt packages, formulas, error cells, macros, external relationships and unsafe ZIP expansion are rejected. The header and cell references are strict; blank data rows are ignored. Row validation checks missing values, duplicates, email, grade and classroom. Teacher ownership is checked server-side, not taken from the file.

## API

All endpoints require TEACHER and send `Cache-Control: no-store`.

| Method/path | Contract |
|---|---|
| GET `/api/teacher/students/import/template` | XLSX download |
| POST `/api/teacher/students/import/preview?classroomId=<optional UUID>` | Multipart `file`; returns `token,totalRows,validRows,invalidRows,rows` |
| POST `/api/teacher/students/import/confirm` | JSON `{token,revealTemporaryPasswords:true}`; returns `createdCount,failedCount,rows` |

Preview rows contain row number, account fields and `errors`; they never contain passwords. Confirmation rows contain `row,username,success,errors,studentId,temporaryPassword`. Only successful rows have a temporary password.

Preview tokens expire after 15 minutes, are teacher-bound and consumed atomically before confirmation. There are at most three outstanding previews per teacher and sixteen per API process. Cross-teacher attempts do not consume another teacher's token. Duplicate/concurrent confirmation cannot create accounts twice. Tokens and preview rows are memory-only; restarting the API invalidates previews. Multi-replica routing requires a shared atomic store or session affinity before this feature is deployed across replicas.

## Transactions and temporary passwords

Confirmation revalidates every row against current database state. Invalid rows are reported and skipped. All remaining account creations and optional enrollments commit in **one transaction**. An unexpected database conflict rolls back that transaction; the token remains consumed. This differs from a per-row commit strategy.

Passwords use the existing random temporary-password generation and password hashing. Accounts require a password change. The teacher explicitly authorizes the one-time result. The frontend keeps secrets only in transient component state, clears them on closing, and does not put results in query/mutation caches or browser storage. The server retains no plaintext import report and logs no passwords/tokens.

If the server commits but the response is lost, do not replay confirmation. Inspect the student list and use the existing password-reset workflow for created accounts. The UI explains this recovery path. A successful import does not automatically grant exam access: classroom exam grants are snapshots.

## Verification and UI

[Import preview at 390px](screenshots/classrooms/student-import-390.png) uses synthetic data and contains no generated credentials. Real API E2E uploads an actual XLSX, checks partial success, changes the imported student's password and accesses a separately assigned exam. PostgreSQL tests verify stale conflicts, cross-teacher preview use, opt-in, concurrent confirmation, password hashes and forced-change flags. Vitest verifies row errors, consent, cache exclusion and clearing the one-time result.

See [complete Phase 14D verification](ClassroomManagement14D.md) for counts, limitations and source inventory.
