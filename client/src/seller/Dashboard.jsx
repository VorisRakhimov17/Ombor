import { Link } from 'react-router-dom';
import { ORDER_STATUS, dateTime, num, som, useApi, useAuth } from '../lib.jsx';
import { Icon, Img, Spinner } from '../ui.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { data: s, loading } = useApi('/supplier/stats');
  if (loading || !s) return <Spinner />;
  const max = Math.max(1, ...s.daily.map((d) => d.online + d.offline));
  const online = s.daily.reduce((a, d) => a + d.online, 0);
  const offline = s.daily.reduce((a, d) => a + d.offline, 0);
  const topMax = Math.max(1, ...s.top.map((t) => t.qty));

  return (
    <>
      <div className="sp-head">
        <div>
          <h1>Assalomu alaykum, {user.name.split(' ')[0]}</h1>
          <p>{s.new_orders ? `${s.new_orders} ta yangi buyurtma sizni kutmoqda.` : 'Yangi buyurtmalar yo\'q.'} Bugun {num(s.sold_today)} dona sotildi.</p>
        </div>
        <div className="row">
          <Link to="/seller/inventory?do=in" className="btn ghost"><Icon name="in" size={18} />Kirim qilish</Link>
          <Link to="/seller/products/new" className="btn accent"><Icon name="plus" size={18} />Mahsulot qo'shish</Link>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi dark"><span>Omborda jami</span><b className="num">{num(s.units)}</b><small>dona · {s.products} ta mahsulot</small></div>
        <div className="kpi"><span>Ombor qiymati</span><b className="num">{num(s.stock_value / 1e6)} mln</b><small>sotuv narxida</small></div>
        <div className="kpi"><span>30 kunlik sotuv</span><b className="num">{num(s.sold_30)}</b><small>dona · {som(s.revenue_30)}</small></div>
        <Link to="/seller/inventory?filter=low" className="kpi"><span><Icon name="alert" size={16} style={{ color: s.low_variants ? 'var(--warn)' : undefined }} />Kam qolgan</span><b className="num" style={{ color: s.low_variants ? 'var(--warn)' : undefined }}>{s.low_variants}</b><small>variant (o'lcham/rang)</small></Link>
      </div>

      <div className="dash">
        <div className="card">
          <div className="card-h">
            <h3>Sotuvlar, so'nggi 30 kun</h3>
            <div className="legend"><span><i style={{ background: 'var(--accent)' }} />Onlayn {num(online)}</span><span><i style={{ background: 'var(--ink)' }} />Do'kondan {num(offline)}</span></div>
          </div>
          <div className="chart" role="img" aria-label={`30 kunda ${num(online + offline)} dona sotilgan`}>
            {s.daily.map((d) => (
              <div className="col" key={d.day} data-t={`${new Date(d.day).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}: ${d.online + d.offline} dona · ${som(d.revenue)}`}>
                <i style={{ height: (d.offline / max) * 100 + '%' }} />
                <i className="on" style={{ height: (d.online / max) * 100 + '%' }} />
              </div>
            ))}
          </div>
          <div className="row muted" style={{ justifyContent: 'space-between', fontSize: 12, marginTop: 8 }}>
            <span>{new Date(s.daily[0].day).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}</span><span>Bugun</span>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Eng ko'p sotilgan</h3></div>
          {s.top.length ? (
            <div className="mini-list">
              {s.top.map((t) => (
                <Link to={'/seller/products/' + t.id} key={t.id}>
                  <Img src={t.images?.[0]} />
                  <div><b>{t.title}</b><div className="bar"><i style={{ width: (t.qty / topMax) * 100 + '%' }} /></div></div>
                  <div style={{ textAlign: 'right' }}><b className="num">{t.qty}</b><small>dona</small></div>
                </Link>
              ))}
            </div>
          ) : <p className="muted">Hali sotuv yo'q.</p>}
        </div>

        <div className="card">
          <div className="card-h"><h3>So'nggi buyurtmalar</h3><Link to="/seller/orders" className="muted" style={{ fontWeight: 700, fontSize: 14 }}>Hammasi →</Link></div>
          {s.orders.length ? (
            <div className="mini-list">
              {s.orders.map((o) => (
                <Link to="/seller/orders" key={o.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}>
                  <div><b>№ {o.id} · {o.name}</b><small>{dateTime(o.created_at)} · {o.qty} dona</small></div>
                  <span className={'badge ' + ORDER_STATUS[o.status].cls}>{ORDER_STATUS[o.status].name}</span>
                  <b className="num">{som(o.total)}</b>
                </Link>
              ))}
            </div>
          ) : <p className="muted">Buyurtmalar yo'q.</p>}
        </div>

        <div className="card">
          <div className="card-h"><h3>Tugayotgan tovarlar</h3><Link to="/seller/inventory?filter=low" className="muted" style={{ fontWeight: 700, fontSize: 14 }}>Ombor →</Link></div>
          {s.low.length ? (
            <div className="mini-list">
              {s.low.map((v) => (
                <Link to={'/seller/inventory?q=' + encodeURIComponent(v.title)} key={v.id}>
                  <Img src={v.images?.[0]} />
                  <div><b>{v.title}</b><small>{[v.color, v.size].filter(Boolean).join(' · ')}</small></div>
                  <span className={'badge ' + (v.stock === 0 ? 'bad' : 'warn')}>{v.stock === 0 ? 'Tugadi' : v.stock + ' dona'}</span>
                </Link>
              ))}
            </div>
          ) : <p className="muted">Hammasi yetarli.</p>}
        </div>
      </div>
    </>
  );
}
