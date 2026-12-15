import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './lib.jsx';
import { Icon, Spinner } from './ui.jsx';
import WarehouseArt from './WarehouseArt.jsx';
import pkg from '../package.json';

const FEATURES = [
  ['in', 'Kirim', 'Yangi partiya o\'lcham va rang bo\'yicha bir necha soniyada omborga kiritiladi'],
  ['out', 'Sotuv', 'Har bir sotilgan juft qoldiqdan darhol ayiriladi'],
  ['box', 'Qoldiq', 'Qaysi o\'lcham kam qolgani yoki tugagani real vaqtda ko\'rinadi'],
  ['history', 'Harakatlar tarixi', 'Har bir kirim va chiqim sanasi, miqdori bilan saqlanadi'],
];

const clockFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const dateFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric' });

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}

// Server holati: /api/health javob berish vaqti
function usePing() {
  const [ping, setPing] = useState(null); // null — tekshirilmoqda, -1 — aloqa yo'q
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const t0 = performance.now();
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        if (!r.ok) throw new Error();
        if (alive) setPing(Math.max(1, Math.round(performance.now() - t0)));
      } catch { if (alive) setPing(-1); }
    };
    check();
    const t = setInterval(check, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return ping;
}

export function LevyonokMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="lv-mark">
      <defs>
        <linearGradient id="lvMark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fb2ff" /><stop offset="1" stopColor="#2563eb" /></linearGradient>
      </defs>
      <path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" fill="url(#lvMark)" />
      <path d="M20 3 35 11.5 20 20 5 11.5z" fill="#fff" fillOpacity=".28" />
      <path d="M20 20v17" stroke="#0b1a3a" strokeOpacity=".35" strokeWidth="1.5" />
      <path d="M13.5 15.5v9l6.5 3.7" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Tizimga kirish: Levyonok hozircha yopiq ombor tizimi, ro'yxatdan o'tish yo'q
export default function Login() {
  const [params] = useSearchParams();
  const auth = useAuth();
  const nav = useNavigate();
  const now = useClock();
  const ping = usePing();
  const [f, setF] = useState({ phone: '', password: '' });
  const [show, setShow] = useState(false);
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
    <div className="lv">
      <div className="lv-bg" aria-hidden="true" />

      <header className="lv-brand">
        <LevyonokMark />
        <div><b>Levyonok</b><small>Oyoq kiyim ombori boshqaruv tizimi</small></div>
      </header>

      <section className="lv-intro">
        <div className="lv-kicker">Ombor konsoli</div>
        <h1>Har bir juft hisobda,<br />har bir harakat nazoratda</h1>
        <div className="lv-features">
          {FEATURES.map(([icon, title, text]) => (
            <div key={title} className="lv-feature">
              <span className="lv-ico"><Icon name={icon} size={18} /></span>
              <div><b>{title}</b><p>{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <div className="lv-visual"><WarehouseArt /></div>

      <section className="lv-auth">
        <form className="lv-card" onSubmit={submit}>
          <h2>Tizimga kirish</h2>
          <p className="lv-sub">Xodim hisobingiz bilan kiring.</p>
          <label className="lv-field">
            <span>Telefon raqam</span>
            <div className="lv-input">
              <Icon name="user" size={17} />
              <input required value={f.phone} onChange={ch('phone')} inputMode="tel" placeholder="+998 90 123 45 67" autoComplete="username" autoFocus />
            </div>
          </label>
          <label className="lv-field">
            <span>Parol</span>
            <div className="lv-input">
              <Icon name="key" size={17} />
              <input required type={show ? 'text' : 'password'} value={f.password} onChange={ch('password')} autoComplete="current-password" />
              <button type="button" className="lv-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Parolni yashirish' : 'Parolni ko\'rsatish'}>
                <Icon name={show ? 'eyeoff' : 'eye'} size={17} />
              </button>
            </div>
          </label>
          {err && <div className="lv-err" role="alert"><Icon name="alert" size={16} />{err}</div>}
          <button className="lv-btn" disabled={busy}>{busy ? 'Tekshirilmoqda…' : <>Kirish <Icon name="arrow" size={17} /></>}</button>
        </form>
        <ul className="lv-notes">
          <li><Icon name="shield" size={14} />Faqat xodimlar uchun. Hisob va parolni administrator beradi.</li>
          <li><Icon name="history" size={14} />Har bir kirim va chiqim harakatlar tarixida saqlanadi.</li>
        </ul>
      </section>

      <footer className="lv-status">
        <div className="lv-tile">
          <span><Icon name="server" size={13} />Server</span>
          <b className={ping === -1 ? 'bad' : ping ? 'ok' : ''}><i />{ping === -1 ? 'Aloqa yo\'q' : ping ? 'Tayyor' : 'Tekshirilmoqda'}{ping > 0 && <small>{ping} ms</small>}</b>
        </div>
        <div className="lv-tile">
          <span><Icon name="box" size={13} />Versiya</span>
          <b className="mono">v{pkg.version}</b>
        </div>
        <div className="lv-tile">
          <span><Icon name="clock" size={13} />Toshkent vaqti</span>
          <b className="mono">{clockFmt.format(now)}<small>{dateFmt.format(now)}</small></b>
        </div>
      </footer>
    </div>
  );
}
