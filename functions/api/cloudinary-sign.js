// POST /api/cloudinary-sign  { public_id }  ->  { signature, timestamp, api_key }
// Firma SOLO la cancellazione di file nelle cartelle consentite (quelle create da gestione.html).
const CARTELLE_CONSENTITE = ['segnalazioni/'];

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Solo richieste che arrivano dal nostro stesso sito (non è una protezione completa, ma blocca l'uso da altre pagine)
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'origine non consentita' }, 403);

  if (!env.CLD_API_SECRET || !env.CLD_API_KEY) return json({ error: 'configurazione mancante' }, 500);

  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'JSON non valido' }, 400); }

  const publicId = String((body && body.public_id) || '').trim();
  // '&' e caratteri di controllo vietati: altrimenti si potrebbero far firmare parametri aggiuntivi
  if (!publicId || publicId.length > 200 || /[&\u0000-\u001f]|\.\./.test(publicId)) return json({ error: 'public_id non valido' }, 400);
  if (!CARTELLE_CONSENTITE.some(function (c) { return publicId.indexOf(c) === 0; })) return json({ error: 'cartella non consentita' }, 403);

  const ts = Math.floor(Date.now() / 1000);
  const toSign = 'public_id=' + publicId + '&timestamp=' + ts + env.CLD_API_SECRET;
  const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign));
  const sig = Array.from(new Uint8Array(hash)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');

  return json({ signature: sig, timestamp: ts, api_key: env.CLD_API_KEY });
}