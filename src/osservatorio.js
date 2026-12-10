// ═══════════════════════════════════════════════════════════════
// Modulo Osservatorio per Cloudflare Worker
// - Serve gli HTML statici dell'osservatorio
// - Firma le richieste di destroy Cloudinary (senza esporre il secret)
// ═══════════════════════════════════════════════════════════════

export default {
  async handle(request, env, ctx) {
    const url = new URL(request.url);

    // ─── Firma Cloudinary (il client non ha più il secret) ───
    if (url.pathname === '/api/cloudinary-sign' && request.method === 'POST') {
      let body;
      try { body = await request.json(); }
      catch { return json({ error: 'JSON non valido' }, 400); }

      const publicId = (body && body.public_id) ? String(body.public_id).trim() : '';
      if (!publicId) return json({ error: 'public_id mancante' }, 400);
      if (!env.CLD_API_SECRET || !env.CLD_API_KEY) {
        return json({ error: 'secret Cloudinary non configurati' }, 500);
      }

      const ts     = Math.floor(Date.now() / 1000);
      const toSign = `public_id=${publicId}&timestamp=${ts}${env.CLD_API_SECRET}`;
      const hash   = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign));
      const sig    = Array.from(new Uint8Array(hash))
                        .map(b => b.toString(16).padStart(2, '0')).join('');

      return json({ signature: sig, timestamp: ts, api_key: env.CLD_API_KEY });
    }

    // ─── HTML statici da /public/osservatorio/ ───
		if (url.pathname === '/osservatorio' || url.pathname === '/osservatorio/') {
		  return serveAsset(env, 'osservatorio/osservatorio-visualizzazione-cloudflare.html');
		}
		if (url.pathname === '/osservatorio/gestione' ||
		    url.pathname === '/osservatorio/gestione/') {
		  return serveAsset(env, 'osservatorio/osservatorio-gestione-cloudflare.html');
		}

    return new Response('Not found', { status: 404 });
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

async function serveAsset(env, path) {
  const assetUrl = new URL('https://placeholder/' + path);
  const res = await env.ASSETS.fetch(assetUrl);
  if (!res.ok) {
    return new Response('Asset non trovato: ' + path, { status: 404 });
  }
  return new Response(res.body, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
}