import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const SELECT_EXAM = `
  SELECT e.id, e.name, e.academic_year, e.semester, e.exam_date, e.status, e.created_at,
         (SELECT COUNT(*) FROM exam_subjects es WHERE es.exam_id = e.id) AS subject_count,
         (SELECT COALESCE(SUM(es.max_marks), 0) FROM exam_subjects es WHERE es.exam_id = e.id) AS total_max_marks,
         EXISTS (
           SELECT 1 FROM marks m JOIN exam_subjects es ON es.id = m.exam_subject_id WHERE es.exam_id = e.id
         ) AS has_marks
  FROM exams e`;

const toExam = (row) => ({
  id: row.id,
  name: row.name,
  academicYear: row.academic_year,
  semester: row.semester,
  examDate: row.exam_date,
  status: row.status,
  subjectCount: Number(row.subject_count),
  totalMaxMarks: Number(row.total_max_marks),
  hasMarks: row.has_marks,
  createdAt: row.created_at,
});

const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

async function assertSubjectsExist(client, subjects) {
  const ids = subjects.map((row) => row.subjectId);
  const { rows } = await client.query('SELECT id FROM subjects WHERE id = ANY($1::int[])', [ids]);
  if (rows.length !== new Set(ids).size) {
    throw new AppError('One or more selected subjects do not exist', 400, [
      { field: 'subjects', message: 'One or more selected subjects do not exist' },
    ]);
  }
}

export async function listExams({ search, status, semester, academicYear, page, limit }) {
  const where = [];
  const params = [];
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    where.push(`e.name ILIKE $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`e.status = $${params.length}`);
  }
  if (semester) {
    params.push(semester);
    where.push(`e.semester = $${params.length}`);
  }
  if (academicYear) {
    params.push(academicYear);
    where.push(`e.academic_year = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countResult = await query(`SELECT COUNT(*) AS total FROM exams e ${whereSql}`, params);
  const total = Number(countResult.rows[0].total);

  const { rows } = await query(
    `${SELECT_EXAM} ${whereSql}
     ORDER BY e.exam_date DESC NULLS LAST, e.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );

  return {
    items: rows.map(toExam),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getExam(id) {
  const { rows } = await query(`${SELECT_EXAM} WHERE e.id = $1`, [id]);
  if (!rows[0]) throw new AppError('Exam not found', 404);

  const subjects = await query(
    `SELECT es.id AS exam_subject_id, es.subject_id, sb.code, sb.name, es.max_marks, es.passing_marks
     FROM exam_subjects es
     JOIN subjects sb ON sb.id = es.subject_id
     WHERE es.exam_id = $1
     ORDER BY sb.code`,
    [id]
  );

  return {
    ...toExam(rows[0]),
    subjects: subjects.rows.map((row) => ({
      examSubjectId: row.exam_subject_id,
      subjectId: row.subject_id,
      code: row.code,
      name: row.name,
      maxMarks: row.max_marks,
      passingMarks: row.passing_marks,
    })),
  };
}

export async function createExam(data) {
  const id = await withTransaction(async (client) => {
    await assertSubjectsExist(client, data.subjects);

    const { rows } = await client.query(
      `INSERT INTO exams (name, academic_year, semester, exam_date, status)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [data.name, data.academicYear, data.semester, data.examDate ?? null, data.status]
    );
    const examId = rows[0].id;

    for (const row of data.subjects) {
      await client.query(
        `INSERT INTO exam_subjects (exam_id, subject_id, max_marks, passing_marks)
         VALUES ($1, $2, $3, $4)`,
        [examId, row.subjectId, row.maxMarks, row.passingMarks]
      );
    }
    return examId;
  });

  return getExam(id);
}

export async function updateExam(id, data) {
  await withTransaction(async (client) => {
    const exam = await client.query('SELECT id FROM exams WHERE id = $1 FOR UPDATE', [id]);
    if (exam.rows.length === 0) throw new AppError('Exam not found', 404);

    await assertSubjectsExist(client, data.subjects);

    const existing = await client.query(
      `SELECT es.id, es.subject_id, es.max_marks, sb.code
       FROM exam_subjects es JOIN subjects sb ON sb.id = es.subject_id
       WHERE es.exam_id = $1`,
      [id]
    );
    const existingBySubject = new Map(existing.rows.map((row) => [row.subject_id, row]));
    const incomingBySubject = new Map(data.subjects.map((row) => [row.subjectId, row]));

    // 1. Subjects removed from the exam: refuse if marks were already entered for them.
    for (const row of existing.rows) {
      if (incomingBySubject.has(row.subject_id)) continue;
      const marks = await client.query('SELECT COUNT(*) AS n FROM marks WHERE exam_subject_id = $1', [row.id]);
      if (Number(marks.rows[0].n) > 0) {
        throw new AppError(`Cannot remove ${row.code} because marks are already entered for it`, 409);
      }
      await client.query('DELETE FROM exam_subjects WHERE id = $1', [row.id]);
    }

    // 2. Subjects kept: refuse to lower the maximum below marks already entered.
    for (const row of data.subjects) {
      const current = existingBySubject.get(row.subjectId);
      if (!current) continue;
      if (row.maxMarks < current.max_marks) {
        const over = await client.query(
          'SELECT COUNT(*) AS n FROM marks WHERE exam_subject_id = $1 AND marks_obtained > $2',
          [current.id, row.maxMarks]
        );
        if (Number(over.rows[0].n) > 0) {
          throw new AppError(
            `Cannot lower the maximum marks of ${current.code} below marks already entered`,
            409
          );
        }
      }
      await client.query('UPDATE exam_subjects SET max_marks = $1, passing_marks = $2 WHERE id = $3', [
        row.maxMarks,
        row.passingMarks,
        current.id,
      ]);
    }

    // 3. New subjects.
    for (const row of data.subjects) {
      if (existingBySubject.has(row.subjectId)) continue;
      await client.query(
        `INSERT INTO exam_subjects (exam_id, subject_id, max_marks, passing_marks)
         VALUES ($1, $2, $3, $4)`,
        [id, row.subjectId, row.maxMarks, row.passingMarks]
      );
    }

    await client.query(
      `UPDATE exams SET name = $1, academic_year = $2, semester = $3, exam_date = $4, status = $5
       WHERE id = $6`,
      [data.name, data.academicYear, data.semester, data.examDate ?? null, data.status, id]
    );
  });

  return getExam(id);
}

export async function setExamStatus(id, status) {
  const result = await query('UPDATE exams SET status = $1 WHERE id = $2', [status, id]);
  if (result.rowCount === 0) throw new AppError('Exam not found', 404);
  return getExam(id);
}

export async function deleteExam(id) {
  const marks = await query(
    `SELECT COUNT(*) AS n FROM marks m JOIN exam_subjects es ON es.id = m.exam_subject_id WHERE es.exam_id = $1`,
    [id]
  );
  if (Number(marks.rows[0].n) > 0) {
    throw new AppError('Cannot delete an exam that has marks recorded', 409);
  }
  const result = await query('DELETE FROM exams WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new AppError('Exam not found', 404);
}
