import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';

const DEPARTMENTS = [
  ['Computer Science and Engineering', 'CSE'],
  ['Electronics and Communication Engineering', 'ECE'],
  ['Electrical and Electronics Engineering', 'EEE'],
  ['Mechanical Engineering', 'MECH'],
  ['Civil Engineering', 'CIVIL'],
];

// Safe to run many times: creates the admin and default departments only if missing.
async function seed() {
  try {
    if (!env.adminEmail || !env.adminPassword) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
    }

    const existing = await pool.query('SELECT id FROM users WHERE username = $1', [
      env.adminEmail.toLowerCase(),
    ]);

    if (existing.rows.length > 0) {
      console.log('Admin account already exists.');
    } else {
      const passwordHash = await bcrypt.hash(env.adminPassword, 10);
      await pool.query(
        `INSERT INTO users (username, full_name, password_hash, role)
         VALUES ($1, $2, $3, 'admin')`,
        [env.adminEmail.toLowerCase(), env.adminName, passwordHash]
      );
      console.log(`Admin account created: ${env.adminEmail}`);
    }

    for (const [name, code] of DEPARTMENTS) {
      await pool.query(
        'INSERT INTO departments (name, code) VALUES ($1, $2) ON CONFLICT (code) DO NOTHING',
        [name, code]
      );
    }
    console.log(`Departments ensured: ${DEPARTMENTS.map((d) => d[1]).join(', ')}`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
