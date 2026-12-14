// Loyiha uchun alohida lokal PostgreSQL (faqat kompyuterda ishlab chiqish uchun).
// Kompyuterdagi PostgreSQL dasturidan foydalanadi, lekin tizimdagi bazaga tegmaydi:
// ma'lumotlar loyiha ichidagi .pgdata papkasida, port 5433.
//   npm run db:init    — bir marta: serverni yaratadi va server/.env ni to'ldiradi
//   npm run db:start   — har safar kompyuter yoqilgandan keyin
//   npm run db:stop
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BIN = process.env.PG_BIN || 'C:\\Program Files\\PostgreSQL\\17\\bin';
const PORT = process.env.PG_PORT || '5433';
const DATA = fileURLToPath(new URL('../../.pgdata', import.meta.url));
const ENV = fileURLToPath(new URL('../.env', import.meta.url));
const exe = (name) => join(BIN, process.platform === 'win32' ? name + '.exe' : name);

function run(name, args, quiet = false) {
  // Server jarayoni oqimlarni meros qilib olmasin — aks holda terminal yopilmay qoladi
  const r = spawnSync(exe(name), args, { stdio: quiet ? 'ignore' : 'inherit' });
  if (r.error) { console.error(`${name} topilmadi (${BIN}). PG_BIN ni to'g'ri ko'rsating.`); process.exit(1); }
  return r.status;
}

const cmd = process.argv[2];

if (cmd === 'init') {
  if (existsSync(join(DATA, 'PG_VERSION'))) {
    console.log('Lokal baza serveri allaqachon yaratilgan (.pgdata).');
    process.exit(0);
  }
  const password = randomBytes(18).toString('base64url');
  const pwfile = join(tmpdir(), 'ombor-pw-' + process.pid);
  writeFileSync(pwfile, password);
  const code = run('initdb', ['-D', DATA, '-U', 'ombor', '--pwfile', pwfile, '-A', 'scram-sha-256', '-E', 'UTF8', '--no-locale']);
  rmSync(pwfile, { force: true });
  if (code !== 0) process.exit(code);
  appendFileSync(join(DATA, 'postgresql.conf'), `\nport = ${PORT}\nlisten_addresses = 'localhost'\n`);

  const url = `postgres://ombor:${password}@localhost:${PORT}/ombor_market`;
  let env = existsSync(ENV) ? readFileSync(ENV, 'utf8') : '';
  env = /^DATABASE_URL=.*$/m.test(env) ? env.replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=' + url) : `DATABASE_URL=${url}\n` + env;
  writeFileSync(ENV, env);
  console.log(`Tayyor. server/.env ga ulanish yozildi (port ${PORT}). Endi: npm run db:start`);
} else if (cmd === 'start') {
  if (run('pg_ctl', ['-D', DATA, 'status'], true) === 0) { console.log('Baza serveri allaqachon ishlayapti.'); process.exit(0); }
  const code = run('pg_ctl', ['-D', DATA, '-l', join(DATA, 'server.log'), '-w', 'start'], true);
  console.log(code === 0 ? `Baza serveri ishga tushdi (port ${PORT}).` : 'Ishga tushmadi — .pgdata/server.log ni qarang.');
  process.exit(code);
} else if (cmd === 'stop') {
  process.exit(run('pg_ctl', ['-D', DATA, 'stop']));
} else if (cmd === 'status') {
  process.exit(run('pg_ctl', ['-D', DATA, 'status']));
} else {
  console.log('Foydalanish: node src/localdb.js init|start|stop|status');
}
