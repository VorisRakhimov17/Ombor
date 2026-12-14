import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, som, useAuth, useCart, useToast } from '../lib.jsx';
import { Empty, Icon, Img } from '../ui.jsx';

export default function Cart() {
  const cart = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!cart.items.length) {
    return <div className="wrap"><Empty title="Savat bo'sh" text="Katalogdan kerakli mahsulotlarni tanlang." action={<Link className="btn accent" to="/catalog">Xaridni boshlash</Link>} /></div>;
  }

  const groups = new Map();
  for (const it of cart.items) {
    if (!groups.has(it.storeName)) groups.set(it.storeName, []);
    groups.get(it.storeName).push(it);
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!user) { nav('/login?next=/cart'); return; }
    setBusy(true); setErr('');
    try {
      const r = await api('/orders', { method: 'POST', body: { ...form, items: cart.items.map((i) => ({ variantId: i.variantId, qty: i.qty })) } });
      cart.clear();
      toast(r.orders.length > 1 ? `${r.orders.length} ta buyurtma qabul qilindi` : 'Buyurtma qabul qilindi');
      nav('/orders');
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  const ch = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="wrap">
      <h1 style={{ marginTop: 24, fontSize: 30, fontWeight: 800 }}>Savat <span className="muted" style={{ fontSize: 18 }}>{cart.count} dona</span></h1>
      <div className="cart">
        <div>
          {[...groups].map(([store, items]) => (
            <div className="cart-store" key={store}>
              <h3><Icon name="store" size={18} />{store}</h3>
              {items.map((i) => (
                <div className="cline" key={i.variantId}>
                  <Link to={'/p/' + i.productId} className="thumb"><Img src={i.image} alt={i.title} /></Link>
                  <div>
                    <Link to={'/p/' + i.productId} style={{ fontWeight: 700 }}>{i.title}</Link>
                    <div className="muted" style={{ fontSize: 13 }}>{[i.color, i.size && i.size + '-o\'lcham'].filter(Boolean).join(' · ')}</div>
                    <div className="row" style={{ marginTop: 8 }}>
                      <div className="qty">
                        <button onClick={() => cart.setQty(i.variantId, i.qty - 1)} aria-label="Kamaytirish">−</button>
                        <input value={i.qty} inputMode="numeric" aria-label="Miqdor" onChange={(e) => cart.setQty(i.variantId, Number(e.target.value.replace(/\D/g, '')) || 1)} />
                        <button onClick={() => cart.setQty(i.variantId, i.qty + 1)} aria-label="Ko'paytirish">+</button>
                      </div>
                      <button className="btn ghost sm" onClick={() => cart.remove(i.variantId)}><Icon name="trash" size={16} />O'chirish</button>
                    </div>
                  </div>
                  <b className="num" style={{ fontSize: 17 }}>{som(i.price * i.qty)}</b>
                </div>
              ))}
            </div>
          ))}
          {groups.size > 1 && <p className="muted" style={{ fontSize: 14 }}>Har bir ta'minotchi uchun alohida buyurtma yaratiladi — ular o'z omboridan alohida jo'natadi.</p>}
        </div>

        <form className="summary" onSubmit={submit}>
          <h3 style={{ fontSize: 20 }}>Rasmiylashtirish</h3>
          <label className="field">Ism<input required value={form.name} onChange={ch('name')} autoComplete="name" /></label>
          <label className="field">Telefon<input required value={form.phone} onChange={ch('phone')} inputMode="tel" placeholder="+998 90 123 45 67" autoComplete="tel" /></label>
          <label className="field">Manzil<input required value={form.address} onChange={ch('address')} placeholder="Shahar, tuman, ko'cha, uy" autoComplete="street-address" /></label>
          <label className="field">Izoh<input value={form.note} onChange={ch('note')} placeholder="Ixtiyoriy" /></label>
          <div className="line"><span className="muted">Mahsulotlar ({cart.count})</span><span className="num">{som(cart.total)}</span></div>
          <div className="line"><span className="muted">Yetkazib berish</span><span>Ta'minotchi bilan kelishiladi</span></div>
          <div className="line total"><span>Jami</span><span className="num">{som(cart.total)}</span></div>
          {err && <div className="err">{err}</div>}
          <button className="btn accent lg block" disabled={busy}>{user ? (busy ? 'Yuborilmoqda…' : 'Buyurtma berish') : 'Kirish va buyurtma berish'}</button>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>To'lov mahsulotni qabul qilganda — naqd yoki karta orqali.</p>
        </form>
      </div>
    </div>
  );
}
