import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buzz } from './native.js';

/* ---------- API ---------- */
const TOKEN_KEY = 'ombor_token';
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* xotira yopiq */ } },
};

// Saytda bo'sh (server bilan bir manzil), mobil ilovada — https://levyonok.uz (.env.app)
export const API_BASE = import.meta.env.VITE_API_BASE || '';
/** Serverdagi rasm yo'li: ilovada to'liq manzil kerak */
export const asset = (src) => (src && src.startsWith('/uploads/') ? API_BASE + src : src);

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = ls.get(TOKEN_KEY, null);
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API_BASE + '/api' + path, {
      method, headers, body: form || (body ? JSON.stringify(body) : undefined),
      // Zaif internetda o'qish so'rovi osilib qolmasin. Yozish so'rovini uzmaymiz — natijasi noma'lum qoladi.
      signal: method === 'GET' ? AbortSignal.timeout?.(20000) : undefined,
    });
  } catch { throw new Error('Internet aloqasi yo\'q. Ulanishni tekshirib, qayta urinib ko\'ring.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || 'Server bilan bog\'lanib bo\'lmadi');
    e.status = res.status;
    throw e;
  }
  return data;
}

const LIVE_MS = 20000;
/** Bir amalga bitta kalit: aloqa uzilib qayta yuborilsa, server ikkinchi marta yozmaydi */
export const newOpId = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);

/** GET so'rov: { data, loading, error, reload }.
 *  live: sayt va ilova bir xil ko'rsatib tursin — sahifa ochiq turganda va unga qaytganda jimgina yangilanadi */
export function useApi(path, { live = false } = {}) {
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
  useEffect(() => {
    if (!live || !path) return;
    let alive = true, busy = false;
    const refresh = () => {
      if (busy || document.hidden) return;
      busy = true;
      api(path).then((data) => alive && setState({ data, loading: false, error: null })).catch(() => {}).finally(() => { busy = false; });
    };
    const t = setInterval(refresh, LIVE_MS);
    const evs = [[document, 'visibilitychange'], [window, 'online'], [window, 'app-resume']];
    evs.forEach(([el, e]) => el.addEventListener(e, refresh));
    return () => { alive = false; clearInterval(t); evs.forEach(([el, e]) => el.removeEventListener(e, refresh)); };
  }, [path, live]);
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
    buzz(type !== 'bad');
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
    async remove(password) { await api('/auth/me', { method: 'DELETE', body: { password } }); ls.set(TOKEN_KEY, null); ls.set('ombor_user', null); setUser(null); },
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

/* ---------- Rasmni yuklashdan oldin kichraytirish (telefon kamerasi 5 MB dan katta rasm beradi) ---------- */
export async function shrinkImage(file, max = 1600) {
  if (file.size < 600 * 1024 && /^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    return blob ? new File([blob], 'rasm.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

/** Rasmlarni kichraytirib serverga yuklaydi, manzillarini qaytaradi */
export async function uploadImages(files) {
  const fd = new FormData();
  for (const f of files) fd.append('images', await shrinkImage(f));
  const { urls } = await api('/supplier/upload', { method: 'POST', form: fd });
  if (!urls.length) throw new Error('Bu formatdagi rasm qabul qilinmaydi (JPG, PNG yoki WEBP kerak)');
  return urls;
}

/* ---------- Telefon ekranimi (sodda ko'rinish) ---------- */
const PHONE = '(max-width: 900px)';
export function useIsPhone() {
  const [on, setOn] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return on;
}
