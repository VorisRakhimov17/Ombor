import './env.js';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { optionalAuth, requireAuth } from './auth.js';
import { HttpError } from './util.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import orderRoutes, { favorites } from './routes/orders.js';
import supplierRoutes from './routes/supplier.js';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('Production rejimida JWT_SECRET majburiy.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback'); // Nginx orqasida
// Productionda sayt shu serverning o'zidan beriladi; tashqaridan faqat mobil ilova (Capacitor) murojaat qiladi.
// Kirish Bearer token bilan (cookie yo'q), shuning uchun bu manzillarga ruxsat xavfsiz.
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost'];
app.use(cors(process.env.NODE_ENV === 'production' ? { origin: APP_ORIGINS, maxAge: 86400 } : {}));
app.use(express.json({ limit: '1mb' }));

const uploads = fileURLToPath(new URL('../uploads/', import.meta.url));
app.use('/uploads', express.static(uploads, { maxAge: '30d' }));

// Android ilova fayli va uning versiyasi (deploy/ilova.sh joylaydi)
app.use('/ilova', express.static(fileURLToPath(new URL('../ilova/', import.meta.url)), { setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));
app.use('/ilova', (_req, res) => res.status(404).json({ error: 'Ilova hali joylanmagan' }));

app.use('/api', optionalAuth);
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
// Marketplace (xaridorlar uchun katalog va buyurtmalar) hozircha o'chiq — tizim faqat ombor.
// Qayta yoqish: server/.env da SHOP_ENABLED=true
if (process.env.SHOP_ENABLED === 'true') {
  app.use('/api', catalogRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/favorites', favorites);
} else {
  // Kategoriyalar mahsulot formasi uchun kerak — faqat tizimga kirganlarga
  app.use('/api', (req, res, next) =>
    req.method === 'GET' && req.path === '/categories' ? requireAuth(req, res, () => catalogRoutes(req, res, next)) : next());
}
app.use('/api/supplier', supplierRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Topilmadi' }));

// Production: tayyor frontendni shu server beradi
const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(dist + 'index.html'));
}

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Rasm 5 MB dan katta' });
  console.error(err);
  res.status(500).json({ error: 'Serverda xatolik' });
});

const port = Number(process.env.PORT) || 4000;
const host = process.env.HOST || '127.0.0.1'; // tashqaridan faqat Nginx orqali
app.listen(port, host, () => console.log(`API: http://${host}:${port}`));
