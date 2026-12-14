import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ---------- API ---------- */
const TOKEN_KEY = 'ombor_token';
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* xotira yopiq */ } },
};

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = ls.get(TOKEN_KEY, null);
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch('/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || 'Server bilan bog\'lanib bo\'lmadi');
    e.status = res.status;
    throw e;
  }
  return data;
}

/** GET so'rov: { data, loading, error, reload } */
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: !!path, error: null });
  const load = useCallback(() => {
    if (!path) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
  }, [path]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

/* ---------- Formatlash ---------- */
export const som = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ /g, ' ') + ' so\'m';
export const num = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ /g, ' ');
export const date = (d) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const dateTime = (d) => {
  const x = new Date(d);
  const t = x.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  if (x.toDateString() === today.toDateString()) return 'Bugun, ' + t;
  const y = new Date(today); y.setDate(y.getDate() - 1);
  if (x.toDateString() === y.toDateString()) return 'Kecha, ' + t;
  return date(d) + ', ' + t;
};
export const discount = (p) => (p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0);

export const SEASONS = {
  qish: { name: 'Qish', color: 'var(--qish)' },
  bahor: { name: 'Bahor', color: 'var(--bahor)' },
  yoz: { name: 'Yoz', color: 'var(--yoz)' },
  kuz: { name: 'Kuz', color: 'var(--kuz)' },
  all: { name: 'Mavsumsiz', color: 'var(--mute)' },
};
export const ORDER_STATUS = {
  new: { name: 'Yangi', cls: 'acc' },
  confirmed: { name: 'Tasdiqlandi', cls: 'warn' },
  shipped: { name: 'Yo\'lda', cls: 'ink' },
  delivered: { name: 'Yetkazildi', cls: 'ok' },
  cancelled: { name: 'Bekor qilindi', cls: 'bad' },
};

/* ---------- Toast ---------- */
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((text, type = 'ok') => {
    const id = Math.random();
    setList((l) => [...l, { id, text, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- Auth ---------- */
const AuthCtx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => ls.get('ombor_user', null));
  const [ready, setReady] = useState(!ls.get(TOKEN_KEY, null));

  useEffect(() => {
    if (!ls.get(TOKEN_KEY, null)) return;
    api('/auth/me')
      .then(({ user }) => { setUser(user); ls.set('ombor_user', user); })
      .catch((e) => { if (e.status === 401) { ls.set(TOKEN_KEY, null); ls.set('ombor_user', null); setUser(null); } })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(() => ({
    user, ready,
    async login(phone, password) {
      const r = await api('/auth/login', { method: 'POST', body: { phone, password } });
      ls.set(TOKEN_KEY, r.token); ls.set('ombor_user', r.user); setUser(r.user);
      return r.user;
    },
    async register(body) {
      const r = await api('/auth/register', { method: 'POST', body });
      ls.set(TOKEN_KEY, r.token); ls.set('ombor_user', r.user); setUser(r.user);
      return r.user;
    },
    logout() { ls.set(TOKEN_KEY, null); ls.set('ombor_user', null); setUser(null); },
  }), [user, ready]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

/* ---------- Savat ---------- */
const CartCtx = createContext(null);
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => ls.get('ombor_cart', []));
  useEffect(() => ls.set('ombor_cart', items), [items]);
  const value = useMemo(() => ({
    items,
    count: items.reduce((a, i) => a + i.qty, 0),
    total: items.reduce((a, i) => a + i.qty * i.price, 0),
    add(line) {
      setItems((list) => {
        const found = list.find((i) => i.variantId === line.variantId);
        if (found) return list.map((i) => i.variantId === line.variantId ? { ...i, qty: Math.min(i.qty + line.qty, line.stock), stock: line.stock } : i);
        return [...list, { ...line, qty: Math.min(line.qty, line.stock) }];
      });
    },
    setQty(variantId, qty) { setItems((l) => l.map((i) => i.variantId === variantId ? { ...i, qty: Math.max(1, Math.min(qty, i.stock || qty)) } : i)); },
    remove(variantId) { setItems((l) => l.filter((i) => i.variantId !== variantId)); },
    clear() { setItems([]); },
  }), [items]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
export const useCart = () => useContext(CartCtx);

/* ---------- Sevimlilar (serverda, mehmon uchun brauzerda) ---------- */
const FavCtx = createContext(null);
export function FavProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState(() => new Set(ls.get('ombor_fav', [])));
  useEffect(() => {
    if (!user) return;
    api('/favorites').then((rows) => setIds(new Set(rows.map((r) => r.id)))).catch(() => {});
  }, [user]);
  useEffect(() => { if (!user) ls.set('ombor_fav', [...ids]); }, [ids, user]);
  const value = useMemo(() => ({
    has: (id) => ids.has(id),
    async toggle(id) {
      const on = ids.has(id);
      setIds((s) => { const n = new Set(s); on ? n.delete(id) : n.add(id); return n; });
      if (user) await api('/favorites/' + id, { method: on ? 'DELETE' : 'POST' }).catch(() => {});
      return !on;
    },
    ids,
  }), [ids, user]);
  return <FavCtx.Provider value={value}>{children}</FavCtx.Provider>;
}
export const useFav = () => useContext(FavCtx);
