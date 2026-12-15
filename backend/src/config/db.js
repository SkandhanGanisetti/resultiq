import pg from 'pg';
import { env } from './env.js';

const { Pool, types } = pg;

// Return DATE columns as plain 'YYYY-MM-DD' text (avoids time-zone shifts).
types.setTypeParser(1082, (value) => value);

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err.message);
});

// Simple helper so the rest of the code does not import the pool directly.
export const query = (text, params) => pool.query(text, params);

// Runs several queries as one all-or-nothing unit.
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function testConnection() {
  const result = await pool.query('SELECT NOW() AS now');
  return result.rows[0].now;
}
