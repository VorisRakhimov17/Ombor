// Maxfiylik siyosati: App Store talab qiladi — saytda ham, ilova ichida ham loginsiz ochiladi (/maxfiylik).
import { useNavigate } from 'react-router-dom';
import { Icon } from './ui.jsx';

// Murojaat uchun email (App Store tekshiruvchisi ham shu yerga qaraydi)
const CONTACT = 'vorisrakhimov17@gmail.com';
const UPDATED = '2026-12-29';

const UZ = [
  ['Qanday ma\'lumot saqlanadi', 'Hisob: ism, login yoki telefon raqam va parol (faqat shifrlangan ko\'rinishda). Ombor: do\'kon nomi, telefoni va manzili, mahsulotlar, ularning rasmlari, narxlari, kirim, sotuv va qoldiq. Serverga ulanganda texnik yozuvlar (IP manzil, vaqt) ham qolishi mumkin.'],
  ['Nima uchun kerak', 'Faqat ombor hisobini yuritish va tizimga xavfsiz kirish uchun. Reklama, kuzatuv yoki tahlil xizmatlari yo\'q. Ma\'lumot sotilmaydi va reklama uchun hech kimga berilmaydi.'],
  ['Kamera va galereya', 'Faqat siz mahsulot rasmini qo\'shganda ishlatiladi. Tanlangan rasm serverga yuklanadi, boshqa rasmlarga tegilmaydi.'],
  ['Qayerda saqlanadi', 'Ma\'lumotlar levyonok.uz serverida saqlanadi, aloqa HTTPS orqali himoyalangan. Har bir hisob faqat o\'z omborini ko\'radi. Server xizmatini hosting kompaniyasi ko\'rsatadi.'],
  ['O\'chirish', 'Hisobni ilovaning o\'zida o\'chirish mumkin: Sozlamalar → Hisobni o\'chirish. Ombor, mahsulotlar, rasmlar va tarix ham birga o\'chadi. Savol bo\'lsa, quyidagi manzilga yozing. Ma\'lumotlar hisob ishlab turgan vaqt davomida saqlanadi.'],
];
const EN = [
  ['What we store', 'Account: name, login or phone number, and password (stored only as a secure hash). Inventory: store name, phone and address, products, product photos, prices, incoming stock, sales and stock levels. Technical server logs (IP address, time) may also be kept.'],
  ['Why we use it', 'Only to run your inventory records and to sign you in securely. There are no advertising, tracking or analytics services. Data is not sold or shared for advertising.'],
  ['Camera and photos', 'Used only when you add a product photo. The photo you choose is uploaded to our server; your other photos are not accessed.'],
  ['Where it is kept', 'Data is kept on the levyonok.uz server and is protected in transit with HTTPS. Each account sees only its own inventory. The server is operated on a hosting provider\'s infrastructure.'],
  ['Deletion', 'You can delete your account in the app: Sozlamalar (Settings) → Hisobni o\'chirish (Delete account). The store, products, photos and history are deleted with it. For questions, write to the address below. Data is kept while the account is active.'],
];

function Part({ lang, title, list, contact, updated }) {
  return (
    <section className="card pv" lang={lang}>
      <h2>{title}</h2>
      {list.map(([h, t]) => <div key={h}><h3>{h}</h3><p>{t}</p></div>)}
      {CONTACT && <p><b>{contact}:</b> <a href={'mailto:' + CONTACT}>{CONTACT}</a></p>}
      <p className="muted">{updated}: {UPDATED}</p>
    </section>
  );
}

export default function Privacy() {
  const nav = useNavigate();
  const back = () => (window.history.state?.idx > 0 ? nav(-1) : nav('/seller', { replace: true }));
  return (
    <main className="pv-page">
      <header className="ez-head">
        <button type="button" onClick={back} aria-label="Orqaga"><Icon name="arrow" size={24} style={{ transform: 'scaleX(-1)' }} /></button>
        <h1>Maxfiylik siyosati</h1>
      </header>
      <Part lang="uz" title="Levyonok Ombor" list={UZ} contact="Murojaat uchun" updated="Yangilangan" />
      <Part lang="en" title="Privacy Policy" list={EN} contact="Contact" updated="Last updated" />
    </main>
  );
}
