import { Link } from 'react-router-dom';
import { SEASONS, useApi } from '../lib.jsx';
import { Grid, Icon, Img } from '../ui.jsx';

export default function Home() {
  const popular = useApi('/products?sort=popular&limit=10&instock=1');
  const fresh = useApi('/products?sort=new&limit=10');
  const sale = useApi('/products?sale=1&limit=5&sort=popular');
  const winter = useApi('/products?season=qish&limit=5');
  const imgs = (popular.data?.items || []).map((p) => p.images?.[0]).filter(Boolean);

  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-main">
          <div className="hero-art" aria-hidden="true">
            {imgs.slice(0, 4).map((src, i) => <img key={i} src={src} alt="" />)}
          </div>
          <h1>Poyabzal to'g'ridan-to'g'ri ombordan</h1>
          <p>Ta'minotchilar mahsulotini o'zi joylaydi, qoldiq real vaqtda yangilanadi. Faqat bor tovar — ulgurji narxlarda.</p>
          <div className="row">
            <Link to="/catalog" className="btn accent lg">Katalogni ochish <Icon name="arrow" size={18} /></Link>
            <Link to="/register?role=supplier" className="btn lg" style={{ background: '#26282d' }}>Sotuvchi bo'lish</Link>
          </div>
        </div>
        <div className="hero-side">
          <Link to="/catalog?sale=1" className="hero-tile a">
            <div><h3>Chegirmalar haftasi</h3><p>Ta'minotchilardan 30% gacha arzon</p></div>
            <span className="btn sm" style={{ background: '#fff', color: 'var(--ink)' }}>Ko'rish</span>
            {sale.data?.items?.[0] && <img src={sale.data.items[0].images?.[0]} alt="" />}
          </Link>
          <Link to="/catalog?season=qish" className="hero-tile b">
            <div><h3>Qishga tayyormisiz?</h3><p>Mo'ynali etik va botinkalar</p></div>
            <span className="btn sm">Qishki kolleksiya</span>
            {winter.data?.items?.[0] && <img src={winter.data.items[0].images?.[0]} alt="" />}
          </Link>
        </div>
      </section>

      <section className="seasons" aria-label="Mavsumlar">
        {['qish', 'bahor', 'yoz', 'kuz'].map((k) => (
          <Link key={k} to={'/catalog?season=' + k} className={'season ' + k} style={{ '--c': SEASONS[k].color }}>
            <b>{SEASONS[k].name}</b>
            <span>{k === 'qish' ? 'Issiq va suv o\'tkazmaydi' : k === 'bahor' ? 'Yengil va nafas oladi' : k === 'yoz' ? 'Sandal va shippaklar' : 'Botinka va krossovka'}</span>
            <Icon name="arrow" size={96} />
          </Link>
        ))}
      </section>

      <section className="sec">
        <div className="sec-h"><h2>Eng ko'p sotilayotganlar</h2><Link to="/catalog?sort=popular">Hammasi →</Link></div>
        <Grid items={popular.data?.items} loading={popular.loading} />
      </section>

      <section className="sec">
        <div className="sec-h"><h2>Yangi kelganlar</h2><Link to="/catalog?sort=new">Hammasi →</Link></div>
        <Grid items={fresh.data?.items} loading={fresh.loading} />
      </section>

      <Stores />
    </div>
  );
}

function Stores() {
  const { data } = useApi('/products?limit=60');
  const map = new Map();
  for (const p of data?.items || []) {
    const s = map.get(p.store_slug) || { name: p.store_name, slug: p.store_slug, count: 0, img: p.images?.[0] };
    s.count++; map.set(p.store_slug, s);
  }
  const list = [...map.values()];
  if (!list.length) return null;
  return (
    <section className="sec">
      <div className="sec-h"><h2>Ta'minotchilar</h2></div>
      <div className="stores-strip">
        {list.map((s) => (
          <Link key={s.slug} to={'/s/' + s.slug} className="store-card">
            <div className="avatar">{s.name[0]}</div>
            <div className="grow"><b>{s.name}</b><div className="muted" style={{ fontSize: 13 }}>{s.count} ta mahsulot</div></div>
            <div style={{ width: 48, aspectRatio: '3/4', borderRadius: 10, overflow: 'hidden' }}><Img src={s.img} /></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
