import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SEASONS, api, newOpId, num, som, useApi, useToast } from '../lib.jsx';
import { Empty, Icon, Img, LoadError, Modal, Spinner } from '../ui.jsx';

const TYPES = {
  in: { name: 'Kirim', title: 'Omborga kirim', btn: 'Omborga kiritish', icon: 'in', hint: 'Yangi partiya keldi — miqdorni kiriting.' },
  sale: { name: 'Sotuv', title: 'Sotuv (chiqim)', btn: 'Sotuvni yozish', icon: 'out', hint: 'Sotilgan yoki ombordan chiqqan tovar — qoldiqdan ayiriladi.' },
  adjust: { name: 'Tuzatish', title: 'Qoldiqni tuzatish', btn: 'Tuzatishni saqlash', icon: 'refresh', hint: 'Sanoqdan keyin farq chiqsa: + yoki − son kiriting (brak, yo\'qolgan…).' },
};

export default function Inventory() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const filter = params.get('filter') || '';
  const season = params.get('season') || '';
  const { data, loading, error, reload } = useApi(`/supplier/inventory?q=${encodeURIComponent(q)}&filter=${filter}&season=${season}`, { live: true });
  const [modal, setModal] = useState(null);

  // ?do=in|sale|adjust — boshqa sahifadan yoki pastki «+» tugmasidan kelganda oynani ochish
  const doo = params.get('do');
  useEffect(() => {
    if (!doo) return;
    if (TYPES[doo]) setModal({ type: doo, lines: [] });
    setParams((p) => { p.delete('do'); return p; }, { replace: true });
  }, [doo]); // eslint-disable-line react-hooks/exhaustive-deps

  const setP = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); n.delete('do'); setParams(n, { replace: true }); };

  // Mahsulot + rang bo'yicha guruhlash: bitta qatorda barcha o'lchamlar
  const rows = useMemo(() => {
    const m = new Map();
    for (const v of data || []) {
      const key = v.product_id + '|' + v.color;
      if (!m.has(key)) m.set(key, { key, product_id: v.product_id, title: v.title, color: v.color, image: v.images?.[0], season: v.season, price: v.price, low: v.low_stock, vars: [] });
      m.get(key).vars.push(v);
    }
    return [...m.values()];
  }, [data]);
  const totals = useMemo(() => (data || []).reduce((a, v) => ({ units: a.units + v.stock, sold: a.sold + v.sold, received: a.received + v.received }), { units: 0, sold: 0, received: 0 }), [data]);

  const open = (type, v) => setModal({ type, lines: v ? [{ ...v, qty: type === 'adjust' ? '' : 1 }] : [] });

  return (
    <>
      <div className="sp-head">
        <div><h1>Ombor</h1><p>Har bir o'lcham va rang bo'yicha qoldiq. Katakchani bosing — tez kirim yoki sotuv.</p></div>
        <div className="row acts3">
          <button className="btn ghost" onClick={() => open('adjust')}><Icon name="refresh" size={18} />Tuzatish</button>
          <button className="btn" onClick={() => open('sale')}><Icon name="out" size={18} />Sotuv</button>
          <button className="btn accent" onClick={() => open('in')}><Icon name="in" size={18} />Kirim</button>
        </div>
      </div>

      <div className="kpis kpis-stock">
        <div className="kpi dark"><span>Omborda (filtr bo'yicha)</span><b className="num">{num(totals.units)}</b><small>dona</small></div>
        <div className="kpi"><span>Jami kirim qilingan</span><b className="num">{num(totals.received)}</b><small>dona</small></div>
        <div className="kpi"><span>Jami sotilgan</span><b className="num">{num(totals.sold)}</b><small>dona</small></div>
        <div className="kpi"><span>Variantlar</span><b className="num">{num(data?.length)}</b><small>{rows.length} model/rang</small></div>
      </div>

      <div className="toolbar">
        <input className="input" placeholder="Nom, artikul yoki o'lcham" defaultValue={q} onKeyDown={(e) => e.key === 'Enter' && setP('q', e.target.value.trim())} onBlur={(e) => e.target.value.trim() !== q && setP('q', e.target.value.trim())} />
        <div className="chips">
          {[['', 'Hammasi'], ['low', 'Kam qolgan'], ['out', 'Tugagan']].map(([k, n]) => <button key={k} className={'chip' + (filter === k ? ' on' : '')} onClick={() => setP('filter', k)}>{n}</button>)}
        </div>
        <div className="chips">
          {Object.entries(SEASONS).filter(([k]) => k !== 'all').map(([k, s]) => (
            <button key={k} className={'chip' + (season === k ? ' on' : '')} onClick={() => setP('season', season === k ? '' : k)}><span className="dot" style={{ '--c': s.color }} />{s.name}</button>
          ))}
        </div>
      </div>

      {loading && !data ? <Spinner /> : error ? <LoadError text={error} onRetry={reload} /> : !rows.length ? (
        <div className="card"><Empty title={q || filter || season ? 'Hech narsa topilmadi' : 'Ombor bo\'sh'} text={q || filter || season ? 'Filtrni o\'zgartiring.' : 'Avval mahsulot qo\'shing.'} action={!q && !filter && !season && <Link className="btn accent" to="/seller/products/new">Mahsulot qo'shish</Link>} /></div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl tbl-stock">
            <thead><tr><th>Mahsulot</th><th>O'lchamlar bo'yicha qoldiq</th><th className="r">Jami</th><th className="r">Sotilgan</th><th className="r">Qiymati</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const sum = r.vars.reduce((a, v) => a + v.stock, 0);
                return (
                  <tr key={r.key}>
                    <td><Link to={'/seller/products/' + r.product_id} className="prod"><Img src={r.image} /><div><b>{r.title}</b><small><span className="dot" style={{ '--c': SEASONS[r.season].color, display: 'inline-block', marginRight: 6 }} />{r.color || 'Rangsiz'}</small></div></Link></td>
                    <td>
                      <div className="ostat">
                        {r.vars.map((v) => (
                          <button key={v.id} onClick={() => open('in', v)} title={`${v.size}: ${v.stock} dona · sotilgan ${v.sold}`}
                            className={'badge ' + (v.stock === 0 ? 'bad' : v.stock <= v.low_stock ? 'warn' : '')}
                            style={{ height: 30, border: 0, cursor: 'pointer', fontSize: 13 }}>
                            {v.size || '—'}: <b>{v.stock}</b>
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="r"><span className={'stock-n num' + (sum === 0 ? ' zero' : '')}>{num(sum)}</span></td>
                    <td className="r num">{num(r.vars.reduce((a, v) => a + v.sold, 0))}</td>
                    <td className="r num muted">{som(sum * r.price)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted" style={{ fontSize: 13 }}>Ranglar: <span className="badge warn">kam qolgan</span> — «Sozlamalar»dagi chegaradan kam, <span className="badge bad">tugagan</span> — 0 dona.</p>

      {modal && <StockModal init={modal} all={data || []} onClose={() => setModal(null)} onDone={() => { setModal(null); reload(); }} />}
    </>
  );
}

function StockModal({ init, all, onClose, onDone }) {
  const toast = useToast();
  const [type, setType] = useState(init.type);
  const [lines, setLines] = useState(init.lines);
  const [find, setFind] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const t = TYPES[type];
  const op = useRef({ key: '', id: '' });

  const found = find.trim()
    ? all.filter((v) => (v.title + ' ' + v.size + ' ' + v.color + ' ' + v.sku).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 40)
    : [];
  const add = (v) => { if (!lines.some((l) => l.id === v.id)) setLines((l) => [...l, { ...v, qty: type === 'adjust' ? '' : 1 }]); };
  const addAllSizes = (v) => all.filter((x) => x.product_id === v.product_id && x.color === v.color).forEach(add);

  const step = (id, d) => setLines((ls) => ls.map((x) => { const n = (Number(x.qty) || 0) + d; return x.id === id ? { ...x, qty: type === 'adjust' ? n : Math.max(0, n) } : x; }));

  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const body = { type, note, items: lines.map((l) => ({ variantId: l.id, qty: Number(l.qty) || 0 })) };
      // Aynan shu amal qayta yuborilsa — kalit o'zgarmaydi, server uni faqat bir marta yozadi
      const key = JSON.stringify(body);
      if (op.current.key !== key) op.current = { key, id: newOpId() };
      await api('/supplier/stock', { method: 'POST', body: { ...body, op_id: op.current.id } });
      const n = lines.reduce((a, l) => a + Math.abs(Number(l.qty) || 0), 0);
      toast(type === 'in' ? `+${n} dona omborga kirdi` : type === 'sale' ? `−${n} dona sotildi` : 'Qoldiq tuzatildi');
      onDone();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const totalQty = lines.reduce((a, l) => a + (Number(l.qty) || 0), 0);

  return (
    <Modal title={t.title} onClose={onClose}>
      <div className="type-seg" role="tablist">
        {Object.entries(TYPES).map(([k, x]) => <button key={k} className={type === k ? 'on' : ''} onClick={() => setType(k)}>{x.name}</button>)}
      </div>
      <p className="muted" style={{ fontSize: 14 }}>{t.hint}</p>

      <input className="input" placeholder="Mahsulot, o'lcham yoki artikulni qidiring…" value={find} onChange={(e) => setFind(e.target.value)} autoFocus={!lines.length} />
      {found.length > 0 && (
        <div className="picker" style={{ marginTop: 8 }}>
          {found.map((v) => (
            <button key={v.id} onClick={() => add(v)}>
              <span><b>{v.title}</b> <span className="muted">· {[v.color, v.size].filter(Boolean).join(' · ')}</span></span>
              <span className="muted num">{v.stock} dona</span>
            </button>
          ))}
        </div>
      )}

      <div className="sm-lines">
        {lines.map((l) => {
          const after = l.stock + (type === 'in' ? 1 : type === 'sale' ? -1 : 1) * (Number(l.qty) || 0);
          return (
            <div className="sm-line" key={l.id}>
              <div>
                <b>{l.title}</b>
                <small>{[l.color, l.size && l.size + '-o\'lcham'].filter(Boolean).join(' · ')} · hozir {l.stock} → <b style={{ display: 'inline', color: after < 0 ? 'var(--bad)' : 'var(--ink)' }}>{after}</b></small>
                <button className="btn ghost sm" style={{ marginTop: 6, minHeight: 28, fontSize: 12 }} onClick={() => addAllSizes(l)}>+ shu rangning barcha o'lchamlari</button>
              </div>
              <div className="stepper">
              <button type="button" aria-label="Kamaytirish" onClick={() => step(l.id, -1)}><Icon name="minus" size={16} /></button>
              <input inputMode="numeric" value={l.qty} placeholder={type === 'adjust' ? '±0' : '0'} aria-label="Miqdor"
                onChange={(e) => setLines((ls) => ls.map((x) => x.id === l.id ? { ...x, qty: e.target.value.replace(type === 'adjust' ? /[^\d-]/g : /\D/g, '') } : x))} />
              <button type="button" aria-label="Ko'paytirish" onClick={() => step(l.id, 1)}><Icon name="plus" size={16} /></button>
              </div>
              <button className="icon-btn" aria-label="Olib tashlash" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}><Icon name="close" size={18} /></button>
            </div>
          );
        })}
        {!lines.length && <p className="muted" style={{ textAlign: 'center', margin: '18px 0' }}>Yuqoridan mahsulotni qidirib qo'shing.</p>}
      </div>

      <label className="field">{type === 'in' ? 'Ta\'minotchi / partiya' : type === 'sale' ? 'Xaridor' : 'Sabab'}
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === 'in' ? 'Masalan: Guanchjou, 3-partiya' : type === 'sale' ? 'Ixtiyoriy' : 'Masalan: brak, sanoq'} />
      </label>
      {err && <div className="err" style={{ marginTop: 12 }}>{err}</div>}
      <div className="row" style={{ marginTop: 16, justifyContent: 'space-between' }}>
        <span className="muted">{lines.length} qator · <b className="num" style={{ color: 'var(--ink)' }}>{type === 'adjust' ? (totalQty > 0 ? '+' : '') + totalQty : totalQty} dona</b></span>
        <button className={'btn lg ' + (type === 'in' ? 'accent' : '')} disabled={busy || !lines.length || !totalQty && type !== 'adjust'} onClick={submit}>
          <Icon name={t.icon} size={18} />{busy ? 'Saqlanmoqda…' : t.btn}
        </button>
      </div>
    </Modal>
  );
}
