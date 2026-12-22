import type { Kilde } from './samle.ts';

// Slik legger du til en kilde. Velg formen som passer nettstedet:
// - «start» og «lenke»: hver fordel har sin egen side, og en oversikt lenker til dem.
// - «sider»: alle fordelene står på samme side, hver under sin overskrift.
// - «utdrag»: noen få faste fordeler midt i annen tekst, som på sidene til et kredittkort.
// Knytt kilden til et valg i kort.ts, kjør «npm run hent» og se over resultatet i data/rabatter.json.

const NORDEA = 'https://www.nordea.no/privat/vare-produkter/kredittkort/rabatter-med-nordea-mastercard.html';
const TRUMF = 'https://www.trumf.no/trumf-kredittkort/fordeler-med-trumf-kredittkort';
const COOP = 'https://www.coop.no/medlem/fordeler/coop-mastercard';
const SPAREBANK1_UNG = 'https://www.sparebank1.no/nb/bank/privat/daglig-bruk/kredittkort/mastercard-ung.html';

export const kilder: Kilde[] = [
  // Foreninger
  {
    program: { id: 'naf', navn: 'NAF', url: 'https://www.naf.no/medlemskap/medlemsfordeler' },
    // Oversiktssiden fyller inn rabattene med JavaScript, så lenkene hentes fra nettstedskartet.
    start: ['https://www.naf.no/sitemap.xml'],
    lenke: /^\/medlemskap\/medlemsfordeler\/[^/]+$/,
    // Kredittkortet NAF Xtra er avviklet, men omtales fortsatt på noen av sidene.
    // Kjøpekontrakten er ingen rabatt. Siden nevner bare rabatten på bilforsikring, som har sin egen side.
    utelat: /\/(naf-xtra|kjopekontrakt)$/,
    seBortFra: /NAF Xtra/i,
  },
  {
    program: { id: 'obos', navn: 'OBOS', url: 'https://www.obos.no/medlem/medlemsfordeler' },
    // Forsiden viser et tilfeldig utvalg som skifter. Kategorisidene har alle fordelene.
    start: ['https://www.obos.no/medlem/medlemsfordeler', 'https://www.obos.no/medlem/medlemsfordeler/aktuelle-fordeler'],
    oversikter: /^\/medlem\/medlemsfordeler\/kategori\/[^/]+$/,
    lenke: /^\/medlem\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(aktuelle-fordeler|kalender|julekalender-[^/]+)$/,
  },

  // Fagforeninger: felles avtaler for hovedorganisasjonene
  {
    program: { id: 'lofavor', navn: 'LOfavør', url: 'https://www.lofavor.no' },
    start: ['https://www.lofavor.no/'],
    lenke: /^\/(ferie-og-fritid|ferie-og-opplevelser|hus-og-hjem)\/[^/]+$/,
  },
  {
    program: { id: 'ys', navn: 'YS Fordel', url: 'https://ys.no/medlemsfordeler/' },
    sider: ['https://ys.no/medlemsfordeler/'],
    område: '.fordeler-card',
  },
  {
    program: { id: 'unio', navn: 'Unio', url: 'https://www.unio.no/medlemsprodukter/' },
    start: ['https://www.unio.no/medlemsprodukter/'],
    lenke: /^\/medlemsprodukter\/[^/]+$/,
  },
  {
    program: { id: 'akademikerne-pluss', navn: 'Akademikerne Pluss', url: 'https://www.akademikernepluss.no' },
    // Fordelstorget deres ber roboter holde seg unna. Informasjonssidene om hver fordel er åpne.
    start: ['https://www.akademikernepluss.no/page-sitemap.xml'],
    lenke: /^\/[^/]+$/,
    utelat:
      /^\/(verfisieringsfeil|intro-.*|visittkort|a-appen|personvern|nyhetsbrev|takk-.*|om-oss|student|bli-.*|hjelp|kontakt-oss|medlemsbevis|fordeler|forsikringer|arbeidslivsmestring)$/,
    ingress: /^via akademikerne pluss/i,
    // Bilsidene viser også rabatten på bilforsikring, og banksiden rabattene som følger med kredittkortet.
    seBortFra: /bilforsikring|flight park|platinum-kortet/i,
  },

  // Fagforeninger: egne avtaler
  {
    program: { id: 'nsf', navn: 'Norsk Sykepleierforbund', url: 'https://www.nsf.no/forsikring-og-medlemsfordeler/rabattavtaler' },
    sider: [
      'https://www.nsf.no/forsikring-og-medlemsfordeler/rabattavtaler',
      'https://www.nsf.no/forsikring-og-medlemsfordeler/hoteller-hytter-og-reiser',
    ],
    utelat: /^(hvilke rabattavtaler|hoteller og hytter$)/i,
  },
  {
    program: { id: 'utdanningsforbundet', navn: 'Utdanningsforbundet', url: 'https://www.utdanningsforbundet.no/forsikring-og-medlemsfordeler/medlemsfordeler' },
    start: ['https://www.utdanningsforbundet.no/forsikring-og-medlemsfordeler'],
    lenke: /^\/forsikring-og-medlemsfordeler\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(fagblader|juridisk-bistand|kurs-og-konferanser|stipend)$/,
  },
  {
    program: { id: 'forskerforbundet', navn: 'Forskerforbundet', url: 'https://www.forskerforbundet.no/bli-medlem/medlemsfordeler' },
    start: ['https://www.forskerforbundet.no/bli-medlem/medlemsfordeler'],
    lenke: /^\/bli-medlem\/medlemsfordeler\/[^/]+$/,
  },
  {
    program: { id: 'politiets-fellesforbund', navn: 'Politiets Fellesforbund', url: 'https://pf.no/medlemsfordeler' },
    start: ['https://pf.no/medlemsfordeler'],
    lenke: /^\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(den-norske-turistforening-dnt|juridisk-hjelp.*|opra)$/,
  },
  {
    program: { id: 'tekna', navn: 'Tekna', url: 'https://www.tekna.no/medlemsfordeler/' },
    start: ['https://www.tekna.no/medlemsfordeler/'],
    lenke: /^\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(blimedlem|hvorfor-velge-tekna|kontingent|kriterier-for-medlemskap|studentmedlemskap)$/,
    // Biloversikten nevner 50 % på én service etter kjøp av bruktbil. Det er ikke rabatten på bilene.
    seBortFra: /neste service|servicerabatt/i,
  },
  {
    program: { id: 'nito', navn: 'NITO', url: 'https://www.nito.no/medlemskap-og-fordeler/medlemsfordeler/' },
    start: ['https://www.nito.no/medlemskap-og-fordeler/medlemsfordeler/'],
    lenke: /^\/medlemskap-og-fordeler\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(gratis-juridisk-bistand.*|gratis-restplass-pa-fagkurs|.*karriereveiledning)$/,
  },
  {
    program: { id: 'econa', navn: 'Econa', url: 'https://www.econa.no/medlemsfordeler/rabattavtaler/' },
    start: ['https://www.econa.no/medlemsfordeler/rabattavtaler/'],
    lenke: /^\/medlemsfordeler\/rabattavtaler\/[^/]+$/,
  },
  {
    program: { id: 'juristforbundet', navn: 'Juristforbundet', url: 'https://www.juristforbundet.no/medlemskap/medlemsrabatter/' },
    start: ['https://www.juristforbundet.no/medlemskap/medlemsrabatter/'],
    lenke: /^\/medlemskap\/medlemsrabatter\/[^/]+$/,
  },
  {
    program: { id: 'finansforbundet', navn: 'Finansforbundet', url: 'https://www.finansforbundet.no/medlemskap/medlemsfordeler/' },
    start: ['https://www.finansforbundet.no/medlemskap/medlemsfordeler/'],
    lenke: /^\/medlemskap\/medlemsfordeler\/[^/]+$/,
    utelat: /\/(gratis-kursplasser.*|.*stipend.*|leilighet-.*)$/,
  },

  // Kredittkort
  {
    program: { id: 'circle-k-mastercard', navn: 'Circle K EXTRA Mastercard', url: 'https://www.circlek.no/mastercard' },
    utdrag: [
      { url: 'https://www.circlek.no/mastercard', tittel: 'Drivstoff', mønster: /\d+ øre.*liter.*bemannede/i },
      { url: 'https://www.circlek.no/mastercard/hurtiglading', tittel: 'Hurtiglading', mønster: /\d+ øre\/kW[ht] rabatt på hurtiglading på alle/i },
      { url: 'https://www.circlek.no/mastercard', tittel: 'Mat og bilrekvisita', mønster: /\d+ % bonus på alle butikkjøp/i },
      { url: 'https://www.circlek.no/mastercard/inkludert-i-kortet', tittel: 'Bilvask', mønster: /\d+ % rabatt på.*maskinvask/i },
    ].map((u) => ({ ...u, butikker: ['circle-k'] })),
  },
  {
    program: { id: 'esso-mastercard', navn: 'Esso Mastercard', url: 'https://essomastercard.no/fordeler/' },
    utdrag: [
      { url: 'https://essomastercard.no/fordeler/', tittel: 'Drivstoff', mønster: /\d+ øre i drivstoffrabatt/i, butikker: ['esso'] },
      { url: 'https://essomastercard.no/fordeler/vaske-bil/', tittel: 'Bilvask', mønster: /\d+ % rabatt på bilvask/i, butikker: ['esso'] },
      { url: 'https://essomastercard.no/fordeler/', tittel: 'Restauranter med DealPass', mønster: /DealPass.*\d+ % rabatt/i, butikker: [] },
    ],
  },
  {
    program: { id: 'coop-mastercard', navn: 'Coop Mastercard', url: COOP },
    utdrag: [
      { url: COOP, tittel: 'Coop', mønster: /\d+ ?% ekstra kjøpeutbytte/i, butikker: ['coop'] },
      { url: COOP, tittel: 'Avis', mønster: /\d+ ?% rabatt på leiebil/i, butikker: ['avis'] },
    ],
  },
  {
    program: { id: 'trumf-kredittkort', navn: 'Trumf Kredittkort', url: TRUMF },
    utdrag: [
      { url: TRUMF, tittel: 'Trumf-bonus på dagligvarer', mønster: /^\d+ % Trumf-bonus hos MENY, SPAR, KIWI, Joker/, butikker: ['meny', 'spar', 'kiwi', 'joker'] },
      { url: TRUMF, tittel: 'Mester Grønn og Norli', mønster: /Mester Grønn og Norli .*\d+ % Trumf-bonus/, butikker: ['mester-gronn', 'norli'] },
    ],
  },
  {
    program: { id: 'nordea-mastercard', navn: 'Nordea Mastercard', url: NORDEA },
    sider: [NORDEA],
    overskrift: 'h2',
    utelat: /^(rabatter med kredittkortet|her får du fast rabatt|visste du|gode rabatter)/i,
  },
  {
    program: { id: 'bank-norwegian', navn: 'Bank Norwegian', url: 'https://www.banknorwegian.no/kredittkort/' },
    utdrag: [
      { url: 'https://www.banknorwegian.no/kredittkort/cashback/', tittel: 'Alle kjøp', mønster: /\d ?% av kjøpesummen i cashback/i, butikker: [] },
    ],
  },
  {
    program: { id: 'remember', navn: 're:member', url: 'https://www.remember.no/reward/' },
    utdrag: [{ url: 'https://www.remember.no/reward/', tittel: 'Nettbutikker i re:member reward', mønster: /\d+ % reward-rabatt/i, butikker: [] }],
  },
  {
    program: { id: 'sparebank1-ung', navn: 'SpareBank 1 Kredittkort Ung', url: SPAREBANK1_UNG },
    utdrag: [{ url: SPAREBANK1_UNG, tittel: 'Strømmetjenester', mønster: /betaler du .*\d+ % rabatt/i, butikker: [] }],
  },
  {
    program: { id: 'lofavor-ung', navn: 'LOfavør Kredittkort Ung', url: 'https://www.lofavor.no/bank/kredittkort-ung' },
    utdrag: [
      { url: 'https://www.lofavor.no/bank/kredittkort-ung', tittel: 'Strømmetjenester', mønster: /\d+ % rabatt på strømmetjenester/i, butikker: [] },
    ],
  },
];
