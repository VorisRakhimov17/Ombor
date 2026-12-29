import { HttpError } from './util.js';

/** Urinishlarni cheklash (xotirada, server qayta yonsa — noldan): bir kalitga `ms` ichida `max` ta */
export function limiter(max, ms, message) {
  const hits = new Map(); // kalit → { n, until }
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.until <= t) hits.delete(k); }, 60000).unref();
  const get = (key) => { const v = hits.get(key); return v && v.until > Date.now() ? v : null; };
  return {
    check(key) { if ((get(key)?.n || 0) >= max) throw new HttpError(429, message); },
    hit(key, n = 1) { const v = get(key); if (v) v.n += n; else hits.set(key, { n, until: Date.now() + ms }); },
    reset(key) { hits.delete(key); },
  };
}
