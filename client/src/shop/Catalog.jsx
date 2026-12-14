import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SEASONS, useApi } from '../lib.jsx';
import { Grid, Icon } from '../ui.jsx';

const SIZES = ['28', '30', '32', '34', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];
const SORTS = [['', 'Tavsiya'], ['popular', 'Ommabop'], ['new', 'Yangi'], ['cheap', 'Arzonroq'], ['expensive', 'Qimmatroq']];

export default function Catalog() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const { data: cats } = useApi('/categories');

  const qs = new URLSearchParams(params);
  if (slug) qs.set('category', slug);
  const page = Number(params.get('page') || 1);
  const { data, loading } = useApi('/products?' + qs.toString());

  const set = (k, v) => {
    const n = new URLSearchParams(params);
    const all = typeof k === 'object' ? k : { [k]: v };
    for (const [key, val] of Object.entries(all)) val ? n.set(key, val) : n.delete(key);
    n.delete('page');
    setParams(n);
  };
  const cat = cats?.find((c) => c.slug === slug);
  const q = params.get('q');
  const title = q ? `«${q}» bo'yicha` : cat ? cat.name : params.get('sale') ? 'Chegirmalar' : params.get('season') ? SEASONS[params.get('season')]?.name + ' mavsumi' : 'Barcha mahsulotlar';

  return (
    <div className="wrap">
      <div className="cat-layout">
        <aside className={'filters' + (open ? ' open' : '')} aria-label="Filtrlar">
          <div>
            <h4>Kategoriya</h4>
            <div className="list">
              <Link to={'/catalog?' + strip(params)} className={!slug ? 'on' : ''}>Hammasi</Link>
              {cats?.map((c) => (
                <Link key={c.id} to={'/c/' + c.slug + '?' + strip(params)} className={slug === c.slug ? 'on' : ''}>
                  {c.name}<span className="muted">{c.count}</span>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h4>Mavsum</h4>
            <div className="chips" style={{ flexWrap: 'wrap' }}>
              {Object.entries(SEASONS).filter(([k]) => k !== 'all').map(([k, s]) => (
                <button key={k} className={'chip' + (params.get('season') === k ? ' on' : '')} onClick={() => set('season', params.get('season') === k ? '' : k)}>
                  <span className="dot" style={{ '--c': s.color }} />{s.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h4>O'lcham</h4>
            <div className="sizes-pick">
              {SIZES.map((s) => (
                <button key={s} className={params.get('size') === s ? 'on' : ''} onClick={() => set('size', params.get('size') === s ? '' : s)}>{s}</button>
              ))}
            </div>
          </div>
          <PriceFilter params={params} set={set} />
          <label className="row" style={{ fontWeight: 600 }}>
            <input type="checkbox" checked={params.get('instock') === '1'} onChange={(e) => set('instock', e.target.checked ? '1' : '')} style={{ width: 20, height: 20 }} />
            Faqat omborda borlari
          </label>
        </aside>

        <section>
          <div className="cat-top">
            <div>
              <h1>{title}</h1>
              <div className="muted">{data ? `${data.total} ta mahsulot` : ' '}</div>
            </div>
            <div className="row">
              <button className="btn ghost sm filter-toggle" onClick={() => setOpen((o) => !o)}><Icon name="filter" size={18} />Filtr</button>
              <div className="chips">
                {SORTS.map(([k, n]) => (
                  <button key={k} className={'chip' + ((params.get('sort') || '') === k ? ' on' : '')} onClick={() => set('sort', k)}>{n}</button>
                ))}
              </div>
            </div>
          </div>
          <Grid items={data?.items} loading={loading} />
          {data?.pages > 1 && (
            <div className="pager">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={'chip' + (n === page ? ' on' : '')} onClick={() => { const x = new URLSearchParams(params); x.set('page', n); setParams(x); window.scrollTo(0, 0); }}>{n}</button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function strip(params) {
  const n = new URLSearchParams(params);
  n.delete('page');
  return n.toString();
}

function PriceFilter({ params, set }) {
  const [min, setMin] = useState(params.get('min') || '');
  const [max, setMax] = useState(params.get('max') || '');
  return (
    <form onSubmit={(e) => { e.preventDefault(); set({ min, max }); }}>
      <h4>Narx, so'm</h4>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="input" inputMode="numeric" placeholder="dan" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
        <input className="input" inputMode="numeric" placeholder="gacha" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} />
      </div>
      <button className="btn ghost sm block" style={{ marginTop: 8 }}>Qo'llash</button>
    </form>
  );
}
