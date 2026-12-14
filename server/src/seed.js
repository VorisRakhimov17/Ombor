// Namuna ma'lumotlar: kategoriyalar, 3 ta ta'minotchi, xaridor, mahsulotlar, 30 kunlik savdo tarixi.
// Ishlatish: npm run db:seed        (baza bo'sh bo'lsa)
//            npm run db:seed -- --force   (HAMMA ma'lumotni o'chirib, qaytadan to'ldiradi — serverda ishlatmang!)
import bcrypt from 'bcryptjs';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool, tx } from './db.js';
import { svg, PAL, RANG } from './shoeArt.js';

const CATEGORY_LIST = [
  ['Krossovkalar', 'krossovkalar'], ['Etiklar', 'etiklar'], ['Tuflilar', 'tuflilar'],
  ['Sandal va shippaklar', 'sandallar'], ['Bolalar uchun', 'bolalar'], ['Sport', 'sport'],
];

// Serverda (production) faqat kategoriyalar qo'shiladi: sinov hisoblari va soxta savdo yaratilmaydi
if (process.env.NODE_ENV === 'production') {
  for (const [i, [name, slug]] of CATEGORY_LIST.entries()) {
    await pool.query('INSERT INTO categories(name,slug,sort) VALUES($1,$2,$3) ON CONFLICT (slug) DO NOTHING', [name, slug, i]);
  }
  console.log('Production: kategoriyalar tayyor (namuna hisoblar yaratilmadi).');
  await pool.end();
  process.exit(0);
}

const force = process.argv.includes('--force');
const { rows: [{ n }] } = await pool.query('SELECT COUNT(*)::int AS n FROM users');
if (n && !force) {
  console.log('Bazada allaqachon foydalanuvchilar bor. Qayta to\'ldirish uchun: npm run db:seed -- --force');
  process.exit(0);
}

/* ---------- Ma'lumotlar ---------- */
const CATS = CATEGORY_LIST;
const MEN = ['39', '40', '41', '42', '43', '44', '45'];
const WOMEN = ['36', '37', '38', '39', '40', '41'];
const KIDS = ['28', '29', '30', '31', '32', '33', '34', '35'];

const STORES = [
  { name: 'Qadam Optom', slug: 'qadam-optom', owner: 'Jasur Karimov', phone: '+998901112233', desc: 'Erkaklar va ayollar poyabzali ulgurji. 2014-yildan beri.', addr: 'Toshkent, Abu Saxiy savdo markazi, 4-blok' },
  { name: 'Yurish Shoes', slug: 'yurish-shoes', owner: 'Dilnoza Rahimova', phone: '+998901112244', desc: 'Ayollar va bolalar oyoq kiyimi, har mavsumga yangi kolleksiya.', addr: 'Samarqand, Siyob bozori yonida' },
  { name: 'Step Sport', slug: 'step-sport', owner: 'Bekzod Aliyev', phone: '+998901112255', desc: 'Sport poyabzali va yengil krossovkalar.', addr: 'Namangan, Chorsu' },
];

// [do'kon, kategoriya, nom, brend, fasl, narx, eski narx, tannarx, shakl, rang(lar), o'lchamlar]
const PRODUCTS = [
  [0, 'krossovkalar', 'Krossovka Air Lite, to\'r matoli', 'Qadam', 'bahor', 289000, 349000, 190000, 'sneaker', ['oq', 'qora'], MEN],
  [0, 'krossovkalar', 'Kundalik krossovka Urban Run', 'Qadam', 'kuz', 315000, null, 210000, 'sneaker', ['kulrang', 'qora'], MEN],
  [0, 'etiklar', 'Qishki etik Nord, ichi mo\'ynali', 'Nord', 'qish', 545000, 620000, 380000, 'boot', ['jigarrang', 'qora'], MEN],
  [0, 'etiklar', 'Chelsi botinka charm', 'Qadam', 'kuz', 465000, null, 320000, 'boot', ['qora'], MEN],
  [0, 'tuflilar', 'Klassik tufli, tabiiy charm', 'Qadam Classic', 'all', 398000, 450000, 270000, 'loafer', ['qora', 'jigarrang'], MEN],
  [0, 'sandallar', 'Erkaklar sandali Breeze', 'Qadam', 'yoz', 149000, null, 95000, 'sandal', ['qora', 'jigarrang'], MEN],
  [0, 'tuflilar', 'Mokasin Soft, zamsh', 'Qadam', 'bahor', 259000, 299000, 170000, 'loafer', ['bej', 'kok'], MEN],
  [0, 'etiklar', 'Ishchi botinka Strong', 'Strong', 'qish', 489000, null, 340000, 'boot', ['qora'], MEN],
  [1, 'tuflilar', 'Ayollar tuflisi Lina', 'Lina', 'bahor', 279000, 330000, 185000, 'loafer', ['bej', 'qora', 'qizil'], WOMEN],
  [1, 'etiklar', 'Ayollar etigi Velvet, qishki', 'Velvet', 'qish', 589000, 690000, 410000, 'boot', ['qora', 'bej'], WOMEN],
  [1, 'krossovkalar', 'Ayollar krossovkasi Cloud', 'Yurish', 'bahor', 269000, null, 175000, 'sneaker', ['oq', 'pushti'], WOMEN],
  [1, 'sandallar', 'Yozgi sandal Sora', 'Yurish', 'yoz', 129000, 159000, 80000, 'sandal', ['bej', 'oq'], WOMEN],
  [1, 'bolalar', 'Bolalar krossovkasi Jump', 'Yurish Kids', 'bahor', 159000, null, 98000, 'kids', ['kok', 'pushti'], KIDS],
  [1, 'bolalar', 'Bolalar etigi Snow', 'Yurish Kids', 'qish', 239000, 279000, 160000, 'boot', ['kok', 'qizil'], KIDS],
  [1, 'bolalar', 'Bolalar sandali Sun', 'Yurish Kids', 'yoz', 99000, null, 60000, 'sandal', ['yashil', 'pushti'], KIDS],
  [1, 'tuflilar', 'Balerinka Mia', 'Lina', 'yoz', 189000, 219000, 120000, 'loafer', ['qora', 'pushti'], WOMEN],
  [2, 'sport', 'Yugurish krossovkasi Pace Pro', 'Step', 'bahor', 425000, 495000, 290000, 'sneaker', ['kok', 'qizil'], MEN],
  [2, 'sport', 'Zal uchun krossovka Gym Flex', 'Step', 'all', 335000, null, 220000, 'sneaker', ['qora', 'yashil'], MEN],
  [2, 'sport', 'Futbol butsasi Strike', 'Step', 'yoz', 279000, 320000, 180000, 'kids', ['qizil', 'qora'], MEN],
  [2, 'krossovkalar', 'Yengil krossovka Trail', 'Step', 'kuz', 375000, null, 250000, 'sneaker', ['yashil', 'kulrang'], MEN],
  [2, 'sandallar', 'Sport shippak Slide', 'Step', 'yoz', 89000, 110000, 52000, 'sandal', ['qora', 'kok'], MEN],
  [2, 'etiklar', 'Trekking botinkasi Ridge', 'Step', 'kuz', 515000, 590000, 360000, 'boot', ['jigarrang', 'kulrang'], MEN],
];

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[rnd(0, arr.length - 1)];

const uploads = fileURLToPath(new URL('../uploads/', import.meta.url));
await mkdir(uploads, { recursive: true });

await tx(async (c) => {
  if (force) {
    await c.query('TRUNCATE favorites, stock_movements, order_items, orders, variants, products, categories, stores, users RESTART IDENTITY CASCADE');
  }
  const hash = await bcrypt.hash('demo123', 10);

  const catId = {};
  for (const [i, [name, slug]] of CATS.entries()) {
    const { rows } = await c.query('INSERT INTO categories(name,slug,sort) VALUES($1,$2,$3) RETURNING id', [name, slug, i]);
    catId[slug] = rows[0].id;
  }

  const storeIds = [];
  for (const s of STORES) {
    const u = await c.query(`INSERT INTO users(role,name,phone,password_hash) VALUES('supplier',$1,$2,$3) RETURNING id`, [s.owner, s.phone, hash]);
    const st = await c.query(
      'INSERT INTO stores(user_id,name,slug,description,phone,address,low_stock) VALUES($1,$2,$3,$4,$5,$6,5) RETURNING id',
      [u.rows[0].id, s.name, s.slug, s.desc, s.phone, s.addr]);
    storeIds.push(st.rows[0].id);
  }
  const buyer = await c.query(`INSERT INTO users(role,name,phone,password_hash) VALUES('buyer','Anvar Tursunov','+998909998877',$1) RETURNING id`, [hash]);
  const buyerId = buyer.rows[0].id;

  const DAY = 86400000;
  const now = Date.now();
  const allVariants = [];

  for (const [pi, [si, cat, title, brand, season, price, old, cost, shape, colors, sizes]] of PRODUCTS.entries()) {
    const images = [];
    for (const [ci, col] of colors.entries()) {
      const file = `seed-${pi + 1}-${ci + 1}.svg`;
      await writeFile(uploads + file, svg(shape, PAL[col]));
      images.push('/uploads/' + file);
    }
    const created = new Date(now - rnd(35, 60) * DAY);
    const desc = `${title}. Ulgurji va dona savdo. Rangi: ${colors.map((x) => RANG[x]).join(', ')}. O'lchamlar: ${sizes[0]}–${sizes[sizes.length - 1]}. Sifat kafolati, almashtirish 14 kun ichida.`;
    const { rows } = await c.query(
      `INSERT INTO products(store_id,category_id,title,description,brand,season,price,old_price,cost_price,images,created_at,updated_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11) RETURNING id`,
      [storeIds[si], catId[cat], title, desc, brand, season, price, old, cost, images, created]);
    const pid = rows[0].id;
    for (const col of colors) {
      for (const size of sizes) {
        const start = pick([0, 6, 10, 12, 12, 18, 24]);
        const v = await c.query('INSERT INTO variants(product_id,size,color,sku,stock) VALUES($1,$2,$3,$4,0) RETURNING id',
          [pid, size, RANG[col], `${brand.slice(0, 3).toUpperCase()}-${pid}-${size}-${col.slice(0, 2).toUpperCase()}`]);
        const vid = v.rows[0].id;
        let stock = 0;
        if (start) {
          stock = start;
          await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note,created_at)
                         VALUES($1,$2,$3,'in','manual',$4,$5,'1-partiya',$6)`, [storeIds[si], vid, pid, start, cost, created]);
          // Do'kondagi (offline) sotuvlar — so'nggi 30 kun
          const sales = rnd(0, Math.min(4, start - 1));
          for (let k = 0; k < sales; k++) {
            const n = rnd(1, 2);
            if (stock - n < 0) break;
            stock -= n;
            await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,created_at)
                           VALUES($1,$2,$3,'sale','offline',$4,$5,$6)`, [storeIds[si], vid, pid, -n, price, new Date(now - rnd(0, 29) * DAY - rnd(0, 36e6))]);
          }
          if (Math.random() < 0.25) {
            const add = pick([6, 12]);
            stock += add;
            await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,note,created_at)
                           VALUES($1,$2,$3,'in','manual',$4,$5,'2-partiya',$6)`, [storeIds[si], vid, pid, add, cost, new Date(now - rnd(2, 12) * DAY)]);
          }
        }
        await c.query('UPDATE variants SET stock = $1 WHERE id = $2', [stock, vid]);
        allVariants.push({ vid, pid, si, title, size, color: RANG[col], price, image: images[colors.indexOf(col)], stock });
      }
    }
  }

  // Online buyurtmalar (xaridor nomidan)
  const statuses = ['delivered', 'delivered', 'delivered', 'shipped', 'confirmed', 'new', 'new', 'cancelled'];
  for (let k = 0; k < 14; k++) {
    const si = k % 3;
    const cand = allVariants.filter((v) => v.si === si && v.stock > 3);
    if (cand.length < 2) continue;
    const lines = [pick(cand), pick(cand)].filter((v, i, a) => a.indexOf(v) === i);
    const status = k < 3 ? 'new' : pick(statuses);
    const at = new Date(now - (k < 3 ? rnd(0, 1) * DAY : rnd(1, 28) * DAY) - rnd(0, 36e6));
    const qtys = lines.map(() => rnd(1, 3));
    const total = lines.reduce((a, v, i) => a + v.price * qtys[i], 0);
    const o = await c.query(
      `INSERT INTO orders(buyer_id,store_id,status,total,name,phone,address,created_at,updated_at)
       VALUES($1,$2,$3,$4,'Anvar Tursunov','+998909998877','Toshkent, Chilonzor 9-kvartal, 12-uy',$5,$5) RETURNING id`,
      [buyerId, storeIds[si], status, total, at]);
    for (const [i, v] of lines.entries()) {
      const n = qtys[i];
      await c.query(`INSERT INTO order_items(order_id,product_id,variant_id,title,size,color,image,price,qty) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [o.rows[0].id, v.pid, v.vid, v.title, v.size, v.color, v.image, v.price, n]);
      await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,order_id,created_at)
                     VALUES($1,$2,$3,'sale','online',$4,$5,$6,$7)`, [storeIds[si], v.vid, v.pid, -n, v.price, o.rows[0].id, at]);
      if (status === 'cancelled') {
        await c.query(`INSERT INTO stock_movements(store_id,variant_id,product_id,type,channel,qty,price,order_id,note,created_at)
                       VALUES($1,$2,$3,'return','online',$4,$5,$6,'Bekor qilindi',$7)`, [storeIds[si], v.vid, v.pid, n, v.price, o.rows[0].id, new Date(at.getTime() + 3600e3)]);
      } else {
        v.stock -= n;
        await c.query('UPDATE variants SET stock = stock - $1 WHERE id = $2', [n, v.vid]);
      }
    }
  }
});

console.log(`Namuna ma'lumotlar qo'shildi.
  Ta'minotchi: +998 90 111 22 33  /  demo123   (Qadam Optom)
  Ta'minotchi: +998 90 111 22 44  /  demo123   (Yurish Shoes)
  Ta'minotchi: +998 90 111 22 55  /  demo123   (Step Sport)
  Xaridor:     +998 90 999 88 77  /  demo123`);
await pool.end();
