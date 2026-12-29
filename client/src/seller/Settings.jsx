import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useApi, useAuth, useToast } from '../lib.jsx';
import { isNative, isStandalone } from '../native.js';
import { Icon, LoadError, Spinner } from '../ui.jsx';
import pkg from '../../package.json';

export default function Settings() {
  const { data, error, reload } = useApi('/supplier/store');
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return error ? <LoadError text={error} onRetry={reload} /> : <Spinner />;
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/supplier/store', { method: 'PUT', body: f }); toast('Saqlandi'); } catch (e2) { toast(e2.message, 'bad'); }
    setBusy(false);
  };
  return (
    <div style={{ maxWidth: 720, display: 'grid', gap: 14 }}>
    <form onSubmit={save}>
      <div className="sp-head"><div><h1>Sozlamalar</h1><p className="mb-hide">Ombor nomi, aloqa ma'lumotlari va kam qoldiq chegarasi.</p></div>
        <button className="btn accent" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button></div>
      <div className="card" style={{ display: 'grid', gap: 14 }}>
        <label className="field">Ombor (do'kon) nomi<input required value={f.name} onChange={ch('name')} /></label>
        <label className="field">Tavsif<textarea value={f.description} onChange={ch('description')} placeholder="Ombor haqida qisqacha izoh (ixtiyoriy)" /></label>
        <div className="grid2">
          <label className="field">Telefon<input value={f.phone} onChange={ch('phone')} inputMode="tel" /></label>
          <label className="field">Manzil<input value={f.address} onChange={ch('address')} /></label>
        </div>
        <label className="field">«Kam qolgan» chegarasi<input type="number" min="0" value={f.low_stock} onChange={ch('low_stock')} style={{ maxWidth: 160 }} />
          <small>Variant qoldig'i shu songa teng yoki kam bo'lsa — ogohlantirish chiqadi.</small></label>
      </div>
    </form>

    {!isStandalone && (
      <div className="card">
        <div className="card-h"><h3>Mobil ilova</h3><Icon name="mobile" /></div>
        <div className="grid2 app-get">
          <div>
            <b>Android</b>
            <p className="muted">Yuklab oling va o'rnating. Telefon so'rasa, «Noma'lum manbadan o'rnatish»ga ruxsat bering.</p>
            <a className="btn accent" href="/ilova/levyonok.apk"><Icon name="in" size={18} />Ilovani yuklab olish</a>
          </div>
          <div>
            <b>iPhone</b>
            <p className="muted">Shu saytni Safari'da oching → «Ulashish» tugmasi → «Bosh ekranga qo'shish». Levyonok ilova bo'lib turadi.</p>
          </div>
        </div>
      </div>
    )}

    <div className="card row acc-row">
      <div className="grow"><b>{user.name}</b><div className="muted" style={{ fontSize: 13 }}>{isNative ? 'Ilova' : 'Sayt'} versiyasi {pkg.version} · <Link to="/maxfiylik" className="pv-link">Maxfiylik siyosati</Link></div></div>
      <button className="btn danger" onClick={() => { logout(); nav('/login', { replace: true }); }}><Icon name="logout" size={18} />Chiqish</button>
    </div>
    </div>
  );
}
