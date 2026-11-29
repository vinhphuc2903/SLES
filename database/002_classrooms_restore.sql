-- Restore a rollback archive rather than running the creation migration again.
BEGIN;
ALTER TABLE classroom_14d_archive.academic_years SET SCHEMA public;
ALTER TABLE classroom_14d_archive.classrooms SET SCHEMA public;
ALTER TABLE classroom_14d_archive.classroom_students SET SCHEMA public;
DROP SCHEMA classroom_14d_archive;
CREATE TRIGGER enrolled_student_guard BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION guard_enrolled_student_grade();
COMMIT;
