// Mahsulotlarni JSON fayldan ta'minotchi do'koniga qo'shadi (boshlang'ich qoldiq bilan).
// Ishlatish: node src/import-products.js <telefon yoki do'kon-slug> [data/products-starter.json]
// Shu nomli mahsulot do'konda allaqachon bo'lsa — o'tkazib yuboriladi (qayta ishga tushirish xavfsiz).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pool, tx } from './db.js';
import { svg, PAL, RANG } from './shoeArt.js';
import { normPhone } from './util.js';

const [who, file = 'data/products-starter.json'] = process.argv.slice(2);
if (!who) {
  console.log('Foydalanish: node src/import-products.js <telefon yoki do\'kon-slug> [json fayl]');
  process.exit(1);
}

const SIZES = {
  men: ['39', '40', '41', '42', '43', '44', '45'],
  women: ['36', '37', '38', '39', '40', '41'],
  kids: ['28', '29', '30', '31', '32', '33', '34', '35'],
};
// O'rta o'lchamlar ko'proq sotiladi — boshlang'ich qoldiq shunga mos
const stockFor = (i, n) => {
  const mid = (n - 1) / 2;
  const d = Math.abs(i - mid) / Math.max(mid, 1);
  return d < 0.34 ? 12 : d < 0.67 ? 8 : 4;
};

const { rows: stores } = await pool.query(
  `SELECT s.id, s.name FROM stores s JOIN users u ON u.id = s.user_id WHERE s.slug = $1 OR u.phone = $2`,
  [who, normPhone(who)]);
if (stores.length !== 1) {
  console.error(`Do'kon topilmadi: ${who}. Avval saytda ta'minotchi sifatida ro'yxatdan o'ting.`);
  process.exit(1);
}
const store = stores[0];
const items = JSON.parse(await readFile(new URL('../' + file, import.meta.url), 'utf8'));
const { rows: cats } = await pool.query('SELECT id, slug FROM categories');
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const uploads = fileURLToPath(new URL('../uploads/', import.meta.url));
await mkdir(uploads, { recursive: true });

let added = 0, skipped = 0, units = 0;
await tx(async (c) => {
  for (const p of items) {
    const dup = await c.query(`SELECT 1 FROM products WHERE store_id = $1 AND title = $2 AND status <> 'archived'`, [store.id, p.title]);
    if (dup.rowCount) { skipped++; continue; }
    const images = [];
    for (const col of p.colors) {
      const name = `p-${randomUUID()}.svg`;
      await writeFile(uploads + name, svg(p.shape, PAL[col]));
      images.push('/uploads/' + name);
    }
    const { rows } = await c.query(
      `INSERT INTO products(store_id,category_id,title,description,brand,season,price,old_price,cost_price,images)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [store.id, catId[p.category] ?? null, p.title, p.description || '', p.brand || '', p.season || 'all',
        p.price, p.old_price ?? null, p.cost_price ?? null, images]);
    const pid = rows[0].id;
    const sizes = SIZES[p.sizes] || p.sizes;
    for (const col of p.colors) {
      for (const [i, size] of sizes.entries()) {
        const qty = stockFor(i, sizes.length);
        const sku = `${(p.brand || 'P').replace(/\W/g, '').slice(0, 3).toUpperCase()}-${pid}-${size}-${col.slice(0, 2).toUpperCase()}`;
        const v = await c.query('INSERT INTO variants(product_id,size,color,sku,stock) VALUES($1,$2,$3,$4,$5) RETURNING id', [pid, size, RANG[col], sku, qty]);
        await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note)
                       VALUES($1,$2,$3,'in','manual',$4,$5,'Boshlang''ich qoldiq')`, [store.id, v.rows[0].id, pid, qty, p.cost_price ?? p.price]);
        units += qty;
      }
    }
    added++;
  }
});
console.log(`«${store.name}»: ${added} ta mahsulot qo'shildi (${units} dona omborga), ${skipped} ta avvaldan bor edi.`);
await pool.end();
