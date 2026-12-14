import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi, useAuth, useCart, useFav } from '../lib.jsx';
import { Icon, Logo } from '../ui.jsx';

function Header() {
  const { user } = useAuth();
  const cart = useCart();
  const fav = useFav();
  const nav = useNavigate();
  const loc = useLocation();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [mega, setMega] = useState(false);
  const { data: cats } = useApi('/categories');

  useEffect(() => { setMega(false); }, [loc.pathname, loc.search]);
  useEffect(() => { setQ(params.get('q') || ''); }, [params]);

  const submit = (e) => {
    e.preventDefault();
    nav(q.trim() ? '/catalog?q=' + encodeURIComponent(q.trim()) : '/catalog');
  };
  const account = !user ? { to: '/login', label: 'Kirish' }
    : user.role === 'supplier' ? { to: '/seller', label: 'Kabinet' } : { to: '/profile', label: user.name.split(' ')[0] };

  return (
    <>
      <div className="topline">
        <div className="wrap">
          <span><Icon name="pin" size={14} style={{ verticalAlign: -2 }} /> Butun O'zbekiston bo'ylab yetkazib berish</span>
          <Link to="/orders">Buyurtmalarim</Link>
          <Link to={user?.role === 'supplier' ? '/seller' : '/register?role=supplier'} className="sell">
            {user?.role === 'supplier' ? 'Ta\'minotchi kabineti' : <>Ombor'da <span>sotuvchi bo'ling</span></>}
          </Link>
        </div>
      </div>
      <header className="hdr">
        <div className="vip" aria-label="Xurshid aka uchun maxsus">
          <span className="vip-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2.5l2.6 6.1 6.6.6-5 4.4 1.5 6.5L12 16.7 6.3 20.1l1.5-6.5-5-4.4 6.6-.6z" fill="currentColor" /></svg>
          </span>
          <span className="vip-text">
            <small>Maxsus</small>
            <b>Xurshid aka uchun</b>
          </span>
        </div>
        <div className="wrap">
          <div className="hdr-main">
            <Logo />
            <form className="search" onSubmit={submit} role="search">
              <button type="button" className="cat-btn" onClick={() => setMega((m) => !m)} aria-expanded={mega}>
                <Icon name={mega ? 'close' : 'grid'} size={18} /><span>Katalog</span>
              </button>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahsulot, brend yoki do'kon" aria-label="Qidirish" />
              <button className="go" aria-label="Qidirish"><Icon name="search" /></button>
            </form>
            <nav className="hdr-acts">
              <Link className="hdr-act" to={account.to}><Icon name="user" />{account.label}</Link>
              <Link className="hdr-act" to="/favorites"><Icon name="heart" />Sevimlilar{fav.ids.size > 0 && <span className="cnt">{fav.ids.size}</span>}</Link>
              <Link className="hdr-act" to="/cart"><Icon name="bag" />Savat{cart.count > 0 && <span className="cnt">{cart.count}</span>}</Link>
            </nav>
          </div>
          <nav className="cats-bar" aria-label="Kategoriyalar">
            <NavLink to="/catalog?sale=1" className="hot">Chegirmalar</NavLink>
            {cats?.map((c) => <NavLink key={c.id} to={'/c/' + c.slug}>{c.name}</NavLink>)}
            <NavLink to="/catalog?season=qish">Qishki</NavLink>
            <NavLink to="/catalog?sort=new">Yangi kelganlar</NavLink>
          </nav>
        </div>
        {mega && (
          <div className="mega">
            <div className="wrap">
              <Link to="/catalog">Barcha mahsulotlar</Link>
              {cats?.map((c) => <Link key={c.id} to={'/c/' + c.slug}>{c.name}<span>{c.count}</span></Link>)}
            </div>
          </div>
        )}
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="cols">
          <div>
            <Logo />
            <p className="muted" style={{ maxWidth: '36ch' }}>Ta'minotchilar va xaridorlarni bog'laydigan poyabzal marketplace. To'g'ridan-to'g'ri ombordan — ulgurji va dona narxlarda.</p>
          </div>
          <div><h4>Xaridorlarga</h4><Link to="/catalog">Katalog</Link><Link to="/orders">Buyurtmalarim</Link><Link to="/favorites">Sevimlilar</Link></div>
          <div><h4>Ta'minotchilarga</h4><Link to="/register?role=supplier">Sotuvchi bo'lish</Link><Link to="/seller">Kabinet</Link><Link to="/seller/inventory">Ombor</Link></div>
          <div><h4>Mavsumlar</h4><Link to="/catalog?season=qish">Qish</Link><Link to="/catalog?season=bahor">Bahor</Link><Link to="/catalog?season=yoz">Yoz</Link><Link to="/catalog?season=kuz">Kuz</Link></div>
        </div>
        <p className="muted" style={{ marginTop: 28, fontSize: 13 }}>© {new Date().getFullYear()} Ombor</p>
      </div>
    </footer>
  );
}

function TabBar() {
  const cart = useCart();
  const { user } = useAuth();
  return (
    <nav className="tabbar" aria-label="Asosiy menyu">
      <NavLink to="/" end><Icon name="home" />Bosh</NavLink>
      <NavLink to="/catalog"><Icon name="grid" />Katalog</NavLink>
      <NavLink to="/cart"><Icon name="bag" />Savat{cart.count > 0 && <span className="cnt">{cart.count}</span>}</NavLink>
      <NavLink to="/favorites"><Icon name="heart" />Sevimli</NavLink>
      <NavLink to={!user ? '/login' : user.role === 'supplier' ? '/seller' : '/profile'}><Icon name="user" />{user ? 'Profil' : 'Kirish'}</NavLink>
    </nav>
  );
}

export function ShopLayout() {
  return (
    <>
      <Header />
      <main className="shop"><Outlet /></main>
      <Footer />
      <TabBar />
    </>
  );
}
