// lib/errori.js
// Gestione centralizzata degli errori per Cloudflare Pages Functions.

export function analizzaErrore(e) {
  const base = {
    messaggio: 'Errore sconosciuto',
    funzione: '',
    file: '',
    linea: '',
    colonna: '',
    stack: '',
    modulo: '',
    query: '',
    causa: null
  };
  if (!e) return base;
  if (typeof e === 'string') { base.messaggio = e; return base; }

  base.messaggio = e.message || String(e);
  base.stack = e.stack || '';
  base.modulo  = e.modulo || '';
  base.query   = e.query  || '';
  if (e.cause) { try { base.causa = analizzaErrore(e.cause); } catch (_) {} }

  // Frame tipo: "    at nomeFunzione (file:///...:linea:colonna)"
  const righe = base.stack.split('\n').slice(1);
  for (const riga of righe) {
    const m = riga.match(/^\s*at\s+(?:async\s+)?(?:(.+?)\s+\()?((?:file|https?):[^)]+?):(\d+):(\d+)\)?\s*$/);
    if (!m) continue;
    base.funzione = m[1] || '(anonima)';
    base.file     = m[2];
    base.linea    = m[3];
    base.colonna  = m[4];
    break;
  }
  return base;
}

export function rispostaErrore(e, request, opts) {
  opts = opts || {};
  const status   = opts.status || 500;
  const contesto = opts.contesto || '';
  const info     = analizzaErrore(e);

  // Log strutturato: una riga JSON, filtrabile in Cloudflare Observability
  console.error('[errore]', JSON.stringify({
    timestamp: new Date().toISOString(),
    url:       request ? request.url : '',
    contesto,
    messaggio: info.messaggio,
    modulo:    info.modulo,
    funzione:  info.funzione,
    file:      info.file,
    linea:     info.linea,
    colonna:   info.colonna,
    query:     info.query,
    stack:     info.stack
  }));

  const url   = request ? new URL(request.url) : null;
  const host  = url ? url.hostname : '';
  const isDev = /(^|\.)pages\.dev$/.test(host) || host === 'localhost' || host === '127.0.0.1';
  const debug = (url && url.searchParams.has('debug'))
    || isDev
    || (opts.env && (opts.env.DEBUG === '1' || opts.env.ENVIRONMENT === 'development'));

  if (!debug) {
    return new Response('Errore temporaneo, riprova tra poco.', {
      status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const stackHtml = esc(info.stack || '(nessuno stack)');

  const html = `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Errore</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;background:#f5f7fa;color:#1a202c;margin:0;padding:24px;}
.box{max-width:960px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,.05);}
h1{font-size:18px;margin:0 0 12px;}
.msg{background:#fff5f5;border-left:4px solid #c53030;padding:10px 14px;margin-bottom:16px;font-weight:600;color:#c53030;border-radius:0 6px 6px 0;}
.kv{display:grid;grid-template-columns:120px 1fr;gap:6px 12px;font-size:13px;margin-bottom:16px;}
.kv .k{color:#718096;text-transform:uppercase;font-size:11px;letter-spacing:.05em;font-weight:600;}
.kv .v{word-break:break-word;}
pre{background:#1a202c;color:#e2e8f0;padding:12px;border-radius:6px;font-size:12px;overflow:auto;line-height:1.5;}
h2{font-size:13px;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.05em;color:#718096;}
code{background:#edf2f7;padding:1px 5px;border-radius:3px;font-size:12px;}
</style></head><body><div class="box">
<h1>Errore (debug)</h1>
<div class="msg">${esc(info.messaggio)}</div>
<div class="kv">
  ${info.modulo   ? `<div class="k">Modulo</div><div class="v"><code>${esc(info.modulo)}</code></div>` : ''}
  ${info.funzione ? `<div class="k">Funzione</div><div class="v"><code>${esc(info.funzione)}</code></div>` : ''}
  ${info.file     ? `<div class="k">File</div><div class="v"><code>${esc(info.file)}</code></div>` : ''}
  ${info.linea    ? `<div class="k">Linea</div><div class="v">${esc(info.linea)}:${esc(info.colonna)}</div>` : ''}
  ${info.query    ? `<div class="k">Query</div><div class="v"><code>${esc(info.query)}</code></div>` : ''}
  ${contesto      ? `<div class="k">Contesto</div><div class="v"><code>${esc(contesto)}</code></div>` : ''}
  <div class="k">URL</div><div class="v"><code>${esc(request ? request.url : '')}</code></div>
</div>
${info.causa ? `<h2>Causa</h2><pre>${esc(info.causa.stack || info.causa.messaggio)}</pre>` : ''}
<h2>Stack completo</h2>
<pre>${stackHtml}</pre>
</div></body></html>`;

  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}