-- 002: departments, students, subjects (+ link users to students)

-- Keeps updated_at correct automatically on every UPDATE.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS departments (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL UNIQUE,
  code       VARCHAR(10)  NOT NULL UNIQUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id            SERIAL PRIMARY KEY,
  enrollment_no VARCHAR(30)  NOT NULL UNIQUE,
  full_name     VARCHAR(150) NOT NULL,
  email         VARCHAR(150) UNIQUE,
  phone         VARCHAR(20),
  department_id INTEGER      NOT NULL REFERENCES departments (id) ON DELETE RESTRICT,
  year          SMALLINT     NOT NULL CHECK (year BETWEEN 1 AND 6),
  semester      SMALLINT     NOT NULL CHECK (semester BETWEEN 1 AND 12),
  date_of_birth DATE,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_department ON students (department_id);
CREATE INDEX IF NOT EXISTS idx_students_year_semester ON students (year, semester);
CREATE INDEX IF NOT EXISTS idx_students_name ON students (LOWER(full_name));

CREATE TABLE IF NOT EXISTS subjects (
  id            SERIAL PRIMARY KEY,
  code          VARCHAR(20)  NOT NULL UNIQUE,
  name          VARCHAR(150) NOT NULL,
  department_id INTEGER REFERENCES departments (id) ON DELETE RESTRICT,  -- NULL = common subject
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subjects_department ON subjects (department_id);

-- A student login account points to its student record.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS student_id INTEGER UNIQUE REFERENCES students (id) ON DELETE SET NULL;

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_departments_updated_at ON departments;
CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON subjects;
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON subjects
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
