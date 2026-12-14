import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ORDER_STATUS, api, dateTime, som, useApi, useAuth, useFav, useToast } from '../lib.jsx';
import { Empty, Grid, Icon, Img, Spinner } from '../ui.jsx';

export function MyOrders() {
  const { user, ready } = useAuth();
  const { data, loading, reload } = useApi(user ? '/orders/my' : null);
  const toast = useToast();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login?next=/orders" replace />;
  const cancel = async (id) => {
    try { await api(`/orders/${id}/cancel`, { method: 'POST' }); toast('Buyurtma bekor qilindi'); reload(); }
    catch (e) { toast(e.message, 'bad'); }
  };
  const STEP = { new: 1, confirmed: 2, shipped: 3, delivered: 4, cancelled: 0 };
  return (
    <div className="wrap" style={{ maxWidth: 880, margin: '24px auto 48px' }}>
      <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 18 }}>Buyurtmalarim</h1>
      {loading ? <Spinner /> : !data?.length ? <Empty title="Hali buyurtma yo'q" action={<Link className="btn accent" to="/catalog">Xarid qilish</Link>} /> : data.map((o) => (
        <article className="ocard" key={o.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div><b style={{ fontSize: 17 }}>№ {o.id}</b> <span className="muted">· {dateTime(o.created_at)}</span></div>
            <span className={'badge ' + ORDER_STATUS[o.status].cls}>{ORDER_STATUS[o.status].name}</span>
          </div>
          <div className="muted" style={{ fontSize: 14 }}><Link to={'/s/' + o.store_slug} style={{ fontWeight: 700, color: 'var(--ink)' }}>{o.store_name}</Link> · {o.store_phone}</div>
          {o.status !== 'cancelled' && <div className="steps">{[1, 2, 3, 4].map((n) => <i key={n} className={STEP[o.status] >= n ? 'on' : ''} />)}</div>}
          <div className="items">{o.items.map((i, k) => <Link key={k} to={'/p/' + i.product_id} title={`${i.title} ${i.size} × ${i.qty}`}><Img src={i.image} /></Link>)}</div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="muted" style={{ fontSize: 14 }}>{o.items.map((i) => `${i.title}${i.size ? ' (' + i.size + ')' : ''} × ${i.qty}`).join(', ')}</div>
            <div className="row"><b className="num" style={{ fontSize: 18 }}>{som(o.total)}</b>
              {o.status === 'new' && <button className="btn danger sm" onClick={() => cancel(o.id)}>Bekor qilish</button>}</div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function Favorites() {
  const { user } = useAuth();
  const fav = useFav();
  const server = useApi(user ? '/favorites' : null);
  const [guest, setGuest] = useState(null);
  useEffect(() => {
    if (user) return;
    const ids = [...fav.ids];
    if (!ids.length) { setGuest([]); return; }
    Promise.all(ids.map((id) => api('/products/' + id).catch(() => null))).then((l) => setGuest(l.filter(Boolean)));
  }, [user, fav.ids]);
  const items = (user ? server.data : guest)?.filter((p) => fav.has(p.id));
  return (
    <div className="wrap" style={{ margin: '24px auto 48px' }}>
      <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 18 }}>Sevimlilar</h1>
      <Grid items={items} loading={user ? server.loading : guest == null}
        empty={<Empty title="Sevimlilar ro'yxati bo'sh" text="Mahsulot kartochkasidagi yurakchani bosing." action={<Link className="btn accent" to="/catalog">Katalog</Link>} />} />
    </div>
  );
}

export function StorePage() {
  const { slug } = useParams();
  const { data: s, loading, error } = useApi('/stores/' + slug);
  const list = useApi('/products?limit=60&store=' + encodeURIComponent(slug));
  if (loading) return <Spinner />;
  if (error) return <div className="wrap"><Empty title="Do'kon topilmadi" /></div>;
  return (
    <div className="wrap" style={{ margin: '24px auto 48px' }}>
      <div className="row" style={{ background: 'var(--soft)', borderRadius: 24, padding: 24, marginBottom: 28, gap: 18 }}>
        <div className="avatar lg">{s.name[0]}</div>
        <div className="grow">
          <h1 style={{ fontSize: 30, fontWeight: 800 }}>{s.name}</h1>
          <p className="muted" style={{ margin: '6px 0' }}>{s.description}</p>
          <div className="row muted" style={{ fontSize: 14 }}>
            {s.phone && <span className="row" style={{ gap: 6 }}><Icon name="phone" size={16} />{s.phone}</span>}
            {s.address && <span className="row" style={{ gap: 6 }}><Icon name="pin" size={16} />{s.address}</span>}
            <span>{s.products} ta mahsulot</span>
          </div>
        </div>
      </div>
      <Grid items={list.data?.items} loading={list.loading} />
    </div>
  );
}

export function Profile() {
  const { user, ready, logout } = useAuth();
  const nav = useNavigate();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="wrap" style={{ maxWidth: 640, margin: '32px auto 48px' }}>
      <div className="row" style={{ gap: 16, marginBottom: 24 }}>
        <div className="avatar lg">{user.name[0]}</div>
        <div><h1 style={{ fontSize: 26, fontWeight: 800 }}>{user.name}</h1><div className="muted">{user.phone}</div></div>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {user.role === 'supplier' && <Link className="btn lg" to="/seller"><Icon name="chart" />Ta'minotchi kabineti</Link>}
        <Link className="btn ghost lg" to="/orders"><Icon name="box" />Buyurtmalarim</Link>
        <Link className="btn ghost lg" to="/favorites"><Icon name="heart" />Sevimlilar</Link>
        <button className="btn line lg" onClick={() => { logout(); nav('/'); }}><Icon name="logout" />Chiqish</button>
      </div>
    </div>
  );
}
