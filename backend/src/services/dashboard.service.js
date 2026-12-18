import { query } from '../config/db.js';
import { round2 } from '../utils/results.js';
import { loadExamParticipants } from './results.service.js';

const average = (values) => (values.length ? round2(values.reduce((a, b) => a + b, 0) / values.length) : null);
const rate = (part, whole) => (whole ? round2((part * 100) / whole) : null);

async function loadCounts() {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*) FROM students WHERE is_active = TRUE) AS students,
      (SELECT COUNT(*) FROM departments) AS departments,
      (SELECT COUNT(*) FROM subjects) AS subjects,
      (SELECT COUNT(*) FROM exams) AS exams,
      (SELECT COUNT(*) FROM exams WHERE status = 'published') AS published`);
  const row = rows[0];
  return {
    students: Number(row.students),
    departments: Number(row.departments),
    subjects: Number(row.subjects),
    exams: Number(row.exams),
    publishedExams: Number(row.published),
    draftExams: Number(row.exams) - Number(row.published),
  };
}

// Exams that have at least one mark, newest first.
async function loadExamsWithMarks() {
  const { rows } = await query(`
    SELECT e.id, e.name, e.academic_year, e.semester, e.exam_date, e.status
    FROM exams e
    WHERE EXISTS (SELECT 1 FROM exam_subjects es JOIN marks m ON m.exam_subject_id = es.id WHERE es.exam_id = e.id)
    ORDER BY e.exam_date DESC NULLS LAST, e.id DESC`);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    academicYear: row.academic_year,
    semester: row.semester,
    examDate: row.exam_date,
    status: row.status,
  }));
}

async function loadRecentExams() {
  const { rows } = await query(`
    SELECT e.id, e.name, e.academic_year, e.semester, e.exam_date, e.status,
           (SELECT COUNT(*) FROM exam_subjects es WHERE es.exam_id = e.id) AS subject_count,
           (SELECT COUNT(DISTINCT m.student_id) FROM marks m JOIN exam_subjects es ON es.id = m.exam_subject_id
             WHERE es.exam_id = e.id) AS student_count
    FROM exams e
    ORDER BY e.exam_date DESC NULLS LAST, e.id DESC
    LIMIT 5`);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    academicYear: row.academic_year,
    semester: row.semester,
    examDate: row.exam_date,
    status: row.status,
    subjectCount: Number(row.subject_count),
    studentCount: Number(row.student_count),
  }));
}

function summariseExam({ exam, gradeScale, subjects, entries }) {
  const complete = entries.filter((entry) => entry.result.complete);
  const passed = complete.filter((entry) => entry.result.result === 'Pass');

  // How many of the expected marks (students x subjects) have been entered.
  const expected = entries.length * subjects.length;
  const entered = entries.reduce((sum, entry) => sum + entry.result.subjects.filter((row) => row.entered).length, 0);

  const departments = new Map();
  for (const entry of complete) {
    const { code, name } = entry.student.department;
    if (!departments.has(code)) departments.set(code, { code, name, results: [] });
    departments.get(code).results.push(entry.result);
  }

  return {
    exam,
    summary: {
      students: entries.length,
      complete: complete.length,
      passed: passed.length,
      failed: complete.length - passed.length,
      passRate: rate(passed.length, complete.length),
      average: average(complete.map((entry) => entry.result.percentage)),
      marksEntered: entered,
      marksExpected: expected,
    },
    gradeDistribution: gradeScale.map(({ grade }) => ({
      grade,
      count: complete.filter((entry) => entry.result.grade === grade).length,
    })),
    subjects: subjects.map((subject) => {
      const rows = entries
        .map((entry) => entry.result.subjects.find((row) => row.examSubjectId === subject.examSubjectId))
        .filter((row) => row.entered);
      const present = rows.filter((row) => !row.isAbsent).map((row) => (row.marksObtained * 100) / subject.maxMarks);
      return {
        code: subject.code,
        name: subject.name,
        average: average(present),
        passRate: rate(rows.filter((row) => row.status === 'pass').length, rows.length),
      };
    }),
    departments: [...departments.values()]
      .map(({ code, name, results }) => ({
        code,
        name,
        students: results.length,
        average: average(results.map((result) => result.percentage)),
        passRate: rate(results.filter((result) => result.result === 'Pass').length, results.length),
      }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    topStudents: complete
      .filter((entry) => entry.rank <= 5)
      .sort((a, b) => a.rank - b.rank || a.student.enrollmentNo.localeCompare(b.student.enrollmentNo))
      .slice(0, 5)
      .map((entry) => ({
        studentId: entry.student.id,
        rank: entry.rank,
        enrollmentNo: entry.student.enrollmentNo,
        fullName: entry.student.fullName,
        department: entry.student.department.code,
        percentage: entry.result.percentage,
        grade: entry.result.grade,
      })),
  };
}

// examId is optional. Without it the dashboard shows the newest exam that has marks.
export async function getDashboard(examId) {
  const counts = await loadCounts();
  const examsWithMarks = await loadExamsWithMarks();
  const recentExams = await loadRecentExams();

  const focusId = examId ?? examsWithMarks[0]?.id;
  const focus = focusId ? summariseExam(await loadExamParticipants(focusId)) : null;

  return { counts, examsWithMarks, recentExams, focus };
}
