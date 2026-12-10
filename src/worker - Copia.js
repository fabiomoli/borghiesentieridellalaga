import { onRequest } from '../functions/[[path]].js';
import { TIPI } from '../lib/config.js';

export default {
  async fetch(request, env, ctx) {
    const primo = new URL(request.url).pathname.split('/').filter(Boolean)[0];
    if (primo && TIPI.indexOf(primo) >= 0) {
      return onRequest({ request: request, waitUntil: function (p) { ctx.waitUntil(p); } });
    }
    return env.ASSETS.fetch(request);
  }
};
