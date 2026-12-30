import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

// "Today" for expiry is the college's calendar day (India), not the server's UTC day.
const TODAY = "(NOW() AT TIME ZONE 'Asia/Kolkata')::date";

const SELECT_NOTICE = `
  SELECT id, title, message, category, is_pinned, expires_on, created_at, updated_at,
         (expires_on IS NOT NULL AND expires_on < ${TODAY}) AS is_expired
  FROM notices`;

const ORDER = 'ORDER BY is_pinned DESC, created_at DESC, id DESC';

const toNotice = (row) => ({
  ...(row.is_new === undefined ? {} : { isNew: row.is_new }),
  id: row.id,
  title: row.title,
  message: row.message,
  category: row.category,
  isPinned: row.is_pinned,
  expiresOn: row.expires_on,
  isExpired: row.is_expired,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// Admins see every notice, including expired ones.
export async function listAllNotices() {
  const { rows } = await query(`${SELECT_NOTICE} ${ORDER}`);
  return rows.map(toNotice);
}

const NOT_EXPIRED = `(expires_on IS NULL OR expires_on >= ${TODAY})`;

// A notice is new for a user when it was posted after they last opened the board.
const SEEN_AT = `(SELECT notices_seen_at FROM users WHERE id = $1)`;

// Students only see notices that have not expired.
export async function listActiveNotices(userId) {
  const { rows } = await query(
    `SELECT id, title, message, category, is_pinned, expires_on, created_at, updated_at,
            FALSE AS is_expired,
            (${SEEN_AT} IS NULL OR created_at > ${SEEN_AT}) AS is_new
       FROM notices
      WHERE ${NOT_EXPIRED}
      ${ORDER}`,
    [userId]
  );
  return rows.map(toNotice);
}

export async function countUnread(userId) {
  const { rows } = await query(
    `SELECT COUNT(*) AS total
       FROM notices
      WHERE ${NOT_EXPIRED}
        AND (${SEEN_AT} IS NULL OR created_at > ${SEEN_AT})`,
    [userId]
  );
  return Number(rows[0].total);
}

export async function markAllRead(userId) {
  await query('UPDATE users SET notices_seen_at = NOW() WHERE id = $1', [userId]);
}

async function getNotice(id) {
  const { rows } = await query(`${SELECT_NOTICE} WHERE id = $1`, [id]);
  if (!rows[0]) throw new AppError('Notice not found', 404);
  return toNotice(rows[0]);
}

export async function createNotice({ title, message, category, isPinned, expiresOn }, userId) {
  const { rows } = await query(
    `INSERT INTO notices (title, message, category, is_pinned, expires_on, created_by)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [title, message, category, isPinned, expiresOn ?? null, userId]
  );
  return getNotice(rows[0].id);
}

export async function updateNotice(id, { title, message, category, isPinned, expiresOn }) {
  const { rowCount } = await query(
    `UPDATE notices
        SET title = $1, message = $2, category = $3, is_pinned = $4, expires_on = $5
      WHERE id = $6`,
    [title, message, category, isPinned, expiresOn ?? null, id]
  );
  if (rowCount === 0) throw new AppError('Notice not found', 404);
  return getNotice(id);
}

export async function deleteNotice(id) {
  const { rowCount } = await query('DELETE FROM notices WHERE id = $1', [id]);
  if (rowCount === 0) throw new AppError('Notice not found', 404);
}
