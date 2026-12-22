import type { Kategori, Verdi } from '../typer';
import { besteFørst, type Gruppe } from './naerhet';

/** Måtene rabattene kan fordeles på. */
export type Måte = 'nærmest' | 'verdi' | 'kategori';

/** Så mange butikker vises under hver verdi før brukeren ber om alle. */
export const VIS_VERDIER = 10;

export type Rad =
  | { slag: 'butikk'; nøkkel: string; gruppe: Gruppe }
  | { slag: 'overskrift'; nøkkel: string; navn: string }
  /** En kategori som åpnes og lukkes med et trykk. */
  | { slag: 'kategori'; nøkkel: string; navn: string; antall: number; åpen: boolean }
  | { slag: 'flere'; nøkkel: string; navn: string; skjult: number };

// Prosent og kroner kan ikke sammenlignes uten å vite hva varen koster, så de får hver sin liste.
const VERDIER: { enhet: Verdi['enhet'] | null; navn: string }[] = [
  { enhet: 'prosent', navn: 'Mest i prosent' },
  { enhet: 'kroner', navn: 'Mest i kroner' },
  { enhet: 'øre/liter', navn: 'Drivstoff' },
  { enhet: 'øre/kWh', navn: 'Lading og strøm' },
  { enhet: null, navn: 'Andre tilbud og fordeler' },
];

const UTEN_KATEGORI: Kategori = { id: 'annet', navn: 'Annet' };

const avstand = (g: Gruppe) => g.avstand ?? Infinity;
// Infinity - Infinity er NaN, som gir neste ledd ordet.
const nærmestFørst = (a: Gruppe, b: Gruppe) => avstand(a) - avstand(b) || 0;
const mestVerdt = (a: Gruppe, b: Gruppe) => besteFørst(a.rabatter[0]!, b.rabatter[0]!);

const butikkrad = (del: string) => (gruppe: Gruppe): Rad => ({ slag: 'butikk', nøkkel: `${del}/${gruppe.nøkkel}`, gruppe });

function etterVerdi(grupper: Gruppe[], åpne: ReadonlySet<string>): Rad[] {
  return VERDIER.flatMap(({ enhet, navn }): Rad[] => {
    const nøkkel = `verdi-${enhet}`;
    // En butikk med avslag i både prosent og kroner står begge steder, med de rabattene som hører til.
    const treff = grupper
      .map((g) => ({ ...g, rabatter: g.rabatter.filter((r) => (r.verdi?.enhet ?? null) === enhet) }))
      .filter((g) => g.rabatter.length > 0)
      .sort((a, b) => mestVerdt(a, b) || nærmestFørst(a, b));
    if (treff.length === 0) return [];
    const synlige = åpne.has(nøkkel) || treff.length <= VIS_VERDIER + 1 ? treff : treff.slice(0, VIS_VERDIER);
    const skjult = treff.length - synlige.length;
    return [
      { slag: 'overskrift', nøkkel, navn },
      ...synlige.map(butikkrad(nøkkel)),
      ...(skjult > 0 ? [{ slag: 'flere' as const, nøkkel, navn, skjult }] : []),
    ];
  });
}

function etterKategori(grupper: Gruppe[], kategorier: Kategori[], åpne: ReadonlySet<string>, alleÅpne: boolean): Rad[] {
  const kjente = new Set(kategorier.map((k) => k.id));
  const alle = kjente.has(UTEN_KATEGORI.id) ? kategorier : [...kategorier, UTEN_KATEGORI];
  return alle.flatMap(({ id, navn }): Rad[] => {
    const treff = grupper.filter((g) => (kjente.has(g.kategori) ? g.kategori : UTEN_KATEGORI.id) === id);
    if (treff.length === 0) return [];
    const nøkkel = `kategori-${id}`;
    const åpen = alleÅpne || åpne.has(nøkkel);
    // Rabatter som gjelder flere kjeder, telles én gang.
    const antall = new Set(treff.flatMap((g) => g.rabatter.map((r) => r.id))).size;
    const sortert = åpen ? treff.sort((a, b) => nærmestFørst(a, b) || mestVerdt(a, b)) : [];
    return [{ slag: 'kategori', nøkkel, navn, antall, åpen }, ...sortert.map(butikkrad(nøkkel))];
  });
}

/**
 * Radene i rabattlisten. `grupper` kommer med den nærmeste butikken først. `åpne` er nøklene til delene brukeren har
 * åpnet. Et søk åpner alle kategoriene, ellers ville treffene vært skjult.
 */
export function fordel(
  grupper: Gruppe[],
  måte: Måte,
  { kategorier = [], åpne, søker }: { kategorier?: Kategori[] | undefined; åpne: ReadonlySet<string>; søker: boolean },
): Rad[] {
  if (måte === 'verdi') return etterVerdi(grupper, åpne);
  if (måte === 'kategori') return etterKategori(grupper, kategorier, åpne, søker);
  return grupper.map(butikkrad('nær'));
}
