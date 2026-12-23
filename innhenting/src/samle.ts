import * as cheerio from 'cheerio';
import { z } from 'zod';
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
  /** CSS-velger for deler av siden som skal ses bort fra, som tilfeldige andre fordeler nederst. */
  fjern?: string;
  /** Butikkene fordelene gjelder i, når verken tittelen eller teksten nevner en butikk. */
  butikker?: string[];
  /** Tekst som treffer, handler om noe annet enn fordelen, eller er foreldet hos kilden. */
  seBortFra?: RegExp;
};

/** Alle fordelene står på samme side, hver under sin overskrift. */
type Listekilde = {
  program: Program;
  sider: string[];
  /** Fordeler på siden som ikke står under en egen overskrift. */
  utdrag?: Utdragskilde['utdrag'];
  /** CSS-velger for delen av siden der fordelene står. Uten den brukes hele innholdet. */
  område?: string;
  /** CSS-velger for overskriftene som starter en ny fordel. */
  overskrift?: string;
  /** Overskrifter som ikke er en fordel, selv om teksten under nevner rabatt. */
  utelat?: RegExp;
  /** Butikkene fordelene gjelder i, når verken tittelen eller teksten nevner en butikk. */
  butikker?: string[];
  /** CSS-velger for elementer som står for seg selv på siden, men ellers ville gli sammen med teksten ved siden av. */
  skill?: string;
  /** Sant når hvert område er et kort med lenke til fordelens egen side. */
  lenker?: boolean;
  /**
   * Settes når listen er lokale avtaler, og legges til i beskrivelsen. Da kommer alle med, også de som bare har satsen
   * i et bilde, og de kobles ikke til kjeder: Intersport i Verdal er ikke alle Intersport-butikker.
   */
  lokal?: string;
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
    /** Månedsprisen for ansatte, når fordelen er en pris og prosentene i teksten gjelder noe annet. Leses etter linjen. */
    månedspris?: RegExp;
  }[];
};

/** Et boligbyggelag på fordelerformedlemmer.no. Avtalene ligger som data i siden. */
type Boligbyggelagskilde = {
  program: Program;
  /** Siste ledd i adressen til laget. */
  boligbyggelag: string;
};

export type Kilde = Lenkekilde | Listekilde | Utdragskilde | Boligbyggelagskilde;

// Myke bindestreker og mellomrom uten bredde er usynlige, men hindrer søk.
const rens = (tekst: string) => tekst.replace(/[\u00ad\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim();

const rensTittel = (tekst: string) =>
  rens(tekst.replace(/[\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}\ufe0f\u200d]/gu, ''))
    .replace(/^[\s.,:|–-]+/, '')
    .replace(/^nyhet!?:\s*/i, '');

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
function medNavn(tittel: string, url: string, tekst: string): string {
  const slug = decodeURIComponent(new URL(url).pathname.split('/').at(-1) ?? '').toLowerCase();
  const enkel = (t: string) =>
    t
      .toLowerCase()
      .replace(/æ|ä|ae/g, 'a')
      .replace(/ø|ö|oe/g, 'o')
      .replace(/å|aa/g, 'a')
      .normalize('NFD')
      .replace(/[^a-z0-9]/g, '');
  const ord = slug.split('-').filter((o) => o.length > 1);
  if (ord.length === 0 || ord.some((o) => enkel(tittel).includes(enkel(o)))) return tittel;
  // Siden skriver navnet riktig: «leroy-mat» er «Lerøy Mat».
  const bokstaver: Record<string, string> = { a: '[aæåä]', e: '[eé]', o: '[oøö]', u: '[uü]' };
  const mønster = ord.map((o) => o.replace(/[^\wæøå]/g, '.').replace(/[aeou]/g, (b) => bokstaver[b]!)).join('[\\s.&-]*');
  const funnet = new RegExp(`(?<![\\wæøå])${mønster}(?![\\wæøå])`, 'i').exec(tekst)?.[0];
  // Nevner siden aldri navnet, kan adressen være feil. Da trengs den bare når tittelen ikke sier noe selv.
  if (!funnet && /rabatt|%/i.test(tittel)) return tittel;
  const navn = funnet ?? ord.join(' ');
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

/** Noen kort har tallet og ordet i hver sin blokk: «5 %» og «rabatt». */
const BARE_TALL = /^((opptil|inntil) )?\d{1,2}([.,]\d)? ?%$/i;
const BARE_ORD = /^(\S*rabatt|bonus|avslag|på)(?![a-zæøå])/i;

const lesLinjer = (tekst: string) =>
  tekst
    .split('\n')
    .map(rens)
    .filter(Boolean)
    .reduce<string[]>((linjer, linje) => {
      if (BARE_TALL.test(linjer.at(-1) ?? '') && BARE_ORD.test(linje)) linjer.push(`${linjer.pop()} ${linje}`);
      else linjer.push(linje);
      return linjer;
    }, []);

const forkort = (tekst: string) =>
  tekst.length > MAKS_BESKRIVELSE ? `${tekst.slice(0, MAKS_BESKRIVELSE).replace(/\s\S*$/, '')} …` : tekst;

/** Adresse til én fordel på en side med flere. */
const delAvSide = (url: string, tittel: string) =>
  `${url}#${tittel.toLowerCase().replace(/[^a-z0-9æøå]+/g, '-').replace(/^-|-$/g, '')}`;

type Lesevalg = Pick<Lenkekilde, 'ingress' | 'seBortFra' | 'fjern'> & {
  /** Sammendrag som er like på mange av sidene. De beskriver nettstedet, ikke fordelen. */
  felles?: ReadonlySet<string>;
};

/** Overskriften over kort som reklamerer for andre fordeler nederst på siden. */
const ANDRE_FORDELER = /^(flere|andre|relaterte|relevante|lignende) (medlems)?fordeler$/i;

/** Kilden lister opp hvilke butikker avtalen gjelder i. Posisjonene våre dekker hele kjeden, så det må sies. */
const BARE_ENKELTE = /gjelder i følgende butikker/i;

// Noen nettsteder koder tegnene to ganger, så «får» står som «f&aring;r» etter første tolkning.
const lesMeta = ($: cheerio.CheerioAPI, navn: string) =>
  rens(cheerio.load($(`meta[property="${navn}"], meta[name="${navn}"]`).first().attr('content') ?? '').text());

/** Sammendragene som går igjen på minst tre sider. */
function finnFelles(sider: string[]): Set<string> {
  const antall = new Map<string, number>();
  for (const html of sider) {
    const $ = cheerio.load(html);
    for (const tekst of new Set([lesMeta($, 'description'), lesMeta($, 'og:description')])) {
      antall.set(tekst, (antall.get(tekst) ?? 0) + 1);
    }
  }
  return new Set([...antall].filter(([, n]) => n >= 3).map(([tekst]) => tekst));
}

/** Null når siden ikke handler om en rabatt, for eksempel et medlemsblad eller en kurskalender. */
export function lesFordel(html: string, url: string, { ingress: egenIngress, seBortFra, fjern, felles }: Lesevalg = {}): RåRabatt | null {
  const $ = cheerio.load(html);
  if (fjern) $(fjern).remove();
  const meta = (navn: string) => lesMeta($, navn);

  // Enkelte titler gjentar starten: «Medlemsrabatt hos Medlemsrabatt hos …».
  const tittel = rensTittel($('h1').first().text() || meta('og:title') || $('title').text()).replace(/^(.{8,}) \1/, '$1');
  if (!tittel) return null;

  const h1 = rens($('h1').first().text());
  const overskrifter = new Set($('h1, h2, h3, h4, h5').toArray().map((e) => rens($(e).text())));
  // Lenker fjernes fordi sidene avslutter med kort som reklamerer for andre rabatter.
  const alle = lesLinjer(lesInnhold($, true).text());
  const slutt = alle.findIndex((l) => ANDRE_FORDELER.test(l));
  const linjer = alle.slice(0, slutt < 0 ? undefined : slutt).filter((l) => !seBortFra?.test(l));
  const avsnitt = linjer.filter((l) => l !== h1 && l.length > 40 && !overskrifter.has(l));
  // WordPress lager sammendrag av de første ordene på siden når redaksjonen ikke har skrevet noe. De ender på «[…]».
  const sammendrag = [meta('description'), meta('og:description')].filter(
    (t) => t && !felles?.has(t) && !/\[(…|\.{3})\]$/.test(t),
  );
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
    tittel: medNavn(tittel, url, $('body').text()),
    beskrivelse: [forkort(ingress), linjer.some((l) => BARE_ENKELTE.test(l)) && 'Gjelder bare enkelte butikker.']
      .filter(Boolean)
      .join(' '),
    verdi,
    pris: verdi ? null : (finnPris(kort) ?? finnPris(linjer.join('\n'))),
  };
}

/** Overskrifter over hele listen, eller over hjelpetekst. */
const IKKE_FORDEL =
  /^((alle |våre |dine )?(medlems|kunde)?(fordeler|rabatter)|slik (bruker|fungerer|får|finner) .*|relatert innhold|ofte stilte spørsmål.*)[:.]?$/i;

/** Adressen kortet lenker til, når den er på samme nettsted. */
function kortlenke(kort: cheerio.Cheerio<any>, side: string): string | null {
  const adresse = kort.is('a[href]') ? kort.attr('href') : kort.find('a[href]').first().attr('href');
  if (!adresse || !URL.canParse(adresse, side)) return null;
  const url = new URL(adresse, side);
  return url.origin === new URL(side).origin && url.pathname !== new URL(side).pathname ? url.href : null;
}

export function lesListe(html: string, url: string, kilde: Omit<Listekilde, 'program' | 'sider' | 'utdrag'>): RåRabatt[] {
  const $ = cheerio.load(html);
  if (kilde.skill) $(kilde.skill).before('\n').after('\n');
  const innhold = lesInnhold($, false);
  const område = kilde.område ? $(kilde.område) : innhold;
  // Merker overskriftene, så teksten kan deles der. Lenkene beholdes fordi overskriften ofte er en lenke.
  område.find(kilde.overskrift ?? 'h1, h2, h3, h4').each((_, e) => {
    $(e).text(`\n${MERKE}${rens($(e).text())}\n`);
  });
  const rabatter: RåRabatt[] = [];
  // Skilletegnet etter hvert område hindrer at teksten fra ett kort glir inn i det neste.
  const deler = område.toArray().flatMap((e) => {
    const lenke = kilde.lenker ? kortlenke($(e), url) : null;
    return $(e).text().split(MERKE).slice(1).map((tekst) => ({ tekst, lenke }));
  });
  for (const { tekst: del, lenke } of deler) {
    const [overskrift, ...alle] = lesLinjer(del);
    const tittel = rensTittel(overskrift ?? '');
    // Noen lister har publiseringsdatoen klistret foran teksten: «16.01.202015% rabatt».
    const linjer = alle.map((l) => l.replace(/^\d{2}\.\d{2}\.\d{4}/, '').trim()).filter((l) => l && !/^logg inn\b/i.test(l));
    // Kort uten overskrift begynner med lenken sin.
    if (!tittel || /^les mer$/i.test(tittel) || IKKE_FORDEL.test(tittel) || kilde.utelat?.test(tittel) || !(kilde.lokal || [tittel, ...linjer].some((l) => RABATTORD.test(l)))) continue;
    const tekst = linjer.filter((l) => l.length > 20);
    const beskrivelse = tekst.find((l) => finnVerdi(l)) ?? tekst.find((l) => RABATTORD.test(l)) ?? tekst[0] ?? '';
    const verdi = finnVerdi([tittel, ...linjer].join('\n'));
    rabatter.push({
      url: lenke ?? delAvSide(url, tittel),
      tittel,
      beskrivelse: [beskrivelse && avslutt(forkort(beskrivelse), kilde.lokal), kilde.lokal].filter(Boolean).join(' '),
      verdi,
      pris: verdi ? null : finnPris([tittel, ...linjer].join('\n')),
      ...(kilde.lokal && { butikker: [] }),
    });
  }
  return rabatter;
}

/** E-postadresser som er skjult for roboter, blir til meningsløs tekst. */
const SKJULT_ADRESSE = /\[email\s+protected\]|e-postadressen er beskyttet|aktivere javas[ck]ript/i;

/** Setter punktum når det kommer mer tekst etter, siden punktlister sjelden har det selv. */
const avslutt = (tekst: string, mer?: string) => (mer && !/[.!?…:;,]$/.test(tekst) ? `${tekst}.` : tekst);

/** Feiler når teksten er borte. Da er siden lagt om eller fordelen avviklet, og kilden må ses over. */
export function lesUtdrag(html: string, { url, tittel, mønster, butikker, gjelder, månedspris }: Utdragskilde['utdrag'][number]): RåRabatt {
  const linjer = lesLinjer(lesInnhold(cheerio.load(html), false).text());
  const linje = linjer.find((l) => mønster.test(l));
  if (!linje) throw new Error(`Fant ikke teksten om «${tittel}» på ${url}`);
  // Hopper over reklamesetninger foran selve fordelen.
  const setninger = delSetninger(linje).filter((s) => !SKJULT_ADRESSE.test(s));
  const tekst = setninger.slice(Math.max(0, setninger.findIndex((s) => mønster.test(s)))).join(' ');
  const kroner = månedspris?.exec(linjer.slice(linjer.indexOf(linje)).join('\n'))?.[1];
  if (månedspris && !kroner) throw new Error(`Fant ikke prisen til «${tittel}» på ${url}`);
  const verdi = kroner ? null : finnVerdi(tekst);
  return {
    url: delAvSide(url, tittel),
    tittel,
    beskrivelse: [avslutt(forkort(tekst), gjelder), gjelder].filter(Boolean).join(' '),
    verdi,
    pris: kroner ? `Pris ${kroner} kr/md.` : verdi ? null : finnPris(tekst),
    butikker,
  };
}

const FORDELSPROGRAM = 'https://fordelerformedlemmer.no';

const Avtale = z.object({
  contractNo: z.number(),
  contractType: z.string(),
  partnerType: z.string(),
  name: z.string(),
  teaser: z.string().nullish(),
  benefit: z.string().nullish(),
  bonusText: z.string().nullish(),
  discountText: z.string().nullish(),
  validTo: z.string().nullish(),
});
type Avtale = z.infer<typeof Avtale>;

const Fordelsside = z.object({
  propsInitialBblContracts: z.object({ contracts: z.array(Avtale) }),
});

/** Teksten i et felt som inneholder HTML. */
function lesFelt(html: string | null | undefined): string[] {
  const $ = cheerio.load(html ?? '');
  $(BLOKKER).after('\n');
  return lesLinjer($('body').text()).map((l) => l.replace(/^[-–•✓✔✅\s]+/u, '')).filter(Boolean);
}

/** Avtalene til et boligbyggelag. Rabatt går foran bonus, siden den merkes med en gang. */
export function lesAvtaler(avtaler: Avtale[], side: string, dato: string): RåRabatt[] {
  return avtaler
    .filter((a) => !a.validTo || a.validTo.slice(0, 10) >= dato)
    .map((a) => {
      const vilkår = lesFelt(a.benefit);
      const satser = [a.discountText, a.bonusText].map((t) => rens(t ?? ''));
      const linjer = [vilkår, lesFelt(a.teaser), satser].find((l) => l.some((x) => RABATTORD.test(x))) ?? vilkår;
      const iVilkår = finnVerdi(vilkår.join('\n'));
      const verdi =
        finnVerdi(`Rabatt: ${satser[0]}`) ?? (iVilkår?.bonus === false ? iVilkår : (finnVerdi(satser[1]!) ?? iVilkår));
      return {
        url: `${side}#${a.contractNo}`,
        tittel: rensTittel(a.name),
        beskrivelse: [
          forkort(linjer.filter(Boolean).map((l, i) => avslutt(l, linjer[i + 1])).join(' ')),
          a.contractType === 'Local' && 'Lokal avtale.',
        ]
          .filter(Boolean)
          .join(' '),
        verdi,
        pris: verdi ? null : finnPris([...satser, ...vilkår].join('\n')),
        // Avtaler med nettbutikker gjelder ikke i butikkene, selv om kjeden har noen.
        ...(a.partnerType === 'Online' && { butikker: [] }),
      };
    });
}

async function samleBoligbyggelag({ boligbyggelag }: Boligbyggelagskilde, hent: Henter): Promise<RåRabatt[]> {
  const side = `${FORDELSPROGRAM}/${boligbyggelag}`;
  const { props, buildId } = JSON.parse(cheerio.load(await hent(side))('#__NEXT_DATA__').text());
  let data = Fordelsside.safeParse(props.pageProps);
  if (!data.success) {
    // Etter en oppdatering hos dem er siden tom til noen ber om dataene.
    const svar = await hent(`${FORDELSPROGRAM}/_next/data/${buildId}/${boligbyggelag}.json?subdomain=${boligbyggelag}`);
    data = Fordelsside.safeParse(JSON.parse(svar).pageProps);
  }
  if (!data.success) throw new Error(`Fant ikke avtalene på ${side}`);
  return lesAvtaler(data.data.propsInitialBblContracts.contracts, side, new Date().toISOString().slice(0, 10));
}

export async function samle(kilde: Kilde, hent: Henter): Promise<RåRabatt[]> {
  if ('boligbyggelag' in kilde) return samleBoligbyggelag(kilde, hent);
  if ('sider' in kilde) {
    const lister: RåRabatt[][] = [];
    for (const url of kilde.sider) {
      const html = await hent(url);
      lister.push(lesListe(html, url, kilde), (kilde.utdrag ?? []).filter((u) => u.url === url).map((u) => lesUtdrag(html, u)));
    }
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

  const sider = new Map<string, string>();
  for (const url of lenker) {
    try {
      sider.set(url, await hent(url));
    } catch (feil) {
      // Andre feil stopper kilden, ellers ville rabatten feilaktig bli meldt som fjernet.
      if (!(feil instanceof Utilgjengelig)) throw feil;
    }
  }
  const valg = { ...kilde, felles: finnFelles([...sider.values()]) };
  return [...sider].map(([url, html]) => lesFordel(html, url, valg)).filter((r) => r !== null);
}
