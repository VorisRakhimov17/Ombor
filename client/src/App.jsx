import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ShopLayout } from './shop/Layout.jsx';
import Home from './shop/Home.jsx';
import Catalog from './shop/Catalog.jsx';
import Product from './shop/Product.jsx';
import Cart from './shop/Cart.jsx';
import Auth from './shop/Auth.jsx';
import { MyOrders, Favorites, StorePage, Profile } from './shop/Account.jsx';
import SellerLayout from './seller/Layout.jsx';
import Dashboard from './seller/Dashboard.jsx';
import { SellerProducts, ProductEdit } from './seller/Products.jsx';
import Inventory from './seller/Inventory.jsx';
import SellerOrders from './seller/Orders.jsx';
import Movements from './seller/Movements.jsx';
import Settings from './seller/Settings.jsx';
import { useAuth } from './lib.jsx';
import { Spinner } from './ui.jsx';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function RequireSupplier() {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to={'/login?next=' + encodeURIComponent(loc.pathname)} replace />;
  if (user.role !== 'supplier') return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<ShopLayout />}>
          <Route index element={<Home />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="c/:slug" element={<Catalog />} />
          <Route path="p/:id" element={<Product />} />
          <Route path="s/:slug" element={<StorePage />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="register" element={<Auth mode="register" />} />
          <Route path="orders" element={<MyOrders />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<div className="wrap"><h1 style={{ margin: '60px 0' }}>Sahifa topilmadi</h1></div>} />
        </Route>
        <Route path="seller" element={<RequireSupplier />}>
          <Route element={<SellerLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="products/new" element={<ProductEdit />} />
            <Route path="products/:id" element={<ProductEdit />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="orders" element={<SellerOrders />} />
            <Route path="movements" element={<Movements />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
