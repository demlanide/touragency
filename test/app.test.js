import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../server/app.js';
import { buildLeadDoc, buildTick } from '../lib/leads.js';

const saved = [], ticks = [];
const app = createApp({
  leads: async () => ({ insertOne: async (d) => { if (d.name === 'boom') throw new Error('db down'); saved.push(d); }, find: () => ({ sort: () => ({ limit: () => ({ toArray: async () => saved }) }) }) }),
  interest: async () => ({ updateOne: async (q) => ticks.push(q._id), aggregate: () => ({ toArray: async () => [] }) }),
});
const srv = app.listen(0); await once(srv, 'listening');
const at = `http://127.0.0.1:${srv.address().port}`;
const post = (u, b) => fetch(at + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
test.after(() => srv.close());

test('an answer is saved with its trip', async () => {
  const r = await post('/api/leads', { source: 'five-stans', tourId: 'pamir', tour: 'The Pamir Highway', dates: 'June', adults: 2, children: 0, price: 1980, name: ' Aida ', email: 'a@b.co', extra: { $gt: 1 } });
  assert.equal(r.status, 201);
  const d = saved.at(-1);
  assert.equal(d.name, 'Aida'); assert.equal(d.tourId, 'pamir'); assert.equal(d.adults, 2); assert.ok(!('extra' in d));
});
test('bad answers are refused and bots are ignored', async () => {
  const n = saved.length;
  assert.equal((await post('/api/leads', { name: 'A' })).status, 400);
  assert.equal((await post('/api/leads', { name: 'A', email: 'nope' })).status, 400);
  assert.equal((await post('/api/leads', { name: 'A', email: 'a@b.co', website: 'x' })).status, 201);
  assert.equal(saved.length, n);
});
test('a database failure is reported, not hidden', async () => assert.equal((await post('/api/leads', { name: 'boom', email: 'a@b.co' })).status, 500));
test('answers stay closed without the right token', async () => {
  delete process.env.ADMIN_TOKEN; assert.equal((await fetch(at + '/api/leads')).status, 503);
  process.env.ADMIN_TOKEN = 'secret'; assert.equal((await fetch(at + '/api/leads')).status, 401);
  assert.equal((await fetch(at + '/api/leads', { headers: { 'x-admin-token': 'secret' } })).status, 200);
});
test('ticks', async () => {
  assert.equal((await post('/api/interest', { type: 'open', tour: 'big' })).status, 204);
  assert.equal((await post('/api/interest', { type: 'open', tour: '$x' })).status, 400);
  assert.match(ticks[0], /^\d{4}-\d\d-\d\d\|open\|big$/); assert.equal(buildTick(null), null); assert.ok(buildLeadDoc(null).error);
});
test('files: compressed, cached by version, old addresses still work', async () => {
  const j = await fetch(at + '/m/horse.json?v=1', { headers: { 'accept-encoding': 'gzip, br' } }); assert.equal(j.status, 200); assert.equal(j.headers.get('content-encoding'), 'br'); assert.match(j.headers.get('cache-control'), /immutable/); await j.json();
  const h = await fetch(at + '/'); assert.match(h.headers.get('content-type'), /text\/html/); assert.equal(h.headers.get('cache-control'), 'no-cache'); assert.match(await h.text(), /Five Stans/);
  assert.equal((await fetch(at + '/almaty/things-to-do/')).status, 200);
  assert.equal((await fetch(at + '/m/none.json')).status, 404);
  assert.equal((await fetch(at + '/old-page', { redirect: 'manual' })).status, 302);
  assert.equal((await fetch(at + '/%2e%2e/%2e%2e/package.json')).status, 404);
});
