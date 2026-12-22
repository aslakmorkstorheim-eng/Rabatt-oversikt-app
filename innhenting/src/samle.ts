import * as cheerio from 'cheerio';
import { Utilgjengelig, type Henter } from './nett.ts';
import type { Program, RåRabatt } from './typer.ts';
import { finnVerdi, RABATTORD } from './verdi.ts';

const MAKS_SIDER = 400;
const MAKS_BESKRIVELSE = 280;

export type Kilde = {
  program: Program;
  /** Oversiktssider eller nettstedskart (XML) med lenker til hver enkelt fordel. */
  start: string[];
  /** Treffer stien til flere oversiktssider som det lenkes til fra startsidene. */
  oversikter?: RegExp;
  /** Treffer stien til sidene som beskriver én fordel. */
  lenke: RegExp;
  /** Stier som passer mønsteret, men ikke er en fordel. */
  utelat?: RegExp;
  /** Ingresser som treffer, er foreldet hos kilden. Da brukes teksten på siden i stedet. */
  utdatert?: RegExp;
};

const rens = (tekst: string) => tekst.replace(/\s+/g, ' ').trim();

export function finnLenker(html: string, side: string, kilde: Pick<Kilde, 'lenke' | 'utelat'>): string[] {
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

/** Null når siden ikke handler om en rabatt, for eksempel et medlemsblad eller en kurskalender. */
export function lesFordel(html: string, url: string, utdatert?: RegExp): RåRabatt | null {
  const $ = cheerio.load(html);
  const meta = (navn: string) =>
    rens($(`meta[property="${navn}"], meta[name="${navn}"]`).first().attr('content') ?? '');

  const tittel = rens($('h1').first().text()) || meta('og:title') || rens($('title').text());
  if (!tittel) return null;

  // Lenker fjernes fordi sidene avslutter med kort som reklamerer for andre rabatter.
  $('script, style, noscript, nav, header, footer, form, a').remove();
  // Uten linjeskift mellom blokkene ville overskrifter og avsnitt gli sammen til én setning.
  $('p, li, h1, h2, h3, h4, div, br, td').after('\n');
  const innhold = $('main').length > 0 ? $('main').first() : $('body');
  const linjer = innhold.text().split('\n').map(rens).filter(Boolean);

  const ingress = (
    [meta('description'), meta('og:description'), ...linjer.filter((l) => l !== tittel && l.length > 40)].find(
      (t) => t && !utdatert?.test(t),
    ) ?? ''
  )
    .replace(/^metabeskrivelse:\s*/i, '')
    .replace(LES_MER, '');
  if (![tittel, ingress, ...linjer].some((l) => RABATTORD.test(l))) return null;
  const beskrivelse =
    ingress.length > MAKS_BESKRIVELSE ? `${ingress.slice(0, MAKS_BESKRIVELSE).replace(/\s\S*$/, '')} …` : ingress;

  return {
    url,
    tittel: medNavn(tittel, url),
    beskrivelse,
    // Ingressen er redaksjonens egen oppsummering og går foran tall lenger nede på siden.
    verdi: finnVerdi(`${tittel}\n${ingress}`) ?? finnVerdi(linjer.join('\n')),
  };
}

export async function samle(kilde: Kilde, hent: Henter): Promise<RåRabatt[]> {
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
      const fordel = lesFordel(await hent(url), url, kilde.utdatert);
      if (fordel) rabatter.push(fordel);
    } catch (feil) {
      // Andre feil stopper kilden, ellers ville rabatten feilaktig bli meldt som fjernet.
      if (!(feil instanceof Utilgjengelig)) throw feil;
    }
  }
  return rabatter;
}
