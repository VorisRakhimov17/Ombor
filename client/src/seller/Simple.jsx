// Telefon va mobil ilova uchun sodda ekranlar: katta tugmalar, rasmdan tanlash, har ekranda bitta ish.
// Kompyuterda to'liq kabinet (Dashboard, Inventory, Products) ishlaydi — ma'lumot va API bitta.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SEASONS, api, asset, newOpId, num, som, uploadImages, useApi, useAuth, useToast } from '../lib.jsx';
import { Icon, Img, LoadError, Spinner } from '../ui.jsx';

const INVENTORY = '/supplier/inventory?q=&filter=&season=';
const bySize = (a, b) => a.color.localeCompare(b.color) || a.size.localeCompare(b.size, undefined, { numeric: true });

function useProducts() {
  const r = useApi(INVENTORY, { live: true });
  const list = useMemo(() => {
    if (!r.data) return null;
    const m = new Map();
    for (const v of r.data) {
      if (!m.has(v.product_id)) m.set(v.product_id, { id: v.product_id, title: v.title, image: v.images?.[0], price: v.price, vars: [], total: 0, low: false });
      const p = m.get(v.product_id);
      p.vars.push(v); p.total += v.stock;
      if (v.stock <= v.low_stock) p.low = true;
    }
    for (const p of m.values()) p.vars.sort(bySize);
    return [...m.values()];
  }, [r.data]);
  return { ...r, list };
}
const matches = (p, q) => {
  const s = q.trim().toLowerCase();
  return !s || (p.title + ' ' + p.vars.map((v) => v.color + ' ' + v.size + ' ' + v.sku).join(' ')).toLowerCase().includes(s);
};

function useBack(to = '/seller') {
  const nav = useNavigate();
  return () => (window.history.state?.idx > 0 ? nav(-1) : nav(to, { replace: true }));
}
function Head({ title, back }) {
  const go = useBack(back);
  return (
    <header className="ez-head">
      <button type="button" onClick={go} aria-label="Orqaga"><Icon name="arrow" size={24} style={{ transform: 'scaleX(-1)' }} /></button>
      <h1>{title}</h1>
    </header>
  );
}
function Done({ title, text, again, onAgain }) {
  return (
    <div className="ez-done" role="status">
      <i><Icon name="check" size={54} /></i>
      <h1>{title}</h1>
      <p>{text}</p>
      <button className="btn accent ez-big" onClick={onAgain}>{again}</button>
      <Link className="btn ez-big" to="/seller" replace>Bosh sahifa</Link>
    </div>
  );
}
function Stepper({ value, max = 99999, onChange, label }) {
  const n = Number(value) || 0;
  const set = (x) => onChange(Math.max(0, Math.min(max, x)));
  return (
    <div className="ez-step">
      <button type="button" disabled={n <= 0} onClick={() => set(n - 1)} aria-label={label + ': kamaytirish'}><Icon name="minus" size={22} /></button>
      <input inputMode="numeric" aria-label={label} value={value} onFocus={(e) => e.target.select()}
        onChange={(e) => { const s = e.target.value.replace(/\D/g, ''); s === '' ? onChange('') : set(Number(s)); }} />
      <button type="button" disabled={n >= max} onClick={() => set(n + 1)} aria-label={label + ': ko\'paytirish'}><Icon name="plus" size={22} /></button>
    </div>
  );
}
const Search = ({ value, onChange }) => (
  <label className="ez-search"><Icon name="search" size={20} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nomini yozib toping" /></label>
);
function Card({ p, to, off }) {
  const body = (
    <>
      <Img src={p.image} />
      <div><b>{p.title}</b><small>{som(p.price)}</small></div>
      <span className={'ez-n' + (p.total === 0 ? ' zero' : p.low ? ' low' : '')}><b>{num(p.total)}</b>juft</span>
    </>
  );
  return off ? <div className="ez-card off">{body}</div> : <Link className="ez-card" to={to}>{body}</Link>;
}

/* ---------- Bosh sahifa ---------- */
const WEEK = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

/** Sotuv statistikasi: jami juft va summa, kunlar ustunlari. Ustun bosilsa — o'sha kunniki. */
function Sales({ daily }) {
  const [n, setN] = useState(7);
  const [pick, setPick] = useState(null);
  const days = daily.slice(-n).map((d, i) => {
    const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (n - 1 - i));
    const ago = n - 1 - i;
    const dm = `${String(x.getDate()).padStart(2, '0')}.${String(x.getMonth() + 1).padStart(2, '0')}`;
    return { ago, week: WEEK[x.getDay()], dm, name: ago === 0 ? 'Bugun' : ago === 1 ? 'Kecha' : dm, qty: d.online + d.offline, sum: Number(d.revenue) };
  });
  const max = Math.max(1, ...days.map((d) => d.qty));
  const day = days.find((d) => d.ago === pick);
  const qty = day ? day.qty : days.reduce((a, d) => a + d.qty, 0);
  const sum = day ? day.sum : days.reduce((a, d) => a + d.sum, 0);
  return (
    <section className="ez-stat">
      <h2>Statistika</h2>
      <div className="ez-two" role="group" aria-label="Qaysi davr">
        {[7, 30].map((k) => <button key={k} className={n === k ? 'on' : ''} aria-pressed={n === k} onClick={() => { setN(k); setPick(null); }}>{k} kun</button>)}
      </div>
      <div className="ez-sum" aria-live="polite">
        <span>{day ? `${day.name} sotildi` : `${n} kunda sotildi`}</span>
        <b>{num(qty)} juft</b>
        <strong>{som(sum)}</strong>
      </div>
      {daily.some((d) => d.online + d.offline > 0) ? (
        <>
          <div className={'ez-bars n' + n}>
            {days.map((d) => (
              <button key={d.ago} className={(d.ago === pick ? 'on' : '') + (day && d.ago !== pick ? ' dim' : '')} aria-pressed={d.ago === pick}
                aria-label={`${d.name}: ${d.qty} juft, ${som(d.sum)}`} onClick={() => setPick(d.ago === pick ? null : d.ago)}>
                {n === 7 && <em>{d.qty !== 0 && num(d.qty)}</em>}
                <span><i style={{ height: (Math.max(0, d.qty) / max) * 100 + '%' }} /></span>
                {n === 7 && <small>{d.ago === 0 ? 'Bugun' : d.week}</small>}
              </button>
            ))}
          </div>
          {n === 30 && <div className="ez-ends"><span>{days[0].dm}</span><span>Bugun</span></div>}
          <p className="ez-hint">Kunni bilish uchun ustunni bosing.</p>
        </>
      ) : <p className="ez-hint">Birinchi sotuvdan keyin kunlar shu yerda ko'rinadi.</p>}
    </section>
  );
}

export function SimpleHome() {
  const { user } = useAuth();
  const { data: s, error, reload } = useApi('/supplier/stats', { live: true });
  if (!s) return error ? <LoadError text={error} onRetry={reload} /> : <Spinner />;
  const hello = <h1 className="ez-hello">Salom, {user.name.split(' ')[0]}!</h1>;
  if (!s.products) {
    return (
      <>
        {hello}
        <p className="ez-lead">Ombor hozircha bo'sh. Birinchi mahsulotni qo'shing: suratga oling, narxi va sonini yozing.</p>
        <Link to="/seller/products/new" className="ez-act main"><i><Icon name="camera" size={32} /></i><div><b>Mahsulot qo'shish</b><small>Shundan boshlanadi</small></div></Link>
      </>
    );
  }
  return (
    <>
      {hello}
      <p className="ez-lead">Omborda <b>{num(s.units)} juft</b> bor</p>
      <nav className="ez-acts" aria-label="Asosiy ishlar">
        <Link to="/seller/stock/sale" className="ez-act main"><i><Icon name="out" size={32} /></i><div><b>Sotuv</b><small>Tovar sotildi</small></div></Link>
        <Link to="/seller/stock/in" className="ez-act"><i><Icon name="in" size={32} /></i><div><b>Kirim</b><small>Tovar keldi</small></div></Link>
        <Link to="/seller/products/new" className="ez-act"><i><Icon name="plus" size={32} /></i><div><b>Yangi mahsulot</b><small>Omborda yo'q modelni qo'shish</small></div></Link>
      </nav>
      <div className="ez-facts">
        <Link to="/seller/movements"><span>Bugun sotildi</span><b>{num(s.sold_today)} <small>juft</small></b><small>{som(s.daily.at(-1).revenue)}</small></Link>
        <Link to="/seller/inventory?filter=low"><span>Kam qolgan o'lcham</span><b className={s.low_variants ? 'warn' : ''}>{num(s.low_variants)} <small>ta</small></b></Link>
      </div>
      <Sales daily={s.daily} />
      {s.top.length > 0 && (
        <section className="ez-stat">
          <h2>Eng ko'p sotilgan <small>30 kunda</small></h2>
          {s.top.slice(0, 3).map((t) => (
            <Link key={t.id} to={'/seller/products/' + t.id} className="ez-top"><Img src={t.images?.[0]} /><b>{t.title}</b><span><b>{num(t.qty)}</b> juft</span></Link>
          ))}
        </section>
      )}
      <p className="ez-worth">Ombordagi hamma tovar narxi: <b>{som(s.stock_value)}</b></p>
    </>
  );
}

/* ---------- Ombor: mahsulotlar ro'yxati ---------- */
export function SimpleList() {
  const [params, setParams] = useSearchParams();
  const low = params.get('filter') === 'low';
  const [q, setQ] = useState('');
  const { list, error, reload } = useProducts();
  if (!list) return error ? <LoadError text={error} onRetry={reload} /> : <Spinner />;
  const shown = list.filter((p) => matches(p, q) && (!low || p.low));
  return (
    <>
      <h1 className="ez-title">Ombor</h1>
      {list.length > 0 && <Search value={q} onChange={setQ} />}
      {list.length > 0 && (
        <div className="ez-two" role="group" aria-label="Ko'rsatish">
          <button className={low ? '' : 'on'} onClick={() => setParams({}, { replace: true })}>Hammasi</button>
          <button className={low ? 'on' : ''} onClick={() => setParams({ filter: 'low' }, { replace: true })}>Kam qolgan</button>
        </div>
      )}
      <div className="ez-list">{shown.map((p) => <Card key={p.id} p={p} to={'/seller/products/' + p.id} />)}</div>
      {!shown.length && <p className="ez-none">{!list.length ? 'Ombor bo\'sh.' : low && !q ? 'Hammasi yetarli, kam qolgani yo\'q.' : 'Bunday mahsulot topilmadi.'}</p>}
      {!list.length && <Link to="/seller/products/new" className="btn accent ez-big">Mahsulot qo'shish</Link>}
    </>
  );
}

/* ---------- Bitta mahsulot ---------- */
export function SimpleProduct() {
  const { id } = useParams();
  const { list, error, reload } = useProducts();
  if (!list) return <><Head title="Mahsulot" back="/seller/inventory" />{error ? <LoadError text={error} onRetry={reload} /> : <Spinner />}</>;
  const p = list.find((x) => x.id === Number(id));
  if (!p) return <><Head title="Mahsulot" back="/seller/inventory" /><p className="ez-none">Bu mahsulot omborda yo'q.</p></>;
  const colors = [...new Set(p.vars.map((v) => v.color))];
  return (
    <>
      <Head title="Mahsulot" back="/seller/inventory" />
      <div className="ez-prod"><Img src={p.image} /><div><h2>{p.title}</h2><p>{som(p.price)}</p><p className="tot"><b>{num(p.total)}</b> juft bor</p></div></div>
      <div className="ez-pair">
        <Link className="btn accent ez-big" to={`/seller/stock/sale/${id}`}><Icon name="out" />Sotuv</Link>
        <Link className="btn ez-big" to={`/seller/stock/in/${id}`}><Icon name="in" />Kirim</Link>
      </div>
      {colors.map((c) => (
        <section key={c} className="ez-sizes">
          <h3>{c || 'O\'lchamlar'}</h3>
          <div>{p.vars.filter((v) => v.color === c).map((v) => (
            <span key={v.id} className={v.stock === 0 ? 'zero' : v.stock <= v.low_stock ? 'low' : ''}><small>{v.size || '—'}</small><b>{num(v.stock)}</b></span>
          ))}</div>
        </section>
      ))}
      <p className="ez-hint">Tepada o'lcham, pastda nechta juft qolgani.</p>
      <div className="ez-links">
        <Link to={`/seller/stock/adjust/${id}`}><Icon name="refresh" size={20} />Soni noto'g'rimi? To'g'rilash</Link>
        <Link to={`/seller/products/${id}/edit`}><Icon name="edit" size={20} />Rasm, nom yoki narxni o'zgartirish</Link>
      </div>
    </>
  );
}

/* ---------- Kirim / Sotuv / Sanoq ---------- */
const T = {
  sale: { title: 'Sotuv', pick: 'Nima sotildi?', ask: 'Qaysi o\'lchamdan nechta sotildi?', save: (n) => `Saqlash (${n} juft)`, done: 'Sotuv yozildi', again: 'Yana sotuv' },
  in: { title: 'Kirim', pick: 'Nima keldi?', ask: 'Qaysi o\'lchamdan nechta keldi?', save: (n) => `Saqlash (${n} juft)`, done: 'Kirim yozildi', again: 'Yana kirim' },
  adjust: { title: 'Sonini to\'g\'rilash', pick: 'Qaysi mahsulot?', ask: 'Sanab chiqing va hozir aslida nechta borligini yozing.', save: () => 'Saqlash', done: 'To\'g\'rilandi', again: 'Boshqasini to\'g\'rilash' },
};

export function SimpleStock() {
  const { type, id } = useParams();
  const { list, error, reload } = useProducts();
  const [q, setQ] = useState('');
  const t = T[type];
  if (!t) return <Navigate to="/seller" replace />;
  if (!list) return <><Head title={t.title} />{error ? <LoadError text={error} onRetry={reload} /> : <Spinner />}</>;
  if (id) {
    const p = list.find((x) => x.id === Number(id));
    return p ? <StockForm key={type + id} type={type} p={p} reload={reload} /> : <><Head title={t.title} /><p className="ez-none">Bu mahsulot omborda yo'q.</p></>;
  }
  // Sotuvda tugaganlar pastga tushadi va bosilmaydi
  const off = (p) => type === 'sale' && p.total === 0;
  const shown = list.filter((p) => matches(p, q)).sort((a, b) => off(a) - off(b));
  return (
    <>
      <Head title={t.title} />
      <h2 className="ez-ask">{t.pick}</h2>
      {list.length > 5 && <Search value={q} onChange={setQ} />}
      <div className="ez-list">{shown.map((p) => <Card key={p.id} p={p} to={`/seller/stock/${type}/${p.id}`} off={off(p)} />)}</div>
      {!shown.length && <p className="ez-none">{list.length ? 'Bunday mahsulot topilmadi.' : 'Omborda hali mahsulot yo\'q.'}</p>}
      {type === 'in' && <Link to="/seller/products/new" className="btn ghost ez-big"><Icon name="plus" />Ro'yxatda yo'q, yangi mahsulot</Link>}
    </>
  );
}

function StockForm({ type, p, reload }) {
  const t = T[type];
  const nav = useNavigate();
  const [qty, setQty] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const op = useRef({ key: '', id: '' });
  const adjust = type === 'adjust';

  // adjust: odam haqiqiy sonni yozadi, farqni o'zimiz hisoblaymiz
  const items = p.vars.filter((v) => qty[v.id] !== undefined && qty[v.id] !== '')
    .map((v) => ({ variantId: v.id, qty: adjust ? qty[v.id] - v.stock : qty[v.id] })).filter((i) => i.qty);
  const total = items.reduce((a, i) => a + i.qty, 0);
  const colors = [...new Set(p.vars.map((v) => v.color))];

  const save = async () => {
    setBusy(true); setErr('');
    try {
      // Kalit kiritilgan songa bog'lanadi: aloqa uzilib qayta bosilsa, server ikkinchi marta yozmaydi
      const key = JSON.stringify(qty);
      if (op.current.key !== key) op.current = { key, id: newOpId(), items };
      await api('/supplier/stock', { method: 'POST', body: { type, note: adjust ? 'Sanoq' : '', items: op.current.items, op_id: op.current.id } });
      setDone(adjust ? p.title : `${p.title}: ${num(total)} juft`);
      window.scrollTo(0, 0);
    } catch (e) { setErr(e.message); reload(); }
    setBusy(false);
  };

  if (done) return <Done title={t.done} text={done} again={t.again} onAgain={() => nav('/seller/stock/' + type, { replace: true })} />;
  return (
    <>
      <Head title={t.title} back={'/seller/stock/' + type} />
      <div className="ez-prod sm"><Img src={p.image} /><div><h2>{p.title}</h2><p>{som(p.price)}</p></div></div>
      <h2 className="ez-ask">{t.ask}</h2>
      {colors.map((c) => (
        <section key={c} className="ez-rows">
          {c && <h3>{c}</h3>}
          {p.vars.filter((v) => v.color === c).map((v) => {
            const none = type === 'sale' && v.stock === 0;
            return (
              <div key={v.id} className={'ez-row' + (none ? ' off' : '') + (items.some((i) => i.variantId === v.id) ? ' on' : '')}>
                <div><b>{v.size || 'O\'lchamsiz'}</b><small>{none ? 'tugagan' : v.stock + ' juft bor'}</small></div>
                {!none && <Stepper label={`${c} ${v.size}`.trim()} value={qty[v.id] ?? (adjust ? v.stock : 0)} max={type === 'sale' ? v.stock : undefined} onChange={(n) => setQty((x) => ({ ...x, [v.id]: n }))} />}
              </div>
            );
          })}
        </section>
      ))}
      {type === 'in' && <AddSize p={p} colors={colors} onAdded={reload} />}
      <div className="ez-bar">
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn accent ez-big" disabled={busy || !items.length} onClick={save}>
          {busy ? 'Saqlanmoqda…' : !items.length ? (adjust ? 'Sonini o\'zgartiring' : 'Sonini tanlang') : t.save(num(total))}
        </button>
      </div>
    </>
  );
}

/** Kirimda mahsulotda hali yo'q o'lcham kelgan bo'lsa */
function AddSize({ p, colors, onAdded }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState('');
  const [color, setColor] = useState(colors[0] || '');
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn ghost ez-big" onClick={() => setOpen(true)}><Icon name="plus" />Boshqa o'lcham yoki rang</button>;
  const add = async () => {
    setBusy(true);
    try {
      const full = await api('/supplier/products/' + p.id);
      await api('/supplier/products/' + p.id, { method: 'PUT', body: { ...full, variants: [...full.variants.map(({ stock, ...v }) => v), { size: size.trim(), color: color.trim(), sku: '', stock: 0 }] } });
      onAdded(); setOpen(false); setSize('');
    } catch (e) { toast(e.message, 'bad'); }
    setBusy(false);
  };
  return (
    <div className="ez-box">
      <div className="ez-pair">
        <label className="ez-field">O'lcham<input inputMode="numeric" value={size} onChange={(e) => setSize(e.target.value)} placeholder="42" /></label>
        <label className="ez-field">Rang<input value={color} onChange={(e) => setColor(e.target.value)} placeholder="Qora" /></label>
      </div>
      <button className="btn accent ez-big" disabled={busy || !size.trim()} onClick={add}>Ro'yxatga qo'shish</button>
    </div>
  );
}

/* ---------- Yangi mahsulot va tahrirlash ---------- */
const SETS = [
  ['Erkaklar', ['39', '40', '41', '42', '43', '44', '45'], 'erkak'],
  ['Ayollar', ['36', '37', '38', '39', '40', '41'], 'ayol'],
  ['Bolalar', ['28', '29', '30', '31', '32', '33', '34', '35'], 'bola'],
];
const digits = (s) => String(s).replace(/\D/g, '');
const spaced = (s) => digits(s).replace(/\B(?=(\d{3})+$)/g, ' ');
const NEW = { title: '', price: '', images: [], season: 'all', category_id: '', brand: '', description: '', cost_price: '', old_price: '', status: 'active' };
// qty — har bo'lim uchun alohida: erkaklar 40 va ayollar 40 bir-biriga aralashmaydi
const block = (set) => ({ key: newOpId(), color: '', set, qty: SETS.map(() => ({})) });

export function SimpleForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const cats = useApi('/categories');
  const loaded = useApi(id ? '/supplier/products/' + id : null);
  const [p, setP] = useState(id ? null : NEW);
  const [blocks, setBlocks] = useState(() => [block(0)]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Rasmlar darrov ko'rinadi, serverga orqa fonda ketadi: { key, url | file + preview, bad }
  const [pics, setPics] = useState([]);
  const jobs = useRef(new Map());
  const [done, setDone] = useState('');

  useEffect(() => {
    const d = loaded.data;
    if (d) setPics(d.images.map((url) => ({ key: url, url })));
    if (d) setP({ ...d, price: String(Math.round(d.price)), cost_price: d.cost_price == null ? '' : String(Math.round(d.cost_price)), category_id: d.category_id || '' });
  }, [loaded.data]);

  const title = id ? 'O\'zgartirish' : 'Yangi mahsulot';
  if (!p) return <><Head title={title} />{loaded.error ? <LoadError text={loaded.error} onRetry={loaded.reload} /> : <Spinner />}</>;

  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.value }));
  const setB = (key, ch) => setBlocks((l) => l.map((b) => (b.key === key ? { ...b, ...ch } : b)));
  const inSet = (b, k) => Object.values(b.qty[k]).reduce((a, n) => a + (Number(n) || 0), 0);
  const count = (b) => SETS.reduce((a, _, k) => a + inSet(b, k), 0);
  const total = blocks.reduce((a, b) => a + count(b), 0);

  const patch = (key, ch) => setPics((l) => l.map((x) => (x.key === key ? { ...x, ...ch } : x)));
  /** Bitta rasmni yuboradi; manzilini yoki (aloqa bo'lmasa) null qaytaradi */
  const send = (x) => {
    patch(x.key, { bad: false });
    const job = uploadImages([x.file]).then(([url]) => { patch(x.key, { url }); return url; }, () => { patch(x.key, { bad: true }); return null; });
    jobs.current.set(x.key, job);
    return job;
  };
  const upload = (e) => {
    const add = [...e.target.files].slice(0, 8 - pics.length).map((file) => ({ key: newOpId(), file, preview: URL.createObjectURL(file) }));
    e.target.value = '';
    setPics((l) => [...l, ...add]);
    add.forEach(send);
  };
  const fail = (m) => { setErr(m); return false; };
  const check = () => {
    if (!p.title.trim()) return fail('Mahsulot nomini yozing');
    if (!Number(digits(p.price))) return fail('Narxini yozing');
    if (id) return true;
    if (!total) return fail('Kamida bitta o\'lchamga nechta juftligini yozing');
    const names = blocks.filter(count).map((b) => b.color.trim().toLowerCase());
    if (new Set(names).size !== names.length) return fail('Har bir rangga boshqa nom yozing');
    return true;
  };
  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!check()) return;
    setBusy(true);
    try {
      // Hali ketayotgan rasmni kutamiz, yuborilmay qolganini qayta yuboramiz
      const images = await Promise.all(pics.map((x) => x.url || (x.bad ? send(x) : jobs.current.get(x.key))));
      if (images.includes(null)) throw new Error('Rasm yuborilmadi. Internetni tekshirib, yana «Saqlash»ni bosing.');
      // Bir nechta bo'lim to'ldirilgan bo'lsa, o'lcham yoniga kimniki ekani yoziladi: «40 erkak», «40 ayol»
      const mixed = SETS.filter((_, k) => blocks.some((b) => inSet(b, k))).length > 1;
      const variants = id
        ? p.variants.map(({ stock, ...v }) => v)
        : blocks.flatMap((b) => SETS.flatMap(([, sizes, who], k) => sizes.filter((s) => Number(b.qty[k][s]) > 0)
          .map((s) => ({ size: mixed ? `${s} ${who}` : s, color: b.color.trim(), sku: '', stock: Number(b.qty[k][s]) }))));
      await api(id ? '/supplier/products/' + id : '/supplier/products', { method: id ? 'PUT' : 'POST', body: { ...p, images, price: digits(p.price), cost_price: digits(p.cost_price), variants } });
      if (id) { toast('Saqlandi'); nav('/seller/products/' + id, { replace: true }); return; }
      setDone(`${p.title}: ${num(total)} juft`); window.scrollTo(0, 0);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  const archive = async () => {
    if (!window.confirm(`«${p.title}» ro'yxatdan olib tashlansinmi?`)) return;
    try { await api('/supplier/products/' + id, { method: 'DELETE' }); toast('Olib tashlandi'); nav('/seller/inventory', { replace: true }); }
    catch (e) { toast(e.message, 'bad'); }
  };

  if (done) return <Done title="Mahsulot qo'shildi" text={done} again="Yana mahsulot qo'shish" onAgain={() => { setP(NEW); setPics([]); setBlocks([block(0)]); setDone(''); }} />;
  return (
    <form onSubmit={save} noValidate>
      <Head title={title} back={id ? '/seller/products/' + id : '/seller'} />

      <section className="ez-sec">
        <h2>Rasmi</h2>
        {pics.length > 0 && (
          <div className="ez-pics">{pics.map((x) => (
            <div key={x.key} className={x.url ? '' : x.bad ? 'bad' : 'wait'}>
              <img src={x.preview || asset(x.url)} alt="" />
              {x.bad && <button type="button" className="again" onClick={() => send(x)}>Qayta yuborish</button>}
              <button type="button" className="del" aria-label="Rasmni olib tashlash" onClick={() => setPics((l) => l.filter((y) => y.key !== x.key))}><Icon name="close" size={18} /></button>
            </div>
          ))}</div>
        )}
        {pics.length < 8 && (
          <div className="ez-pair">
            <label className="ez-photo"><input type="file" accept="image/*" capture="environment" className="sr" onChange={upload} /><Icon name="camera" size={30} />Suratga olish</label>
            <label className="ez-photo"><input type="file" accept="image/*" multiple className="sr" onChange={upload} /><Icon name="grid" size={30} />Galereyadan</label>
          </div>
        )}
      </section>

      <section className="ez-sec">
        <label className="ez-field">Nomi<input value={p.title} onChange={set('title')} placeholder="Masalan: Qishki etik" /></label>
        <label className="ez-field">Bir juft narxi, so'm<input inputMode="numeric" value={spaced(p.price)} onChange={(e) => setP((x) => ({ ...x, price: digits(e.target.value) }))} placeholder="100 000" /></label>
      </section>

      {!id && blocks.map((b, i) => (
        <section className="ez-sec" key={b.key}>
          <h2>{blocks.length > 1 ? `${i + 1}-rang` : 'Nechta juft bor?'}
            {blocks.length > 1 && <button type="button" onClick={() => setBlocks((l) => l.filter((x) => x.key !== b.key))}>Olib tashlash</button>}</h2>
          <label className="ez-field">Rangi<input value={b.color} onChange={(e) => setB(b.key, { color: e.target.value })} placeholder="Masalan: Qora" /></label>
          <div className="ez-two three" role="group" aria-label="Kim uchun">{SETS.map(([n], k) => <button type="button" key={n} className={b.set === k ? 'on' : ''} onClick={() => setB(b.key, { set: k })}>{n}{inSet(b, k) > 0 && <small>{num(inSet(b, k))} juft</small>}</button>)}</div>
          <div className="ez-rows">{SETS[b.set][1].map((s) => (
            <div key={s} className={'ez-row' + (Number(b.qty[b.set][s]) > 0 ? ' on' : '')}><div><b>{s}</b><small>o'lcham</small></div>
              <Stepper label={s + '-o\'lcham'} value={b.qty[b.set][s] ?? 0} onChange={(n) => setB(b.key, { qty: b.qty.map((q, k) => (k === b.set ? { ...q, [s]: n } : q)) })} /></div>
          ))}</div>
        </section>
      ))}
      {!id && <button type="button" className="btn ghost ez-big" onClick={() => setBlocks((l) => [...l, block(l[l.length - 1].set)])}><Icon name="plus" />Yana bitta rangi bor</button>}

      <details className="ez-more">
        <summary>Qo'shimcha ma'lumot (shart emas)</summary>
        <label className="ez-field">Turi<select value={p.category_id} onChange={set('category_id')}><option value="">Tanlanmagan</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="ez-field">Fasli<select value={p.season} onChange={set('season')}>{Object.entries(SEASONS).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}</select></label>
        <label className="ez-field">Qanchaga olgansiz, so'm<input inputMode="numeric" value={spaced(p.cost_price)} onChange={(e) => setP((x) => ({ ...x, cost_price: digits(e.target.value) }))} /></label>
        <label className="ez-field">Brendi<input value={p.brand} onChange={set('brand')} /></label>
        <label className="ez-field">Izoh<textarea value={p.description} onChange={set('description')} /></label>
      </details>
      {id && <button type="button" className="btn danger ez-big" onClick={archive}><Icon name="trash" />Ro'yxatdan olib tashlash</button>}

      <div className="ez-bar">
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn accent ez-big" disabled={busy}>{busy ? 'Saqlanmoqda…' : !id && total ? `Saqlash (${num(total)} juft)` : 'Saqlash'}</button>
      </div>
    </form>
  );
}
