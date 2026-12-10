export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const publicId = body.public_id;
    if (!publicId) return new Response(JSON.stringify({ error: 'public_id mancante' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    const ts = Math.floor(Date.now() / 1000);
    const toSign = `public_id=${publicId}&timestamp=${ts}${env.CLD_API_SECRET}`;
    const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(toSign));
    const sig = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');

    return new Response(JSON.stringify({ signature: sig, timestamp: ts, api_key: env.CLD_API_KEY }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}