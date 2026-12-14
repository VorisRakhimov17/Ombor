import './env.js';
import pg from 'pg';

// NUMERIC va COUNT natijalari JS sonlari bo'lib kelsin
pg.types.setTypeParser(1700, (v) => parseFloat(v));
pg.types.setTypeParser(20, (v) => parseInt(v, 10));

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL topilmadi. server/.env faylini .env.example asosida yarating.');
  process.exit(1);
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export const q = (text, params) => pool.query(text, params);

/** Tranzaksiya: fn(client) ichida xato bo'lsa hammasi bekor qilinadi */
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
