// Спільне збереження між пристроями. Дані лежать у Netlify Blobs під хешем таємного коду.
// GET  /api/sync  (x-code)                     -> { docs }
// POST /api/sync  (x-code) { create: true }    -> створити порожній запис
// POST /api/sync  (x-code) { id, data | null } -> записати або видалити один документ
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const config = { path: '/api/sync' };

const CODE = /^[a-z2-9]{16}$/;
const ID = /^(p-\d{1,16}|f-\d{1,16}[krs]|s-col|s-learn)$/;
const MAX_BODY = 64 * 1024;
const MAX_TOTAL = 2 * 1024 * 1024;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export default async (req) => {
  const code = req.headers.get('x-code') || '';
  if (!CODE.test(code)) return json({ error: 'code' }, 400);
  const key = createHash('sha256').update(code).digest('hex');
  const store = getStore({ name: 'mozaika', consistency: 'strong' });

  if (req.method === 'GET') {
    const doc = await store.get(key, { type: 'json' });
    return doc ? json(doc) : json({ error: 'none' }, 404);
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: 'size' }, 413);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'json' }, 400);
  }
  if (body?.create) {
    await store.setJSON(key, { docs: {} }, { onlyIfNew: true });
    return json({ ok: true });
  }
  const { id, data } = body ?? {};
  const isObject = data && typeof data === 'object' && !Array.isArray(data);
  if (!ID.test(id || '') || (data !== null && !isObject)) return json({ error: 'body' }, 400);

  // Два пристрої можуть писати одночасно: перечитуємо й пробуємо ще раз, якщо запис змінився
  for (let i = 0; i < 6; i++) {
    const cur = await store.getWithMetadata(key, { type: 'json' });
    if (!cur) return json({ error: 'none' }, 404);
    const docs = { ...cur.data.docs };
    if (data === null) delete docs[id];
    else docs[id] = data;
    if (JSON.stringify(docs).length > MAX_TOTAL) return json({ error: 'full' }, 413);
    const { modified } = await store.setJSON(key, { docs }, { onlyIfMatch: cur.etag });
    if (modified) return json({ ok: true });
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  return json({ error: 'busy' }, 503);
};
