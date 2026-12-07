# magazine.borghiesentieridellalaga.it

Pagine dinamiche per SEO (Cloudflare Pages + Functions), dati da Supabase.

## Struttura
- `functions/[[path]].js`  pagina `/eventi|articoli|pubblicazioni/<slug>`: 404 vero, redirect 301 se il tipo non coincide, cache 5 minuti
- `lib/config.js`          sito, chiave pubblica Supabase, mappa blog -> tipo, menu
- `lib/supabase.js`        lettura da `pagine` e `links`
- `lib/layout.js`          HTML completo: title, description, canonical, Open Graph, JSON-LD, sidebar, hero, contenuto
- `public/css/`            style.css e generatoreBlog.css del sito
- `public/robots.txt`

## Impostazioni Cloudflare Pages
- Framework preset: None
- Build command: (vuoto)
- Build output directory: public

## Da completare
- `SITE.logo` in `lib/config.js` (URL pubblico del logo)
- sitemap.xml e pagina indice (prossimo blocco)
