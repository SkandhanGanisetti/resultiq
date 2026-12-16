import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const toPublicUser = (row) => ({
  id: row.id,
  username: row.username,
  fullName: row.full_name,
  role: row.role,
});

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

export async function login({ username, password, role }) {
  const { rows } = await query(
    'SELECT id, username, full_name, password_hash, role, is_active FROM users WHERE username = $1',
    [username.toLowerCase()]
  );
  const user = rows[0];

  // Same message for every failure so attackers cannot tell which part was wrong.
  const invalid = new AppError('Invalid credentials', 401);

  if (!user || !user.is_active) throw invalid;

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches || user.role !== role) throw invalid;

  return { token: signToken(user), user: toPublicUser(user) };
}

export async function register({ username, fullName, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (username, full_name, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, full_name, role`,
    [username.toLowerCase(), fullName, passwordHash, role]
  );
  return toPublicUser(rows[0]);
}

export async function getUserById(id) {
  const { rows } = await query(
    'SELECT id, username, full_name, role FROM users WHERE id = $1 AND is_active = TRUE',
    [id]
  );
  if (!rows[0]) throw new AppError('User not found', 404);
  return toPublicUser(rows[0]);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1 AND is_active = TRUE', [userId]);
  if (!rows[0]) throw new AppError('User not found', 404);

  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!matches) {
    // 400 (not 401) so the app does not mistake this for an expired login.
    throw new AppError('Current password is incorrect', 400, [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
}
