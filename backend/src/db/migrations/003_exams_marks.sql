-- 003: exams, exam subjects, marks, grade scale

CREATE TABLE IF NOT EXISTS exams (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  academic_year VARCHAR(9)   NOT NULL,                 -- e.g. 2026-27
  semester      SMALLINT     NOT NULL CHECK (semester BETWEEN 1 AND 12),
  exam_date     DATE,
  status        VARCHAR(20)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (name, academic_year, semester)
);

-- Which subjects are part of an exam, and how they are marked.
CREATE TABLE IF NOT EXISTS exam_subjects (
  id            SERIAL PRIMARY KEY,
  exam_id       INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
  subject_id    INTEGER NOT NULL REFERENCES subjects (id) ON DELETE RESTRICT,
  max_marks     INTEGER NOT NULL CHECK (max_marks > 0),
  passing_marks INTEGER NOT NULL CHECK (passing_marks >= 0),
  UNIQUE (exam_id, subject_id),
  CHECK (passing_marks <= max_marks)
);

CREATE INDEX IF NOT EXISTS idx_exam_subjects_exam ON exam_subjects (exam_id);

CREATE TABLE IF NOT EXISTS marks (
  id              SERIAL PRIMARY KEY,
  student_id      INTEGER NOT NULL REFERENCES students (id) ON DELETE RESTRICT,
  exam_subject_id INTEGER NOT NULL REFERENCES exam_subjects (id) ON DELETE CASCADE,
  marks_obtained  NUMERIC(6, 2),
  is_absent       BOOLEAN NOT NULL DEFAULT FALSE,
  entered_by      INTEGER REFERENCES users (id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, exam_subject_id),
  -- Absent: no marks. Present: marks are required and cannot be negative.
  CHECK (
    (is_absent = TRUE  AND marks_obtained IS NULL) OR
    (is_absent = FALSE AND marks_obtained IS NOT NULL AND marks_obtained >= 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_marks_student ON marks (student_id);
CREATE INDEX IF NOT EXISTS idx_marks_exam_subject ON marks (exam_subject_id);

-- Database-level safety net: marks can never exceed the subject's maximum.
CREATE OR REPLACE FUNCTION enforce_marks_within_max() RETURNS TRIGGER AS $$
DECLARE
  v_max INTEGER;
BEGIN
  IF NEW.marks_obtained IS NOT NULL THEN
    SELECT max_marks INTO v_max FROM exam_subjects WHERE id = NEW.exam_subject_id;
    IF NEW.marks_obtained > v_max THEN
      RAISE EXCEPTION 'Marks (%) cannot exceed the maximum marks (%)', NEW.marks_obtained, v_max
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_marks_within_max ON marks;
CREATE TRIGGER trg_marks_within_max BEFORE INSERT OR UPDATE ON marks
  FOR EACH ROW EXECUTE FUNCTION enforce_marks_within_max();

CREATE TABLE IF NOT EXISTS grade_scale (
  id             SERIAL PRIMARY KEY,
  grade          VARCHAR(5)   NOT NULL UNIQUE,
  min_percentage NUMERIC(5, 2) NOT NULL CHECK (min_percentage BETWEEN 0 AND 100),
  max_percentage NUMERIC(5, 2) NOT NULL CHECK (max_percentage BETWEEN 0 AND 100),
  CHECK (min_percentage <= max_percentage)
);

-- Default grade scale (admins can change it later)
INSERT INTO grade_scale (grade, min_percentage, max_percentage) VALUES
  ('A+', 90, 100),
  ('A',  80, 89.99),
  ('B+', 70, 79.99),
  ('B',  60, 69.99),
  ('C',  50, 59.99),
  ('D',  40, 49.99),
  ('F',   0, 39.99)
ON CONFLICT (grade) DO NOTHING;

DROP TRIGGER IF EXISTS trg_exams_updated_at ON exams;
CREATE TRIGGER trg_exams_updated_at BEFORE UPDATE ON exams
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_marks_updated_at ON marks;
CREATE TRIGGER trg_marks_updated_at BEFORE UPDATE ON marks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
