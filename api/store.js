// Guarda y lee los datos de la tienda (productos, precios, textos) en Vercel Blob.
import { put, list, del } from '@vercel/blob';

const PREFIX = 'store/';
const KEEP = 15; // versiones anteriores que se guardan por si hay que volver atrás

const newestFirst = (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt);
const authorized = (request) => {
  const want = process.env.ADMIN_CODE || '';
  return want !== '' && (request.headers.get('x-admin-code') || '') === want;
};

async function handler(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      if (request.method === 'GET') return Response.json(null, { headers: { 'cache-control': 'no-store' } });
      return Response.json({ error: 'no_blob_store' }, { status: 503 });
    }
    if (request.method === 'GET') {
      const { blobs } = await list({ prefix: PREFIX, limit: 1000, abortSignal: AbortSignal.timeout(5000) });
      if (!blobs.length) return Response.json(null, { headers: { 'cache-control': 'no-store' } });
      blobs.sort(newestFirst);
      const r = await fetch(blobs[0].url, { cache: 'no-store' });
      if (!r.ok) return Response.json(null, { headers: { 'cache-control': 'no-store' } });
      return new Response(await r.text(), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      });
    }

    if (request.method === 'POST') {
      if (!authorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401 });
      const text = await request.text();
      let data;
      try { data = JSON.parse(text); } catch { return Response.json({ error: 'bad_json' }, { status: 400 }); }
      if (!data || !Array.isArray(data.products) || !data.settings) {
        return Response.json({ error: 'bad_store' }, { status: 400 });
      }
      const saved = await put(`${PREFIX}store-${Date.now()}.json`, text, {
        access: 'public',
        addRandomSuffix: true,
        contentType: 'application/json',
      });
      try {
        const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
        const old = blobs.sort(newestFirst).slice(KEEP).map((b) => b.url);
        if (old.length) await del(old);
      } catch { /* limpiar versiones viejas no es crítico */ }
      return Response.json({ ok: true, url: saved.url });
    }

    return new Response('Method not allowed', { status: 405 });
  } catch (e) {
    return Response.json({ error: String((e && e.message) || e) }, { status: 500 });
  }
}

// Vercel usa estas exportaciones (formato estándar de la web).
export const GET = handler;
export const POST = handler;
