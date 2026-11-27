# Database setup and classroom migration

PostgreSQL 18 is required. Apply SQL as the schema owner, with `ON_ERROR_STOP=1`. Obtain connection settings through your shell or a protected service configuration; do not put credentials in commands or Git.

For a **new isolated database**, with `PGDATABASE` explicitly set to that database:

```sh
psql -X -v ON_ERROR_STOP=1 -f database/SLES_Database_v1_2.sql
psql -X -v ON_ERROR_STOP=1 -f database/001_question_difficulty_up.sql
psql -X -v ON_ERROR_STOP=1 -f database/002_classrooms_up.sql
```

For an existing installation already on migration 001, back up, stop application writes, and apply **only 002** once. Never rerun the initial schema. These scripts are versioned operations, not idempotent startup migrations. Development and production migrations require the operator's authorization; feature verification used disposable databases only.

New Docker volumes apply base + 001 + 002 through `deploy/postgres/init.sh`, before granting application permissions. Existing volumes do not rerun initialization: their owner must perform the controlled migration before starting the new API. If existing application privileges were granted individually rather than through default privileges, grant the application role SELECT/INSERT/UPDATE/DELETE on the three new public tables using the existing deployment role policy.

## Non-destructive rollback

Stop Phase 14D API writes and back up first:

```sh
psql -X -v ON_ERROR_STOP=1 -f database/002_classrooms_down.sql
```

Rollback moves `academic_years`, `classrooms`, and `classroom_students` to `classroom_14d_archive`, keeping rows, indexes and foreign keys. It removes the users enrollment guard so the previous API can run. It does not drop users, exams, permissions or attempts. Do not write to archived tables: their trigger functions reference the public schema. Roll back the API/frontend version together; the Phase 14D API expects the public tables.

To restore the feature, stop writes and run:

```sh
psql -X -v ON_ERROR_STOP=1 -f database/002_classrooms_restore.sql
```

Use restore, **not up**, after this rollback. Restore reinstates the users guard. Any grade/owner changes made by the older application during rollback must be reconciled against retained enrollments before restoring production writes. There is no automatic data deletion or cleanup of the archive.

See [classroom rules and ERD](../docs/ClassroomManagement14D.md) and [student import](../docs/StudentExcelImport.md). Automated upgrade/rollback verification is in [ClassroomPostgresTests](../tests/SLES.UnitTests/Integration/ClassroomPostgresTests.cs); it seeds students and an exam before 002, then verifies history survives down/restore.
