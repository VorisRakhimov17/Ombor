import { useState } from 'react';
import { ORDER_STATUS, api, dateTime, som, useApi, useToast } from '../lib.jsx';
import { Empty, Icon, Img, Spinner } from '../ui.jsx';

const NEXT = {
  new: [['confirmed', 'Tasdiqlash', 'accent']],
  confirmed: [['shipped', 'Jo\'natildi', '']],
  shipped: [['delivered', 'Yetkazildi', '']],
};

export default function SellerOrders() {
  const [status, setStatus] = useState('');
  const { data, loading, reload } = useApi('/supplier/orders?status=' + status);
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  const move = async (o, to) => {
    if (to === 'cancelled' && !window.confirm(`№ ${o.id} buyurtma bekor qilinsinmi? Tovarlar omborga qaytadi.`)) return;
    setBusy(o.id);
    try { await api('/supplier/orders/' + o.id, { method: 'PATCH', body: { status: to } }); toast(to === 'cancelled' ? 'Bekor qilindi, tovar omborga qaytdi' : 'Holat yangilandi'); reload(); }
    catch (e) { toast(e.message, 'bad'); }
    setBusy(null);
  };

  return (
    <>
      <div className="sp-head"><div><h1>Buyurtmalar</h1><p>Onlayn buyurtmalar. Tovar buyurtma berilganda ombordan band qilinadi; bekor qilinsa — qaytadi.</p></div></div>
      <div className="toolbar">
        <div className="chips">
          <button className={'chip' + (!status ? ' on' : '')} onClick={() => setStatus('')}>Hammasi</button>
          {Object.entries(ORDER_STATUS).map(([k, s]) => <button key={k} className={'chip' + (status === k ? ' on' : '')} onClick={() => setStatus(k)}>{s.name}</button>)}
        </div>
      </div>
      {loading && !data ? <Spinner /> : !data?.length ? <div className="card"><Empty title="Buyurtma yo'q" /></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {data.map((o) => (
            <article className="card" key={o.id}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row">
                  <b style={{ fontSize: 18 }}>№ {o.id}</b>
                  <span className={'badge ' + ORDER_STATUS[o.status].cls}>{ORDER_STATUS[o.status].name}</span>
                  <span className="muted" style={{ fontSize: 14 }}>{dateTime(o.created_at)}</span>
                </div>
                <b className="num" style={{ fontSize: 20 }}>{som(o.total)}</b>
              </div>
              <div className="row muted" style={{ fontSize: 14, margin: '8px 0 12px' }}>
                <span className="row" style={{ gap: 6 }}><Icon name="user" size={16} /><b style={{ color: 'var(--ink)' }}>{o.name}</b></span>
                <a href={'tel:' + o.phone} className="row" style={{ gap: 6 }}><Icon name="phone" size={16} />{o.phone}</a>
                <span className="row" style={{ gap: 6 }}><Icon name="pin" size={16} />{o.address}</span>
                {o.note && <span>«{o.note}»</span>}
              </div>
              <div className="mini-list">
                {o.items.map((i, k) => (
                  <div key={k}>
                    <Img src={i.image} />
                    <div><b>{i.title}</b><small>{[i.color, i.size && i.size + '-o\'lcham'].filter(Boolean).join(' · ')} · {som(i.price)}</small></div>
                    <b className="num">× {i.qty}</b>
                  </div>
                ))}
              </div>
              {(NEXT[o.status] || ['new', 'confirmed'].includes(o.status)) && (
                <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                  {['new', 'confirmed'].includes(o.status) && <button className="btn danger sm" disabled={busy === o.id} onClick={() => move(o, 'cancelled')}>Bekor qilish</button>}
                  {NEXT[o.status]?.map(([to, label, cls]) => <button key={to} className={'btn sm ' + cls} disabled={busy === o.id} onClick={() => move(o, to)}>{label} →</button>)}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
