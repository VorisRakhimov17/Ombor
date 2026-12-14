import { Router } from 'express';
import { q } from '../db.js';
import { h, int, str, SEASONS } from '../util.js';

const r = Router();

// Ro'yxatlar uchun bir xil ustunlar
const CARD = `
  p.id, p.title, p.price, p.old_price, p.images, p.season, p.brand, p.created_at,
  s.name AS store_name, s.slug AS store_slug,
  COALESCE(v.stock, 0)::int AS stock,
  COALESCE(v.sizes, '{}') AS sizes,
  COALESCE(sold.qty, 0)::int AS sold`;
const JOINS = `
  JOIN stores s ON s.id = p.store_id
  LEFT JOIN LATERAL (
    SELECT SUM(stock) AS stock,
           array_agg(DISTINCT size ORDER BY size) FILTER (WHERE stock > 0 AND size <> '') AS sizes
      FROM variants WHERE product_id = p.id) v ON true
  LEFT JOIN LATERAL (
    SELECT SUM(-qty) AS qty FROM stock_movements m
     WHERE m.product_id = p.id AND m.type = 'sale') sold ON true`;

r.get('/categories', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT c.id, c.name, c.slug,
            (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active')::int AS count
       FROM categories c ORDER BY c.sort, c.name`);
  res.json(rows);
}));

r.get('/products', h(async (req, res) => {
  const where = [`p.status = 'active'`];
  const args = [];
  const add = (sql, v) => { args.push(v); where.push(sql.replace('?', '$' + args.length)); };

  const search = str(req.query.q, 100);
  if (search) add(`(p.title ILIKE ? OR p.brand ILIKE $${args.length + 1} OR s.name ILIKE $${args.length + 1})`, `%${search}%`);
  if (req.query.category) add('p.category_id = (SELECT id FROM categories WHERE slug = ?)', str(req.query.category, 60));
  if (SEASONS.includes(req.query.season)) add('p.season = ?', req.query.season);
  if (req.query.store) add('s.slug = ?', str(req.query.store, 80));
  if (int(req.query.min) != null) add('p.price >= ?', int(req.query.min));
  if (int(req.query.max) != null) add('p.price <= ?', int(req.query.max));
  if (req.query.size) add('EXISTS (SELECT 1 FROM variants x WHERE x.product_id = p.id AND x.size = ? AND x.stock > 0)', str(req.query.size, 10));
  if (req.query.instock === '1') where.push('COALESCE(v.stock,0) > 0');
  if (req.query.sale === '1') where.push('p.old_price > p.price');

  const order = {
    new: 'p.created_at DESC',
    cheap: 'p.price ASC',
    expensive: 'p.price DESC',
    popular: 'COALESCE(sold.qty,0) DESC, p.created_at DESC',
  }[req.query.sort] || 'COALESCE(v.stock,0) > 0 DESC, COALESCE(sold.qty,0) DESC, p.created_at DESC';

  const limit = Math.min(int(req.query.limit, 24), 60);
  const page = Math.max(int(req.query.page, 1), 1);
  const base = `FROM products p ${JOINS} WHERE ${where.join(' AND ')}`;

  const [list, count] = await Promise.all([
    q(`SELECT ${CARD} ${base} ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`, args),
    q(`SELECT COUNT(*)::int AS n ${base}`, args),
  ]);
  res.json({ items: list.rows, total: count.rows[0].n, page, pages: Math.ceil(count.rows[0].n / limit) });
}));

r.get('/products/:id', h(async (req, res) => {
  const id = int(req.params.id);
  const { rows } = await q(
    `SELECT ${CARD}, p.description, p.category_id, p.store_id,
            c.name AS category_name, c.slug AS category_slug,
            s.phone AS store_phone, s.description AS store_description
       FROM products p ${JOINS} LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = $1 AND p.status = 'active'`, [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Mahsulot topilmadi' });
  const p = rows[0];
  const [variants, related] = await Promise.all([
    q('SELECT id, size, color, stock FROM variants WHERE product_id = $1 ORDER BY color, size', [id]),
    q(`SELECT ${CARD} FROM products p ${JOINS}
        WHERE p.status = 'active' AND p.id <> $1 AND (p.category_id = $2 OR p.store_id = $3)
        ORDER BY (p.category_id = $2) DESC, p.created_at DESC LIMIT 10`, [id, p.category_id, p.store_id]),
  ]);
  res.json({ ...p, variants: variants.rows, related: related.rows });
}));

r.get('/stores/:slug', h(async (req, res) => {
  const { rows } = await q(
    `SELECT s.id, s.name, s.slug, s.description, s.phone, s.address, s.created_at,
            (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id AND p.status = 'active')::int AS products
       FROM stores s WHERE s.slug = $1`, [str(req.params.slug, 80)]);
  if (!rows[0]) return res.status(404).json({ error: 'Do\'kon topilmadi' });
  res.json(rows[0]);
}));

export default r;
