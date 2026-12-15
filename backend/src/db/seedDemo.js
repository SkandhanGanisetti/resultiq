import { pool } from '../config/db.js';

// Optional demo data for testing and presentations (students, subjects, one exam with marks).
// Safe to run more than once. Run `npm run db:seed` first so the departments exist.

const SUBJECTS = [
  ['CS501', 'Data Structures'],
  ['CS502', 'Database Management Systems'],
  ['CS503', 'Operating Systems'],
  ['CS504', 'Computer Networks'],
  ['CS505', 'Software Engineering'],
];

const STUDENTS = [
  ['22B81A0501', 'Ananya Reddy', 'ananya.reddy@example.edu'],
  ['22B81A0502', 'Rahul Verma', 'rahul.verma@example.edu'],
  ['22B81A0503', 'Sai Kiran', 'sai.kiran@example.edu'],
  ['22B81A0504', 'Priya Sharma', 'priya.sharma@example.edu'],
  ['22B81A0505', 'Karthik Naidu', 'karthik.naidu@example.edu'],
  ['22B81A0506', 'Meena Kumari', 'meena.kumari@example.edu'],
  ['22B81A0507', 'Arjun Rao', 'arjun.rao@example.edu'],
  ['22B81A0508', 'Divya Lakshmi', 'divya.lakshmi@example.edu'],
];

// One row per student, one column per subject. null = absent.
const MARKS = [
  [88, 92, 79, 85, 90],
  [72, 65, 58, 70, 66],
  [45, 52, 38, 60, 55], // fails Operating Systems (38 < 40)
  [95, 91, 89, 94, 97],
  [60, 48, 55, 42, 51],
  [78, 81, 69, null, 74], // absent in Computer Networks
  [66, 70, 74, 68, 72],
  [82, 76, 88, 79, 85],
];

async function seedDemo() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dept = await client.query("SELECT id FROM departments WHERE code = 'CSE'");
    if (dept.rows.length === 0) {
      throw new Error('Department CSE not found. Run "npm run db:seed" first.');
    }
    const deptId = dept.rows[0].id;

    const subjectIds = [];
    for (const [code, name] of SUBJECTS) {
      const { rows } = await client.query(
        `INSERT INTO subjects (code, name, department_id) VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [code, name, deptId]
      );
      subjectIds.push(rows[0].id);
    }

    const studentIds = [];
    for (const [enrollmentNo, fullName, email] of STUDENTS) {
      const { rows } = await client.query(
        `INSERT INTO students (enrollment_no, full_name, email, department_id, year, semester)
         VALUES ($1, $2, $3, $4, 3, 5)
         ON CONFLICT (enrollment_no) DO UPDATE SET full_name = EXCLUDED.full_name
         RETURNING id`,
        [enrollmentNo, fullName, email, deptId]
      );
      studentIds.push(rows[0].id);
    }

    const exam = await client.query(
      `INSERT INTO exams (name, academic_year, semester, exam_date, status)
       VALUES ('Mid Term 1', '2026-27', 5, '2026-10-15', 'published')
       ON CONFLICT (name, academic_year, semester) DO UPDATE SET status = EXCLUDED.status
       RETURNING id`
    );
    const examId = exam.rows[0].id;

    const examSubjectIds = [];
    for (const subjectId of subjectIds) {
      const { rows } = await client.query(
        `INSERT INTO exam_subjects (exam_id, subject_id, max_marks, passing_marks)
         VALUES ($1, $2, 100, 40)
         ON CONFLICT (exam_id, subject_id) DO UPDATE SET max_marks = EXCLUDED.max_marks
         RETURNING id`,
        [examId, subjectId]
      );
      examSubjectIds.push(rows[0].id);
    }

    for (let s = 0; s < studentIds.length; s += 1) {
      for (let j = 0; j < examSubjectIds.length; j += 1) {
        const value = MARKS[s][j];
        await client.query(
          `INSERT INTO marks (student_id, exam_subject_id, marks_obtained, is_absent)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (student_id, exam_subject_id)
           DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained, is_absent = EXCLUDED.is_absent`,
          [studentIds[s], examSubjectIds[j], value, value === null]
        );
      }
    }

    await client.query('COMMIT');
    console.log(
      `Demo data ready: ${SUBJECTS.length} subjects, ${STUDENTS.length} students, 1 exam with marks.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Demo seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDemo();
