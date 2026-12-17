import { query } from '../config/db.js';
import { toCsv } from '../utils/csv.js';
import { renderPdf } from '../utils/pdf.js';
import { drawClassSummary, drawResultCard } from '../utils/reportLayouts.js';
import {
  getClassSummary,
  getMyResultDetail,
  getStudentResult,
  loadClassEntries,
} from './results.service.js';

// "Mid Term 1" -> "mid-term-1", used in file names.
const slug = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function describeFilters({ departmentId, year, semester }) {
  const parts = [];
  let departmentCode = null;
  if (departmentId) {
    const { rows } = await query('SELECT name, code FROM departments WHERE id = $1', [departmentId]);
    if (rows[0]) {
      parts.push(rows[0].name);
      departmentCode = rows[0].code;
    }
  }
  if (year) parts.push(`Year ${year}`);
  if (semester) parts.push(`Semester ${semester}`);
  return { text: parts.join(', '), departmentCode };
}

const fileParts = (...parts) => parts.filter(Boolean).map(slug).join('-');

// one student

export async function studentResultPdf(studentId, examId) {
  const data = await getStudentResult(studentId, examId);
  const buffer = await renderPdf((doc) => drawResultCard(doc, data), `Result - ${data.student.fullName}`);
  return {
    buffer,
    filename: `${fileParts('result', data.student.enrollmentNo, data.exam.name)}.pdf`,
    type: 'application/pdf',
  };
}

export async function myResultPdf(userId, examId) {
  const data = await getMyResultDetail(userId, examId);
  const buffer = await renderPdf((doc) => drawResultCard(doc, data, { includeRank: false }), 'My result');
  return {
    buffer,
    filename: `${fileParts('result', data.student.enrollmentNo, data.exam.name)}.pdf`,
    type: 'application/pdf',
  };
}

export async function studentResultCsv(studentId, examId) {
  const { student, exam, result } = await getStudentResult(studentId, examId);
  const rows = [
    ['Enrollment No', student.enrollmentNo],
    ['Name', student.fullName],
    ['Department', student.department.name],
    ['Exam', exam.name],
    [],
    ['Code', 'Subject', 'Max Marks', 'Passing Marks', 'Marks Obtained', 'Status'],
    ...result.subjects.map((row) => [
      row.code,
      row.name,
      row.maxMarks,
      row.passingMarks,
      row.isAbsent ? 'AB' : (row.marksObtained ?? ''),
      row.status,
    ]),
    [],
    ['Total', result.totalMarks, 'Out of', result.maxTotal],
    ['Percentage', result.percentage ?? ''],
    ['Grade', result.grade ?? ''],
    ['Result', result.result],
  ];
  return {
    buffer: Buffer.from(toCsv(rows), 'utf8'),
    filename: `${fileParts('result', student.enrollmentNo, exam.name)}.csv`,
    type: 'text/csv; charset=utf-8',
  };
}

// whole class

export async function classSummaryPdf(examId, filters) {
  const data = await getClassSummary(examId, filters);
  const { text, departmentCode } = await describeFilters(filters);
  const buffer = await renderPdf((doc) => drawClassSummary(doc, data, text), `Class summary - ${data.exam.name}`);
  return {
    buffer,
    filename: `${fileParts('class-summary', data.exam.name, departmentCode)}.pdf`,
    type: 'application/pdf',
  };
}

export async function classResultsCsv(examId, filters) {
  const { examRow, subjects, entries } = await loadClassEntries(examId, filters);
  const { departmentCode } = await describeFilters(filters);

  // Ranked students first, then the ones whose marks are incomplete.
  const sorted = [...entries].sort((a, b) => {
    if (a.rank === null && b.rank === null) return a.student.enrollmentNo.localeCompare(b.student.enrollmentNo);
    if (a.rank === null) return 1;
    if (b.rank === null) return -1;
    return a.rank - b.rank || a.student.enrollmentNo.localeCompare(b.student.enrollmentNo);
  });

  const header = [
    'Rank',
    'Enrollment No',
    'Name',
    'Department',
    ...subjects.map((subject) => subject.code),
    'Total',
    'Max Total',
    'Percentage',
    'Grade',
    'Result',
  ];
  const rows = sorted.map(({ student, result, rank }) => [
    rank ?? '',
    student.enrollmentNo,
    student.fullName,
    student.department.code,
    ...result.subjects.map((row) => (row.isAbsent ? 'AB' : (row.marksObtained ?? ''))),
    result.totalMarks,
    result.maxTotal,
    result.percentage ?? '',
    result.grade ?? '',
    result.result,
  ]);

  return {
    buffer: Buffer.from(toCsv([header, ...rows]), 'utf8'),
    filename: `${fileParts('class-results', examRow.name, departmentCode)}.csv`,
    type: 'text/csv; charset=utf-8',
  };
}
