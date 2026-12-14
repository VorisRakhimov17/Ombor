import { Router } from 'express';
import { q, tx } from '../db.js';
import { requireAuth } from '../auth.js';
import { h, bad, int, str, normPhone } from '../util.js';

const r = Router();

/** Buyurtma qabul qilish: savat do'konlar bo'yicha alohida buyurtmalarga bo'linadi,
 *  qoldiq tekshiriladi va darhol ayiriladi (band qilinadi). */
r.post('/', requireAuth, h(async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const name = str(req.body.name, 80);
  const phone = normPhone(req.body.phone);
  const address = str(req.body.address, 300);
  const note = str(req.body.note, 500);
  if (!items.length) throw bad('Savat bo\'sh');
  if (!name || phone.length < 12) throw bad('Ism va telefon raqamini to\'g\'ri kiriting');
  if (!address) throw bad('Yetkazib berish manzilini kiriting');

  const want = new Map();
  for (const it of items) {
    const vid = int(it.variantId), n = int(it.qty);
    if (!vid || !n || n < 1 || n > 10000) throw bad('Savatda noto\'g\'ri miqdor bor');
    want.set(vid, (want.get(vid) || 0) + n);
  }

  const created = await tx(async (c) => {
    const ids = [...want.keys()];
    const { rows: vs } = await c.query(
      `SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.title, p.price, p.images, p.store_id
         FROM variants v JOIN products p ON p.id = v.product_id
        WHERE v.id = ANY($1) AND p.status = 'active'
        ORDER BY v.id FOR UPDATE OF v`, [ids]);
    if (vs.length !== ids.length) throw bad('Savatdagi ba\'zi mahsulotlar endi sotuvda yo\'q');
    for (const v of vs) {
      if (v.stock < want.get(v.id)) {
        throw bad(`«${v.title}»${v.size ? ' ' + v.size + '-o\'lcham' : ''}: omborda faqat ${v.stock} dona qoldi`);
      }
    }
    const byStore = new Map();
    for (const v of vs) {
      if (!byStore.has(v.store_id)) byStore.set(v.store_id, []);
      byStore.get(v.store_id).push(v);
    }
    const out = [];
    for (const [storeId, list] of byStore) {
      const total = list.reduce((a, v) => a + v.price * want.get(v.id), 0);
      const o = await c.query(
        `INSERT INTO orders(buyer_id,store_id,total,name,phone,address,note)
         VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [req.user.id, storeId, total, name, phone, address, note]);
      const oid = o.rows[0].id;
      for (const v of list) {
        const n = want.get(v.id);
        await c.query(
          `INSERT INTO order_items(order_id,product_id,variant_id,title,size,color,image,price,qty)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [oid, v.product_id, v.id, v.title, v.size, v.color, v.images[0] || null, v.price, n]);
        await c.query('UPDATE variants SET stock = stock - $1 WHERE id = $2', [n, v.id]);
        await c.query(
          `INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,order_id)
           VALUES($1,$2,$3,'sale','online',$4,$5,$6)`, [storeId, v.id, v.product_id, -n, v.price, oid]);
      }
      out.push({ id: oid, total });
    }
    return out;
  });
  res.status(201).json({ orders: created });
}));

r.get('/my', requireAuth, h(async (req, res) => {
  const { rows } = await q(
    `SELECT o.id, o.status, o.total, o.address, o.created_at, s.name AS store_name, s.slug AS store_slug, s.phone AS store_phone,
            json_agg(json_build_object('title', i.title, 'size', i.size, 'color', i.color, 'qty', i.qty,
                     'price', i.price, 'image', i.image, 'product_id', i.product_id) ORDER BY i.id) AS items
       FROM orders o JOIN stores s ON s.id = o.store_id JOIN order_items i ON i.order_id = o.id
      WHERE o.buyer_id = $1 GROUP BY o.id, s.id ORDER BY o.created_at DESC LIMIT 100`, [req.user.id]);
  res.json(rows);
}));

/** Xaridor faqat "yangi" holatdagi buyurtmasini bekor qila oladi */
r.post('/:id/cancel', requireAuth, h(async (req, res) => {
  const id = int(req.params.id);
  await tx(async (c) => {
    const { rows } = await c.query('SELECT id, status, store_id FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE', [id, req.user.id]);
    if (!rows[0]) throw bad('Buyurtma topilmadi');
    if (rows[0].status !== 'new') throw bad('Bu buyurtmani endi bekor qilib bo\'lmaydi — do\'kon bilan bog\'laning');
    await restock(c, rows[0], 'Xaridor bekor qildi');
  });
  res.json({ ok: true });
}));

/** Bekor qilingan buyurtma tovarlarini omborga qaytaradi */
export async function restock(c, order, note) {
  const { rows: items } = await c.query('SELECT variant_id, product_id, qty, price FROM order_items WHERE order_id = $1', [order.id]);
  for (const it of items) {
    if (!it.variant_id) continue;
    await c.query('UPDATE variants SET stock = stock + $1 WHERE id = $2', [it.qty, it.variant_id]);
    await c.query(
      `INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,order_id,note)
       VALUES($1,$2,$3,'return','online',$4,$5,$6,$7)`, [order.store_id, it.variant_id, it.product_id, it.qty, it.price, order.id, note]);
  }
  await c.query(`UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1`, [order.id]);
}

/* ---- Sevimlilar ---- */
export const favorites = Router();
favorites.get('/', requireAuth, h(async (req, res) => {
  const { rows } = await q(
    `SELECT p.id, p.title, p.price, p.old_price, p.images, p.season, s.name AS store_name, s.slug AS store_slug,
            COALESCE((SELECT SUM(stock) FROM variants WHERE product_id = p.id), 0)::int AS stock,
            '{}'::text[] AS sizes, 0 AS sold
       FROM favorites f JOIN products p ON p.id = f.product_id JOIN stores s ON s.id = p.store_id
      WHERE f.user_id = $1 AND p.status = 'active' ORDER BY f.created_at DESC`, [req.user.id]);
  res.json(rows);
}));
favorites.post('/:id', requireAuth, h(async (req, res) => {
  await q('INSERT INTO favorites(user_id, product_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.user.id, int(req.params.id)]);
  res.json({ ok: true });
}));
favorites.delete('/:id', requireAuth, h(async (req, res) => {
  await q('DELETE FROM favorites WHERE user_id = $1 AND product_id = $2', [req.user.id, int(req.params.id)]);
  res.json({ ok: true });
}));

export default r;
