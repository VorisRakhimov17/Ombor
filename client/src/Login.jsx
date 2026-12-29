import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { API_BASE, api, useAuth } from './lib.jsx';
import { isNative } from './native.js';
import { Icon, LevyonokMark, Spinner } from './ui.jsx';
import WarehouseArt from './WarehouseArt.jsx';
import pkg from '../package.json';

const clockFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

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
        const r = await fetch(API_BASE + '/api/health', { cache: 'no-store' });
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

// Yorliqdagi shtrix-kod (matndan doimiy naqsh)
function Barcode({ seed }) {
  let h = 7;
  const bars = [];
  let x = 0;
  for (let i = 0; i < 30; i++) {
    h = (h * 31 + seed.charCodeAt(i % seed.length)) % 997;
    const w = 1 + (h % 3);
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y="0" width={w} height="26" />);
    x += w + 1;
  }
  return <svg className="lg-barcode" viewBox={`0 0 ${x} 26`} preserveAspectRatio="none" aria-hidden="true">{bars}</svg>;
}

const TICKETS = [
  ['in', 'KIRIM', 'Yangi partiya — o\'lcham va rang bo\'yicha', 'A-01'],
  ['out', 'SOTUV', 'Sotilgan juft qoldiqdan darhol ayiriladi', 'B-07'],
  ['box', 'QOLDIQ', 'Kam qolgan o\'lchamlar oldindan ko\'rinadi', 'C-12'],
];

// Ro'yxatdan o'tish ochiqmi — server hal qiladi (REGISTRATION_OPEN)
function useRegistration() {
  const [open, setOpen] = useState(null); // null — hali noma'lum
  useEffect(() => { api('/auth/config').then((c) => setOpen(!!c.registration)).catch(() => setOpen(false)); }, []);
  return open;
}

// Tizimga kirish va (server ruxsat bersa) ro'yxatdan o'tish: yangi hisobga alohida bo'sh ombor ochiladi
export default function Login({ register = false }) {
  const [params] = useSearchParams();
  const auth = useAuth();
  const nav = useNavigate();
  const now = useClock();
  const ping = usePing();
  const open = useRegistration();
  const [f, setF] = useState({ phone: '', password: '', storeName: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const next = params.get('next');
  const target = next && next.startsWith('/seller') ? next : '/seller';

  if (!auth.ready) return <Spinner />;
  if (auth.user?.role === 'supplier') return <Navigate to={target} replace />;
  if (register && open === false) return <Navigate to="/login" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const user = register
        ? await auth.register({ login: f.phone.trim(), password: f.password, storeName: f.storeName })
        : await auth.login(f.phone, f.password);
      if (user.role !== 'supplier') { auth.logout(); throw new Error('Bu hisobga ombor tizimiga kirish ruxsati yo\'q'); }
      nav(target, { replace: true });
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  const ch = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <div className="lg">
      <aside className="lg-panel">
        <header className="lg-brand">
          <LevyonokMark size={38} />
          <b>Levyonok</b>
          <span className="lg-chip">Ombor</span>
        </header>

        <form className="lg-form" onSubmit={submit}>
          <span className="lg-step">{register ? '01 — Yangi hisob' : '01 — Kirish'}</span>
          <h1>{register ? 'Ro\'yxatdan o\'tish' : 'Xush kelibsiz'}</h1>
          <p className="lg-sub">{register ? 'Sizga alohida bo\'sh ombor ochiladi. Uni faqat siz ko\'rasiz.' : 'Omborga kirish uchun login (yoki telefon raqam) va parolingizni kiriting.'}</p>

          {register && (
            <label className="lg-field">
              <span>Do'kon nomi</span>
              <div className="lg-input">
                <Icon name="box" size={17} />
                <input required maxLength={80} value={f.storeName} onChange={ch('storeName')} placeholder="Masalan: Baraka poyabzal" autoComplete="organization" autoFocus={!isNative} />
              </div>
            </label>
          )}

          <label className="lg-field">
            <span>{register ? 'Login (o\'zingiz o\'ylab toping)' : 'Login yoki telefon'}</span>
            <div className="lg-input">
              <Icon name="user" size={17} />
              <input required value={f.phone} onChange={ch('phone')} placeholder="Masalan: jasur" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={!isNative && !register} />
            </div>
          </label>
          <label className="lg-field">
            <span>Parol</span>
            <div className="lg-input">
              <Icon name="key" size={17} />
              <input required type={show ? 'text' : 'password'} value={f.password} onChange={ch('password')} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} placeholder={register ? 'Kamida 8 belgi' : undefined} />
              <button type="button" className="lg-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Parolni yashirish' : 'Parolni ko\'rsatish'}>
                <Icon name={show ? 'eyeoff' : 'eye'} size={17} />
              </button>
            </div>
          </label>
          {err && <div className="lg-err" role="alert"><Icon name="alert" size={16} />{err}</div>}
          <button className="lg-btn" disabled={busy}>
            <span>{busy ? 'Tekshirilmoqda…' : register ? 'Hisob ochish' : 'Omborga kirish'}</span>
            <i><Icon name="arrow" size={18} /></i>
          </button>
          {register
            ? <p className="lg-help">Hisobingiz bormi? <Link to="/login" className="lg-link">Kirish</Link></p>
            : open
              ? <p className="lg-help">Hisobingiz yo'qmi? <Link to="/royxat" className="lg-link">Ro'yxatdan o'tish</Link></p>
              : <p className="lg-help"><Icon name="shield" size={14} />Hisob va parolni faqat administrator beradi.</p>}
          <p className="lg-help"><Link to="/maxfiylik" className="pv-link">Maxfiylik siyosati</Link></p>
        </form>

        <footer className="lg-meta">
          <span className={'lg-dot ' + (ping === -1 ? 'bad' : ping ? 'ok' : '')} />
          <span>{ping === -1 ? 'Server bilan aloqa yo\'q' : ping ? `Server tayyor · ${ping} ms` : 'Server tekshirilmoqda'}</span>
          <span className="lg-sep" />
          <span>v{pkg.version}</span>
          <span className="lg-sep mb-hide" />
          <span className="mb-hide">Toshkent {clockFmt.format(now)}</span>
        </footer>
      </aside>

      <main className="lg-stage" aria-hidden="true">
        <div className="lg-stage-top">
          <span>LEVYONOK / ASOSIY ZAL</span>
          <span>A — D QATORLAR</span>
        </div>
        <div className="lg-art"><WarehouseArt /></div>
        <div className="lg-tickets">
          {TICKETS.map(([icon, title, text, code], i) => (
            <div key={title} className="lg-ticket" style={{ '--d': i * 0.15 + 's' }}>
              <div className="lg-ticket-h"><Icon name={icon} size={16} /><b>{title}</b><em>{code}</em></div>
              <p>{text}</p>
              <Barcode seed={title + code} />
            </div>
          ))}
        </div>
        <div className="lg-copy">
          <h2>Har bir juft —<br />o'z javonida.</h2>
          <p>Kirim, sotuv va qoldiq bitta tizimda, o'lcham va rang aniqligida.</p>
        </div>
        <div className="lg-hazard" />
      </main>
    </div>
  );
}
