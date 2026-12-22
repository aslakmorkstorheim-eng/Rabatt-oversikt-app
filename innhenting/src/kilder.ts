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

const IF = 'https://www.if.no/privat/forsikring/kundefordeler';
const SPAREBANK1_FORSIKRING = 'https://www.sparebank1.no/nb/bank/privat/forsikring';
const STOREBRAND = 'https://www.storebrand.no/privat/forsikring/rabatter-og-avtaler';
const UTEN_HELSE = 'Gjelder deg som ikke har barne-, helse- eller kritisk sykdom-forsikring. De forsikringene gir egne helsetjenester.';
const MED_BIL = 'Gjelder deg med bilforsikring.';
const FRENDE = 'https://www.frende.no/fa-opptil-17-i-totalkunderabatt/';
const AGRIA = 'https://www.agria.no/fordeler/kundefordeler-hund/';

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

  // Forsikring
  {
    program: { id: 'gjensidige', navn: 'Gjensidige', url: 'https://www.gjensidige.no/kundefordeler' },
    utdrag: [
      { url: 'https://www.gjensidige.no/kundefordeler', tittel: 'Samlerabatt på forsikring', mønster: /opptil \d+ % rabatt hvis du samler/i, butikker: [] },
      { url: 'https://www.gjensidige.no/kundefordeler', tittel: 'Kundeutbytte', mønster: /utbetalt \d+ % av det de betalte/i, butikker: [] },
    ],
  },
  {
    program: { id: 'if', navn: 'If', url: IF },
    utdrag: [
      { url: `${IF}/bil-og-andre-kjoretoy`, tittel: 'MPS Bilskade', mønster: /^\d+ % rabatt hos MPS/i, butikker: ['mps-bilskade'], gjelder: 'Gjelder småskader på bilen for deg med kjøretøyforsikring.' },
      { url: `${IF}/bil-og-andre-kjoretoy`, tittel: 'Wright Trafikkskole', mønster: /^Startpakke.*\d+ % rabatt/i, butikker: [], gjelder: 'Gjelder når du bruker Lappen-appen fra If.' },
      { url: 'https://www.if.no/privat/partner/flip', tittel: 'Flip oppussing', mønster: /får du [\d\s]+ kroner i rabatt første gangen/i, butikker: [] },
      { url: 'https://www.if.no/privat/partner/bikefolder', tittel: 'BikeFolder', mønster: /^Gratis BikeFolder-konto/i, butikker: [], gjelder: 'Gratis FG-sykkelregister følger også med.' },
      { url: `${IF}/hus-og-innbo`, tittel: 'Samlerabatt på forsikring', mønster: /får du .*\d+ % rabatt på stort sett alle/i, butikker: [] },
    ],
  },
  {
    program: { id: 'sparebank1-forsikring', navn: 'SpareBank 1 Forsikring', url: `${SPAREBANK1_FORSIKRING}/kundefordeler.html` },
    utdrag: [
      { side: 'bilforsikring/bilreparasjon-rabatt', tittel: 'MPS Bilskade', mønster: /får du \d+ % rabatt hos MPS/i, butikker: ['mps-bilskade'] },
      { side: 'personforsikringer/dr-dropin-helsehjelp', tittel: 'Dr.Dropin videolege', mønster: /^\d+ % rabatt på videolege/i, butikker: [], gjelder: UTEN_HELSE },
      { side: 'personforsikringer/dr-dropin-helsehjelp', tittel: 'Dr.Dropin', mønster: /^\d+ % rabatt på allmennlege/i, butikker: ['dr-dropin'], gjelder: UTEN_HELSE },
      { side: 'husforsikring/roykvarsler', tittel: 'Smarte røykvarslere fra Abra', mønster: /^\d+ % rabatt på smarte røykvarslere/i, butikker: [] },
      { side: 'batforsikring/rs-redningsselskapet-rabatt', tittel: 'Redningsselskapet, medlemskap', mønster: /^\d+ % rabatt for nye RS/i, butikker: [], gjelder: 'Rabattkoden står hos SpareBank 1.' },
      { side: 'batforsikring/rs-redningsselskapet-rabatt', tittel: 'Redningsselskapets nettbutikk', mønster: /^\d+ % rabatt på alt i RS/i, butikker: [], gjelder: 'Rabattkoden står hos SpareBank 1.' },
      { side: 'verdisakforsikring/sykkelforsikring/fg-sykkelregister-rabatt', tittel: 'FG-sykkelregister', mønster: /får du \d+ ?% rabatt på registreringen/i, butikker: [] },
      { side: 'kundefordeler/samlerabatt', tittel: 'Samlerabatt på forsikring', mønster: /får du inntil \d+ % samlerabatt/i, butikker: [] },
    ].map(({ side, ...u }) => ({ ...u, url: `${SPAREBANK1_FORSIKRING}/${side}.html` })),
  },
  {
    program: { id: 'tryg', navn: 'Tryg', url: 'https://www.tryg.no/fordeler-hos-tryg' },
    utdrag: [
      { url: 'https://www.tryg.no/fordeler-hos-tryg/avis-bilutleie', tittel: 'Avis', mønster: /Som Tryg-kunde får du .*\d+ % rabatt/i, butikker: ['avis'] },
      { url: 'https://www.tryg.no/fordeler-hos-tryg', tittel: 'Samlerabatt på forsikring', mønster: /Samler du forsikringene .*\d+ % rabatt/i, butikker: [] },
    ],
  },
  {
    program: { id: 'storebrand-forsikring', navn: 'Storebrand Forsikring', url: STOREBRAND },
    utdrag: [
      { url: `${STOREBRAND}/bil`, tittel: 'Vianor, dekk', mønster: /^\d+ prosent rabatt på nye sommer- og vinterdekk/i, butikker: ['vianor'], gjelder: MED_BIL },
      { url: `${STOREBRAND}/bil`, tittel: 'Vianor, dekkhotell', mønster: /^\d+ prosent rabatt på dekkhotell/i, butikker: ['vianor'], gjelder: MED_BIL },
      { url: `${STOREBRAND}/bil`, tittel: 'Vianor, felger', mønster: /^\d+ prosent rabatt på nye felger/i, butikker: ['vianor'], gjelder: MED_BIL },
      { url: `${STOREBRAND}/bil`, tittel: 'MPS Bilskade', mønster: /^\d+ prosent rabatt hos MPS/i, butikker: ['mps-bilskade'], gjelder: MED_BIL },
      { url: `${STOREBRAND}/bil`, tittel: 'Carglass', mønster: /^\d+ prosent rabatt på Carglass/i, butikker: ['carglass'], gjelder: MED_BIL },
      { url: `${STOREBRAND}/annet`, tittel: 'VB Gruppen rørlegger', mønster: /\d+ prosent rabatt hos .*rørlegger/i, butikker: [] },
      { url: `${STOREBRAND}/reise`, tittel: 'Kry reisevaksinering', mønster: /\d+ prosent rabatt på reisevaksinering/i, butikker: [], gjelder: 'Gjelder deg med reiseforsikring.' },
      { url: STOREBRAND, tittel: 'Samlerabatt på forsikring', mønster: /\d+ prosent samlerabatt/i, butikker: [] },
    ],
  },
  {
    program: { id: 'frende', navn: 'Frende', url: FRENDE },
    utdrag: [{ url: FRENDE, tittel: 'Samlerabatt på forsikring', mønster: /får du opptil \d+ prosent rabatt/i, butikker: [] }],
  },
  {
    program: { id: 'agria', navn: 'Agria Dyreforsikring', url: 'https://www.agria.no/fordeler/' },
    utdrag: [
      { url: AGRIA, tittel: 'Homely boligalarm', mønster: /\d+ kroner i rabatt per måned/i, butikker: [], gjelder: 'Gjelder nye kunder av Homely.' },
      { url: AGRIA, tittel: 'Homely, tilleggsutstyr', mønster: /\d+ % rabatt på alle tilleggskomponenter/i, butikker: [], gjelder: 'Gjelder nye kunder av Homely.' },
    ],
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
