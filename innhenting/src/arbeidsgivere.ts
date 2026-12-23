import type { Kilde } from './samle.ts';

// Rabatter for ansatte. De fleste arbeidsgivere har dem bare på intranettet, så her står de som har lagt dem åpent ut.
// Innhold fra interne sider skal ikke legges inn: datafilen er offentlig.

type Program = [id: string, navn: string, url: string];
type Utdragskilde = Extract<Kilde, { utdrag: unknown[]; sider?: never }>;
type Utdrag = [tittel: string, mønster: RegExp, butikker?: string[], gjelder?: string, månedspris?: RegExp];

/** Faste rabatter midt i annen tekst på siden til programmet. */
const utdrag = ([id, navn, url]: Program, ...deler: Utdrag[]): Kilde => ({
  program: { id, navn, url },
  utdrag: deler.map(([tittel, mønster, butikker = [], gjelder, månedspris]): Utdragskilde['utdrag'][number] => ({
    url,
    tittel,
    mønster,
    butikker,
    ...(gjelder && { gjelder }),
    ...(månedspris && { månedspris }),
  })),
});

const HAR_KLP = 'Gjelder deg som har pensjonen din i KLP.';
const IDKORT = 'Vis Equinor ID-kort.';
const OKBIL = 'Gjelder medlemmer av Oslo kommunes bedriftsidrettslag.';
const SUSI = 'Lokal avtale. Gjelder medlemmer av bedriftsidrettslaget SUSi.';
const SI_AKTIV = 'Gjelder medlemmer av SI aktiv.';
const UIO = 'Vis ansattkort fra UiO.';

export const arbeidsgivere: Kilde[] = [
  utdrag(
    ['equinor', 'Equinor', 'http://marked.dekk1.no/ext/webpage/show.php?p=412767a81095bed164ad5643ecaf868bc00816c&EMTID=ca2c668ada0373fe9fad'],
    ['Dekk1, dekk', /^\d+ ?% rabatt på butikkpris - Gjelder alle dekk/i, [], IDKORT],
    ['Dekk1, felger', /^\d+ ?% rabatt på butikkpris - Gjelder alle felger/i, [], IDKORT],
    ['Dekk1, dekkhotell', /^\d+ ?% rabatt på butikkpris - Dekkhotell/i, [], IDKORT],
  ),
  {
    program: {
      id: 'aker-solutions-stord',
      navn: 'Velferdsforeninga Aker Solutions Stord',
      url: 'https://velferd-stord.no/medlemsfordelar/rabattar-og-avtalar/',
    },
    sider: ['https://velferd-stord.no/medlemsfordelar/rabattar-og-avtalar/'],
    område: 'article.ee-post',
    overskrift: 'h3',
    lenker: true,
    lokal: 'Lokal avtale på Stord. Åpne siden for å se hele avtalen.',
    // Kampanjer for en bestemt uke, og et innlegg som ikke sier hvem tilbudet er fra.
    utelat: /\buke \d+|^tilbud til aker solutions ansatte$/i,
  },
  {
    program: { id: 'aker-solutions-verdal', navn: 'Velferdsstiftelsen Aker Solutions i Verdal', url: 'https://www.velferdverdal.no/rabatter/' },
    sider: ['https://www.velferdverdal.no/rabatter/'],
    område: 'article.et_pb_post',
    overskrift: 'h2',
    lenker: true,
    lokal: 'Lokal avtale i Verdal. Åpne siden for å se hele avtalen.',
    // Barnehagen gir fortrinnsrett, ikke rabatt.
    utelat: /barnehage|nybegynnerkurs|^ny rabatt!*$/i,
  },
  utdrag(
    ['klp', 'KLP', 'https://www.klp.no/medlemsfordeler'],
    ['KLP Forsikring', /alltid vår beste pris på forsikring/i, [], HAR_KLP],
    ['KLP Banken, boliglån og sparekonto', /^Som medlem i KLP får du tilgang til ulike sparekontoer/i, [], HAR_KLP],
  ),
  utdrag(
    ['uib', 'Universitetet i Bergen', 'https://sammen.no/no/trening/finn-medlemskap'],
    ['Sammen, trening i Bergen', /^Som ansatt i Sammen, UiB/i, [], 'Lokal avtale. Ta med lønnsslipp.', /12 måneder binding:\s*Kr (\d+),-/i],
  ),
  utdrag(
    ['uio', 'Bedriftsidrettslaget ved UiO', 'https://foreninger.uio.no/bil/medlem/'],
    ['Oslo Sportslager', /rabatt hos Oslo Sportslager/i, ['oslo-sportslager'], UIO],
    ['Torshov Sport', /rabatt hos Torshov Sport/i, ['torshov-sport'], UIO],
  ),
  utdrag(
    ['oslo-kommune', 'Oslo kommunes bedriftsidrettslag', 'https://oslo-kommunes-bedriftsidrettslag.idrettenonline.no/next/p/87762/medlemsfordeler'],
    ['SATS', /^Medlemmer av OKBIL som ønsker å melde seg inn i SATS/i, ['sats']],
    ['Skullerud Sport Senter, trening', /^Som OKBIL-medlem får du nå \d+ ?% rabatt/i, [], `Lokal avtale. ${OKBIL}`],
    ['Myrens Sportssenter, trening', /^OKBIL medlemmer får heretter rabatt på Myrens/i, [], 'Lokal avtale.'],
  ),
  utdrag(
    ['stavanger-kommune', 'Stavanger kommune', 'https://www.stavanger.kommune.no/jobb-i-stavanger-kommune/fordeler-for-ansatte-i-stavanger-kommune/'],
    ['HjemJobbHjem, buss, tog og båt', /HjemJobbHjem-billetten/i, [], 'Lokal avtale.'],
    ['Treningssentre og svømmehaller', /rabattavtaler med en rekke treningssentre/i, [], 'Lokal avtale.'],
  ),
  utdrag(
    ['si-aktiv', 'SI aktiv, Sykehuset Innlandet', 'https://www.siaktiv.no/next/p/51143/rabattavtaler'],
    ['Alfa Sko', /^\d+ ?% rabatt ved kjøp på nettsiden/i, [], SI_AKTIV],
    ['Hafjell og Kvitfjell, heiskort for dagen', /^\d+ ?% rabatt på dagskort/i, [], SI_AKTIV],
    ['Hafjell og Kvitfjell, heiskort for sesongen', /^\d+ ?% rabatt på sesongkort/i, [], SI_AKTIV],
    ['Hafjell og Kvitfjell, heiskort sommer', /^\d+ ?% rabatt på heiskort sommer/i, [], SI_AKTIV],
    ['Sport 1 i Innlandet', /^\d+ ?% på veiledende priser/i, [], `Lokal avtale. ${SI_AKTIV}`],
    ['Espern treningssenter, Hamar', /12 mnd binding: \d+ ?% rabatt/i, [], `Lokal avtale. ${SI_AKTIV}`],
    ['Norse Camp, taktelt', /rabattkoden SIAKTIV/i, [], SI_AKTIV],
  ),
  utdrag(
    ['susi', 'SUSi, Stavanger universitetssjukehus', 'https://www.susbil.no/medlemsfordeler/helsestudioavtaler/'],
    ['Balanz Treningssenter', /^Balanz Treningssenter tilbyr/i, [], SUSI, /Pris kr (\d+),- per mnd/i],
    ['BRAVE Sportssenter, trening', /^BRAVE Sportssenter tilbyr/i, [], SUSI, /Pris kr (\d+),- per mnd/i],
    ['Easyfit', /avtale med Easyfit/i, [], SUSI, /sum av (\d+),- per mnd/i],
  ),
  utdrag(
    ['st-olavs', 'St. Olavs hospitals bedriftsidrettslag', 'https://sohobil.idrettenonline.no/'],
    ['Axel Bruun Sport', /rabattordning hos Axel Bruun Sport/i, [], 'Lokal avtale.'],
  ),
  utdrag(
    ['ntnu', 'NTNU', 'https://i.ntnu.no/wiki/-/wiki/Norsk/Ansattgoder+og+fordeler'],
    ['Trondheim Symfoniorkester', /^Trondheim Symfoniorkester - Rabatterte/i, [], 'Lokal avtale.'],
  ),
  utdrag(
    ['oslomet', 'OsloMet', 'https://ansatt.oslomet.no/trening'],
    ['Friskis & Svettis', /^OsloMet har avtale med Friskis/i],
  ),
  utdrag(
    ['norconsult', 'Norconsult', 'https://nobil.norconsult.com/next/blog/post/267837/rabattavtale-med-bruce-studios'],
    ['Bruce Studios', /\d+ ?% rabatt på alle medlemskap/i],
  ),
  utdrag(
    ['bedriftsidretten-vestland', 'Bedriftsidretten Vestland', 'https://vestland.bedriftsidretten.no/home/index.rails?pid=40230'],
    ['Sammen, trening i Bergen', /^Per måned med binding: Kr/i, [], 'Lokal avtale.', /med binding: Kr (\d+),-/i],
  ),
];
