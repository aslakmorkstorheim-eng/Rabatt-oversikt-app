import type { Kilde } from './samle.ts';

// Kildene til boligbyggelag, foreninger, kundeklubber og aviser. Se kilder.ts for hvordan en kilde legges inn.
// Nesten alle leses fra en oversikt, slik at nye fordeler kommer med av seg selv.

type Program = [id: string, navn: string, url: string];
type Lenkekilde = Extract<Kilde, { start: string[] }>;
type Listekilde = Extract<Kilde, { sider: string[] }>;

/** Hver fordel har sin egen side, og adressen til programmet er oversikten med lenker til dem. */
const medLenker = ([id, navn, url]: Program, lenke: RegExp, mer: Partial<Lenkekilde> = {}): Kilde => ({
  program: { id, navn, url },
  start: [url],
  lenke,
  ...mer,
});

/** Alle fordelene står på siden til programmet. */
const påSiden = ([id, navn, url]: Program, mer: Partial<Listekilde> = {}): Kilde => ({
  program: { id, navn, url },
  sider: [url],
  ...mer,
});

const boligbyggelag = (kode: string, navn: string): Kilde => ({
  program: { id: `bbl-${kode}`, navn, url: `https://fordelerformedlemmer.no/${kode}` },
  boligbyggelag: kode,
});

const RS = 'https://rs.no/medlemsfordeler/';
const LMK = 'https://www.lmk.no/Medlemsfordeler';
const FORTIDSMINNE = 'https://fortidsminneforeningen.no/medlemskap/';
const FFO = 'https://ffo.no/organisasjonen/medlemskap-i-ffo/hotellavtaler/hotellavtaler/';
const COOP = ['coop-mega', 'coop-marked-matkroken', 'extra', 'coop-prix', 'obs'].map((k) => `https://www.coop.no/${k}/faste-fordeler`);

/** Aftenposten, Bergens Tidende og Stavanger Aftenblad har samme fordelssider. */
const SCHIBSTED = { område: 'a.h-full', overskrift: 'h2', lenker: true };
const FÆDRELANDSVENNEN = { område: 'a.card', overskrift: 'h2', skill: 'a.card small', lenker: true };

export const medlemskap: Kilde[] = [
  // Bolig
  medLenker(['usbl', 'Usbl', 'https://www.usbl.no/medlemskap/medlemsfordeler'], /^\/medlemskap\/medlemsfordeler\/[^/]+$/),
  medLenker(['vebl', 'Vebl', 'https://vebl.no/medlemsfordeler'], /^\/medlemsfordeler\/[^/]+$/),
  medLenker(['tobb', 'TOBB', 'https://tobb.no/fordeler'], /^\/fordeler\/[^/]+$/, {
    utelat: /\/(forkjoepsrett|smartlaas[^/]*)$/,
    // Det samme står på mange av sidene.
    seBortFra: /^(rabatt for medlemmer$|du må betale med et av betalingskortene|meld deg inn,? (og|å) få|vis fram medlemsbeviset|registrer kontonummer|nb! det registreres ikke)/i,
  }),
  medLenker(['bate', 'Bate', 'https://bate.no/fordeler'], /^\/fordeler\/[^/]+$/, {
    utelat: /\/appen$/,
    seBortFra: /koster .*å bli medlem/i,
  }),
  påSiden(['bori', 'BORI', 'https://bori.no/medlem/fordeler/bonuser-og-rabatter'], {
    område: '.benefits-boxes__box',
    overskrift: '.benefits-boxes__heading',
  }),
  medLenker(['nbbo', 'NBBO', 'https://nbbo.no/medlemsfordeler'], /^\/medlemsfordeler\/[^/]+$/),
  påSiden(['bonord', 'BONORD', 'https://www.bonord.no/medlem/alle-medlemsfordeler'], { skill: '.benefits__highlight > *' }),
  påSiden(['labo', 'LABO', 'https://www.labo.no/for-deg/medlemskap/medlemsfordeler/'], {
    // Nederst på siden står det artikler i de samme kortene.
    område: '.card.card-click:not([href*="/aktuelt/"]):not(:has([href*="/aktuelt/"]))',
    overskrift: '.card-title',
    lenker: true,
  }),
  medLenker(['abbl', 'ABBL', 'https://www.abbl.no/medlem-fordel'], /^\/medlem-fordel\/[^/]+$/, {
    // Hovedfordelen er 10 000 kroner på meglerprovisjonen.
    seBortFra: /i rabatt på flytting/i,
  }),
  boligbyggelag('abbl', 'ABBL, felles avtaler'),
  boligbyggelag('pbbl', 'Boligbyggelaget Grenland'),
  boligbyggelag('sbbl', 'Bosør'),
  boligbyggelag('bodo', 'Nobl'),
  boligbyggelag('sobbl', 'Sarpsborg og Omegn Boligbyggelag'),
  boligbyggelag('vansjobbl', 'Vansjø Boligbyggelag'),
  boligbyggelag('moborana', 'Helgeland Boligbyggelag'),
  boligbyggelag('gobb', 'GOBB'),
  boligbyggelag('mobo', 'MOBO'),
  boligbyggelag('kobbl', 'KOBBL'),
  boligbyggelag('ringbo', 'RINGBO'),
  boligbyggelag('habo', 'Halden Boligbyggelag'),
  boligbyggelag('kongsberg', 'Kongsberg Boligbyggelag'),
  boligbyggelag('kbbl', 'KBBL'),
  boligbyggelag('omt', 'OMT Boligbyggelag'),
  boligbyggelag('notodden', 'Notodden Boligbyggelag'),
  boligbyggelag('kragero', 'Kragerø Boligbyggelag'),
  boligbyggelag('aardal', 'Årdal Boligbyggelag'),
  boligbyggelag('rjukantinn', 'Rjukan og Tinn Boligbyggelag'),
  medLenker(
    ['huseierne', 'Huseierne', 'https://www.huseierne.no/medlemskap/medlemsfordeler/rabatter'],
    /^\/medlemskap\/medlemsfordeler\/rabatter\/[^/]+$/,
    { utelat: /\/bankfordeler-storebrand$/ },
  ),
  påSiden(['hytteforbund', 'Norges Hytteforbund', 'https://hytteforbund.no/fordeler/'], {
    utelat: /egenberedskap gjort enkelt/i,
  }),

  // Bil og båt
  medLenker(['kna', 'KNA', 'https://kna.no/medlemsfordeler/'], /^\/medlemsfordeler\/[^/]+$/, { fjern: '.teft-cards-grid' }),
  påSiden(['redningsselskapet', 'Redningsselskapet', RS], {
    område: '.wp-block-column.has-white-background-color',
    overskrift: '.wp-block-cover__inner-container',
    utdrag: [
      { url: RS, tittel: 'Filmweb kinogavekort', mønster: /\d+ ?% rabatt på Filmweb/i, butikker: [] },
      { url: RS, tittel: 'Juridiske Dokumenter, testament', mønster: /\d+ ?% rabatt på alle produktpakker/i, butikker: [] },
    ],
  }),
  medLenker(['knbf', 'Kongelig Norsk Båtforbund', 'https://www.knbf.no/medlemsfordeler'], /^\/medlemsfordeler\/[^/]+$/),
  påSiden(['amcar', 'AMCAR', 'https://amcar.no/medlemsfordeler/']),
  {
    program: { id: 'lmk', navn: 'Landsforbundet av Motorhistoriske Kjøretøyklubber', url: LMK },
    utdrag: [
      { url: LMK, tittel: 'Skiltsøknader', mønster: /^Rabatt på skiltsøknader/i, butikker: [] },
      { url: LMK, tittel: 'Viking Kontroll, test av veteranbil', mønster: /^Rabatt på veteranbil/i, butikker: [] },
    ],
  },
  medLenker(['taxiforbundet', 'Norges Taxiforbund', 'https://www.taxiforbundet.no/medlemsfordeler/'], /^\/medlemsfordeler\/[^/]+$/),

  // Friluft og idrett
  medLenker(['njff', 'Norges Jeger- og Fiskerforbund', 'https://www.njff.no/medlem/medlemsfordeler'], /^\/medlem\/medlemsfordeler\/[^/]+$/),
  påSiden(['skiforeningen', 'Skiforeningen', 'https://www.skiforeningen.no/medlemsskap/ditt-medlemskap/medlemsfordeler/'], {
    utelat: /^en rekke gode medlemsfordeler/i,
  }),
  påSiden(['syklistforeningen', 'Syklistforeningen', 'https://syklistforeningen.no/medlemsfordeler/']),
  påSiden(['golfforbundet', 'Norges Golfforbund', 'https://www.golfforbundet.no/om/nyttig/medlemsfordeler'], {
    område: 'a.card',
    overskrift: '.card-text',
    lenker: true,
  }),
  påSiden(['rytterforbundet', 'Norges Rytterforbund', 'https://rytter.no/medlemsfordeler'], {
    utelat: /norges idrettsforbund/i,
  }),

  // Student og pensjonist
  medLenker(['studentkortet', 'Studentkortet', 'https://www.studentkortet.no/rabatter'], /^\/rabatter\/[^/]+\/[^/]+\/[^/]+$/, {
    utelat: /\/studentkortetno$/,
  }),
  påSiden(['ansa', 'ANSA', 'https://www.ansa.no/medlemsfordeler'], {
    område: '.t2-link-list-item',
    overskrift: '.t2-link-list-item__text',
    lenker: true,
  }),
  medLenker(['pensjonistforbundet', 'Pensjonistforbundet', 'https://www.pensjonistforbundet.no/medlemsfordeler'], /^\/medlemsfordeler\/[^/]+$/, {
    utelat: /\/kalkulator$/,
  }),

  // Pasientforeninger
  {
    program: { id: 'ffo', navn: 'FFO', url: FFO },
    utdrag: [
      { url: FFO, tittel: 'Thon Hotels', mønster: /inntil \d+ ?% rabatt på våre hoteller/i, butikker: ['thon-hotels'] },
      { url: FFO, tittel: 'Scandic', mønster: /avtale med Scandic Hotels, som gir rabatt/i, butikker: ['scandic'] },
      { url: FFO, tittel: 'Strawberry', mønster: /hotellavtaler med .*Strawberry Hotels/i, butikker: ['strawberry'], gjelder: 'Avtalekoden står hos FFO.' },
    ],
  },
  medLenker(
    ['naaf', 'Norges Astma- og Allergiforbund', 'https://www.naaf.no/stott-oss/bli-medlem/medlemsfordeler'],
    /^\/stott-oss\/bli-medlem\/medlemsfordeler\/[^/]+$/,
    { utelat: /\/(astmaallergi|hotellavtaler)$/ },
  ),
  medLenker(['hlf', 'Hørselsforbundet', 'https://www.hlf.no/medlemskap/medlemsfordeler/'], /^\/medlemskap\/medlemsfordeler\/[^/]+$/, {
    utelat: /\/hotellavtale-ffo$/,
  }),
  medLenker(['diabetesforbundet', 'Diabetesforbundet', 'https://www.diabetes.no/bli-medlem/medlemsrabatter/'], /^\/bli-medlem\/medlemsrabatter\/[^/]+$/),
  // Hotellavtalene er de samme som hos FFO.
  påSiden(['lhl', 'LHL', 'https://www.lhl.no/medlem/medlemsfordeler/'], { utelat: /medlemskoder|strawberry|scandic|thon/i }),
  medLenker(
    ['ncf', 'Norsk cøliakiforening', 'https://ncf.no/om-ncf/medlemsfordeler/okonomiske-medlemsfordeler'],
    /^\/om-ncf\/medlemsfordeler\/okonomiske-medlemsfordeler\/[^/]+$/,
  ),
  påSiden(['hudportalen', 'Psoriasis- og eksemforbundet', 'https://hudportalen.no/bli-medlem/medlemsfordeler'], {
    utelat: /^hotellrabatter/i,
  }),
  medLenker(['blindeforbundet', 'Norges Blindeforbund', 'https://www.blindeforbundet.no/medlemskap/medlemsfordeler'], /^\/medlemskap\/medlemsfordeler\/[^/]+$/, {
    utelat: /\/(rabattavtale-med-tre-av[^/]*|tilbud-der-du-bor)$/,
  }),
  påSiden(['lnt', 'LNT', 'https://lnt.no/om-lnt/medlemsfordeler/'], { utelat: /^hotellrabatt/i }),

  // Andre foreninger
  medLenker(['agrol', 'Agrol, landbrukets fordelsprogram', 'https://agrol.no'], /^\/fordel\/[^/]+$/, {
    start: ['https://agrol.no/agreement-sitemap.xml'],
    utelat: /\/fiat-rabatt-pa-fiat$/,
  }),
  medLenker(['bondelaget', 'Norges Bondelag', 'https://www.bondelaget.no/for-medlem/medlemsfordeler'], /^\/for-medlem\/medlemsfordeler\/[^/]+$/, {
    utelat: /\/agrol[^/]*$/,
  }),
  påSiden(['smabrukarlaget', 'Norsk Bonde- og Småbrukarlag', 'https://www.smabrukarlaget.no/om-oss/medlemsfordeler']),
  påSiden(['nkk', 'Norsk Kennel Klub', 'https://www.nkk.no/medlemskap/medlemsfordeler/'], { utelat: /^(andre medlemsfordeler|juridisk bistand)/i }),
  påSiden(['husflidslaget', 'Norges Husflidslag', 'https://husflid.no/om-norges-husflidslag/blimedlem/medlemsfordeler/'], {
    utelat: /^(medlemsbevis og rabattkoder|logg deg inn)/i,
  }),
  påSiden(['hageselskapet', 'Hageselskapet', 'https://www.hageselskapet.no/organisasjon/medlemsfordeler/104948'], {
    område: '.bodytext li',
    overskrift: '.font-weight-bold',
  }),
  påSiden(['sanitetskvinnene', 'Sanitetskvinnene', 'https://www.sanitetskvinnene.no/arv-medlemsfordeler-sanitetskvinnene'], {
    utelat: /^(gjør det enklere|dine medlemsfordeler)/i,
  }),
  medLenker(['korpsforbundet', 'Norges Musikkorps Forbund', 'https://www.korps.no/medlem/medlemsfordeler'], /^\/medlemsfordeler\/[^/]+$/),
  medLenker(['korforbundet', 'Norges Korforbund', 'https://www.kor.no/medlemsfordeler'], /^\/medlemsfordeler\/(briller|hotell|juridisk|notemapper|rabatt)[^/]*$/, {
    start: ['https://www.kor.no/sitemap.xml'],
  }),
  medLenker(['nrof', 'Norske Reserveoffiserers Forbund', 'https://www.nrof.no/kategori/medlemsfordeler'], /^\/kategori\/medlemsfordeler\/([^/]+\/)?[^/]+$/, {
    utelat: /\/(utstyrsavtaler|leiebil)$/,
  }),
  påSiden(['nrrl', 'Norsk Radio Relæ Liga', 'https://nrrl.no/medlem/medlemsfordeler/'], { utelat: /^qsl/i }),

  {
    program: { id: 'fortidsminneforeningen', navn: 'Fortidsminneforeningen', url: FORTIDSMINNE },
    utdrag: [
      { url: FORTIDSMINNE, tittel: 'De Historiske', mønster: /\d+ ?% rabatt på overnatting ved De Historiske/i, butikker: [] },
      { url: FORTIDSMINNE, tittel: 'Heftene i Gode råd-serien', mønster: /^Rabatt på temaheftene/i, butikker: [] },
    ],
  },

  // Kundeklubber
  medLenker(['trumf', 'Trumf', 'https://www.trumf.no/fordeler'], /^\/fordeler\/[^/]+$/, { utelat: /\/(scandic-friends|sas-eurobonus)$/ }),
  medLenker(['coop-medlem', 'Coop medlem', 'https://www.coop.no/medlem'], /^\/[^/]+\/faste-fordeler\/[^/]+$/, {
    start: COOP,
    // Kjøpeutbyttet er omtalt på sidene til de andre fordelene.
    seBortFra: /minimum 1 ?% kjøpeutbytte/i,
    butikker: ['coop'],
  }),
  påSiden(['rema-1000', 'REMA 1000-appen', 'https://www.rema.no/fordeler'], {
    butikker: ['rema-1000'],
    utelat: /^(rema-appen|nå kan du bruke|skann|rema-kortet|bonus|tjen og bruk)/i,
  }),
  påSiden(['circle-k-extra', 'Circle K EXTRA', 'https://www.circlek.no/extra/fordeler'], {
    butikker: ['circle-k'],
    utelat: /^(extra-fordeler|besøk mer|\d+ ?% rabatt på tusenfryd)/i,
  }),
  medLenker(['strawberry-medlem', 'Strawberry', 'https://www.strawberry.no/medlemskap/'], /^\/medlemskap\/(fordeler\/blue|partnere)\/[^/]+$/, {
    start: ['https://www.strawberry.no/medlemskap/fordeler/', 'https://www.strawberry.no/medlemskap/partnere/'],
    utelat: /\/(strawberry-)?mastercard[^/]*$/,
  }),
  påSiden(['vy-gronn-reise', 'Vy Grønn Reise', 'https://www.vy.no/reis-med-vy/gronn-reise']),

  // Mobil og strøm
  påSiden(['talkmore', 'Talkmore', 'https://talkmore.no/privat/fordeler'], { utelat: /^(databoost|verv)/i }),
  påSiden(['ice', 'ice', 'https://www.ice.no/kundefordeler/'], { overskrift: 'h1, h2, h3, h4, h5' }),
  påSiden(['nte', 'NTE', 'https://nte.no/om-nte/fordeler'], { utelat: /^(det skal lønne seg|pass på)/i }),
  påSiden(['haugaland-kraft', 'Haugaland Kraft', 'https://hkraft.no/kundefordeler'], { utelat: /^(opplev mer|rabatt hele året)/i }),
  påSiden(['ishavskraft', 'Ishavskraft', 'https://www.ishavskraft.no/fordeler'], { utelat: /^(fordeler for deg|rabattene dine)/i }),

  // Aviser
  påSiden(['aftenposten', 'Aftenposten', 'https://www.aftenposten.no/fordel/alle-kategorier'], SCHIBSTED),
  påSiden(['bergens-tidende', 'Bergens Tidende', 'https://www.bt.no/fordel'], SCHIBSTED),
  påSiden(['stavanger-aftenblad', 'Stavanger Aftenblad', 'https://www.aftenbladet.no/fordel'], SCHIBSTED),
  påSiden(['fedrelandsvennen', 'Fædrelandsvennen', 'https://www.fvn.no/fordel'], FÆDRELANDSVENNEN),
  påSiden(['agderposten', 'Agderposten', 'https://www.agderposten.no/fordel'], FÆDRELANDSVENNEN),
];
