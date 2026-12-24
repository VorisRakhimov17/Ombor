import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SEASONS, api, asset, num, shrinkImage, som, useApi, useToast } from '../lib.jsx';
import { Empty, Icon, Img, LoadError, Spinner } from '../ui.jsx';

export function SellerProducts() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useApi(`/supplier/products?q=${encodeURIComponent(q)}&status=${status}`, { live: true });
  return (
    <>
      <div className="sp-head">
        <div><h1>Mahsulotlar</h1><p>{data ? `${data.length} ta mahsulot` : ' '}</p></div>
        <Link to="/seller/products/new" className="btn accent"><Icon name="plus" size={18} />Yangi mahsulot</Link>
      </div>
      <div className="toolbar">
        <input className="input" placeholder="Nom yoki brend bo'yicha qidirish" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          {[['', 'Hammasi'], ['active', 'Sotuvda'], ['draft', 'Qoralama']].map(([k, n]) => <button key={k} className={'chip' + (status === k ? ' on' : '')} onClick={() => setStatus(k)}>{n}</button>)}
        </div>
      </div>
      {loading && !data ? <Spinner /> : error ? <LoadError text={error} onRetry={reload} /> : !data?.length ? (
        <div className="card"><Empty title="Mahsulot yo'q" text="Birinchi mahsulotingizni qo'shing — o'lcham va ranglar bo'yicha qoldiq bilan." action={<Link to="/seller/products/new" className="btn accent">Mahsulot qo'shish</Link>} /></div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl tbl-prods">
            <thead><tr><th>Mahsulot</th><th>Mavsum</th><th className="r">Narx</th><th className="r">Qoldiq</th><th className="r">Sotilgan</th><th>Holat</th><th /></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td><Link to={'/seller/products/' + p.id} className="prod"><Img src={p.images?.[0]} /><div><b>{p.title}</b><small>{p.category_name || 'Kategoriyasiz'} · {p.variants} variant</small></div></Link></td>
                  <td><span className="row" style={{ gap: 6 }}><span className="dot" style={{ '--c': SEASONS[p.season].color }} />{SEASONS[p.season].name}</span></td>
                  <td className="r num">{som(p.price)}{p.old_price > p.price && <div className="muted" style={{ fontSize: 12 }}><s>{som(p.old_price)}</s></div>}</td>
                  <td className="r"><span className={'stock-n num' + (p.stock === 0 ? ' zero' : p.stock < 10 ? ' low' : '')}>{num(p.stock)}</span></td>
                  <td className="r num">{num(p.sold)}</td>
                  <td>{p.status === 'active' ? <span className="badge ok">Sotuvda</span> : <span className="badge">Qoralama</span>}</td>
                  <td className="r"><Link to={'/seller/products/' + p.id} className="icon-btn" aria-label="Tahrirlash"><Icon name="edit" size={18} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const SIZE_SETS = [
  ['Erkaklar 39–45', ['39', '40', '41', '42', '43', '44', '45']],
  ['Ayollar 36–41', ['36', '37', '38', '39', '40', '41']],
  ['Bolalar 28–35', ['28', '29', '30', '31', '32', '33', '34', '35']],
];
const EMPTY = { title: '', description: '', brand: '', season: 'all', category_id: '', price: '', old_price: '', cost_price: '', images: [], status: 'active', variants: [] };

export function ProductEdit() {
  const { id } = useParams();
  const isNew = !id;
  const nav = useNavigate();
  const toast = useToast();
  const cats = useApi('/categories');
  const loaded = useApi(isNew ? null : '/supplier/products/' + id);
  const [p, setP] = useState(isNew ? EMPTY : null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newColor, setNewColor] = useState('');

  useEffect(() => {
    if (loaded.data) setP({ ...loaded.data, category_id: loaded.data.category_id || '', old_price: loaded.data.old_price ?? '', cost_price: loaded.data.cost_price ?? '' });
  }, [loaded.data]);

  const colors = useMemo(() => p ? [...new Set(p.variants.map((v) => v.color))] : [], [p]);
  if (!p) return loaded.error ? <LoadError text={loaded.error} onRetry={loaded.reload} /> : <Spinner />;
  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.value }));

  const addSizes = (sizes, color) => {
    setP((x) => {
      const have = new Set(x.variants.map((v) => v.size + '|' + v.color));
      const add = sizes.filter((s) => !have.has(s + '|' + color)).map((s) => ({ size: s, color, sku: '', stock: 0 }));
      return { ...x, variants: [...x.variants.filter((v) => v.size || v.color || v.id), ...add] };
    });
  };
  const upd = (i, k, v) => setP((x) => ({ ...x, variants: x.variants.map((row, j) => j === i ? { ...row, [k]: v } : row) }));

  const upload = async (files) => {
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of [...files].slice(0, 8 - p.images.length)) fd.append('images', await shrinkImage(f));
      const r = await api('/supplier/upload', { method: 'POST', form: fd });
      if (!r.urls.length) throw new Error('Bu formatdagi rasm qabul qilinmaydi (JPG, PNG yoki WEBP kerak)');
      setP((x) => ({ ...x, images: [...x.images, ...r.urls] }));
    } catch (e) { toast(e.message, 'bad'); }
    setUploading(false);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const body = { ...p, variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, sku: v.sku, stock: v.id ? undefined : Number(v.stock) || 0 })) };
      const r = await api(isNew ? '/supplier/products' : '/supplier/products/' + id, { method: isNew ? 'POST' : 'PUT', body });
      toast(isNew ? 'Mahsulot qo\'shildi' : 'Saqlandi');
      if (isNew) nav('/seller/products/' + r.id, { replace: true }); else loaded.reload();
    } catch (e2) { setErr(e2.message); window.scrollTo(0, 0); }
    setBusy(false);
  };

  const archive = async () => {
    if (!window.confirm('Mahsulot sotuvdan olinadi va ro\'yxatdan yashiriladi. Davom etasizmi?')) return;
    await api('/supplier/products/' + id, { method: 'DELETE' });
    toast('Mahsulot arxivlandi');
    nav('/seller/products');
  };
  const total = p.variants.reduce((a, v) => a + (Number(v.stock) || 0), 0);

  return (
    <form onSubmit={save}>
      <div className="sp-head">
        <div><Link to="/seller/products" className="muted" style={{ fontWeight: 700, fontSize: 14 }}>← Mahsulotlar</Link><h1 style={{ marginTop: 6 }}>{isNew ? 'Yangi mahsulot' : p.title}</h1></div>
        <div className="row">
          <button className="btn accent" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
        </div>
      </div>
      {err && <div className="err" style={{ marginBottom: 14 }}>{err}</div>}

      <div className="edit-grid">
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="card" style={{ display: 'grid', gap: 14 }}>
            <h3>Asosiy ma'lumot</h3>
            <label className="field">Nomi<input required value={p.title} onChange={set('title')} placeholder="Masalan: Qishki etik Nord, ichi mo'ynali" /></label>
            <div className="grid2">
              <label className="field">Kategoriya
                <select value={p.category_id} onChange={set('category_id')}>
                  <option value="">— tanlang —</option>
                  {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">Brend<input value={p.brand} onChange={set('brand')} /></label>
            </div>
            <div className="field">Mavsum
              <div className="chips" style={{ flexWrap: 'wrap' }}>
                {Object.entries(SEASONS).map(([k, s]) => (
                  <button type="button" key={k} className={'chip' + (p.season === k ? ' on' : '')} onClick={() => setP((x) => ({ ...x, season: k }))}>
                    <span className="dot" style={{ '--c': s.color }} />{s.name}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">Tavsif<textarea value={p.description} onChange={set('description')} placeholder="Material, xususiyatlari, parvarish…" /></label>
          </div>

          <div className="card">
            <div className="card-h"><h3>Variantlar va qoldiq</h3><span className="badge ink num">Jami: {num(total)} dona</span></div>
            <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
              Har bir o'lcham va rang — alohida qoldiq. {isNew ? 'Boshlang\'ich qoldiqni shu yerda kiriting, keyingi kirimlar «Ombor» bo\'limida.' : 'Mavjud variantlar qoldig\'i «Ombor» bo\'limida kirim / sotuv orqali o\'zgaradi.'}
            </p>
            <div className="row" style={{ marginBottom: 10 }}>
              <input className="input" style={{ maxWidth: 200, minHeight: 40 }} placeholder="Rang, masalan: Qora" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
              {SIZE_SETS.map(([n, s]) => <button type="button" key={n} className="btn ghost sm" onClick={() => addSizes(s, newColor.trim() || colors[0] || '')}>+ {n}</button>)}
              <button type="button" className="btn ghost sm" onClick={() => setP((x) => ({ ...x, variants: [...x.variants, { size: '', color: newColor.trim(), sku: '', stock: 0 }] }))}>+ Bitta qator</button>
            </div>
            {p.variants.length ? (
              <div className="var-wrap">
                <table className="var-tbl">
                  <thead><tr><th>O'lcham</th><th>Rang</th><th>Artikul (SKU)</th><th style={{ width: 110 }}>Qoldiq</th><th style={{ width: 44 }} /></tr></thead>
                  <tbody>
                    {p.variants.map((v, i) => (
                      <tr key={v.id || 'n' + i}>
                        <td><input value={v.size} onChange={(e) => upd(i, 'size', e.target.value)} placeholder="42" /></td>
                        <td><input value={v.color} onChange={(e) => upd(i, 'color', e.target.value)} placeholder="Qora" /></td>
                        <td><input value={v.sku} onChange={(e) => upd(i, 'sku', e.target.value)} /></td>
                        <td>{v.id ? <b className={'stock-n num' + (v.stock === 0 ? ' zero' : '')} style={{ paddingLeft: 10 }}>{v.stock}</b>
                          : <input type="number" min="0" inputMode="numeric" value={v.stock} onChange={(e) => upd(i, 'stock', e.target.value)} />}</td>
                        <td><button type="button" className="icon-btn" aria-label="O'chirish" onClick={() => setP((x) => ({ ...x, variants: x.variants.filter((_, j) => j !== i) }))}><Icon name="trash" size={18} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">O'lcham to'plamini tanlang yoki qator qo'shing.</p>}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div className="card" style={{ display: 'grid', gap: 14 }}>
            <h3>Narx</h3>
            <label className="field">Sotuv narxi, so'm<input required inputMode="numeric" value={p.price} onChange={(e) => setP((x) => ({ ...x, price: e.target.value.replace(/[^\d.]/g, '') }))} /></label>
            <label className="field">Eski narx (chegirma uchun)<input inputMode="numeric" value={p.old_price} onChange={(e) => setP((x) => ({ ...x, old_price: e.target.value.replace(/[^\d.]/g, '') }))} /><small>Sotuv narxidan yuqori bo'lsa — chegirma belgisi chiqadi</small></label>
            <label className="field">Tannarx (faqat sizga ko'rinadi)<input inputMode="numeric" value={p.cost_price} onChange={(e) => setP((x) => ({ ...x, cost_price: e.target.value.replace(/[^\d.]/g, '') }))} />
              {p.cost_price && p.price ? <small>Foyda: {som(p.price - p.cost_price)} / dona ({Math.round((1 - p.cost_price / p.price) * 100)}%)</small> : null}</label>
          </div>

          <div className="card">
            <div className="card-h"><h3>Rasmlar</h3><span className="muted" style={{ fontSize: 13 }}>{p.images.length}/8</span></div>
            <div className="img-grid">
              {p.images.map((src, i) => (
                <div className="im" key={src}>
                  <img src={asset(src)} alt="" />
                  {i === 0 && <span className="badge ink first">Asosiy</span>}
                  <button type="button" aria-label="Rasmni olib tashlash" onClick={() => setP((x) => ({ ...x, images: x.images.filter((u) => u !== src) }))}>×</button>
                </div>
              ))}
              {p.images.length < 8 && (
                <label className="add">
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} />
                  {uploading ? 'Yuklanmoqda…' : <span><Icon name="plus" /><br />Rasm qo'shish</span>}
                </label>
              )}
              {p.images.length < 8 && !uploading && (
                <label className="add cam">
                  <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} />
                  <span><Icon name="camera" /><br />Suratga olish</span>
                </label>
              )}
            </div>
            <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>JPG, PNG yoki WEBP — katta rasm o'zi kichraytiriladi. Ranglar tartibida yuklasangiz, xaridor rang tanlaganda mos rasm chiqadi.</p>
          </div>

          <div className="card" style={{ display: 'grid', gap: 12 }}>
            <h3>Holat</h3>
            <div className="seg">
              <button type="button" className={p.status === 'active' ? 'on' : ''} onClick={() => setP((x) => ({ ...x, status: 'active' }))}>Sotuvda</button>
              <button type="button" className={p.status === 'draft' ? 'on' : ''} onClick={() => setP((x) => ({ ...x, status: 'draft' }))}>Qoralama</button>
            </div>
            {!isNew && <button type="button" className="btn danger" onClick={archive}><Icon name="trash" size={18} />Arxivlash</button>}
          </div>
        </div>
      </div>
      <button className="btn accent mb-only" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
    </form>
  );
}
