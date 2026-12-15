// Yangi hisob ochish (ro'yxatdan o'tish yopiq bo'lgani uchun). Har bir login — o'zining alohida ombori:
// boshqa hisoblarning mahsulot, qoldiq va tarixini ko'rmaydi.
// Ishlatish:  NEW_PASSWORD='...' node src/add-user.js <login> ["Ombor nomi"]
// Login bor bo'lsa — faqat parolini yangilaydi. Parol buyruq qatoriga yozilmaydi (tarixda qolmasin).
import bcrypt from 'bcryptjs';
import { pool, tx } from './db.js';
import { slugify } from './util.js';

const [login, storeName] = process.argv.slice(2);
const password = process.env.NEW_PASSWORD || '';
if (!login) {
  console.log("Foydalanish: NEW_PASSWORD='...' node src/add-user.js <login> [\"Ombor nomi\"]");
  process.exit(1);
}
if (!/^[a-z][a-z0-9._-]{2,31}$/i.test(login)) { console.error('Login 3–32 belgi: harf bilan boshlanadi, harf/raqam/._-'); process.exit(1); }
if (password.length < 6) { console.error('NEW_PASSWORD kamida 6 belgi bo\'lsin'); process.exit(1); }

const hash = await bcrypt.hash(password, 10);
const msg = await tx(async (c) => {
  const old = await c.query('SELECT id FROM users WHERE lower(username) = lower($1)', [login]);
  let id = old.rows[0]?.id;
  if (id) await c.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, hash]);
  else id = (await c.query(`INSERT INTO users(role, name, username, password_hash) VALUES('supplier', $1, $1, $2) RETURNING id`, [login, hash])).rows[0].id;

  // O'z ombori bo'lmasa — yaratamiz (avvalgi umumiy omborga biriktirish bekor qilinadi)
  const own = await c.query('SELECT name FROM stores WHERE user_id = $1', [id]);
  if (own.rowCount) return `${old.rowCount ? 'Parol yangilandi' : 'Hisob ochildi'}: «${login}» → «${own.rows[0].name}» ombori`;
  const name = storeName || login;
  let slug = slugify(name) || 'ombor';
  if ((await c.query('SELECT 1 FROM stores WHERE slug = $1', [slug])).rowCount) slug += '-' + id;
  await c.query('INSERT INTO stores(user_id, name, slug) VALUES($1, $2, $3)', [id, name, slug]);
  await c.query('UPDATE users SET staff_store_id = NULL WHERE id = $1', [id]);
  return `${old.rowCount ? 'Parol yangilandi' : 'Hisob ochildi'}, alohida ombor yaratildi: «${login}» → «${name}» (${slug})`;
});
console.log(msg + '.');
await pool.end();
