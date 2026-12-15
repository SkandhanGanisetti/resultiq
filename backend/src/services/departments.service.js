import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const toDepartment = (row) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  studentCount: Number(row.student_count ?? 0),
});

export async function listDepartments() {
  const { rows } = await query(
    `SELECT d.id, d.name, d.code, COUNT(s.id) AS student_count
     FROM departments d
     LEFT JOIN students s ON s.department_id = d.id
     GROUP BY d.id
     ORDER BY d.name`
  );
  return rows.map(toDepartment);
}

export async function createDepartment({ name, code }) {
  const { rows } = await query(
    'INSERT INTO departments (name, code) VALUES ($1, $2) RETURNING id, name, code',
    [name, code]
  );
  return toDepartment(rows[0]);
}

export async function updateDepartment(id, { name, code }) {
  const { rows } = await query(
    'UPDATE departments SET name = $1, code = $2 WHERE id = $3 RETURNING id, name, code',
    [name, code, id]
  );
  if (!rows[0]) throw new AppError('Department not found', 404);
  return toDepartment(rows[0]);
}

export async function deleteDepartment(id) {
  const students = await query('SELECT COUNT(*) AS n FROM students WHERE department_id = $1', [id]);
  if (Number(students.rows[0].n) > 0) {
    throw new AppError('Cannot delete a department that has students', 409);
  }
  const subjects = await query('SELECT COUNT(*) AS n FROM subjects WHERE department_id = $1', [id]);
  if (Number(subjects.rows[0].n) > 0) {
    throw new AppError('Cannot delete a department that has subjects', 409);
  }
  const result = await query('DELETE FROM departments WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new AppError('Department not found', 404);
}
