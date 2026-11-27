-- Apply after 001_question_difficulty_up.sql, with API writes stopped.
BEGIN;
CREATE TABLE academic_years (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(100) NOT NULL,
 start_date date NOT NULL, end_date date NOT NULL,
 status varchar(16) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Archived')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (start_date < end_date), CHECK (length(btrim(name)) > 0)
);
CREATE UNIQUE INDEX ux_academic_year_name ON academic_years(lower(btrim(name)));
CREATE TABLE classrooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 academic_year_id uuid NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
 grade_id uuid NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
 name varchar(100) NOT NULL CHECK (length(btrim(name)) > 0), description varchar(2000),
 status varchar(16) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Archived')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (id, teacher_id, academic_year_id)
);
CREATE UNIQUE INDEX ux_classroom_scope_name ON classrooms(teacher_id,academic_year_id,grade_id,lower(btrim(name)));
CREATE INDEX ix_classroom_year_grade ON classrooms(academic_year_id,grade_id,status);
CREATE TABLE classroom_students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), classroom_id uuid NOT NULL,
 student_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 teacher_id uuid NOT NULL, academic_year_id uuid NOT NULL,
 enrolled_at timestamptz NOT NULL DEFAULT now(), removed_at timestamptz,
 FOREIGN KEY (classroom_id,teacher_id,academic_year_id) REFERENCES classrooms(id,teacher_id,academic_year_id) ON DELETE RESTRICT,
 CHECK (removed_at IS NULL OR removed_at >= enrolled_at)
);
CREATE UNIQUE INDEX ux_enrollment_active_year ON classroom_students(student_id,teacher_id,academic_year_id) WHERE removed_at IS NULL;
CREATE INDEX ix_enrollment_classroom ON classroom_students(classroom_id,removed_at);
CREATE INDEX ix_enrollment_year ON classroom_students(academic_year_id,student_id);
CREATE FUNCTION guard_classroom() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF TG_OP='UPDATE' AND (NEW.grade_id IS DISTINCT FROM OLD.grade_id OR NEW.academic_year_id IS DISTINCT FROM OLD.academic_year_id OR NEW.teacher_id IS DISTINCT FROM OLD.teacher_id)
 AND EXISTS(SELECT 1 FROM classroom_students WHERE classroom_id=OLD.id) THEN
 RAISE EXCEPTION 'Historical classroom scope is immutable' USING ERRCODE='23514'; END IF;
 IF NOT EXISTS(SELECT 1 FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=NEW.teacher_id AND r.code='TEACHER') OR
 NOT EXISTS(SELECT 1 FROM grades WHERE id=NEW.grade_id AND code IN ('GRADE_10','GRADE_11','GRADE_12')) THEN
 RAISE EXCEPTION 'Invalid classroom teacher or grade' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER classroom_guard BEFORE INSERT OR UPDATE ON classrooms FOR EACH ROW EXECUTE FUNCTION guard_classroom();
CREATE FUNCTION guard_enrollment() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.removed_at IS NULL THEN
 -- Row locks serialize against status/grade edits as well as other enrollments.
 PERFORM 1 FROM users WHERE id=NEW.student_id FOR UPDATE;
 PERFORM 1 FROM classrooms WHERE id=NEW.classroom_id FOR UPDATE;
 PERFORM 1 FROM academic_years WHERE id=NEW.academic_year_id FOR SHARE;
 IF NOT EXISTS(SELECT 1 FROM classrooms c JOIN academic_years y ON y.id=c.academic_year_id
 JOIN users u ON u.id=NEW.student_id JOIN roles r ON r.id=u.role_id
 WHERE c.id=NEW.classroom_id AND c.teacher_id=u.created_by_teacher_id AND c.grade_id=u.grade_id
 AND c.status='Active' AND y.status='Active' AND u.is_active AND u.deleted_at IS NULL AND r.code='STUDENT') THEN
 RAISE EXCEPTION 'Invalid enrollment' USING ERRCODE='23514'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER enrollment_guard BEFORE INSERT OR UPDATE ON classroom_students FOR EACH ROW EXECUTE FUNCTION guard_enrollment();
CREATE FUNCTION guard_enrolled_student_grade() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF (NEW.grade_id IS DISTINCT FROM OLD.grade_id OR NEW.created_by_teacher_id IS DISTINCT FROM OLD.created_by_teacher_id)
 AND EXISTS(SELECT 1 FROM classroom_students WHERE student_id=OLD.id AND removed_at IS NULL) THEN
 RAISE EXCEPTION 'Remove current enrollments before changing grade or owner' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER enrolled_student_guard BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION guard_enrolled_student_grade();
COMMIT;
