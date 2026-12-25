import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { API_BASE, useApi, useAuth, useIsPhone } from '../lib.jsx';
import { platform } from '../native.js';
import { Icon, LevyonokMark, Logo } from '../ui.jsx';
import pkg from '../../package.json';

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return on;
}

const newer = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};
// Android ilovasi: serverda yangiroq APK bo'lsa — yangilash taklifi
function useUpdate() {
  const [ver, setVer] = useState(null);
  useEffect(() => {
    if (platform !== 'android') return;
    fetch(API_BASE + '/ilova/version.json', { cache: 'no-store' }).then((r) => r.json())
      .then((v) => newer(v.version, pkg.version) && setVer(v.version)).catch(() => {});
  }, []);
  return ver;
}

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const online = useOnline();
  const update = useUpdate();
  // Telefonda bitta ish bajarilayotgan ekran: menyu yashiriladi, faqat «orqaga» va «saqlash» qoladi
  const task = useIsPhone() && /^\/seller\/(stock|products)\//.test(loc.pathname);
  // Klaviatura ochilganda yozilayotgan katak «Saqlash» tugmasi ortida qolmasin
  useEffect(() => {
    if (!task) return;
    const show = () => {
      const el = document.activeElement;
      if (el?.matches?.('input, textarea')) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }));
    };
    window.addEventListener('resize', show);
    window.visualViewport?.addEventListener('resize', show);
    return () => { window.removeEventListener('resize', show); window.visualViewport?.removeEventListener('resize', show); };
  }, [task]);
  const stats = useApi('/supplier/stats?nav=' + loc.pathname);
  const low = stats.data?.low_variants || null;

  const items = [
    ['/seller', 'chart', 'Boshqaruv', null, true],
    ['/seller/products', 'grid', 'Mahsulotlar'],
    ['/seller/inventory', 'box', 'Ombor', low],
    ['/seller/movements', 'history', 'Harakatlar tarixi'],
    ['/seller/settings', 'settings', 'Sozlamalar'],
  ];
  const tab = ([to, icon, , , end], name) => (
    <NavLink key={to} to={to} end={end}><Icon name={icon} size={23} /><span>{name}</span></NavLink>
  );

  return (
    <div className={'sp' + (task ? ' task' : '')}>
      <aside className="sp-side">
        <Logo dark />
        <div className="sp-store">
          <div className="avatar">{user.store?.name?.[0] || 'D'}</div>
          <div><b>{user.store?.name}</b><small>Ombor</small></div>
        </div>
        <nav className="sp-nav">
          {items.map(([to, icon, name, cnt, end]) => (
            <NavLink key={to} to={to} end={end}><Icon name={icon} size={20} />{name}{cnt ? <span className="cnt">{cnt}</span> : null}</NavLink>
          ))}
        </nav>
        <div className="bottom">
          <button onClick={() => { logout(); nav('/login', { replace: true }); }}><Icon name="logout" size={20} />Chiqish</button>
        </div>
      </aside>
      <div>
        <div className="sp-top">
          <LevyonokMark size={30} />
          <div className="sp-top-t"><b>Levyonok</b><small>{user.store?.name}</small></div>
          <Link to="/seller/settings" className="icon-btn" aria-label="Sozlamalar"><Icon name="settings" size={21} /></Link>
        </div>
        {!online && <div className="net-bar" role="status"><Icon name="alert" size={16} />Internet yo'q — ma'lumotlar yangilanmayapti</div>}
        {update && <a className="upd-bar" href={API_BASE + '/ilova/levyonok.apk'} target="_blank" rel="noreferrer"><Icon name="in" size={16} />Yangi versiya chiqdi ({update}) — yangilash</a>}
        <main className="sp-main"><Outlet /></main>
      </div>

      {!task && (
        <nav className="mb-tabs" aria-label="Asosiy menyu">
          {tab(['/seller', 'home', , null, true], 'Bosh sahifa')}
          {tab(items[2], 'Ombor')}
          {tab(items[3], 'Tarix')}
        </nav>
      )}
    </div>
  );
}
