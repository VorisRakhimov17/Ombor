import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './lib.jsx';
import { Icon, Logo, Spinner } from './ui.jsx';

// Tizimga kirish: Levyonok hozircha yopiq ombor tizimi, ro'yxatdan o'tish yo'q
export default function Login() {
  const [params] = useSearchParams();
  const auth = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ phone: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const next = params.get('next');
  const target = next && next.startsWith('/seller') ? next : '/seller';

  if (!auth.ready) return <Spinner />;
  if (auth.user?.role === 'supplier') return <Navigate to={target} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const user = await auth.login(f.phone, f.password);
      if (user.role !== 'supplier') { auth.logout(); throw new Error('Bu hisobga ombor tizimiga kirish ruxsati yo\'q'); }
      nav(target, { replace: true });
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <div className="login">
      <section className="login-art">
        <Logo dark />
        <div>
          <h1>Omboringiz<br />doim nazoratda</h1>
          <ul>
            <li><Icon name="in" size={20} />Kirim — yangi partiya bir necha soniyada</li>
            <li><Icon name="out" size={20} />Sotuv — har bir juft o'lcham va rang bo'yicha</li>
            <li><Icon name="box" size={20} />Qoldiq — qayerda nima qolgani real vaqtda</li>
          </ul>
        </div>
        <small>© {new Date().getFullYear()} Levyonok</small>
      </section>
      <section className="login-form">
        <form onSubmit={submit}>
          <div className="login-mobile-logo"><Logo /></div>
          <h2>Tizimga kirish</h2>
          <p className="muted">Telefon raqamingiz va parolingizni kiriting.</p>
          <label className="field">Telefon raqam
            <input required value={f.phone} onChange={ch('phone')} inputMode="tel" placeholder="+998 90 123 45 67" autoComplete="username" autoFocus />
          </label>
          <label className="field">Parol
            <input required type="password" value={f.password} onChange={ch('password')} autoComplete="current-password" />
          </label>
          {err && <div className="err">{err}</div>}
          <button className="btn accent lg block" disabled={busy}>{busy ? 'Kuting…' : 'Kirish'}</button>
          <p className="muted" style={{ fontSize: 13, textAlign: 'center', margin: 0 }}>Hisob yo'qmi yoki parolni unutdingizmi? Administratorga murojaat qiling.</p>
        </form>
      </section>
    </div>
  );
}
