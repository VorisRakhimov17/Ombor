import { Router } from 'express';
import { unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { q, tx } from '../db.js';
import { sign, requireAuth } from '../auth.js';
import { h, bad, str, normPhone, slugify, HttpError } from '../util.js';
import { limiter } from '../limit.js';

const r = Router();
const MIN = 60 * 1000;
const signups = limiter(5, 60 * MIN, 'Juda ko\'p hisob ochildi. Bir soatdan keyin urinib ko\'ring.');
const fails = limiter(10, 15 * MIN, 'Juda ko\'p noto\'g\'ri urinish. 15 daqiqadan keyin urinib ko\'ring.');
const registrationOpen = () => process.env.REGISTRATION_OPEN === 'true';

async function profile(id) {
  const { rows } = await q(
    `SELECT u.id, u.role, u.name, u.phone, u.username,
            CASE WHEN s.id IS NULL THEN NULL ELSE json_build_object('id', s.id, 'name', s.name, 'slug', s.slug) END AS store
       FROM users u
       LEFT JOIN stores s ON s.id = COALESCE((SELECT id FROM stores WHERE user_id = u.id), u.staff_store_id)
      WHERE u.id = $1`, [id]);
  return rows[0];
}

// Sayt va ilova «Ro'yxatdan o'tish» havolasini shunga qarab ko'rsatadi
r.get('/config', (_req, res) => res.json({ registration: registrationOpen() }));

// Yangi hisob: login, parol va do'kon nomi. Har bir hisobga o'zining alohida bo'sh ombori ochiladi.
r.post('/register', h(async (req, res) => {
  if (!registrationOpen()) throw new HttpError(403, 'Ro\'yxatdan o\'tish yopiq. Hisob uchun administratorga murojaat qiling.');
  const login = String(req.body.login ?? '').trim();
  const password = String(req.body.password ?? '');
  const storeName = str(req.body.storeName, 80);
  if (!storeName) throw bad('Do\'kon nomini kiriting');
  if (!/^[a-z][a-z0-9._-]{2,31}$/i.test(login)) throw bad('Login 3–32 belgi bo\'lsin: lotin harfi bilan boshlanadi, harf, raqam va . _ - mumkin');
  if (password.length < 8) throw bad('Parol kamida 8 belgi bo\'lsin');
  if (Buffer.byteLength(password) > 72) throw bad('Parol juda uzun');
  if (password.toLowerCase().includes(login.toLowerCase())) throw bad('Parol ichida login bo\'lmasin');
  signups.check(req.ip);

  const hash = await bcrypt.hash(password, 10);
  let id;
  try {
    id = await tx(async (c) => {
      const u = await c.query(`INSERT INTO users(role,name,username,password_hash) VALUES('supplier',$1,$1,$2) RETURNING id`, [login, hash]);
      const uid = u.rows[0].id;
      let slug = slugify(storeName);
      if ((await c.query('SELECT 1 FROM stores WHERE slug = $1', [slug])).rowCount) slug += '-' + uid;
      await c.query('INSERT INTO stores(user_id,name,slug) VALUES($1,$2,$3)', [uid, storeName, slug]);
      return uid;
    });
  } catch (e) {
    if (e.code === '23505' && e.constraint === 'users_username_key') throw bad('Bu login band, boshqasini tanlang');
    throw e;
  }
  signups.hit(req.ip);
  const user = await profile(id);
  res.status(201).json({ token: sign(user), user });
}));

r.post('/login', h(async (req, res) => {
  // Kirish: telefon raqam yoki login (harf bo'lsa — login deb qaraladi)
  const id = String(req.body.login ?? req.body.phone ?? '').trim();
  const key = req.ip + ' ' + id.toLowerCase();
  fails.check(key);
  const { rows } = /[a-z]/i.test(id)
    ? await q('SELECT id, role, password_hash FROM users WHERE lower(username) = lower($1)', [id])
    : await q('SELECT id, role, password_hash FROM users WHERE phone = $1', [normPhone(id)]);
  const ok = rows[0] && await bcrypt.compare(String(req.body.password || ''), rows[0].password_hash);
  if (!ok) { fails.hit(key); return res.status(401).json({ error: 'Login yoki parol noto\'g\'ri' }); }
  fails.reset(key);
  const user = await profile(rows[0].id);
  res.json({ token: sign(user), user });
}));

r.get('/me', requireAuth, h(async (req, res) => {
  res.json({ user: await profile(req.user.id) });
}));

// Hisobni butunlay o'chirish (parol bilan tasdiqlanadi): ombori, mahsulotlari, tarixi va rasmlari ham o'chadi
r.delete('/me', requireAuth, h(async (req, res) => {
  const key = 'del ' + req.user.id;
  fails.check(key);
  const { rows: [u] } = await q('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!u || !(await bcrypt.compare(String(req.body?.password ?? ''), u.password_hash))) { fails.hit(key); throw bad('Parol noto\'g\'ri'); }
  const images = await tx(async (c) => {
    const { rows } = await c.query(
      'SELECT DISTINCT unnest(p.images) AS url FROM products p JOIN stores s ON s.id = p.store_id WHERE s.user_id = $1', [req.user.id]);
    await c.query('DELETE FROM users WHERE id = $1', [req.user.id]); // qolgani ON DELETE CASCADE
    const urls = rows.map((x) => x.url);
    const used = await c.query('SELECT DISTINCT unnest(images) AS url FROM products WHERE images && $1::text[]', [urls]);
    const keep = new Set(used.rows.map((x) => x.url));
    return urls.filter((x) => !keep.has(x));
  });
  const dir = fileURLToPath(new URL('../../uploads/', import.meta.url));
  // Faqat ilovadan yuklangan rasmlar (UUID nomli); umumiy namuna rasmlarga tegilmaydi
  for (const url of images) {
    const m = /^\/uploads\/([0-9a-f-]{36}\.[a-z0-9]{1,5})$/.exec(url);
    if (m) await unlink(dir + m[1]).catch(() => {});
  }
  res.json({ ok: true });
}));

export default r;
