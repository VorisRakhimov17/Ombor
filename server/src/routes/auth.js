import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q, tx } from '../db.js';
import { sign, requireAuth } from '../auth.js';
import { h, bad, str, normPhone, slugify, HttpError } from '../util.js';

const r = Router();

async function profile(id) {
  const { rows } = await q(
    `SELECT u.id, u.role, u.name, u.phone, u.username,
            CASE WHEN s.id IS NULL THEN NULL ELSE json_build_object('id', s.id, 'name', s.name, 'slug', s.slug) END AS store
       FROM users u
       LEFT JOIN stores s ON s.id = COALESCE((SELECT id FROM stores WHERE user_id = u.id), u.staff_store_id)
      WHERE u.id = $1`, [id]);
  return rows[0];
}

r.post('/register', h(async (req, res) => {
  // Hozir tizim yopiq ombor: yangi hisoblarni faqat administrator ochadi
  if (process.env.REGISTRATION_OPEN !== 'true') throw new HttpError(403, 'Ro\'yxatdan o\'tish yopiq. Hisob uchun administratorga murojaat qiling.');
  const name = str(req.body.name, 80);
  const phone = normPhone(req.body.phone);
  const password = String(req.body.password || '');
  const role = req.body.role === 'supplier' ? 'supplier' : 'buyer';
  const storeName = str(req.body.storeName, 80);
  if (!name) throw bad('Ismingizni kiriting');
  if (phone.length < 12) throw bad('Telefon raqami noto\'g\'ri');
  if (password.length < 6) throw bad('Parol kamida 6 belgi bo\'lsin');
  if (role === 'supplier' && !storeName) throw bad('Do\'kon nomini kiriting');

  const taken = await q('SELECT 1 FROM users WHERE phone = $1', [phone]);
  if (taken.rowCount) throw bad('Bu raqam allaqachon ro\'yxatdan o\'tgan');

  const hash = await bcrypt.hash(password, 10);
  const id = await tx(async (c) => {
    const u = await c.query('INSERT INTO users(role,name,phone,password_hash) VALUES($1,$2,$3,$4) RETURNING id', [role, name, phone, hash]);
    if (role === 'supplier') {
      let slug = slugify(storeName);
      const dup = await c.query('SELECT 1 FROM stores WHERE slug = $1', [slug]);
      if (dup.rowCount) slug += '-' + u.rows[0].id;
      await c.query('INSERT INTO stores(user_id,name,slug,phone) VALUES($1,$2,$3,$4)', [u.rows[0].id, storeName, slug, phone]);
    }
    return u.rows[0].id;
  });
  const user = await profile(id);
  res.status(201).json({ token: sign(user), user });
}));

r.post('/login', h(async (req, res) => {
  // Kirish: telefon raqam yoki login (harf bo'lsa — login deb qaraladi)
  const id = String(req.body.login ?? req.body.phone ?? '').trim();
  const { rows } = /[a-z]/i.test(id)
    ? await q('SELECT id, role, password_hash FROM users WHERE lower(username) = lower($1)', [id])
    : await q('SELECT id, role, password_hash FROM users WHERE phone = $1', [normPhone(id)]);
  const ok = rows[0] && await bcrypt.compare(String(req.body.password || ''), rows[0].password_hash);
  if (!ok) return res.status(401).json({ error: 'Login yoki parol noto\'g\'ri' });
  const user = await profile(rows[0].id);
  res.json({ token: sign(user), user });
}));

r.get('/me', requireAuth, h(async (req, res) => {
  res.json({ user: await profile(req.user.id) });
}));

export default r;
