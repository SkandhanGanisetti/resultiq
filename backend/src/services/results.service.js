import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { addRanks, calculateResult, round2 } from '../utils/results.js';

// loaders

async function loadGradeScale() {
  const { rows } = await query(
    'SELECT grade, min_percentage, max_percentage FROM grade_scale ORDER BY min_percentage DESC'
  );
  return rows.map((row) => ({
    grade: row.grade,
    minPercentage: Number(row.min_percentage),
    maxPercentage: Number(row.max_percentage),
  }));
}

async function loadExam(examId) {
  const { rows } = await query(
    'SELECT id, name, academic_year, semester, exam_date, status FROM exams WHERE id = $1',
    [examId]
  );
  if (!rows[0]) throw new AppError('Exam not found', 404);
  return rows[0];
}

const toExam = (row) => ({
  id: row.id,
  name: row.name,
  academicYear: row.academic_year,
  semester: row.semester,
  examDate: row.exam_date,
  status: row.status,
});

async function loadSubjects(examIds) {
  const { rows } = await query(
    `SELECT es.exam_id, es.id AS exam_subject_id, es.subject_id, sb.code, sb.name, es.max_marks, es.passing_marks
     FROM exam_subjects es JOIN subjects sb ON sb.id = es.subject_id
     WHERE es.exam_id = ANY($1::int[]) ORDER BY sb.code`,
    [examIds]
  );
  const byExam = new Map();
  for (const row of rows) {
    if (!byExam.has(row.exam_id)) byExam.set(row.exam_id, []);
    byExam.get(row.exam_id).push({
      examSubjectId: row.exam_subject_id,
      subjectId: row.subject_id,
      code: row.code,
      name: row.name,
      maxMarks: row.max_marks,
      passingMarks: row.passing_marks,
    });
  }
  return byExam;
}

// Returns Map(studentId -> { [examSubjectId]: { marksObtained, isAbsent } })
async function loadMarks(studentIds, examSubjectIds) {
  const map = new Map();
  if (studentIds.length === 0 || examSubjectIds.length === 0) return map;
  const { rows } = await query(
    `SELECT student_id, exam_subject_id, marks_obtained, is_absent FROM marks
     WHERE student_id = ANY($1::int[]) AND exam_subject_id = ANY($2::int[])`,
    [studentIds, examSubjectIds]
  );
  for (const row of rows) {
    if (!map.has(row.student_id)) map.set(row.student_id, {});
    map.get(row.student_id)[row.exam_subject_id] = {
      marksObtained: row.marks_obtained === null ? null : Number(row.marks_obtained),
      isAbsent: row.is_absent,
    };
  }
  return map;
}

const toStudent = (row) => ({
  id: row.id,
  enrollmentNo: row.enrollment_no,
  fullName: row.full_name,
  department: { id: row.department_id, name: row.department_name, code: row.department_code },
  year: row.year,
  semester: row.semester,
});

const STUDENT_SELECT = `
  SELECT s.id, s.enrollment_no, s.full_name, s.department_id, d.name AS department_name,
         d.code AS department_code, s.year, s.semester
  FROM students s JOIN departments d ON d.id = s.department_id`;

async function computeEntries(students, subjects, gradeScale) {
  const marks = await loadMarks(
    students.map((s) => s.id),
    subjects.map((s) => s.examSubjectId)
  );
  return students.map((student) => ({
    student,
    result: calculateResult(subjects, marks.get(student.id), gradeScale),
  }));
}

// Average marks per subject for students who were present.
function subjectAverages(entries) {
  const averages = {};
  const sums = {};
  for (const { result } of entries) {
    for (const row of result.subjects) {
      if (row.entered && !row.isAbsent) {
        sums[row.examSubjectId] = sums[row.examSubjectId] ?? { total: 0, count: 0 };
        sums[row.examSubjectId].total += row.marksObtained;
        sums[row.examSubjectId].count += 1;
      }
    }
  }
  for (const [id, { total, count }] of Object.entries(sums)) averages[id] = round2(total / count);
  return averages;
}

// one student

export async function getStudentResult(studentId, examId, { publishedOnly = false, includeRank = true } = {}) {
  const studentResult = await query(`${STUDENT_SELECT} WHERE s.id = $1`, [studentId]);
  if (!studentResult.rows[0]) throw new AppError('Student not found', 404);
  const student = toStudent(studentResult.rows[0]);

  const examRow = await loadExam(examId);
  if (publishedOnly && examRow.status !== 'published') throw new AppError('Result not found', 404);

  const gradeScale = await loadGradeScale();
  const subjects = (await loadSubjects([examId])).get(examId) ?? [];

  // The class = students of the same department, year and semester.
  const classmates = await query(
    `${STUDENT_SELECT} WHERE s.is_active = TRUE AND s.department_id = $1 AND s.year = $2 AND s.semester = $3`,
    [student.department.id, student.year, student.semester]
  );
  const classStudents = classmates.rows.map(toStudent);
  if (!classStudents.some((s) => s.id === student.id)) classStudents.push(student);

  const entries = addRanks(await computeEntries(classStudents, subjects, gradeScale));
  const own = entries.find((entry) => entry.student.id === student.id);

  if (publishedOnly && !own.result.subjects.some((row) => row.entered)) {
    throw new AppError('Result not found', 404);
  }

  const completeEntries = entries.filter((entry) => entry.result.complete);
  const classAverage = completeEntries.length
    ? round2(completeEntries.reduce((sum, e) => sum + e.result.percentage, 0) / completeEntries.length)
    : null;

  return {
    student,
    exam: toExam(examRow),
    result: own.result,
    classComparison: {
      classSize: completeEntries.length,
      classAverage,
      subjectAverages: subjectAverages(entries),
      ...(includeRank ? { rank: own.rank } : {}),
    },
  };
}

// class summary

// Loads every active student matching the filters with their calculated result.
// Shared by the class summary and the class exports.
export async function loadClassEntries(examId, { departmentId, year, semester } = {}) {
  const examRow = await loadExam(examId);
  const gradeScale = await loadGradeScale();
  const subjects = (await loadSubjects([examId])).get(examId) ?? [];

  const where = ['s.is_active = TRUE'];
  const params = [];
  if (departmentId) {
    params.push(departmentId);
    where.push(`s.department_id = $${params.length}`);
  }
  if (year) {
    params.push(year);
    where.push(`s.year = $${params.length}`);
  }
  if (semester) {
    params.push(semester);
    where.push(`s.semester = $${params.length}`);
  }
  const studentResult = await query(
    `${STUDENT_SELECT} WHERE ${where.join(' AND ')} ORDER BY s.enrollment_no LIMIT 2000`,
    params
  );

  const entries = addRanks(await computeEntries(studentResult.rows.map(toStudent), subjects, gradeScale));
  return { examRow, gradeScale, subjects, entries };
}

export async function getClassSummary(examId, filters = {}) {
  const { examRow, gradeScale, subjects, entries } = await loadClassEntries(examId, filters);
  const complete = entries
    .filter((entry) => entry.result.complete)
    .sort((a, b) => a.rank - b.rank || a.student.enrollmentNo.localeCompare(b.student.enrollmentNo));
  const incomplete = entries.filter((entry) => !entry.result.complete);

  const brief = (entry) => ({
    studentId: entry.student.id,
    enrollmentNo: entry.student.enrollmentNo,
    fullName: entry.student.fullName,
  });
  const percentages = complete.map((entry) => entry.result.percentage);
  const passCount = complete.filter((entry) => entry.result.result === 'Pass').length;

  const byPercentage = [...complete].sort((a, b) => b.result.percentage - a.result.percentage);

  const gradeDistribution = gradeScale.map((entry) => ({
    grade: entry.grade,
    count: complete.filter((item) => item.result.grade === entry.grade).length,
  }));

  const subjectStats = subjects.map((subject) => {
    const rows = entries
      .map((entry) => entry.result.subjects.find((row) => row.examSubjectId === subject.examSubjectId))
      .filter((row) => row.entered);
    const attended = rows.filter((row) => !row.isAbsent);
    const scores = attended.map((row) => row.marksObtained);
    const average = scores.length ? round2(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    return {
      examSubjectId: subject.examSubjectId,
      code: subject.code,
      name: subject.name,
      maxMarks: subject.maxMarks,
      passingMarks: subject.passingMarks,
      entered: rows.length,
      absent: rows.length - attended.length,
      passed: rows.filter((row) => row.status === 'pass').length,
      passRate: rows.length ? round2((rows.filter((row) => row.status === 'pass').length * 100) / rows.length) : null,
      average,
      averagePercent: average === null ? null : round2((average * 100) / subject.maxMarks),
      highest: scores.length ? Math.max(...scores) : null,
      lowest: scores.length ? Math.min(...scores) : null,
    };
  });

  const toRow = (entry) => ({
    rank: entry.rank,
    ...brief(entry),
    totalMarks: entry.result.totalMarks,
    maxTotal: entry.result.maxTotal,
    percentage: entry.result.percentage,
    grade: entry.result.grade,
    result: entry.result.result,
    subjectsFailed: entry.result.subjectsFailed,
  });

  return {
    exam: toExam(examRow),
    subjects: subjects.map(({ examSubjectId, code, name, maxMarks, passingMarks }) => ({
      examSubjectId,
      code,
      name,
      maxMarks,
      passingMarks,
    })),
    summary: {
      studentCount: entries.length,
      completeCount: complete.length,
      incompleteCount: incomplete.length,
      passCount,
      failCount: complete.length - passCount,
      passPercentage: complete.length ? round2((passCount * 100) / complete.length) : null,
      averagePercentage: complete.length ? round2(percentages.reduce((a, b) => a + b, 0) / complete.length) : null,
      highest: byPercentage.length ? { percentage: byPercentage[0].result.percentage, ...brief(byPercentage[0]) } : null,
      lowest: byPercentage.length
        ? { percentage: byPercentage[byPercentage.length - 1].result.percentage, ...brief(byPercentage[byPercentage.length - 1]) }
        : null,
    },
    gradeDistribution,
    subjectStats,
    toppers: complete.filter((entry) => entry.rank <= 3).map(toRow),
    ranking: complete.map(toRow),
    incomplete: incomplete.map((entry) => ({
      ...brief(entry),
      entered: entry.result.subjects.filter((row) => row.entered).length,
      total: entry.result.subjects.length,
    })),
  };
}

// student portal

async function studentIdForUser(userId) {
  const { rows } = await query('SELECT student_id FROM users WHERE id = $1', [userId]);
  if (!rows[0]?.student_id) {
    throw new AppError('No student record is linked to this account', 404);
  }
  return rows[0].student_id;
}

export async function getMyProfile(userId) {
  const studentId = await studentIdForUser(userId);
  const { rows } = await query(
    `SELECT s.id, s.enrollment_no, s.full_name, s.email, s.phone, s.date_of_birth, s.year, s.semester,
            d.name AS department_name, d.code AS department_code
     FROM students s JOIN departments d ON d.id = s.department_id WHERE s.id = $1`,
    [studentId]
  );
  const row = rows[0];
  return {
    id: row.id,
    enrollmentNo: row.enrollment_no,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    department: { name: row.department_name, code: row.department_code },
    year: row.year,
    semester: row.semester,
  };
}

// Summary of every published exam in which the student has marks (oldest first).
export async function getMyResults(userId) {
  const studentId = await studentIdForUser(userId);
  const profile = await getMyProfile(userId);
  const gradeScale = await loadGradeScale();

  const examRows = await query(
    `SELECT DISTINCT e.id, e.name, e.academic_year, e.semester, e.exam_date, e.status
     FROM exams e
     JOIN exam_subjects es ON es.exam_id = e.id
     JOIN marks m ON m.exam_subject_id = es.id
     WHERE m.student_id = $1 AND e.status = 'published'
     ORDER BY e.exam_date ASC NULLS LAST, e.id ASC`,
    [studentId]
  );
  const examIds = examRows.rows.map((row) => row.id);
  const subjectsByExam = await loadSubjects(examIds);
  const marks = await loadMarks(
    [studentId],
    [...subjectsByExam.values()].flat().map((s) => s.examSubjectId)
  );

  const exams = examRows.rows.map((row) => {
    const result = calculateResult(subjectsByExam.get(row.id) ?? [], marks.get(studentId), gradeScale);
    return {
      exam: toExam(row),
      result: {
        complete: result.complete,
        totalMarks: result.totalMarks,
        maxTotal: result.maxTotal,
        percentage: result.percentage,
        grade: result.grade,
        result: result.result,
      },
    };
  });

  return { student: profile, exams };
}

export async function getMyResultDetail(userId, examId) {
  const studentId = await studentIdForUser(userId);
  return getStudentResult(studentId, examId, { publishedOnly: true, includeRank: false });
}

// dashboard

// Results of every student who has at least one mark in the exam,
// whatever their department or semester. Used by the dashboard.
export async function loadExamParticipants(examId) {
  const examRow = await loadExam(examId);
  const gradeScale = await loadGradeScale();
  const subjects = (await loadSubjects([examId])).get(examId) ?? [];
  const { rows } = await query(
    `${STUDENT_SELECT}
     WHERE s.id IN (
       SELECT m.student_id FROM marks m JOIN exam_subjects es ON es.id = m.exam_subject_id WHERE es.exam_id = $1
     )
     ORDER BY s.enrollment_no`,
    [examId]
  );
  const entries = addRanks(await computeEntries(rows.map(toStudent), subjects, gradeScale));
  return { exam: toExam(examRow), gradeScale, subjects, entries };
}
