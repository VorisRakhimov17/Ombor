import { useState } from 'react';
import { dateTime, som, useApi } from '../lib.jsx';
import { Empty, Img, LoadError, Spinner } from '../ui.jsx';

const T = {
  in: ['Kirim', 'ok'],
  sale: ['Sotuv', 'ink'],
  return: ['Qaytdi', 'warn'],
  adjust: ['Tuzatish', ''],
};
const CH = { online: 'Onlayn', offline: '', manual: '' };

export default function Movements() {
  const [type, setType] = useState('');
  const { data, loading, error, reload } = useApi('/supplier/movements?type=' + type, { live: true });
  return (
    <>
      <div className="sp-head"><div><h1>Tarix</h1><p className="mb-hide">Omborga kirgan va chiqqan har bir dona shu yerda — kim, qachon, qancha.</p></div></div>
      <div className="toolbar">
        <div className="chips">
          <button className={'chip' + (!type ? ' on' : '')} onClick={() => setType('')}>Hammasi</button>
          {Object.entries(T).map(([k, [n]]) => <button key={k} className={'chip' + (type === k ? ' on' : '')} onClick={() => setType(k)}>{n}</button>)}
        </div>
      </div>
      {loading && !data ? <Spinner /> : error ? <LoadError text={error} onRetry={reload} /> : !data?.length ? <div className="card"><Empty title="Hali harakat yo'q" /></div> : (
        <div className="tbl-wrap">
          <table className="tbl tbl-moves">
            <thead><tr><th>Vaqt</th><th>Amal</th><th>Mahsulot</th><th className="r">Miqdor</th><th className="r">Narx</th><th>Izoh</th></tr></thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id}>
                  <td className="muted" style={{ whiteSpace: 'nowrap' }}>{dateTime(m.created_at)}</td>
                  <td><span className={'badge ' + T[m.type][1]}>{T[m.type][0]}{CH[m.channel] ? ' · ' + CH[m.channel] : ''}</span></td>
                  <td><div className="prod"><Img src={m.images?.[0]} /><div><b>{m.title || 'O\'chirilgan mahsulot'}</b><small>{[m.color, m.size].filter(Boolean).join(' · ')}</small></div></div></td>
                  <td className="r"><b className="num" style={{ color: m.qty > 0 ? 'var(--ok)' : 'var(--ink)' }}>{m.qty > 0 ? '+' : ''}{m.qty}</b></td>
                  <td className="r num muted">{m.price != null ? som(m.price) : '—'}</td>
                  <td className="muted">{m.order_id ? `Buyurtma № ${m.order_id}` : ''}{m.order_id && m.note ? ' · ' : ''}{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
