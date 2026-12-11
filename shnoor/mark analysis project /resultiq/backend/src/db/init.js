import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function init() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Database schema created successfully.');
  } catch (err) {
    console.error('Failed to create schema:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

init();
