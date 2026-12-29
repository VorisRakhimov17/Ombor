import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { q, tx } from '../db.js';
import { requireSupplier } from '../auth.js';
import { restock } from './orders.js';
import { h, bad, int, str, money, SEASONS } from '../util.js';
import { limiter } from '../limit.js';

const r = Router();
r.use(requireSupplier);

/* ---------- Rasm yuklash ---------- */
const upload = multer({
  storage: multer.diskStorage({
    destination: fileURLToPath(new URL('../../uploads/', import.meta.url)),
    // Kengaytma fayl nomidan emas, turidan olinadi: .html kabi fayl rasm nomi bilan saytga tushmasin
    filename: (_req, file, cb) => cb(null, `${randomUUID()}.${{ 'image/png': 'png', 'image/webp': 'webp' }[file.mimetype] || 'jpg'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
});
// Ro'yxatdan o'tish ochiq bo'lganda bitta hisob server diskini to'ldirib qo'ymasin
const photos = limiter(500, 24 * 3600 * 1000, 'Bugun juda ko\'p rasm yuklandi. Ertaga davom eting.');
r.post('/upload', (req, _res, next) => { photos.check(req.user.store_id); next(); }, upload.array('images', 8), (req, res) => {
  photos.hit(req.user.store_id, (req.files || []).length);
  res.json({ urls: (req.files || []).map((f) => '/uploads/' + f.filename) });
});

/* ---------- Do'kon ---------- */
r.get('/store', h(async (req, res) => {
  const { rows } = await q('SELECT id, name, slug, description, phone, address, low_stock FROM stores WHERE id = $1', [req.user.store_id]);
  res.json(rows[0]);
}));
r.put('/store', h(async (req, res) => {
  const name = str(req.body.name, 80);
  if (!name) throw bad('Do\'kon nomini kiriting');
  const low = Math.max(0, Math.min(int(req.body.low_stock, 5), 10000));
  await q('UPDATE stores SET name=$1, description=$2, phone=$3, address=$4, low_stock=$5 WHERE id=$6',
    [name, str(req.body.description, 1000), str(req.body.phone, 30), str(req.body.address, 200), low, req.user.store_id]);
  res.json({ ok: true });
}));

/* ---------- Statistika (bosh sahifa) ---------- */
r.get('/stats', h(async (req, res) => {
  const sid = req.user.store_id;
  const [summary, daily, top, low, orders] = await Promise.all([
    q(`SELECT
         (SELECT COUNT(*) FROM products WHERE store_id = $1 AND status <> 'archived')::int AS products,
         (SELECT COALESCE(SUM(v.stock),0) FROM variants v JOIN products p ON p.id = v.product_id
           WHERE p.store_id = $1 AND p.status <> 'archived')::int AS units,
         (SELECT COALESCE(SUM(v.stock * p.price),0) FROM variants v JOIN products p ON p.id = v.product_id
           WHERE p.store_id = $1 AND p.status <> 'archived') AS stock_value,
         (SELECT COUNT(*) FROM variants v JOIN products p ON p.id = v.product_id JOIN stores s ON s.id = p.store_id
           WHERE p.store_id = $1 AND p.status = 'active' AND v.stock <= s.low_stock)::int AS low_variants,
         (SELECT COALESCE(SUM(-qty),0) FROM stock_movements WHERE store_id = $1 AND type IN ('sale','return')
           AND created_at > now() - interval '30 days')::int AS sold_30,
         (SELECT COALESCE(SUM(-qty * price),0) FROM stock_movements WHERE store_id = $1 AND type IN ('sale','return')
           AND created_at > now() - interval '30 days') AS revenue_30,
         (SELECT COALESCE(SUM(-qty),0) FROM stock_movements WHERE store_id = $1 AND type IN ('sale','return')
           AND created_at >= date_trunc('day', now()))::int AS sold_today,
         (SELECT COUNT(*) FROM orders WHERE store_id = $1 AND status = 'new')::int AS new_orders`, [sid]),
    q(`SELECT d::date AS day,
              COALESCE(SUM(-m.qty) FILTER (WHERE m.channel = 'online'), 0)::int AS online,
              COALESCE(SUM(-m.qty) FILTER (WHERE m.channel <> 'online'), 0)::int AS offline,
              COALESCE(SUM(-m.qty * m.price), 0) AS revenue
         FROM generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d
         LEFT JOIN stock_movements m ON m.store_id = $1 AND m.type IN ('sale','return')
              AND m.created_at >= d AND m.created_at < d + interval '1 day'
        GROUP BY d ORDER BY d`, [sid]),
    q(`SELECT p.id, p.title, p.images, SUM(-m.qty)::int AS qty, SUM(-m.qty * m.price) AS revenue
         FROM stock_movements m JOIN products p ON p.id = m.product_id
        WHERE m.store_id = $1 AND m.type IN ('sale','return') AND m.created_at > now() - interval '30 days'
        GROUP BY p.id HAVING SUM(-m.qty) > 0 ORDER BY qty DESC LIMIT 5`, [sid]),
    q(`SELECT v.id, v.size, v.color, v.stock, p.id AS product_id, p.title, p.images
         FROM variants v JOIN products p ON p.id = v.product_id JOIN stores s ON s.id = p.store_id
        WHERE p.store_id = $1 AND p.status = 'active' AND v.stock <= s.low_stock
        ORDER BY v.stock, p.title LIMIT 8`, [sid]),
    q(`SELECT o.id, o.status, o.total, o.name, o.created_at,
              (SELECT SUM(qty) FROM order_items WHERE order_id = o.id)::int AS qty
         FROM orders o WHERE o.store_id = $1 ORDER BY o.created_at DESC LIMIT 6`, [sid]),
  ]);
  res.json({ ...summary.rows[0], daily: daily.rows, top: top.rows, low: low.rows, orders: orders.rows });
}));

/* ---------- Mahsulotlar ---------- */
r.get('/products', h(async (req, res) => {
  const args = [req.user.store_id];
  let where = `p.store_id = $1 AND p.status <> 'archived'`;
  const s = str(req.query.q, 100);
  if (s) { args.push(`%${s}%`); where += ` AND (p.title ILIKE $${args.length} OR p.brand ILIKE $${args.length})`; }
  if (['active', 'draft'].includes(req.query.status)) { args.push(req.query.status); where += ` AND p.status = $${args.length}`; }
  const { rows } = await q(
    `SELECT p.id, p.title, p.price, p.old_price, p.images, p.season, p.status, p.updated_at, c.name AS category_name,
            COALESCE((SELECT SUM(stock) FROM variants WHERE product_id = p.id),0)::int AS stock,
            (SELECT COUNT(*) FROM variants WHERE product_id = p.id)::int AS variants,
            COALESCE((SELECT SUM(-qty) FROM stock_movements WHERE product_id = p.id AND type IN ('sale','return')),0)::int AS sold
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where} ORDER BY p.updated_at DESC`, args);
  res.json(rows);
}));

r.get('/products/:id', h(async (req, res) => {
  const { rows } = await q('SELECT * FROM products WHERE id = $1 AND store_id = $2', [int(req.params.id), req.user.store_id]);
  if (!rows[0]) return res.status(404).json({ error: 'Topilmadi' });
  const v = await q('SELECT id, size, color, sku, stock FROM variants WHERE product_id = $1 ORDER BY color, size', [rows[0].id]);
  res.json({ ...rows[0], variants: v.rows });
}));

function readProduct(b) {
  const p = {
    title: str(b.title, 200),
    description: str(b.description, 5000),
    brand: str(b.brand, 80),
    season: SEASONS.includes(b.season) ? b.season : 'all',
    category_id: int(b.category_id),
    price: money(b.price),
    old_price: b.old_price === '' || b.old_price == null ? null : money(b.old_price),
    cost_price: b.cost_price === '' || b.cost_price == null ? null : money(b.cost_price),
    images: (Array.isArray(b.images) ? b.images : []).filter((u) => typeof u === 'string' && u.startsWith('/uploads/')).slice(0, 8),
    status: b.status === 'draft' ? 'draft' : 'active',
  };
  if (!p.title) throw bad('Mahsulot nomini kiriting');
  if (p.price == null) throw bad('Narxni to\'g\'ri kiriting');
  const variants = (Array.isArray(b.variants) ? b.variants : [])
    .map((v) => ({ id: int(v.id), size: str(v.size, 20), color: str(v.color, 40), sku: str(v.sku, 60), stock: Math.max(0, int(v.stock, 0)) }));
  if (!variants.length) variants.push({ size: '', color: '', sku: '', stock: 0 });
  const keys = new Set();
  for (const v of variants) {
    const k = v.size + '|' + v.color;
    if (keys.has(k)) throw bad(`Takroriy variant: ${v.size} ${v.color}`.trim());
    keys.add(k);
  }
  return { p, variants };
}

/** Variantlarni saqlash. Yangi variantning boshlang'ich qoldig'i "kirim" sifatida yoziladi. */
async function saveVariants(c, storeId, productId, variants, price) {
  const { rows: old } = await c.query('SELECT id FROM variants WHERE product_id = $1', [productId]);
  const keep = new Set();
  for (const v of variants) {
    if (v.id && old.some((o) => o.id === v.id)) {
      await c.query('UPDATE variants SET size=$1, color=$2, sku=$3 WHERE id=$4', [v.size, v.color, v.sku, v.id]);
      keep.add(v.id);
    } else {
      const ins = await c.query(
        `INSERT INTO variants(product_id,size,color,sku,stock) VALUES($1,$2,$3,$4,$5) RETURNING id`,
        [productId, v.size, v.color, v.sku, v.stock]);
      keep.add(ins.rows[0].id);
      if (v.stock > 0) {
        await c.query(
          `INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note)
           VALUES($1,$2,$3,'in','manual',$4,$5,'Boshlang''ich qoldiq')`, [storeId, ins.rows[0].id, productId, v.stock, price]);
      }
    }
  }
  const drop = old.filter((o) => !keep.has(o.id)).map((o) => o.id);
  if (drop.length) {
    const left = await c.query('SELECT 1 FROM variants WHERE id = ANY($1) AND stock > 0', [drop]);
    if (left.rowCount) throw bad('Qoldig\'i bor variantni o\'chirib bo\'lmaydi. Avval qoldiqni 0 ga tuzating.');
    await c.query('DELETE FROM variants WHERE id = ANY($1)', [drop]);
  }
}

r.post('/products', h(async (req, res) => {
  const { p, variants } = readProduct(req.body);
  const id = await tx(async (c) => {
    const { rows } = await c.query(
      `INSERT INTO products(store_id,category_id,title,description,brand,season,price,old_price,cost_price,images,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [req.user.store_id, p.category_id, p.title, p.description, p.brand, p.season, p.price, p.old_price, p.cost_price, p.images, p.status]);
    await saveVariants(c, req.user.store_id, rows[0].id, variants, p.cost_price ?? p.price);
    return rows[0].id;
  });
  res.status(201).json({ id });
}));

r.put('/products/:id', h(async (req, res) => {
  const id = int(req.params.id);
  const { p, variants } = readProduct(req.body);
  await tx(async (c) => {
    const { rowCount } = await c.query(
      `UPDATE products SET category_id=$1,title=$2,description=$3,brand=$4,season=$5,price=$6,old_price=$7,cost_price=$8,
              images=$9,status=$10,updated_at=now() WHERE id=$11 AND store_id=$12`,
      [p.category_id, p.title, p.description, p.brand, p.season, p.price, p.old_price, p.cost_price, p.images, p.status, id, req.user.store_id]);
    if (!rowCount) throw bad('Mahsulot topilmadi');
    await saveVariants(c, req.user.store_id, id, variants, p.cost_price ?? p.price);
  });
  res.json({ id });
}));

r.delete('/products/:id', h(async (req, res) => {
  await q(`UPDATE products SET status='archived', updated_at=now() WHERE id=$1 AND store_id=$2`, [int(req.params.id), req.user.store_id]);
  res.json({ ok: true });
}));

/* ---------- Ombor ---------- */
r.get('/inventory', h(async (req, res) => {
  const args = [req.user.store_id];
  let where = `p.store_id = $1 AND p.status <> 'archived'`;
  const s = str(req.query.q, 100);
  if (s) { args.push(`%${s}%`); where += ` AND (p.title ILIKE $${args.length} OR v.sku ILIKE $${args.length} OR v.size = $${args.length + 1})`; args.push(s); }
  if (SEASONS.includes(req.query.season)) { args.push(req.query.season); where += ` AND p.season = $${args.length}`; }
  if (req.query.filter === 'low') where += ' AND v.stock <= st.low_stock';
  if (req.query.filter === 'out') where += ' AND v.stock = 0';
  const { rows } = await q(
    `SELECT v.id, v.size, v.color, v.sku, v.stock, p.id AS product_id, p.title, p.images, p.season, p.price, p.cost_price, st.low_stock,
            COALESCE((SELECT SUM(-qty) FROM stock_movements m WHERE m.variant_id = v.id AND m.type IN ('sale','return')),0)::int AS sold,
            COALESCE((SELECT SUM(qty) FROM stock_movements m WHERE m.variant_id = v.id AND m.type = 'in'),0)::int AS received
       FROM variants v JOIN products p ON p.id = v.product_id JOIN stores st ON st.id = p.store_id
      WHERE ${where} ORDER BY p.title, v.color, v.size LIMIT 2000`, args);
  res.json(rows);
}));

/** Kirim / do'kondagi sotuv / tuzatish — bir nechta variant birdaniga */
r.post('/stock', h(async (req, res) => {
  const type = req.body.type;
  if (!['in', 'sale', 'adjust'].includes(type)) throw bad('Noto\'g\'ri amal');
  const note = str(req.body.note, 300);
  const items = (Array.isArray(req.body.items) ? req.body.items : [])
    .map((i) => ({ id: int(i.variantId), qty: int(i.qty, 0), price: i.price == null || i.price === '' ? null : money(i.price) }))
    .filter((i) => i.id && i.qty);
  if (!items.length) throw bad('Kamida bitta mahsulot va miqdor kiriting');

  const op = str(req.body.op_id, 64);
  await tx(async (c) => {
    if (op) {
      const ins = await c.query('INSERT INTO stock_ops(store_id, op_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.user.store_id, op]);
      if (!ins.rowCount) return; // shu amal allaqachon yozilgan (telefon javobni ololmay qayta yuborgan)
    }
    for (const it of items) {
      const { rows } = await c.query(
        `SELECT v.id, v.stock, p.id AS product_id, p.title, p.price, p.cost_price, v.size
           FROM variants v JOIN products p ON p.id = v.product_id
          WHERE v.id = $1 AND p.store_id = $2 FOR UPDATE OF v`, [it.id, req.user.store_id]);
      const v = rows[0];
      if (!v) throw bad('Variant topilmadi');
      let delta;
      if (type === 'in') { if (it.qty < 0) throw bad('Kirim miqdori musbat bo\'lsin'); delta = it.qty; }
      else if (type === 'sale') { if (it.qty < 0) throw bad('Sotuv miqdori musbat bo\'lsin'); delta = -it.qty; }
      else delta = it.qty;
      if (v.stock + delta < 0) throw bad(`«${v.title}» ${v.size}: omborda ${v.stock} dona bor, ${-delta} chiqarib bo'lmaydi`);
      const price = it.price ?? (type === 'in' ? (v.cost_price ?? v.price) : v.price);
      await c.query('UPDATE variants SET stock = stock + $1 WHERE id = $2', [delta, v.id]);
      await c.query(
        `INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
        [req.user.store_id, v.id, v.product_id, type, type === 'sale' ? 'offline' : 'manual', delta, price, note]);
    }
  });
  res.json({ ok: true });
}));

r.get('/movements', h(async (req, res) => {
  const args = [req.user.store_id];
  let where = 'm.store_id = $1';
  if (['in', 'sale', 'return', 'adjust'].includes(req.query.type)) { args.push(req.query.type); where += ` AND m.type = $${args.length}`; }
  if (int(req.query.product)) { args.push(int(req.query.product)); where += ` AND m.product_id = $${args.length}`; }
  const { rows } = await q(
    `SELECT m.id, m.type, m.channel, m.qty, m.price, m.note, m.order_id, m.created_at,
            p.title, p.images, v.size, v.color
       FROM stock_movements m LEFT JOIN products p ON p.id = m.product_id LEFT JOIN variants v ON v.id = m.variant_id
      WHERE ${where} ORDER BY m.created_at DESC, m.id DESC LIMIT 300`, args);
  res.json(rows);
}));

/* ---------- Buyurtmalar ---------- */
r.get('/orders', h(async (req, res) => {
  const args = [req.user.store_id];
  let where = 'o.store_id = $1';
  if (['new', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(req.query.status)) { args.push(req.query.status); where += ` AND o.status = $${args.length}`; }
  const { rows } = await q(
    `SELECT o.*, json_agg(json_build_object('title', i.title, 'size', i.size, 'color', i.color, 'qty', i.qty,
                 'price', i.price, 'image', i.image, 'product_id', i.product_id) ORDER BY i.id) AS items
       FROM orders o JOIN order_items i ON i.order_id = o.id
      WHERE ${where} GROUP BY o.id ORDER BY o.created_at DESC LIMIT 300`, args);
  res.json(rows);
}));

const FLOW = { new: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };
r.patch('/orders/:id', h(async (req, res) => {
  const to = req.body.status;
  await tx(async (c) => {
    const { rows } = await c.query('SELECT id, status, store_id FROM orders WHERE id = $1 AND store_id = $2 FOR UPDATE', [int(req.params.id), req.user.store_id]);
    const o = rows[0];
    if (!o) throw bad('Buyurtma topilmadi');
    if (!FLOW[o.status].includes(to)) throw bad('Bu holatga o\'tkazib bo\'lmaydi');
    if (to === 'cancelled') await restock(c, o, 'Do\'kon bekor qildi');
    else await c.query('UPDATE orders SET status = $1, updated_at = now() WHERE id = $2', [to, o.id]);
  });
  res.json({ ok: true });
}));

export default r;
