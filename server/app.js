import express from 'express';
import path from 'node:path';
import { createHash, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getLeadsCollection, getInterestCollection } from '../lib/mongo.js';
import { buildLeadDoc, buildTick } from '../lib/leads.js';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', xml: 'application/xml', txt: 'text/plain', svg: 'image/svg+xml' };

const digest = (s) => createHash('sha256').update(String(s)).digest();
const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error(`${req.method} ${req.path} failed:`, err);
  res.status(500).json({ ok: false, error: 'Server error.' });
});

// At most `max` calls per address in `ms`. Held in memory: enough to stop a stuck script or a bored bot.
function limit(max, ms) {
  let hits = new Map(), since = Date.now();
  return (req, res, next) => {
    if (Date.now() - since > ms) { hits = new Map(); since = Date.now(); }
    const n = (hits.get(req.ip) || 0) + 1; hits.set(req.ip, n);
    if (n > max) return res.status(429).json({ ok: false, error: 'Too many requests. Try again in a few minutes.' });
    next();
  };
}

// The answers hold names and emails, so without ADMIN_TOKEN on the server nobody can read them here.
function admin(req, res, next) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return res.status(503).json({ ok: false, error: 'ADMIN_TOKEN is not set on the server.' });
  if (!timingSafeEqual(digest(req.get('x-admin-token') || ''), digest(token))) return res.status(401).json({ ok: false, error: 'Wrong token.' });
  res.set('Cache-Control', 'no-store');
  next();
}

export function createApp({ dist = DIST, leads = getLeadsCollection, interest = getInterestCollection } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' }); next(); });

  const api = express.Router();
  api.use(express.json({ limit: '32kb' }));
  api.get('/health', (_req, res) => res.json({ ok: true }));

  api.post('/leads', limit(30, 10 * 60e3), wrap(async (req, res) => {
    if (req.body?.website) return res.status(201).json({ ok: true }); // the hidden field: only bots fill it in
    const { doc, error } = buildLeadDoc(req.body, req.get('user-agent'));
    if (error) return res.status(400).json({ ok: false, error });
    await (await leads()).insertOne(doc);
    res.status(201).json({ ok: true });
  }));

  api.post('/interest', limit(120, 10 * 60e3), wrap(async (req, res) => {
    const tick = buildTick(req.body);
    if (!tick) return res.status(400).json({ ok: false });
    await (await interest()).updateOne({ _id: `${tick.day}|${tick.type}|${tick.tour}` }, { $set: tick, $inc: { n: 1 } }, { upsert: true });
    res.status(204).end();
  }));

  api.get('/leads', limit(60, 10 * 60e3), admin, wrap(async (_req, res) => {
    const items = await (await leads()).find().sort({ createdAt: -1 }).limit(2000).toArray();
    res.json({ ok: true, count: items.length, items });
  }));
  api.get('/interest', limit(60, 10 * 60e3), admin, wrap(async (_req, res) => {
    const items = await (await interest()).aggregate([{ $group: { _id: { type: '$type', tour: '$tour' }, n: { $sum: '$n' } } }]).toArray();
    res.json({ ok: true, items: items.map((i) => ({ ...i._id, n: i.n })) });
  }));
  api.use((_req, res) => res.status(404).json({ ok: false, error: 'Not found.' }));
  api.use((err, _req, res, _next) => res.status(err.status || 500).json({ ok: false, error: 'Bad request.' }));
  app.use('/api', api);

  // Text files were compressed at build time: hand out the .br or .gz copy when the browser takes it
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let p; try { p = decodeURIComponent(req.path); } catch { return res.status(400).end(); }
    if (/\.(br|gz)$/.test(p)) return res.status(404).end();
    if (p.endsWith('/')) p += 'index.html';
    const type = TYPES[p.split('.').pop()], file = path.join(dist, p);
    res.locals.fresh = !!req.query.v && /^\/[mt]\//.test(p);
    if (!type || !file.startsWith(dist + path.sep)) return next();
    const enc = req.acceptsEncodings('br') || req.acceptsEncodings('gzip'), ext = { br: '.br', gzip: '.gz' }[enc];
    res.vary('Accept-Encoding');
    if (!ext || !existsSync(file + ext)) return next();
    req.url = p + ext;
    res.locals.head = { 'Content-Encoding': enc, 'Content-Type': `${type}; charset=utf-8` };
    next();
  });
  app.use(express.static(dist, {
    setHeaders(res, file) {
      if (res.locals.head) res.set(res.locals.head);
      if (file.includes(`${path.sep}admin${path.sep}`)) res.set('X-Robots-Tag', 'noindex');
      // Versioned 3D files never change; pages and scripts are checked every time; pictures once a day
      res.set('Cache-Control', res.locals.fresh ? 'public, max-age=31536000, immutable' : /\.(webp|jpg|png)$/.test(file) ? 'public, max-age=86400' : 'no-cache');
    },
  }));
  app.use((req, res) => (path.extname(req.path) || req.method !== 'GET' ? res.status(404).type('txt').send('Not found') : res.redirect(302, '/')));
  return app;
}
