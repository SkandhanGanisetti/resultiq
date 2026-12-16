import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

// Optional: creates a login account for each of the 8 demo students, so the student
// panel can be tried out. Username = enrollment number, password = Student123.
// Safe to run more than once. Run "npm run db:seed:demo" first.
const DEMO_ENROLLMENTS = [
  '22B81A0501', '22B81A0502', '22B81A0503', '22B81A0504',
  '22B81A0505', '22B81A0506', '22B81A0507', '22B81A0508',
];
const DEMO_PASSWORD = 'Student123';

async function seedDemoLogins() {
  try {
    const { rows } = await pool.query(
      'SELECT id, enrollment_no, full_name FROM students WHERE enrollment_no = ANY($1::text[])',
      [DEMO_ENROLLMENTS]
    );
    if (rows.length === 0) {
      throw new Error('Demo students not found. Run "npm run db:seed:demo" first.');
    }

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    for (const student of rows) {
      await pool.query(
        `INSERT INTO users (username, full_name, password_hash, role, student_id)
         VALUES ($1, $2, $3, 'student', $4)
         ON CONFLICT (username) DO UPDATE SET student_id = EXCLUDED.student_id`,
        [student.enrollment_no.toLowerCase(), student.full_name, passwordHash, student.id]
      );
    }
    console.log(`Student logins ready for ${rows.length} demo students (password: ${DEMO_PASSWORD}).`);
  } catch (err) {
    console.error('Creating demo logins failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedDemoLogins();
