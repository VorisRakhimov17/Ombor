# Levyonok — ombor tizimi (Claude uchun qisqa ma'lumot)

Foydalanuvchi bilan **o'zbekcha (lotin), sodda so'zlar bilan** gaplash. Mayda narsalarni so'ramay o'zing hal qil;
haqiqiy ombor ma'lumotini o'zgartirish/o'chirish, pul, parol va kirish huquqlarida albatta so'ra.

- Poyabzal do'koni uchun ombor tizimi: faqat login bilan, har bir loginning ombori alohida.
- Ro'yxatdan o'tish (`/royxat`) faqat serverda `REGISTRATION_OPEN=true` bo'lsa ochiq. Yopiq bo'lsa hisobni `server/src/add-user.js` ochadi.
- npm workspaces: `server/` (Node, Express, PostgreSQL), `client/` (React, Vite). Sayt va mobil ilova bitta `client/src` dan yig'iladi.
- Telefon ekranlari: `client/src/seller/Simple.jsx` (sodda ko'rinish). Kompyuter kabineti: qolgan `seller/*`.
- Server: https://levyonok.uz. Ilova shu manzilga ulanadi (`client/.env.app`).
- Android: `client/android`, chiqarish `deploy/ilova.sh`. Imzo kaliti (`kalit/`) faqat egasining Windows kompyuterida, git'da yo'q.
- Versiya: `client/package.json`; iOS'da `MARKETING_VERSION` va `CURRENT_PROJECT_VERSION` (`1.2.3` → `10203`) ni qo'lda moslash kerak.
- `.env`, `kalit/`, parollar hech qachon commit qilinmaydi.

## iOS: Mac'da ishlash

Loyiha `client/ios/App/App.xcodeproj` (Capacitor, Swift Package Manager, iOS 16+), bundle id `uz.levyonok.ombor`.

```bash
npm ci
npm run build:app -w client
cd client && npx cap sync ios && npx cap open ios
```

`cap sync ios` Windows'da ishlamaydi, faqat Mac'da. Oxirgi yig'ish tartibi: `.github/workflows/ios.yml`.

### App Store uchun holat
- [x] Loyiha GitHub'ning Mac'ida yig'ilib, iPhone simulyatorida ochilgan (1.0.1; keyingi versiyalar natijasini Actions'dan tekshir).
- [x] Ikonka, splash, kamera/galereya ruxsati matnlari, shifrlash deklaratsiyasi.
- [ ] Apple Developer Program hisobi (pullik; egasi o'zi ochadi, to'laydi va kiradi).
- [ ] Xcode'da Signing & Capabilities → Team tanlash.
- [ ] Haqiqiy iPhone'da sinash: kamera, rasm yuklash, kirim, sotuv, klaviatura. Hali biror marta qilinmagan.
- [ ] App Store Connect'da ilova yozuvi, skrinshotlar, tavsif, maxfiylik siyosati sahifasi (levyonok.uz da hali yo'q).
- [ ] Avval TestFlight, keyin App Store ko'rigi.

Ko'rikdagi xavflar: ilova yopiq, shuning uchun tekshiruvchiga **alohida sinov omboriga ega demo login** kerak
(haqiqiy omborni berma); oddiy sayt o'rami deb rad etilishi mumkin (4.2). Faqat o'z xodimlari uchun bo'lsa,
TestFlight yoki «Unlisted App» ochiq App Store'dan qulayroq. Talablarni ishdan oldin Apple saytidan tekshir.
