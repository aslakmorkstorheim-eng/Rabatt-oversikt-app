import type { Kilde } from './samle.ts';

// Slik legger du til en kilde: finn siden som lister fordelene, og skriv et mønster som treffer
// adressene til hver fordel. Kjør så «npm run hent» og se over resultatet i data/rabatter.json.
export const kilder: Kilde[] = [
  {
    program: { id: 'naf', navn: 'NAF', type: 'medlemskap', url: 'https://www.naf.no/medlemskap/medlemsfordeler' },
    // Oversiktssiden fyller inn rabattene med JavaScript, så lenkene hentes fra nettstedskartet.
    start: ['https://www.naf.no/sitemap.xml'],
    lenke: /^\/medlemskap\/medlemsfordeler\/[^/]+$/,
    // Kredittkortet NAF Xtra er avviklet, men omtales fortsatt i noen ingresser.
    utelat: /\/naf-xtra$/,
    utdatert: /NAF Xtra/i,
  },
  {
    program: { id: 'obos', navn: 'OBOS', type: 'medlemskap', url: 'https://www.obos.no/medlem/medlemsfordeler' },
    // Forsiden viser et tilfeldig utvalg som skifter. Kategorisidene har alle fordelene.
    start: ['https://www.obos.no/medlem/medlemsfordeler', 'https://www.obos.no/medlem/medlemsfordeler/aktuelle-fordeler'],
    oversikter: /^\/medlem\/medlemsfordeler\/kategori\/[^/]+$/,
    lenke: /^\/medlem\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(aktuelle-fordeler|kalender|julekalender-[^/]+)$/,
  },
  {
    program: { id: 'lofavor', navn: 'LOfavør', type: 'fagforening', url: 'https://www.lofavor.no' },
    start: ['https://www.lofavor.no/'],
    lenke: /^\/(ferie-og-fritid|ferie-og-opplevelser|hus-og-hjem)\/[^/]+$/,
  },
];
