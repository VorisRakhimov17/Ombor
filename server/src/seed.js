// Namuna ma'lumotlar: kategoriyalar, 3 ta ta'minotchi, xaridor, mahsulotlar, 30 kunlik savdo tarixi.
// Ishlatish: npm run db:seed        (baza bo'sh bo'lsa)
//            npm run db:seed -- --force   (HAMMA ma'lumotni o'chirib, qaytadan to'ldiradi — serverda ishlatmang!)
import bcrypt from 'bcryptjs';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool, tx } from './db.js';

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

/* ---------- Mahsulot rasmlari (SVG) ---------- */
const SHAPES = {
  sneaker: (c) => `
    <path d="M12 78C20 74 34 60 46 42L70 54C88 62 112 66 140 70C168 74 186 82 188 96V100H12Z" fill="${c.main}"/>
    <path d="M12 78C20 74 34 60 46 42L58 48C50 62 40 76 30 86L12 92Z" fill="${c.dark}" opacity=".5"/>
    <path d="M140 70C168 74 186 82 188 96V100H150C150 86 146 76 140 70Z" fill="${c.dark}" opacity=".35"/>
    <path d="M56 84C92 72 132 74 176 88" fill="none" stroke="${c.accent}" stroke-width="7" stroke-linecap="round"/>
    <path d="M74 56L80 66M86 59L92 69M98 61L104 71M110 63L116 73" stroke="${c.light}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M8 98H192C192 106 186 112 178 112H18C12 112 8 106 8 98Z" fill="${c.sole}"/>
    <path d="M8 104H192" stroke="${c.dark}" stroke-opacity=".18" stroke-width="2"/>`,
  boot: (c) => `
    <path d="M40 6H98V84C122 90 150 96 170 106C184 114 190 122 190 134H22V20C22 12 30 6 40 6Z" fill="${c.main}"/>
    <path d="M98 84C122 90 150 96 170 106C184 114 190 122 190 134H140C140 112 122 96 98 92Z" fill="${c.dark}" opacity=".3"/>
    <path d="M34 4H104V24H34Z" rx="6" fill="${c.light}"/>
    <path d="M60 30V80M48 40H74M48 54H74M48 68H74" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 132H194V142C194 148 190 152 184 152H24C20 152 18 148 18 142Z" fill="${c.sole}"/>`,
  loafer: (c) => `
    <path d="M14 94C14 76 40 66 70 64C102 62 132 56 160 66C180 73 192 84 192 98H14Z" fill="${c.main}"/>
    <path d="M70 64C102 62 132 56 160 66C176 72 186 80 190 90C160 82 120 80 86 86Z" fill="${c.light}" opacity=".25"/>
    <path d="M96 70C120 66 142 66 160 72" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>
    <path d="M10 96H194V102C194 106 190 108 186 108H44V118H12Z" fill="${c.sole}"/>`,
  sandal: (c) => `
    <path d="M8 96C8 88 20 84 34 84H172C186 84 194 90 194 98V106H8Z" fill="${c.sole}"/>
    <path d="M8 92C8 88 20 82 34 82H172C186 82 194 88 194 94" fill="none" stroke="${c.light}" stroke-width="4"/>
    <path d="M44 84C50 58 70 46 92 46S130 60 134 84" fill="none" stroke="${c.main}" stroke-width="14" stroke-linecap="round"/>
    <path d="M118 84C122 66 138 58 152 58S176 68 178 84" fill="none" stroke="${c.accent}" stroke-width="12" stroke-linecap="round"/>`,
  kids: (c) => `
    <path d="M20 82C26 76 40 62 52 46L76 56C96 64 116 66 140 70C166 74 180 84 182 96V100H20Z" fill="${c.main}"/>
    <path d="M84 60L128 70M80 72L130 80" stroke="${c.accent}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="150" cy="84" r="6" fill="${c.light}"/>
    <path d="M14 98H188C188 106 182 112 174 112H24C18 112 14 106 14 98Z" fill="${c.sole}"/>`,
};
function svg(shape, c) {
  const tall = shape === 'boot';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs>
  <rect width="600" height="800" fill="url(#g)"/>
  <ellipse cx="300" cy="${tall ? 610 : 560}" rx="230" ry="22" fill="#000" opacity=".08"/>
  <g transform="translate(${tall ? 70 : 60} ${tall ? 250 : 300}) scale(${tall ? 2.35 : 2.4})">${SHAPES[shape](c)}</g>
</svg>`;
}
const PAL = {
  qora:    { main: '#22232a', dark: '#000', light: '#8b8f99', accent: '#e9e9ec', sole: '#f1f0ec', bg1: '#f3f3f1', bg2: '#e4e4e0' },
  oq:      { main: '#f7f7f5', dark: '#9aa0a8', light: '#c9ccd2', accent: '#1d4ed8', sole: '#e6e3dc', bg1: '#e9edf3', bg2: '#d7dee8' },
  jigarrang:{ main: '#7a4a2a', dark: '#3d220f', light: '#d9b48a', accent: '#c58b55', sole: '#2a1a10', bg1: '#f4eee7', bg2: '#e7dccf' },
  kulrang: { main: '#9aa0a6', dark: '#4b5057', light: '#e5e7ea', accent: '#ff5a1f', sole: '#ffffff', bg1: '#eef0f2', bg2: '#dde1e5' },
  qizil:   { main: '#d7263d', dark: '#7a0f1e', light: '#ffd5da', accent: '#ffffff', sole: '#f5f5f5', bg1: '#fbefef', bg2: '#f0dcdc' },
  yashil:  { main: '#2f7d5b', dark: '#123d2b', light: '#bfe6d3', accent: '#f4d35e', sole: '#efeee9', bg1: '#edf4ef', bg2: '#d8e8dd' },
  bej:     { main: '#d9c2a3', dark: '#8a6f4e', light: '#f6ebdc', accent: '#5b4632', sole: '#3a2e24', bg1: '#f7f2ea', bg2: '#ebe1d2' },
  kok:     { main: '#2350c9', dark: '#0f2565', light: '#c9d7ff', accent: '#ffcf33', sole: '#f4f4f4', bg1: '#ecf0fb', bg2: '#d6def4' },
  pushti:  { main: '#f08bb4', dark: '#a3416b', light: '#ffe3ef', accent: '#7c3aed', sole: '#ffffff', bg1: '#fcf0f5', bg2: '#f1dbe5' },
};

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
const RANG = { qora: 'Qora', oq: 'Oq', jigarrang: 'Jigarrang', kulrang: 'Kulrang', qizil: 'Qizil', yashil: 'Yashil', bej: 'Bej', kok: 'Ko\'k', pushti: 'Pushti' };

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
