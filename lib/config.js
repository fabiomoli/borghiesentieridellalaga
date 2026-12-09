export const SITE = {
  nome: 'Borghi e Sentieri della Laga ODV',
  nomeBreve: 'Borghi e Sentieri della Laga',
  base: 'https://www.borghiesentieridellalaga.it',
  magazine: 'https://magazine.borghiesentieridellalaga.it',
  logo: 'https://res.cloudinary.com/diqe1lbox/image/upload/v1796642584/Logo_organizzazione_Borghi_e_sentieri_v5eclq.webp',
  immagineDefault: 'https://d36e19f3cf.clvaw-cdnwnd.com/3408f0aa35056903a1a5ba3b8f240cca/200001270-7e8da7e8dc/700/chsiamo.jpeg?ph=d36e19f3cf',
  // Panorama editoriale per l'header del magazine (placeholder: sostituisci con un'immagine tua)
  headerPanorama: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&q=80&auto=format&fit=crop'
};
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
