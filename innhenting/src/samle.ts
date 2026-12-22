import * as cheerio from 'cheerio';
import { Utilgjengelig, type Henter } from './nett.ts';
import type { Program, RåRabatt } from './typer.ts';
import { delSetninger, finnPris, finnVerdi, RABATTORD } from './verdi.ts';

const MAKS_SIDER = 400;
const MAKS_BESKRIVELSE = 280;

/** Én side per fordel, med lenker fra en oversikt. */
type Lenkekilde = {
  program: Program;
  /** Oversiktssider eller nettstedskart (XML) med lenker til hver enkelt fordel. */
  start: string[];
  /** Treffer stien til flere oversiktssider som det lenkes til fra startsidene. */
  oversikter?: RegExp;
  /** Treffer stien til sidene som beskriver én fordel. */
  lenke: RegExp;
  /** Stier som passer mønsteret, men ikke er en fordel. */
  utelat?: RegExp;
  /** Treffer avsnittet som beskriver fordelen. Brukes når sammendraget i metadataene er foreldet hos kilden. */
  ingress?: RegExp;
  /** Tekst som treffer, handler om noe annet enn fordelen, eller er foreldet hos kilden. */
  seBortFra?: RegExp;
};

/** Alle fordelene står på samme side, hver under sin overskrift. */
type Listekilde = {
  program: Program;
  sider: string[];
  /** CSS-velger for delen av siden der fordelene står. Uten den brukes hele innholdet. */
  område?: string;
  /** CSS-velger for overskriftene som starter en ny fordel. */
  overskrift?: string;
  /** Overskrifter som ikke er en fordel, selv om teksten under nevner rabatt. */
  utelat?: RegExp;
};

/** Et knippe faste fordeler, der hver leses fra den første linjen på siden som treffer mønsteret. */
type Utdragskilde = {
  program: Program;
  utdrag: {
    url: string;
    tittel: string;
    mønster: RegExp;
    butikker: string[];
    /** Hvem fordelen gjelder for, når kilden sier det et annet sted på siden enn i setningen selv. */
    gjelder?: string;
  }[];
};

export type Kilde = Lenkekilde | Listekilde | Utdragskilde;

const rens = (tekst: string) => tekst.replace(/\s+/g, ' ').trim();

export function finnLenker(html: string, side: string, kilde: Pick<Lenkekilde, 'lenke' | 'utelat'>): string[] {
  const erKart = /<urlset[\s>]/.test(html);
  const $ = cheerio.load(html, { xml: erKart });
  const adresser = erKart
    ? $('loc').toArray().map((e) => $(e).text().trim())
    : $('a[href]').toArray().map((e) => $(e).attr('href')!);
  const funnet = new Set<string>();
  const opphav = new URL(side).origin;
  for (const adresse of adresser) {
    if (!URL.canParse(adresse, side)) continue;
    const url = new URL(adresse, side);
    const sti = url.pathname.replace(/\/$/, '');
    if (url.origin !== opphav || !kilde.lenke.test(sti) || kilde.utelat?.test(sti)) continue;
    funnet.add(opphav + sti);
  }
  return [...funnet];
}

const LES_MER = /\s*(les mer|klikk her|se mer)\b[^.!?]*[.!?]?$/i;

/** Noen titler er rene slagord. Da settes navnet fra adressen foran: «Alpina: Ekte skiglede!». */
function medNavn(tittel: string, url: string): string {
  const slug = decodeURIComponent(new URL(url).pathname.split('/').at(-1) ?? '').toLowerCase();
  const enkel = (t: string) => t.toLowerCase().replace(/[æä]/g, 'a').replace(/[øö]/g, 'o').replace(/å|aa/g, 'a').replace(/[^a-z0-9]/g, '');
  const ord = slug.split('-').filter((o) => o.length > 1);
  if (ord.length === 0 || ord.some((o) => enkel(tittel).includes(enkel(o)))) return tittel;
  const navn = ord.join(' ');
  return `${navn[0]!.toUpperCase()}${navn.slice(1)}: ${tittel}`;
}

const MERKE = '\u241e';
const BLOKKER = 'p, li, h1, h2, h3, h4, h5, div, br, td';

/** Teksten i hovedinnholdet, uten menyer og skjema. */
function lesInnhold($: cheerio.CheerioAPI, utenLenker: boolean) {
  $(`script, style, noscript, nav, header, footer, form${utenLenker ? ', a' : ''}`).remove();
  // Uten linjeskift mellom blokkene ville overskrifter og avsnitt gli sammen til én setning.
  $(BLOKKER).after('\n');
  // Noen sider merker også menyen som hovedinnhold. Den lengste teksten er da den riktige.
  const [lengst] = $('main').toArray().sort((a, b) => $(b).text().length - $(a).text().length);
  return lengst ? $(lengst) : $('body');
}

const lesLinjer = (tekst: string) => tekst.split('\n').map(rens).filter(Boolean);

const forkort = (tekst: string) =>
  tekst.length > MAKS_BESKRIVELSE ? `${tekst.slice(0, MAKS_BESKRIVELSE).replace(/\s\S*$/, '')} …` : tekst;

/** Adresse til én fordel på en side med flere. */
const delAvSide = (url: string, tittel: string) =>
  `${url}#${tittel.toLowerCase().replace(/[^a-z0-9æøå]+/g, '-').replace(/^-|-$/g, '')}`;

type Lesevalg = Pick<Lenkekilde, 'ingress' | 'seBortFra'>;

/** Overskriften over kort som reklamerer for andre fordeler nederst på siden. */
const ANDRE_FORDELER = /^(flere|andre|relaterte|relevante|lignende) (medlems)?fordeler$/i;

/** Kilden lister opp hvilke butikker avtalen gjelder i. Posisjonene våre dekker hele kjeden, så det må sies. */
const BARE_ENKELTE = /gjelder i følgende butikker/i;

/** Null når siden ikke handler om en rabatt, for eksempel et medlemsblad eller en kurskalender. */
export function lesFordel(html: string, url: string, { ingress: egenIngress, seBortFra }: Lesevalg = {}): RåRabatt | null {
  const $ = cheerio.load(html);
  // Noen nettsteder koder tegnene to ganger, så «får» står som «f&aring;r» etter første tolkning.
  const meta = (navn: string) =>
    rens(cheerio.load($(`meta[property="${navn}"], meta[name="${navn}"]`).first().attr('content') ?? '').text());

  // Enkelte titler gjentar starten: «Medlemsrabatt hos Medlemsrabatt hos …».
  const tittel = (rens($('h1').first().text()) || meta('og:title') || rens($('title').text())).replace(/^(.{8,}) \1/, '$1');
  if (!tittel) return null;

  const overskrifter = new Set($('h1, h2, h3, h4, h5').toArray().map((e) => rens($(e).text())));
  // Lenker fjernes fordi sidene avslutter med kort som reklamerer for andre rabatter.
  const alle = lesLinjer(lesInnhold($, true).text());
  const slutt = alle.findIndex((l) => ANDRE_FORDELER.test(l));
  const linjer = alle.slice(0, slutt < 0 ? undefined : slutt).filter((l) => !seBortFra?.test(l));
  const avsnitt = linjer.filter((l) => l !== tittel && l.length > 40 && !overskrifter.has(l));
  // WordPress lager sammendrag av de første ordene på siden når redaksjonen ikke har skrevet noe. De ender på «[…]».
  const sammendrag = [meta('description'), meta('og:description')].filter((t) => t && !/\[(…|\.{3})\]$/.test(t));
  const ingress = (
    [
      ...avsnitt.filter((l) => egenIngress?.test(l)),
      ...(egenIngress ? [] : sammendrag.filter((t) => !seBortFra?.test(t))),
      ...avsnitt.filter((l) => RABATTORD.test(l)),
      ...avsnitt,
    ][0] ?? ''
  )
    .replace(/^metabeskrivelse:\s*/i, '')
    .replace(LES_MER, '');
  if (![tittel, ingress, ...linjer].some((l) => RABATTORD.test(l))) return null;

  // Ingressen er redaksjonens egen oppsummering og går foran tall lenger nede på siden.
  const kort = `${tittel}\n${ingress}`;
  const verdi = finnVerdi(kort) ?? finnVerdi(linjer.join('\n'));
  return {
    url,
    tittel: medNavn(tittel, url),
    beskrivelse: [forkort(ingress), linjer.some((l) => BARE_ENKELTE.test(l)) && 'Gjelder bare enkelte butikker.']
      .filter(Boolean)
      .join(' '),
    verdi,
    pris: verdi ? null : (finnPris(kort) ?? finnPris(linjer.join('\n'))),
  };
}

export function lesListe(html: string, url: string, kilde: Omit<Listekilde, 'program' | 'sider'>): RåRabatt[] {
  const $ = cheerio.load(html);
  const innhold = lesInnhold($, false);
  const område = kilde.område ? $(kilde.område) : innhold;
  // Merker overskriftene, så teksten kan deles der. Lenkene beholdes fordi overskriften ofte er en lenke.
  område.find(kilde.overskrift ?? 'h1, h2, h3, h4').each((_, e) => {
    $(e).text(`\n${MERKE}${rens($(e).text())}\n`);
  });
  const rabatter: RåRabatt[] = [];
  // Skilletegnet etter hvert område hindrer at teksten fra ett kort glir inn i det neste.
  for (const del of område.toArray().flatMap((e) => $(e).text().split(MERKE).slice(1))) {
    const [tittel, ...alle] = lesLinjer(del);
    // Noen lister har publiseringsdatoen klistret foran teksten: «16.01.202015% rabatt».
    const linjer = alle.map((l) => l.replace(/^\d{2}\.\d{2}\.\d{4}/, '').trim()).filter((l) => l && !/^logg inn\b/i.test(l));
    if (!tittel || kilde.utelat?.test(tittel) || ![tittel, ...linjer].some((l) => RABATTORD.test(l))) continue;
    const tekst = linjer.filter((l) => l.length > 20);
    const beskrivelse = tekst.find((l) => finnVerdi(l)) ?? tekst.find((l) => RABATTORD.test(l)) ?? tekst[0] ?? '';
    const verdi = finnVerdi([tittel, ...linjer].join('\n'));
    rabatter.push({
      url: delAvSide(url, tittel),
      tittel,
      beskrivelse: forkort(beskrivelse),
      verdi,
      pris: verdi ? null : finnPris([tittel, ...linjer].join('\n')),
    });
  }
  return rabatter;
}

/** E-postadresser som er skjult for roboter, blir til meningsløs tekst. */
const SKJULT_ADRESSE = /\[email\s+protected\]|e-postadressen er beskyttet|aktivere javas[ck]ript/i;

/** Setter punktum når det kommer mer tekst etter, siden punktlister sjelden har det selv. */
const avslutt = (tekst: string, mer?: string) => (mer && !/[.!?…]$/.test(tekst) ? `${tekst}.` : tekst);

/** Feiler når teksten er borte. Da er siden lagt om eller fordelen avviklet, og kilden må ses over. */
export function lesUtdrag(html: string, { url, tittel, mønster, butikker, gjelder }: Utdragskilde['utdrag'][number]): RåRabatt {
  const linje = lesLinjer(lesInnhold(cheerio.load(html), false).text()).find((l) => mønster.test(l));
  if (!linje) throw new Error(`Fant ikke teksten om «${tittel}» på ${url}`);
  // Hopper over reklamesetninger foran selve fordelen.
  const setninger = delSetninger(linje).filter((s) => !SKJULT_ADRESSE.test(s));
  const tekst = setninger.slice(Math.max(0, setninger.findIndex((s) => mønster.test(s)))).join(' ');
  const verdi = finnVerdi(tekst);
  return {
    url: delAvSide(url, tittel),
    tittel,
    beskrivelse: [avslutt(forkort(tekst), gjelder), gjelder].filter(Boolean).join(' '),
    verdi,
    pris: verdi ? null : finnPris(tekst),
    butikker,
  };
}

export async function samle(kilde: Kilde, hent: Henter): Promise<RåRabatt[]> {
  if ('sider' in kilde) {
    const lister: RåRabatt[][] = [];
    for (const url of kilde.sider) lister.push(lesListe(await hent(url), url, kilde));
    // Samme fordel kan stå på flere av sidene, eller både øverst og i listen.
    const unike = new Map<string, RåRabatt>();
    for (const r of lister.flat()) if (!unike.has(r.tittel.toLowerCase())) unike.set(r.tittel.toLowerCase(), r);
    return [...unike.values()];
  }
  if ('utdrag' in kilde) {
    const sider = new Map<string, string>();
    for (const { url } of kilde.utdrag) if (!sider.has(url)) sider.set(url, await hent(url));
    return kilde.utdrag.map((u) => lesUtdrag(sider.get(u.url)!, u));
  }
  return samleLenker(kilde, hent);
}

async function samleLenker(kilde: Lenkekilde, hent: Henter): Promise<RåRabatt[]> {
  const lenker = new Set<string>();
  const oversikter = new Set(kilde.start);
  // Et Set tar med det som legges til underveis, så nye oversiktssider følges også.
  for (const side of oversikter) {
    const html = await hent(side);
    for (const lenke of finnLenker(html, side, kilde)) lenker.add(lenke);
    if (kilde.oversikter) {
      for (const oversikt of finnLenker(html, side, { lenke: kilde.oversikter })) oversikter.add(oversikt);
    }
  }
  if (lenker.size > MAKS_SIDER) throw new Error(`Fant ${lenker.size} lenker, mer enn grensen på ${MAKS_SIDER}`);

  const rabatter: RåRabatt[] = [];
  for (const url of lenker) {
    try {
      const fordel = lesFordel(await hent(url), url, kilde);
      if (fordel) rabatter.push(fordel);
    } catch (feil) {
      // Andre feil stopper kilden, ellers ville rabatten feilaktig bli meldt som fjernet.
      if (!(feil instanceof Utilgjengelig)) throw feil;
    }
  }
  return rabatter;
}
