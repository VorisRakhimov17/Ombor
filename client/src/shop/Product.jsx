import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SEASONS, discount, som, useApi, useCart, useFav, useToast } from '../lib.jsx';
import { Empty, Icon, Img, ProductCard, SeasonTag, Spinner } from '../ui.jsx';

export default function Product() {
  const { id } = useParams();
  const { data: p, loading, error } = useApi('/products/' + id);
  if (loading) return <Spinner />;
  if (error || !p) return <div className="wrap"><Empty title="Mahsulot topilmadi" text={error} action={<Link className="btn" to="/catalog">Katalogga qaytish</Link>} /></div>;
  return <ProductView key={p.id} p={p} />;
}

function ProductView({ p }) {
  const cart = useCart();
  const fav = useFav();
  const toast = useToast();
  const nav = useNavigate();
  const colors = useMemo(() => [...new Set(p.variants.map((v) => v.color))], [p]);
  const [color, setColor] = useState(() => colors.find((c) => p.variants.some((v) => v.color === c && v.stock > 0)) ?? colors[0]);
  const sizes = p.variants.filter((v) => v.color === color);
  const [vid, setVid] = useState(null);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const v = p.variants.find((x) => x.id === vid);
  const d = discount(p);
  const total = p.variants.reduce((a, x) => a + x.stock, 0);

  // Rang tanlansa — shu rangdagi rasmga o'tamiz (rasmlar ranglar tartibida yuklangan bo'lsa)
  useEffect(() => {
    const i = colors.indexOf(color);
    if (i >= 0 && i < p.images.length) setImg(i);
    setVid(sizes.length === 1 ? sizes[0].id : null);
    setQty(1);
  }, [color]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (go) => {
    if (!v) { toast('O\'lchamni tanlang', 'bad'); return; }
    cart.add({
      variantId: v.id, productId: p.id, title: p.title, size: v.size, color: v.color, price: p.price,
      image: p.images[img] || p.images[0], qty, stock: v.stock, storeName: p.store_name, storeSlug: p.store_slug,
    });
    toast('Savatga qo\'shildi');
    if (go) nav('/cart');
  };

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Yo'l">
        <Link to="/">Bosh sahifa</Link>/
        {p.category_slug ? <><Link to={'/c/' + p.category_slug}>{p.category_name}</Link>/</> : null}
        <span>{p.title}</span>
      </nav>
      <div className="pdp">
        <div className="gallery">
          <div className="thumbs">
            {p.images.map((src, i) => (
              <button key={src} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={'Rasm ' + (i + 1)}><Img src={src} /></button>
            ))}
          </div>
          <div className="main"><Img src={p.images[img]} alt={p.title} /></div>
        </div>

        <div>
          <div className="row">
            {d > 0 && <span className="badge disc">−{d}%</span>}
            <SeasonTag season={p.season} />
            {total > 0 ? <span className="badge ok">Omborda: {total} dona</span> : <span className="badge bad">Tugagan</span>}
          </div>
          <h1>{p.title}</h1>
          <div className="muted">{p.brand && <>Brend: <b style={{ color: 'var(--ink)' }}>{p.brand}</b> · </>}{p.sold > 0 ? `${p.sold} ta sotilgan` : 'Yangi mahsulot'}</div>
          <div className="bigprice"><b>{som(p.price)}</b>{d > 0 && <s>{som(p.old_price)}</s>}</div>

          {colors.length > 1 || colors[0] ? (
            <>
              <div className="opt-h">Rang: <span className="muted">{color}</span></div>
              <div className="colors">
                {colors.map((c) => <button key={c} className={c === color ? 'on' : ''} onClick={() => setColor(c)}>{c || 'Standart'}</button>)}
              </div>
            </>
          ) : null}

          {sizes.some((s) => s.size) && (
            <>
              <div className="opt-h">O'lcham {v && <span className="muted">qoldi: {v.stock} dona</span>}</div>
              <div className="sizes">
                {sizes.map((s) => (
                  <button key={s.id} disabled={s.stock <= 0} className={s.id === vid ? 'on' : ''} onClick={() => { setVid(s.id); setQty(1); }}>
                    {s.size}<small>{s.stock > 0 ? (s.stock <= 5 ? `${s.stock} ta qoldi` : 'bor') : 'yo\'q'}</small>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="buybox">
            <div className="row">
              <div className="qty" aria-label="Miqdor">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Kamaytirish">−</button>
                <input value={qty} inputMode="numeric" aria-label="Miqdor"
                  onChange={(e) => setQty(Math.max(1, Math.min(Number(e.target.value.replace(/\D/g, '')) || 1, v?.stock || 999)))} />
                <button onClick={() => setQty((q) => Math.min(q + 1, v?.stock || q + 1))} aria-label="Ko'paytirish">+</button>
              </div>
              <div className="grow num" style={{ textAlign: 'right', fontWeight: 800, fontSize: 18 }}>{som(p.price * qty)}</div>
            </div>
            <div className="row">
              <button className="btn lg grow" disabled={total <= 0} onClick={() => add(false)}><Icon name="bag" size={20} />Savatga</button>
              <button className="btn accent lg grow" disabled={total <= 0} onClick={() => add(true)}>Hoziroq sotib olish</button>
              <button className="icon-btn" style={{ width: 52, height: 52 }} aria-label="Sevimlilar"
                onClick={async () => toast((await fav.toggle(p.id)) ? 'Sevimlilarga qo\'shildi' : 'Sevimlilardan olindi')}>
                <Icon name="heart" fill={fav.has(p.id)} style={{ color: fav.has(p.id) ? 'var(--accent)' : undefined }} />
              </button>
            </div>
            <div className="row muted" style={{ fontSize: 13 }}>
              <span className="row" style={{ gap: 6 }}><Icon name="truck" size={18} />Yetkazib berish 1–3 kun</span>
              <span className="row" style={{ gap: 6 }}><Icon name="shield" size={18} />14 kun ichida almashtirish</span>
            </div>
          </div>

          <Link to={'/s/' + p.store_slug} className="store-mini" style={{ marginTop: 16 }}>
            <div className="avatar">{p.store_name[0]}</div>
            <div className="grow"><b>{p.store_name}</b><div className="muted" style={{ fontSize: 13 }}>Ta'minotchi · barcha mahsulotlari</div></div>
            <Icon name="arrow" />
          </Link>

          <h3 style={{ margin: '28px 0 10px' }}>Tavsif</h3>
          <p className="desc">{p.description || 'Tavsif qo\'shilmagan.'}</p>
          <dl className="spec">
            {p.brand && <><dt>Brend</dt><dd>{p.brand}</dd></>}
            <dt>Mavsum</dt><dd>{SEASONS[p.season]?.name}</dd>
            {p.category_name && <><dt>Kategoriya</dt><dd>{p.category_name}</dd></>}
            <dt>Ranglar</dt><dd>{colors.filter(Boolean).join(', ') || '—'}</dd>
            <dt>O'lchamlar</dt><dd>{[...new Set(p.variants.map((x) => x.size).filter(Boolean))].join(', ') || '—'}</dd>
          </dl>
        </div>
      </div>

      {p.related?.length > 0 && (
        <section className="sec">
          <div className="sec-h"><h2>O'xshash mahsulotlar</h2></div>
          <div className="hscroll">{p.related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
