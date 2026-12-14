import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi, useAuth } from '../lib.jsx';

export default function Auth({ mode }) {
  const [params] = useSearchParams();
  const auth = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState(params.get('role') === 'supplier' ? 'supplier' : 'buyer');
  const [f, setF] = useState({ name: '', phone: '', password: '', storeName: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { data } = useApi('/products?sort=popular&limit=4');
  const isLogin = mode === 'login';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const user = isLogin ? await auth.login(f.phone, f.password) : await auth.register({ ...f, role });
      const next = params.get('next');
      nav(next && next.startsWith('/') ? next : user.role === 'supplier' ? '/seller' : '/');
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const supplier = !isLogin && role === 'supplier';

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="grid-img" aria-hidden="true">{data?.items?.map((p) => <img key={p.id} src={p.images?.[0]} alt="" />)}</div>
        <h2>{supplier ? 'Omboringizni onlayn do\'konga aylantiring' : 'Ombordan to\'g\'ridan-to\'g\'ri xarid'}</h2>
        <p>{supplier
          ? 'Mahsulot joylang, qoldiqni kuzating, onlayn va do\'kondagi sotuvlarni bitta joyda hisoblang.'
          : 'Ta\'minotchilarning haqiqiy qoldig\'i — buyurtma berganingizda tovar albatta bor bo\'ladi.'}</p>
      </div>
      <div className="auth-form">
        <form onSubmit={submit}>
          <h1>{isLogin ? 'Kirish' : 'Ro\'yxatdan o\'tish'}</h1>
          {!isLogin && (
            <div className="seg" role="tablist">
              <button type="button" className={role === 'buyer' ? 'on' : ''} onClick={() => setRole('buyer')}>Xaridor</button>
              <button type="button" className={role === 'supplier' ? 'on' : ''} onClick={() => setRole('supplier')}>Ta'minotchi</button>
            </div>
          )}
          {!isLogin && <label className="field">Ism familiya<input required value={f.name} onChange={ch('name')} autoComplete="name" /></label>}
          {supplier && <label className="field">Do'kon nomi<input required value={f.storeName} onChange={ch('storeName')} placeholder="Masalan: Qadam Optom" /></label>}
          <label className="field">Telefon raqam<input required value={f.phone} onChange={ch('phone')} inputMode="tel" placeholder="+998 90 123 45 67" autoComplete="tel" /></label>
          <label className="field">Parol<input required type="password" value={f.password} onChange={ch('password')} minLength={6} autoComplete={isLogin ? 'current-password' : 'new-password'} />
            {!isLogin && <small>Kamida 6 belgi</small>}</label>
          {err && <div className="err">{err}</div>}
          <button className="btn accent lg block" disabled={busy}>{busy ? 'Kuting…' : isLogin ? 'Kirish' : 'Ro\'yxatdan o\'tish'}</button>
          <p className="muted" style={{ textAlign: 'center', margin: 0 }}>
            {isLogin ? <>Hisobingiz yo'qmi? <Link to={'/register' + (params.get('next') ? '?next=' + encodeURIComponent(params.get('next')) : '')} style={{ color: 'var(--accent-2)', fontWeight: 700 }}>Ro'yxatdan o'ting</Link></>
              : <>Hisobingiz bormi? <Link to="/login" style={{ color: 'var(--accent-2)', fontWeight: 700 }}>Kirish</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
