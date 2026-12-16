import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { parseCsv } from '../utils/csv.js';

const MARK_PATTERN = /^\d+(\.\d{1,2})?$/;
const MAX_ERRORS = 100;

const isValidMark = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && Math.round(value * 100) / 100 === value;

// ---------------------------------------------------------------- sheet

export async function getMarksSheet(examId, { departmentId, year, semester, search }) {
  const examResult = await query(
    'SELECT id, name, academic_year, semester, status FROM exams WHERE id = $1',
    [examId]
  );
  if (!examResult.rows[0]) throw new AppError('Exam not found', 404);
  const exam = examResult.rows[0];

  const subjectResult = await query(
    `SELECT es.id AS exam_subject_id, es.subject_id, sb.code, sb.name, es.max_marks, es.passing_marks
     FROM exam_subjects es JOIN subjects sb ON sb.id = es.subject_id
     WHERE es.exam_id = $1 ORDER BY sb.code`,
    [examId]
  );
  const subjects = subjectResult.rows.map((row) => ({
    examSubjectId: row.exam_subject_id,
    subjectId: row.subject_id,
    code: row.code,
    name: row.name,
    maxMarks: row.max_marks,
    passingMarks: row.passing_marks,
  }));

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
  if (search) {
    params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    where.push(`(s.full_name ILIKE $${params.length} OR s.enrollment_no ILIKE $${params.length})`);
  }

  const studentResult = await query(
    `SELECT s.id, s.enrollment_no, s.full_name FROM students s
     WHERE ${where.join(' AND ')} ORDER BY s.enrollment_no LIMIT 1000`,
    params
  );

  const marksByStudent = new Map();
  if (studentResult.rows.length > 0 && subjects.length > 0) {
    const markResult = await query(
      `SELECT student_id, exam_subject_id, marks_obtained, is_absent FROM marks
       WHERE student_id = ANY($1::int[]) AND exam_subject_id = ANY($2::int[])`,
      [studentResult.rows.map((r) => r.id), subjects.map((s) => s.examSubjectId)]
    );
    for (const row of markResult.rows) {
      if (!marksByStudent.has(row.student_id)) marksByStudent.set(row.student_id, {});
      marksByStudent.get(row.student_id)[row.exam_subject_id] = {
        marksObtained: row.marks_obtained === null ? null : Number(row.marks_obtained),
        isAbsent: row.is_absent,
      };
    }
  }

  return {
    exam: {
      id: exam.id,
      name: exam.name,
      academicYear: exam.academic_year,
      semester: exam.semester,
      status: exam.status,
    },
    subjects,
    students: studentResult.rows.map((row) => ({
      id: row.id,
      enrollmentNo: row.enrollment_no,
      fullName: row.full_name,
      marks: marksByStudent.get(row.id) ?? {},
    })),
  };
}

// ---------------------------------------------------------------- saving

async function loadExamSubjects(client, examId) {
  const exam = await client.query('SELECT id FROM exams WHERE id = $1', [examId]);
  if (exam.rows.length === 0) throw new AppError('Exam not found', 404);

  const { rows } = await client.query(
    `SELECT es.id, es.max_marks, sb.code
     FROM exam_subjects es JOIN subjects sb ON sb.id = es.subject_id
     WHERE es.exam_id = $1`,
    [examId]
  );
  return {
    byId: new Map(rows.map((r) => [r.id, { max: r.max_marks, code: r.code }])),
    byCode: new Map(rows.map((r) => [r.code.toUpperCase(), { id: r.id, max: r.max_marks, code: r.code }])),
  };
}

// entries: [{ studentId, examSubjectId, marksObtained, isAbsent }] (already validated)
async function applyEntries(client, entries, userId) {
  const upserts = entries.filter((e) => e.isAbsent || (e.marksObtained !== null && e.marksObtained !== undefined));
  const clears = entries.filter((e) => !upserts.includes(e));

  if (upserts.length > 0) {
    await client.query(
      `INSERT INTO marks (student_id, exam_subject_id, marks_obtained, is_absent, entered_by)
       SELECT t.student_id, t.exam_subject_id, t.marks_obtained, t.is_absent, $5::int
       FROM unnest($1::int[], $2::int[], $3::numeric[], $4::boolean[])
         AS t(student_id, exam_subject_id, marks_obtained, is_absent)
       ON CONFLICT (student_id, exam_subject_id)
       DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained,
                     is_absent = EXCLUDED.is_absent,
                     entered_by = EXCLUDED.entered_by`,
      [
        upserts.map((e) => e.studentId),
        upserts.map((e) => e.examSubjectId),
        upserts.map((e) => (e.isAbsent ? null : e.marksObtained)),
        upserts.map((e) => Boolean(e.isAbsent)),
        userId ?? null,
      ]
    );
  }

  if (clears.length > 0) {
    await client.query(
      `DELETE FROM marks
       WHERE (student_id, exam_subject_id) IN (
         SELECT * FROM unnest($1::int[], $2::int[])
       )`,
      [clears.map((e) => e.studentId), clears.map((e) => e.examSubjectId)]
    );
  }

  return { saved: upserts.length, cleared: clears.length };
}

export async function saveMarks(examId, entries, userId) {
  return withTransaction(async (client) => {
    const subjects = await loadExamSubjects(client, examId);

    const studentIds = [...new Set(entries.map((e) => e.studentId))];
    const studentResult = await client.query(
      'SELECT id, enrollment_no FROM students WHERE id = ANY($1::int[])',
      [studentIds]
    );
    const enrollmentById = new Map(studentResult.rows.map((r) => [r.id, r.enrollment_no]));

    const errors = [];
    const seen = new Set();

    entries.forEach((entry, index) => {
      const field = `entries.${index}`;
      const base = { studentId: entry.studentId, examSubjectId: entry.examSubjectId };
      const subject = subjects.byId.get(entry.examSubjectId);
      const enrollment = enrollmentById.get(entry.studentId);
      const label = `${enrollment ?? `student ${entry.studentId}`} · ${subject?.code ?? `subject ${entry.examSubjectId}`}`;

      if (!enrollment) {
        errors.push({ field: `${field}.studentId`, message: `${label}: student not found`, ...base });
        return;
      }
      if (!subject) {
        errors.push({ field: `${field}.examSubjectId`, message: `${label}: this subject is not part of the exam`, ...base });
        return;
      }

      const key = `${entry.studentId}:${entry.examSubjectId}`;
      if (seen.has(key)) {
        errors.push({ field, message: `${label}: entered more than once`, ...base });
        return;
      }
      seen.add(key);

      if (entry.isAbsent) {
        if (entry.marksObtained !== null && entry.marksObtained !== undefined) {
          errors.push({ field: `${field}.marksObtained`, message: `${label}: an absent student cannot have marks`, ...base });
        }
        return;
      }
      if (entry.marksObtained === null || entry.marksObtained === undefined) return; // clearing a mark
      if (!isValidMark(entry.marksObtained)) {
        errors.push({
          field: `${field}.marksObtained`,
          message: `${label}: marks must be a number from 0 with at most 2 decimals`,
          ...base,
        });
      } else if (entry.marksObtained > subject.max) {
        errors.push({
          field: `${field}.marksObtained`,
          message: `${label}: marks cannot exceed the maximum of ${subject.max}`,
          ...base,
        });
      }
    });

    if (errors.length > 0) {
      throw new AppError('Some marks could not be saved', 400, errors.slice(0, MAX_ERRORS));
    }

    return applyEntries(client, entries, userId);
  });
}

// ---------------------------------------------------------------- CSV import

const normaliseHeader = (text) => text.trim().toLowerCase().replace(/[\s_-]+/g, '');
const ENROLLMENT_HEADERS = new Set(['enrollmentno', 'enrollment', 'enrollmentnumber', 'rollno']);

export async function importMarks(examId, csvText, userId) {
  return withTransaction(async (client) => {
    const subjects = await loadExamSubjects(client, examId);
    const rows = parseCsv(csvText);

    const fileError = (message) => new AppError(message, 400, [{ row: 1, column: '', field: 'file', message }]);

    if (rows.length === 0 || rows[0].every((cell) => cell.trim() === '')) {
      throw fileError('The file is empty');
    }

    const header = rows[0].map((cell) => cell.trim());
    if (!ENROLLMENT_HEADERS.has(normaliseHeader(header[0]))) {
      throw fileError('The first column must be "enrollment_no"');
    }

    const errors = [];
    const addError = (row, column, message) => errors.push({ row, column, field: `row ${row}`, message });

    // Columns after the first one are subject codes.
    const columns = [];
    const seenColumns = new Set();
    header.slice(1).forEach((code, offset) => {
      const index = offset + 1;
      if (code === '') return;
      const subject = subjects.byCode.get(code.toUpperCase());
      if (!subject) {
        addError(1, code, `Column "${code}" is not a subject of this exam`);
      } else if (seenColumns.has(subject.id)) {
        addError(1, code, `Column "${code}" appears more than once`);
      } else {
        seenColumns.add(subject.id);
        columns.push({ index, subject });
      }
    });
    if (columns.length === 0 && errors.length === 0) {
      throw fileError('The file has no subject columns');
    }

    // Look up every student in the file at once.
    const dataRows = [];
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i].every((cell) => cell.trim() === '')) continue;
      dataRows.push({ rowNumber: i + 1, cells: rows[i] });
    }
    if (dataRows.length === 0) throw fileError('The file has no data rows');
    if (dataRows.length > 2000) throw fileError('The file has too many rows (maximum 2000)');

    const enrollments = dataRows.map((r) => (r.cells[0] ?? '').trim().toUpperCase());
    const studentResult = await client.query(
      'SELECT id, enrollment_no FROM students WHERE enrollment_no = ANY($1::text[])',
      [enrollments.filter(Boolean)]
    );
    const studentByEnrollment = new Map(studentResult.rows.map((r) => [r.enrollment_no, r.id]));

    const entries = [];
    const seenStudents = new Set();

    dataRows.forEach(({ rowNumber, cells }, position) => {
      const enrollment = enrollments[position];
      if (!enrollment) {
        addError(rowNumber, header[0], 'The enrollment number is missing');
        return;
      }
      const studentId = studentByEnrollment.get(enrollment);
      if (!studentId) {
        addError(rowNumber, header[0], `Student ${enrollment} was not found`);
        return;
      }
      if (seenStudents.has(studentId)) {
        addError(rowNumber, header[0], `Student ${enrollment} appears more than once in the file`);
        return;
      }
      seenStudents.add(studentId);

      for (const { index, subject } of columns) {
        const cell = (cells[index] ?? '').trim();
        if (cell === '') continue; // blank = leave unchanged

        if (/^(ab|absent)$/i.test(cell)) {
          entries.push({ studentId, examSubjectId: subject.id, marksObtained: null, isAbsent: true });
        } else if (!MARK_PATTERN.test(cell)) {
          addError(rowNumber, subject.code, `"${cell}" is not a valid mark (use a number or AB)`);
        } else if (Number(cell) > subject.max) {
          addError(rowNumber, subject.code, `${cell} is above the maximum of ${subject.max}`);
        } else {
          entries.push({ studentId, examSubjectId: subject.id, marksObtained: Number(cell), isAbsent: false });
        }
      }
    });

    if (errors.length > 0) {
      const shown = errors.slice(0, MAX_ERRORS);
      const more = errors.length > shown.length ? ` (showing the first ${shown.length})` : '';
      throw new AppError(`${errors.length} problem(s) found in the file${more}. Nothing was saved.`, 400, shown);
    }
    if (entries.length === 0) {
      throw fileError('The file contains no marks to import');
    }

    const result = await applyEntries(client, entries, userId);
    return { ...result, students: seenStudents.size };
  });
}
