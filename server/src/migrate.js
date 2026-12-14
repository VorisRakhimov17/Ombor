import './env.js';
import pg from 'pg';
import { readFile } from 'node:fs/promises';

const url = new URL(process.env.DATABASE_URL || '');
const dbName = decodeURIComponent(url.pathname.slice(1));
if (!dbName) {
  console.error('DATABASE_URL ichida baza nomi yo\'q');
  process.exit(1);
}

// 1) Baza yo'q bo'lsa — yaratamiz
const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
if (!exists.rowCount) {
  await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
  console.log(`Baza yaratildi: ${dbName}`);
}
await admin.end();

// 2) Jadvallar
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
const sql = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
await client.query(sql);
await client.end();
console.log('Jadvallar tayyor.');
