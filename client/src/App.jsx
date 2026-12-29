import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Login from './Login.jsx';
import Privacy from './Privacy.jsx';
import SellerLayout from './seller/Layout.jsx';
import Dashboard from './seller/Dashboard.jsx';
import { SellerProducts, ProductEdit } from './seller/Products.jsx';
import Inventory from './seller/Inventory.jsx';
import Movements from './seller/Movements.jsx';
import Settings from './seller/Settings.jsx';
import { SimpleForm, SimpleHome, SimpleList, SimpleProduct, SimpleStock } from './seller/Simple.jsx';
import { useAuth, useIsPhone } from './lib.jsx';
import { hideSplash } from './native.js';
import { Spinner } from './ui.jsx';

// Levyonok hozircha faqat ombor tizimi: har qanday sahifa avval login so'raydi.
// Marketplace sahifalari (src/shop) kodda saqlanib turibdi — kerak bo'lganda qayta ulanadi.

// Telefondagi kirim/sotuv manzili kompyuterda ochilsa — Ombor sahifasidagi oyna
function StockDesk() {
  return <Navigate to={'/seller/inventory?do=' + useParams().type} replace />;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function RequireSupplier() {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (user?.role !== 'supplier') {
    const next = loc.pathname === '/seller' ? '' : '?next=' + encodeURIComponent(loc.pathname);
    return <Navigate to={'/login' + next} replace />;
  }
  return <Outlet />;
}

// Telefonda sodda ekran, kompyuterda to'liq kabinet
function Pick({ phone, desk }) {
  return useIsPhone() ? phone : desk;
}

export default function App() {
  const { ready } = useAuth();
  useEffect(() => { if (ready) hideSplash(); }, [ready]);
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="login" element={<Login key="login" />} />
        <Route path="royxat" element={<Login key="royxat" register />} />
        <Route path="maxfiylik" element={<Privacy />} />
        <Route path="seller" element={<RequireSupplier />}>
          <Route element={<SellerLayout />}>
            <Route index element={<Pick phone={<SimpleHome />} desk={<Dashboard />} />} />
            <Route path="products" element={<Pick phone={<Navigate to="/seller/inventory" replace />} desk={<SellerProducts />} />} />
            <Route path="products/new" element={<Pick phone={<SimpleForm />} desk={<ProductEdit />} />} />
            <Route path="products/:id" element={<Pick phone={<SimpleProduct />} desk={<ProductEdit />} />} />
            <Route path="products/:id/edit" element={<Pick phone={<SimpleForm />} desk={<ProductEdit />} />} />
            <Route path="stock/:type/:id?" element={<Pick phone={<SimpleStock />} desk={<StockDesk />} />} />
            <Route path="inventory" element={<Pick phone={<SimpleList />} desk={<Inventory />} />} />
            <Route path="movements" element={<Movements />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/seller" replace />} />
      </Routes>
    </>
  );
}
