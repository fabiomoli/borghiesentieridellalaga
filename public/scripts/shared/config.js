export const SITE = {
  nome: 'Borghi e Sentieri della Laga ODV',
  nomeBreve: 'Borghi e Sentieri della Laga OdV',
  base: 'https://www.borghiesentieridellalaga.it',
  magazine: 'https://magazine.borghiesentieridellalaga.it',
  logo: 'https://res.cloudinary.com/diqe1lbox/image/upload/v1796642584/Logo_organizzazione_Borghi_e_sentieri_v5eclq.webp',
  immagineDefault: 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg',
  headerPanorama: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&q=80&auto=format&fit=crop',
  sitoHome: '/',
};

export const SUPABASE_URL = 'https://qzmhvuctgjvvqtybxmzo.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y';

export const BLOG_TIPO = {
  "FESTIVAL 2026 L'AQUILA": 'eventi',
  'FESTIVAL 2026 TERAMO': 'eventi',
  'FESTIVAL 2026 RIETI': 'eventi',
  'FESTIVAL 2026 ASCOLI PICENO': 'eventi',
  'FESTIVAL 2026 FUORI ZONA': 'eventi',
  'FESTIVAL EVENTI ONLINE': 'eventi',
  'EVENTI': 'eventi',
  'FESTIVAL 2026 BLOG': 'articoli',
  'CRONACHE DALLA LAGA': 'articoli',
  'BLOG': 'articoli',
  'PUBBLICAZIONI': 'pubblicazioni'
};

export const TIPO_DEFAULT = 'articoli';
export const TIPI = ['eventi', 'articoli', 'pubblicazioni'];

// ── Costanti invarianti (uguali su tutte le pagine) ──
export const CATEGORY_COLORS = new Map([
  ["FESTIVAL 2026 L'AQUILA", "#D6EAF8"],
  ["FESTIVAL 2026 TERAMO", "#C8E6C9"],
  ["FESTIVAL 2026 RIETI", "#FCF3CF"],
  ["FESTIVAL 2026 ASCOLI PICENO", "#FADBD8"],
  ["FESTIVAL EVENTI ONLINE", "#E8DAEF"],
  ["PRESIDI CULTURALI EVENTI", "#F2D6FF"],
  ["FESTIVAL 2026 BLOG", "#FDEBD0"],
  ["EVENTI", "#AED6F1"],
  ["BLOG", "#E5D5C0"],
  ["PUBBLICAZIONI", "#FFE0B2"],
  ["RASSEGNA STAMPA", "#D7BDE2"],
]);
export const MENU = [
  { label: 'Home', path: '/' },
  { label: 'Chi siamo', path: '/chi-siamo/', figli: [
    { label: "L'impatto delle nostre azioni", path: '/impatto-delle-nostre-azioni/' },
    { label: 'I nostri progetti', path: '/i-nostri-progetti/' },
    { label: 'I nostri riconoscimenti', path: '/i-nostri-riconoscimenti/' }
  ] },
  { label: 'Contatti', path: '/contatti/' },
  { label: 'Donazioni', path: '/donazioni/' },
  { label: 'Festival Culturale dei Borghi Rurali della Laga', path: '/festival-culturale-dei-borghi-rurali-della-laga/', figli: [
    { label: 'Eventi 2026', path: '/eventi-2026/' },
    { label: 'Le Edizioni del Festival', path: '/le-edizioni-del-festival/' }
  ] },
  { label: 'Osservatorio di Prossimità', path: '/osservatorio-di-prossimita/' },
  { label: 'Osservatorio Editoriale', path: '/osservatorio-editoriale/', figli: [
    { label: 'Opere e biblioteche per località', path: '/opere-per-localita/' },
    { label: 'Visita le biblioteche dei Monti della Laga', path: '/visita-le-biblioteche-dei-monti-della-laga/' }
  ] },
  { label: 'La Laga racconta', path: '/la-laga-racconta/' },
  { label: 'Blog', path: '/blog/' },
  { label: 'Ufficio Stampa', path: '/ufficio-stampa/', figli: [
    { label: 'Cronache dalla Laga', path: '/cronache-dalla-laga/' },
    { label: 'La rivista Radici', path: '/la-rivista-radici/' }
  ] },
  { label: 'Comuni e frazioni', path: '/comuni-e-frazioni2/' },
  { label: 'Galleria foto e video', path: '/galleria-foto-e-video/' }
];
export const MENU_SITO = [
  { label: 'Home', href: '/' },
  { label: 'Chi siamo', href: '/chi-siamo/', figli: [
    { label: "L'impatto delle nostre azioni", href: '/impatto-delle-nostre-azioni/' },
    { label: 'I nostri progetti', href: '/i-nostri-progetti/' },
    { label: 'I nostri riconoscimenti', href: '/i-nostri-riconoscimenti/' },
    { label: 'Oltre il sentiero', href: '/oltre-il-sentiero-turismo-lento-e-rigenerazione/' }
  ]},
  { label: 'Contatti', href: '/contatti/' },
  { label: 'Donazioni', href: '/donazioni/' },
  { label: 'Festival Culturale dei Borghi Rurali della Laga', href: '/festival-culturale-dei-borghi-rurali-della-laga/', figli: [
    { label: 'Eventi 2026', href: '/eventi-2026/' },
    { label: 'Le Edizioni del Festival', href: '/le-edizioni-del-festival/' }
  ]},
  { label: 'Osservatorio di Prossimità', href: '/osservatorio-di-prossimita/' },
  { label: 'Osservatorio Editoriale', href: '/osservatorio/', figli: [
    { label: 'Opere e biblioteche per località', href: '/opere-per-localita/' },
    { label: 'Visita le biblioteche dei Monti della Laga', href: '/visita-le-biblioteche-dei-monti-della-laga/' }
  ]},
  { label: 'La Laga racconta', href: '/la-laga-racconta/' },
  { label: 'Blog', href: '/blog/' },
  { label: 'Ufficio Stampa', href: '/ufficio-stampa/', figli: [
    { label: 'Cronache dalla Laga', href: '/cronache-dalla-laga/' },
    { label: 'La rivista Radici', href: '/la-rivista-radici/' }
  ]},
  { label: 'Comuni e frazioni', href: '/comuni-e-frazioni2/' },
  { label: 'Galleria foto e video', href: '/galleria-foto-e-video/' }
];