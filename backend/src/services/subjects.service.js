import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const SELECT_SUBJECT = `
  SELECT sb.id, sb.code, sb.name, sb.department_id,
         d.name AS department_name, d.code AS department_code,
         (SELECT COUNT(*) FROM exam_subjects es WHERE es.subject_id = sb.id) AS exam_count
  FROM subjects sb
  LEFT JOIN departments d ON d.id = sb.department_id`;

const toSubject = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  departmentId: row.department_id,
  department: row.department_id
    ? { id: row.department_id, name: row.department_name, code: row.department_code }
    : null,
  examCount: Number(row.exam_count),
});

const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

async function assertDepartmentExists(departmentId) {
  if (!departmentId) return;
  const { rows } = await query('SELECT id FROM departments WHERE id = $1', [departmentId]);
  if (rows.length === 0) {
    throw new AppError('Selected department does not exist', 400, [
      { field: 'departmentId', message: 'Selected department does not exist' },
    ]);
  }
}

export async function listSubjects({ search, departmentId }) {
  const where = [];
  const params = [];
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    where.push(`(sb.name ILIKE $${params.length} OR sb.code ILIKE $${params.length})`);
  }
  if (departmentId) {
    params.push(departmentId);
    where.push(`sb.department_id = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows } = await query(`${SELECT_SUBJECT} ${whereSql} ORDER BY sb.code`, params);
  return rows.map(toSubject);
}

async function getSubject(id) {
  const { rows } = await query(`${SELECT_SUBJECT} WHERE sb.id = $1`, [id]);
  if (!rows[0]) throw new AppError('Subject not found', 404);
  return toSubject(rows[0]);
}

export async function createSubject({ code, name, departmentId }) {
  await assertDepartmentExists(departmentId);
  const { rows } = await query(
    'INSERT INTO subjects (code, name, department_id) VALUES ($1, $2, $3) RETURNING id',
    [code, name, departmentId ?? null]
  );
  return getSubject(rows[0].id);
}

export async function updateSubject(id, { code, name, departmentId }) {
  await assertDepartmentExists(departmentId);
  const result = await query(
    'UPDATE subjects SET code = $1, name = $2, department_id = $3 WHERE id = $4',
    [code, name, departmentId ?? null, id]
  );
  if (result.rowCount === 0) throw new AppError('Subject not found', 404);
  return getSubject(id);
}

export async function deleteSubject(id) {
  const used = await query('SELECT COUNT(*) AS n FROM exam_subjects WHERE subject_id = $1', [id]);
  if (Number(used.rows[0].n) > 0) {
    throw new AppError('Cannot delete a subject that is used in an exam', 409);
  }
  const result = await query('DELETE FROM subjects WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new AppError('Subject not found', 404);
}
