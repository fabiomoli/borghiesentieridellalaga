import { onRequest } from '../functions/[[path]].js';
import { TIPI } from '../lib/config.js';
import osservatorio from './osservatorio.js';    // ← NUOVO

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // ─── Osservatorio + API firma Cloudinary ───
    if (url.pathname.startsWith('/osservatorio') ||
        url.pathname.startsWith('/api/')) {
      return osservatorio.handle(request, env, ctx);
    }

    // ─── Magazine (invariato) ───
    const primo = url.pathname.split('/').filter(Boolean)[0];
    if (primo && TIPI.indexOf(primo) >= 0) {
      return onRequest({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    return env.ASSETS.fetch(request);
  }
};