import { useEffect, useState } from 'react';
import { api, useApi, useToast } from '../lib.jsx';
import { Spinner } from '../ui.jsx';

export default function Settings() {
  const { data } = useApi('/supplier/store');
  const toast = useToast();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return <Spinner />;
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/supplier/store', { method: 'PUT', body: f }); toast('Saqlandi'); } catch (e2) { toast(e2.message, 'bad'); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} style={{ maxWidth: 720 }}>
      <div className="sp-head"><div><h1>Do'kon sozlamalari</h1><p>Bu ma'lumotlar xaridorlarga do'kon sahifasida ko'rinadi.</p></div>
        <button className="btn accent" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button></div>
      <div className="card" style={{ display: 'grid', gap: 14 }}>
        <label className="field">Do'kon nomi<input required value={f.name} onChange={ch('name')} /></label>
        <label className="field">Tavsif<textarea value={f.description} onChange={ch('description')} placeholder="Nima sotasiz, qachondan beri, ulgurji shartlar…" /></label>
        <div className="grid2">
          <label className="field">Telefon<input value={f.phone} onChange={ch('phone')} inputMode="tel" /></label>
          <label className="field">Manzil<input value={f.address} onChange={ch('address')} /></label>
        </div>
        <label className="field">«Kam qolgan» chegarasi<input type="number" min="0" value={f.low_stock} onChange={ch('low_stock')} style={{ maxWidth: 160 }} />
          <small>Variant qoldig'i shu songa teng yoki kam bo'lsa — ogohlantirish chiqadi.</small></label>
      </div>
    </form>
  );
}
