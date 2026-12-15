import jwt from 'jsonwebtoken';
import { q } from './db.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret';
if (!process.env.JWT_SECRET) console.warn('Ogohlantirish: JWT_SECRET o\'rnatilmagan, vaqtinchalik kalit ishlatilmoqda.');

export const sign = (user) => jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: '30d' });

/** Token bo'lsa req.user ni to'ldiradi, bo'lmasa o'tkazib yuboradi */
export async function optionalAuth(req, _res, next) {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) {
    try {
      const p = jwt.verify(h.slice(7), SECRET);
      const { rows } = await q(
        `SELECT u.id, u.role, u.name, u.phone, COALESCE(s.id, u.staff_store_id) AS store_id
           FROM users u LEFT JOIN stores s ON s.user_id = u.id WHERE u.id = $1`, [p.id]);
      if (rows[0]) req.user = rows[0];
    } catch { /* yaroqsiz token — mehmon sifatida davom etadi */ }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Avval tizimga kiring' });
  next();
}

export function requireSupplier(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Avval tizimga kiring' });
  if (req.user.role !== 'supplier' || !req.user.store_id) return res.status(403).json({ error: 'Faqat ta\'minotchilar uchun' });
  next();
}
