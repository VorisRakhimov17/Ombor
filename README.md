# Ombor — poyabzal marketplace

Ta'minotchilar mahsulotini joylaydi va o'z omborini yuritadi; xaridorlar saytdan buyurtma beradi.

- **Backend:** Node.js + Express, PostgreSQL (`pg`), JWT avtorizatsiya, rasm yuklash (`multer`)
- **Frontend:** React 18 + Vite + React Router
- **Baza:** PostgreSQL 14+

## Imkoniyatlar

**Xaridor**
- Bosh sahifa, katalog, qidiruv; kategoriya, mavsum (qish/bahor/yoz/kuz), o'lcham va narx bo'yicha filtr
- Mahsulot sahifasi: rang va o'lcham tanlash, har bir o'lcham qoldig'i
- Savat (bir nechta ta'minotchidan — har biriga alohida buyurtma), rasmiylashtirish
- Buyurtmalarim (holati bilan), sevimlilar, do'kon sahifasi

**Ta'minotchi (`/seller`)**
- Boshqaruv paneli: ombordagi jami tovar, ombor qiymati, 30 kunlik sotuv grafigi (onlayn va do'kon), eng ko'p sotilganlar, tugayotganlar
- Mahsulotlar: qo'shish/tahrirlash, rasmlar, narx/eski narx/tannarx, o'lcham × rang variantlari
- Ombor: har bir o'lcham bo'yicha qoldiq, **kirim**, **do'kondagi sotuv**, **tuzatish**
- Buyurtmalar: Yangi → Tasdiqlandi → Jo'natildi → Yetkazildi; bekor qilinsa tovar omborga qaytadi
- Harakatlar tarixi: har bir kirgan/chiqqan dona

Qoldiq qoidalari: onlayn buyurtma berilganda tovar darhol ombordan ayriladi (band qilinadi), bekor qilinsa qaytadi. Omborda yo'q miqdorni sotib bo'lmaydi.

## Lokalda ishga tushirish

Kompyuterda PostgreSQL dasturi o'rnatilgan bo'lishi kerak (standart yo'l: `C:\Program Files\PostgreSQL\17\bin`, boshqa joyda bo'lsa `PG_BIN` o'zgaruvchisida ko'rsating). Loyiha tizimdagi bazaga tegmaydi: o'zining alohida bazasini `.pgdata` papkasida 5433-portda ishlatadi.

```bash
npm install
npm run db:init      # bir marta: lokal baza serverini yaratadi va server/.env ga ulanishni yozadi
npm run db:start     # kompyuter har safar yoqilgandan keyin
npm run db:migrate   # bazani va jadvallarni yaratadi
npm run db:seed      # namuna ma'lumotlar (ixtiyoriy)
npm run dev          # API: http://localhost:4000, sayt: http://localhost:5173
```

Namuna hisoblar (faqat lokal sinov uchun, `npm run db:seed` yaratadi):

| Rol | Telefon | Parol |
|---|---|---|
| Ta'minotchi (Qadam Optom) | +998 90 111 22 33 | demo123 |
| Ta'minotchi (Yurish Shoes) | +998 90 111 22 44 | demo123 |
| Ta'minotchi (Step Sport) | +998 90 111 22 55 | demo123 |
| Xaridor | +998 90 999 88 77 | demo123 |

## Serverga joylash (qisqacha)

```bash
npm install
npm run build          # client/dist yaratiladi, uni Express o'zi beradi
NODE_ENV=production npm run db:migrate
NODE_ENV=production npm start   # bitta port: sayt + API
```

Serverda `server/.env`: haqiqiy `DATABASE_URL`, uzun tasodifiy `JWT_SECRET`, `PORT`. Namuna hisoblarni serverda yaratmang. Oldiga Nginx (HTTPS) va jarayon boshqaruvchi (pm2 yoki systemd) qo'yiladi.

## Mobil ilova (Android va iOS)

Ilova sayt bilan **bitta kod** (`client/src`) va **bitta server/baza**dan ishlaydi — [Capacitor](https://capacitorjs.com) orqali. Server manzili: `client/.env.app`.

- **Android:** `client/package.json` dagi `version` ni oshirib, `bash deploy/ilova.sh` — APK yig'iladi, imzolanadi va `https://levyonok.uz/ilova/levyonok.apk` ga joylanadi. Telefondagi ilova yangi versiyani o'zi taklif qiladi.
- **Imzo kaliti** `kalit/` papkasida (git'ga kirmaydi). Yo'qolsa, o'rnatilgan ilovalarni yangilab bo'lmaydi — nusxasini saqlang.
- **iOS:** loyiha `client/ios`. Mac kerak, shuning uchun GitHub Actions (`.github/workflows/ios.yml`) yig'ib tekshiradi. iPhone'ga / App Store'ga chiqarish uchun Apple Developer hisobi kerak. Ungacha: Safari → «Ulashish» → «Bosh ekranga qo'shish».

## Tuzilma

```
server/
  sql/schema.sql        jadvallar
  src/index.js          Express ilova
  src/routes/           auth, catalog, orders, supplier
  src/migrate.js        baza + jadvallarni yaratish
  src/seed.js           namuna ma'lumotlar
  uploads/              yuklangan rasmlar (git'ga kirmaydi)
client/
  src/shop/             xaridor sahifalari
  src/seller/           ta'minotchi kabineti
  src/lib.jsx           API, avtorizatsiya, savat
  src/ui.jsx            umumiy komponentlar
  src/styles.css        dizayn
```
