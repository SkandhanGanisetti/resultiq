import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const SELECT_STUDENT = `
  SELECT s.id, s.enrollment_no, s.full_name, s.email, s.phone, s.department_id,
         d.name AS department_name, d.code AS department_code,
         s.year, s.semester, s.date_of_birth, s.is_active, s.created_at,
         EXISTS (SELECT 1 FROM users u WHERE u.student_id = s.id) AS has_login
  FROM students s
  JOIN departments d ON d.id = s.department_id`;

const toStudent = (row) => ({
  id: row.id,
  enrollmentNo: row.enrollment_no,
  fullName: row.full_name,
  email: row.email,
  phone: row.phone,
  departmentId: row.department_id,
  department: { id: row.department_id, name: row.department_name, code: row.department_code },
  year: row.year,
  semester: row.semester,
  dateOfBirth: row.date_of_birth,
  isActive: row.is_active,
  hasLogin: row.has_login,
  createdAt: row.created_at,
});

// Escapes % and _ so a search for "50%" is taken literally.
const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

async function assertDepartmentExists(client, departmentId) {
  const { rows } = await client.query('SELECT id FROM departments WHERE id = $1', [departmentId]);
  if (rows.length === 0) {
    throw new AppError('Selected department does not exist', 400, [
      { field: 'departmentId', message: 'Selected department does not exist' },
    ]);
  }
}

export async function listStudents({ search, departmentId, year, semester, page, limit }) {
  const where = [];
  const params = [];

  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const i = params.length;
    where.push(`(s.full_name ILIKE $${i} OR s.enrollment_no ILIKE $${i} OR s.email ILIKE $${i})`);
  }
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

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countResult = await query(`SELECT COUNT(*) AS total FROM students s ${whereSql}`, params);
  const total = Number(countResult.rows[0].total);

  const offset = (page - 1) * limit;
  const { rows } = await query(
    `${SELECT_STUDENT} ${whereSql}
     ORDER BY s.enrollment_no ASC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(toStudent),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getStudent(id) {
  const { rows } = await query(`${SELECT_STUDENT} WHERE s.id = $1`, [id]);
  if (!rows[0]) throw new AppError('Student not found', 404);
  return toStudent(rows[0]);
}

export async function createStudent(data) {
  const id = await withTransaction(async (client) => {
    await assertDepartmentExists(client, data.departmentId);

    const { rows } = await client.query(
      `INSERT INTO students (enrollment_no, full_name, email, phone, department_id, year, semester, date_of_birth)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        data.enrollmentNo,
        data.fullName,
        data.email ?? null,
        data.phone ?? null,
        data.departmentId,
        data.year,
        data.semester,
        data.dateOfBirth ?? null,
      ]
    );
    const studentId = rows[0].id;

    if (data.createLogin) {
      const passwordHash = await bcrypt.hash(data.password, 10);
      await client.query(
        `INSERT INTO users (username, full_name, password_hash, role, student_id)
         VALUES ($1, $2, $3, 'student', $4)`,
        [data.enrollmentNo.toLowerCase(), data.fullName, passwordHash, studentId]
      );
    }
    return studentId;
  });

  return getStudent(id);
}

export async function updateStudent(id, data) {
  await withTransaction(async (client) => {
    await assertDepartmentExists(client, data.departmentId);

    const { rowCount } = await client.query(
      `UPDATE students
       SET enrollment_no = $1, full_name = $2, email = $3, phone = $4,
           department_id = $5, year = $6, semester = $7, date_of_birth = $8
       WHERE id = $9`,
      [
        data.enrollmentNo,
        data.fullName,
        data.email ?? null,
        data.phone ?? null,
        data.departmentId,
        data.year,
        data.semester,
        data.dateOfBirth ?? null,
        id,
      ]
    );
    if (rowCount === 0) throw new AppError('Student not found', 404);

    // Keep the student's login account in step with the record.
    await client.query('UPDATE users SET username = $1, full_name = $2 WHERE student_id = $3', [
      data.enrollmentNo.toLowerCase(),
      data.fullName,
      id,
    ]);
  });

  return getStudent(id);
}

export async function deleteStudent(id) {
  const marks = await query('SELECT COUNT(*) AS n FROM marks WHERE student_id = $1', [id]);
  if (Number(marks.rows[0].n) > 0) {
    throw new AppError('Cannot delete a student who has marks recorded', 409);
  }

  await withTransaction(async (client) => {
    await client.query('DELETE FROM users WHERE student_id = $1', [id]);
    const result = await client.query('DELETE FROM students WHERE id = $1', [id]);
    if (result.rowCount === 0) throw new AppError('Student not found', 404);
  });
}
