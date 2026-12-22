import type { Data, Posisjoner, Punkt, Rabatt, Verdi } from '../typer';

const JORDRADIUS_M = 6_371_000;
const rad = (grader: number) => (grader * Math.PI) / 180;

export function avstandMeter(a: Punkt, b: Punkt): number {
  const dBredde = rad(b[0] - a[0]);
  const dLengde = rad(b[1] - a[1]);
  const h =
    Math.sin(dBredde / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLengde / 2) ** 2;
  return 2 * JORDRADIUS_M * Math.asin(Math.sqrt(h));
}

const BOKSTAVER: Record<string, string> = { æ: '{', ä: '{', ø: '|', ö: '|', å: '}' };

/**
 * Gir norsk alfabetisk rekkefølge med vanlig sammenligning: «{», «|» og «}» kommer rett etter «z». `localeCompare` går
 * via Java på Android for hver eneste sammenligning, og gjorde lange lister trege.
 */
export function sorteringsnøkkel(navn: string): string {
  const nøkkel = navn.toLowerCase().replace(/[æäøöå]/g, (b) => BOKSTAVER[b]!);
  return /[^ -~]/.test(nøkkel) ? nøkkel.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : nøkkel;
}

const søketekster = new WeakMap<Rabatt, string>();
/** Teksten et søk leter i. Huskes, ellers gjøres all tekst om til små bokstaver for hver bokstav brukeren skriver. */
function søketekst(rabatt: Rabatt): string {
  let tekst = søketekster.get(rabatt);
  if (tekst === undefined) {
    tekst = `${rabatt.tittel}\n${rabatt.beskrivelse}`.toLowerCase();
    søketekster.set(rabatt, tekst);
  }
  return tekst;
}

export function nærmesteAvstand(her: Punkt, punkter: Punkt[] | undefined): number | null {
  if (!punkter?.length) return null;
  return punkter.reduce((min, p) => Math.min(min, avstandMeter(her, p)), Infinity);
}

export type Gruppe = {
  nøkkel: string;
  navn: string;
  /** Meter til nærmeste butikk. Null uten posisjon, eller når rabatten ikke hører til et sted. */
  avstand: number | null;
  kategori: string;
  rabatter: Rabatt[];
};

const ENHETER: Verdi['enhet'][] = ['prosent', 'kroner', 'øre/liter', 'øre/kWh'];

/** Er tallene like, går en sikker rabatt foran «opptil», og avslag i prisen foran bonus. */
export function besteFørst(a: Rabatt, b: Rabatt): number {
  if (!a.verdi || !b.verdi) return Number(!a.verdi) - Number(!b.verdi);
  return (
    ENHETER.indexOf(a.verdi.enhet) - ENHETER.indexOf(b.verdi.enhet) ||
    b.verdi.tall - a.verdi.tall ||
    Number(a.verdi.opptil) - Number(b.verdi.opptil) ||
    Number(a.verdi.bonus) - Number(b.verdi.bonus)
  );
}

/** Brukerens rabatter gruppert per butikk, med den nærmeste butikken øverst. */
export function grupper(data: Data, mine: ReadonlySet<string>, her: Punkt | null, søk = ''): Gruppe[] {
  const butikker = new Map(data.butikker.map((b) => [b.id, b]));
  const alle = new Map<string, Gruppe>();
  for (const rabatt of data.rabatter.rabatter) {
    if (!mine.has(rabatt.programId)) continue;
    // En rabatt som gjelder flere kjeder, vises hos hver av dem.
    for (const butikkId of rabatt.butikker.length > 0 ? rabatt.butikker : [null]) {
      const nøkkel = butikkId ?? rabatt.id;
      let gruppe = alle.get(nøkkel);
      if (!gruppe) {
        const butikk = butikkId ? butikker.get(butikkId) : undefined;
        gruppe = {
          nøkkel,
          navn: butikk?.navn ?? rabatt.tittel,
          avstand: her && butikkId ? nærmesteAvstand(her, data.posisjoner[butikkId]) : null,
          kategori: butikk?.kategori ?? rabatt.kategori ?? 'annet',
          rabatter: [],
        };
        alle.set(nøkkel, gruppe);
      }
      gruppe.rabatter.push(rabatt);
    }
  }

  const ord = søk.trim().toLowerCase();
  const treffer = (g: Gruppe) =>
    g.navn.toLowerCase().includes(ord) || g.rabatter.some((r) => søketekst(r).includes(ord));

  const resultat = [...alle.values()].filter((g) => !ord || treffer(g));
  for (const gruppe of resultat) gruppe.rabatter.sort(besteFørst);
  const alfabetisk = new Map(resultat.map((g) => [g, sorteringsnøkkel(g.navn)]));
  return resultat.sort((a, b) => {
    const avstand = (a.avstand ?? Infinity) - (b.avstand ?? Infinity);
    if (avstand) return avstand;
    return alfabetisk.get(a)! < alfabetisk.get(b)! ? -1 : 1;
  });
}

/** Butikkene brukeren har rabatt hos, med posisjonene deres. */
export function mineButikker(data: Data, mine: ReadonlySet<string>): Posisjoner {
  const resultat: Posisjoner = {};
  for (const { programId, butikker } of data.rabatter.rabatter) {
    if (!mine.has(programId)) continue;
    for (const id of butikker) {
      const punkter = data.posisjoner[id];
      if (punkter) resultat[id] = punkter;
    }
  }
  return resultat;
}

export function butikkerInnen(her: Punkt, posisjoner: Posisjoner, meter: number): string[] {
  return Object.entries(posisjoner)
    .map(([id, punkter]) => ({ id, avstand: nærmesteAvstand(her, punkter) ?? Infinity }))
    .filter((b) => b.avstand <= meter)
    .sort((a, b) => a.avstand - b.avstand)
    .map((b) => b.id);
}
