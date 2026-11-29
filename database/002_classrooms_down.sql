-- Non-destructive rollback: retain all classroom data in a separate schema.
-- Stop API writes and back up first. Restore by running 002_classrooms_restore.sql.
BEGIN;
CREATE SCHEMA classroom_14d_archive;
DROP TRIGGER enrolled_student_guard ON users;
ALTER TABLE classroom_students SET SCHEMA classroom_14d_archive;
ALTER TABLE classrooms SET SCHEMA classroom_14d_archive;
ALTER TABLE academic_years SET SCHEMA classroom_14d_archive;
COMMIT;
