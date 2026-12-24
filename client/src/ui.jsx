import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { SEASONS, asset, discount, som, useFav, useToast } from './lib.jsx';

/* ---------- Ikonlar (chiziqli, 24px) ---------- */
const P = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  home: <><path d="M4 11 12 4l8 7v9H4z" /><path d="M10 20v-5h4v5" /></>,
  grid: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  box: <><path d="M4 8 12 4l8 4v8l-8 4-8-4z" /><path d="m4 8 8 4 8-4M12 12v8" /></>,
  mobile: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18h2" /></>,
  camera: <><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  truck: <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" /></>,
  logout: <><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  in: <path d="M12 4v12M6 10l6 6 6-6M4 20h16" />,
  out: <path d="M12 20V8M6 14l6-6 6 6M4 4h16" />,
  store: <><path d="M4 9 5.5 4h13L20 9" /><path d="M4 9h16v2a3 3 0 0 1-5.3 2A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1A3 3 0 0 1 4 11z" /><path d="M5 14v6h14v-6" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />,
  pin: <><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  check: <path d="m5 12 5 5L20 7" />,
  alert: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></>,
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  key: <><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.2-8.2M16 7l2.5 2.5M14 9l2 2" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeoff: <><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="m3 3 18 18M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  server: <><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></>,
  tag: <><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  scan: <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M11 9v6M14 9v6M17 9v6" />,
};
export function Icon({ name, size = 22, fill = false, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {P[name]}
    </svg>
  );
}

export function LevyonokMark({ size = 40 }) {
  const id = 'lv' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="lv-mark">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd27a" /><stop offset="1" stopColor="#e08e0b" /></linearGradient>
      </defs>
      <path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" fill={`url(#${id})`} />
      <path d="M20 3 35 11.5 20 20 5 11.5z" fill="#fff" fillOpacity=".35" />
      <path d="M20 20v17" stroke="#0b1a3a" strokeOpacity=".3" strokeWidth="1.5" />
      <path d="M13.5 15.5v9l6.5 3.7" fill="none" stroke="#1c1303" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark }) {
  return (
    <Link to="/" className="logo" aria-label="Levyonok — bosh sahifa">
      <i><LevyonokMark size={34} /></i>
      <span style={{ color: dark ? '#fff' : undefined }}>Levyonok</span>
    </Link>
  );
}

export function Img({ src, alt = '', className }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <div className={'ph-img ' + (className || '')}><Icon name="box" size={30} /></div>;
  return <img src={asset(src)} alt={alt} loading="lazy" className={className} onError={() => setBad(true)} />;
}

export function SeasonTag({ season }) {
  if (!season || season === 'all') return null;
  const s = SEASONS[season];
  return <span className={'badge season-tag ' + season} style={{ '--c': s.color }}>{s.name}</span>;
}

export function ProductCard({ p }) {
  const fav = useFav();
  const toast = useToast();
  const d = discount(p);
  const on = fav.has(p.id);
  return (
    <article className="pcard">
      <Link to={'/p/' + p.id} className="img">
        <Img src={p.images?.[0]} alt={p.title} />
        <div className="tags">
          {d > 0 && <span className="badge disc">−{d}%</span>}
          <SeasonTag season={p.season} />
        </div>
        {p.stock <= 0 && <div className="out">Tugagan</div>}
      </Link>
      <button className={'fav' + (on ? ' on' : '')} aria-label={on ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo\'shish'}
        onClick={async () => toast((await fav.toggle(p.id)) ? 'Sevimlilarga qo\'shildi' : 'Sevimlilardan olindi')}>
        <Icon name="heart" size={20} fill={on} />
      </button>
      <div className="price"><b>{som(p.price)}</b>{d > 0 && <s>{som(p.old_price)}</s>}</div>
      <Link to={'/p/' + p.id} className="title">{p.title}</Link>
      <div className="meta">
        <Icon name="store" size={14} /> {p.store_name}
        {p.sold > 0 && <> · {p.sold} ta sotildi</>}
      </div>
    </article>
  );
}

export function Grid({ items, loading, empty }) {
  if (loading) return <div className="pgrid">{Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '3/4.6' }} />)}</div>;
  if (!items?.length) return empty || <Empty title="Hech narsa topilmadi" text="Boshqa so'z yoki filtr bilan qidirib ko'ring." />;
  return <div className="pgrid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}

export function Empty({ title, text, action }) {
  return <div className="empty"><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>;
}
export const LoadError = ({ text, onRetry }) => (
  <div className="card"><Empty title="Ma'lumot yuklanmadi" text={text} action={<button className="btn accent" onClick={onRetry}><Icon name="refresh" size={18} />Qayta urinish</button>} /></div>
);
export const Spinner = () => <div className="spinner" role="status" aria-label="Yuklanmoqda" />;

export function Modal({ title, onClose, children, width }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={width ? { width } : undefined}>
        <div className="modal-h"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Yopish"><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}
