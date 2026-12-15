// Xodim hisobini ochish yoki parolini yangilash (ro'yxatdan o'tish yopiq bo'lgani uchun).
// Ishlatish:  NEW_PASSWORD='...' node src/add-user.js <login> <ombor-slug> [Ism]
// Parol buyruq qatoriga yozilmaydi — NEW_PASSWORD orqali beriladi (tarixda qolmasin).
import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const [login, storeSlug, name = login] = process.argv.slice(2);
const password = process.env.NEW_PASSWORD || '';
if (!login || !storeSlug) {
  console.log("Foydalanish: NEW_PASSWORD='...' node src/add-user.js <login> <ombor-slug> [Ism]");
  process.exit(1);
}
if (!/^[a-z][a-z0-9._-]{2,31}$/i.test(login)) { console.error('Login 3–32 belgi: harf bilan boshlanadi, harf/raqam/._-'); process.exit(1); }
if (password.length < 6) { console.error('NEW_PASSWORD kamida 6 belgi bo\'lsin'); process.exit(1); }

const { rows: [store] } = await pool.query('SELECT id, name FROM stores WHERE slug = $1', [storeSlug]);
if (!store) { console.error(`Ombor topilmadi: ${storeSlug}`); process.exit(1); }

const hash = await bcrypt.hash(password, 10);
const { rows: [u] } = await pool.query(
  `INSERT INTO users(role, name, username, password_hash, staff_store_id)
   VALUES('supplier', $1, $2, $3, $4)
   ON CONFLICT (lower(username)) DO UPDATE SET password_hash = EXCLUDED.password_hash, staff_store_id = EXCLUDED.staff_store_id, name = EXCLUDED.name
   RETURNING id, (xmax = 0) AS created`,
  [name, login, hash, store.id]);
console.log(`${u.created ? 'Hisob ochildi' : 'Parol yangilandi'}: «${login}» → «${store.name}» ombori (id ${u.id}).`);
await pool.end();
