import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApi, useAuth } from '../lib.jsx';
import { Icon, Logo } from '../ui.jsx';

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const stats = useApi('/supplier/stats?nav=' + loc.pathname);
  useEffect(() => setOpen(false), [loc.pathname]);

  const items = [
    ['/seller', 'chart', 'Boshqaruv', null, true],
    ['/seller/products', 'grid', 'Mahsulotlar'],
    ['/seller/inventory', 'box', 'Ombor', stats.data?.low_variants ? stats.data.low_variants : null],
    ['/seller/orders', 'truck', 'Buyurtmalar', stats.data?.new_orders || null],
    ['/seller/movements', 'history', 'Harakatlar tarixi'],
    ['/seller/settings', 'settings', 'Do\'kon sozlamalari'],
  ];

  return (
    <div className="sp">
      <aside className={'sp-side' + (open ? ' open' : '')}>
        <Logo dark />
        <div className="sp-store">
          <div className="avatar">{user.store?.name?.[0] || 'D'}</div>
          <div><b>{user.store?.name}</b><small>Ta'minotchi</small></div>
        </div>
        <nav className="sp-nav">
          {items.map(([to, icon, name, cnt, end]) => (
            <NavLink key={to} to={to} end={end}><Icon name={icon} size={20} />{name}{cnt ? <span className="cnt">{cnt}</span> : null}</NavLink>
          ))}
        </nav>
        <div className="bottom">
          <Link to={'/s/' + (user.store?.slug || '')}><Icon name="store" size={20} />Do'konim saytda</Link>
          <Link to="/"><Icon name="home" size={20} />Marketplace</Link>
          <button onClick={() => { logout(); nav('/'); }}><Icon name="logout" size={20} />Chiqish</button>
        </div>
      </aside>
      <div>
        <div className="sp-top">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Menyu"><Icon name="menu" /></button>
          <Logo dark />
        </div>
        <main className="sp-main"><Outlet /></main>
      </div>
      {open && <div style={{ position: 'fixed', inset: 0, zIndex: 70 }} onClick={() => setOpen(false)} />}
    </div>
  );
}
