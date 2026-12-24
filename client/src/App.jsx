import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Login from './Login.jsx';
import SellerLayout from './seller/Layout.jsx';
import Dashboard from './seller/Dashboard.jsx';
import { SellerProducts, ProductEdit } from './seller/Products.jsx';
import Inventory from './seller/Inventory.jsx';
import Movements from './seller/Movements.jsx';
import Settings from './seller/Settings.jsx';
import { useAuth } from './lib.jsx';
import { hideSplash } from './native.js';
import { Spinner } from './ui.jsx';

// Levyonok hozircha faqat ombor tizimi: har qanday sahifa avval login so'raydi.
// Marketplace sahifalari (src/shop) kodda saqlanib turibdi — kerak bo'lganda qayta ulanadi.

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

export default function App() {
  const { ready } = useAuth();
  useEffect(() => { if (ready) hideSplash(); }, [ready]);
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="seller" element={<RequireSupplier />}>
          <Route element={<SellerLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="products/new" element={<ProductEdit />} />
            <Route path="products/:id" element={<ProductEdit />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="movements" element={<Movements />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/seller" replace />} />
      </Routes>
    </>
  );
}
