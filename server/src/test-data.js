// Omborga sinov mahsulotlari va sotuvlarini qo'shadi yoki ularni butunlay tozalaydi.
// Ishlatish (server/ papkasida):  node src/test-data.js <login> qosh | tozala
// Hammasi brand = 'SINOV' bilan belgilanadi: tozalash faqat shularni o'chiradi, haqiqiy mahsulotga tegmaydi.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
const { pool, tx } = await import(pathToFileURL(resolve('src/db.js')).href);

const [login, act] = process.argv.slice(2);
const MEN = ['40', '41', '42', '43', '44'], WOMEN = ['36', '37', '38', '39', '40'], KIDS = ['28', '30', '32', '34'];
const ITEMS = [ // rasm raqami, nomi, rangi, o'lchamlari, fasli
  ['01', 'Air Lite krossovka', 'Oq', MEN, 'all'], ['03', 'Cloud ayollar krossovkasi', 'Oq', WOMEN, 'all'],
  ['04', 'Nord qishki etik', 'Jigarrang', MEN, 'qish'], ['05', 'Chelsi botinka', 'Jigarrang', MEN, 'kuz'],
  ['06', 'Velvet ayollar etigi', 'Bej', WOMEN, 'qish'], ['07', 'Klassik tufli', 'Jigarrang', MEN, 'all'],
  ['09', 'Lina ayollar tuflisi', 'Bej', WOMEN, 'bahor'], ['10', 'Breeze erkaklar sandali', 'Jigarrang', MEN, 'yoz'],
  ['12', 'Jump bolalar krossovkasi', "Ko'k", KIDS, 'all'], ['13', 'Snow bolalar etigi', "Ko'k", KIDS, 'qish'],
];
const PRICE = 100000, COST = 70000;

try {
  const { rows: [st] } = await pool.query(
    'SELECT s.id, s.name FROM users u JOIN stores s ON s.user_id = u.id OR s.id = u.staff_store_id WHERE lower(u.username) = lower($1)', [login || '']);
  if (!st || !['qosh', 'tozala'].includes(act)) throw new Error('Foydalanish: node src/test-data.js <login> qosh | tozala');
  await tx(async (c) => {
    const { rows: old } = await c.query("SELECT id FROM products WHERE store_id = $1 AND brand = 'SINOV'", [st.id]);
    if (act === 'tozala') {
      const ids = old.map((x) => x.id);
      const m = await c.query('DELETE FROM stock_movements WHERE store_id = $1 AND product_id = ANY($2)', [st.id, ids]);
      await c.query('DELETE FROM products WHERE store_id = $1 AND id = ANY($2)', [st.id, ids]);
      console.log(`«${st.name}»: ${ids.length} ta sinov mahsuloti va ${m.rowCount} ta harakati o'chirildi`);
      return;
    }
    if (old.length) throw new Error('Sinov mahsulotlari allaqachon bor');
    let units = 0, sold = 0;
    for (const [i, [img, title, color, sizes, season]] of ITEMS.entries()) {
      if (!existsSync(`uploads/sinov-${img}.jpg`)) throw new Error('Rasm yo\'q: sinov-' + img);
      const { rows: [p] } = await c.query(
        `INSERT INTO products(store_id,title,brand,season,price,cost_price,images,created_at) VALUES($1,$2,'SINOV',$3,$4,$5,$6, now() - interval '15 days') RETURNING id`,
        [st.id, title, season, PRICE, COST, [`/uploads/sinov-${img}.jpg`]]);
      for (const [k, size] of sizes.entries()) {
        // Shu o'lchamning oxirgi 14 kundagi sotuvlari: [necha kun oldin, nechta]
        const sales = [];
        for (let d = 0; d < 14; d++) if ((d * 5 + i * 3 + k * 7) % 11 === 0) sales.push([d, 1 + ((d + i + k) % 4)]);
        const out = sales.reduce((a, x) => a + x[1], 0);
        const left = (i + k) % 7 === 3 ? 2 : 8 + ((i * 2 + k * 3) % 9);
        const { rows: [v] } = await c.query('INSERT INTO variants(product_id,size,color,stock) VALUES($1,$2,$3,$4) RETURNING id', [p.id, size, color, left]);
        const move = (type, channel, qty, price, note, ago) => c.query(
          `INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8, now() - $9 * interval '1 day')`,
          [st.id, v.id, p.id, type, channel, qty, price, note, ago]);
        await move('in', 'manual', left + out, COST, 'Sinov', 15);
        for (const [d, n] of sales) await move('sale', 'offline', -n, PRICE, 'Sinov', d);
        units += left; sold += out;
      }
    }
    console.log(`«${st.name}»: ${ITEMS.length} ta sinov mahsuloti, qoldiq ${units} juft, sotilgan ${sold} juft`);
  });
} catch (e) { console.error('XATO:', e.message); process.exitCode = 1; }
await pool.end();
