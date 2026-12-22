import type { Posisjoner, Punkt } from '../typer';
import { avstandMeter } from './naerhet';

// iOS overvåker høyst 20 områder per app. Ett går til å oppdage at brukeren har flyttet seg.
export const MAKS_OMRÅDER = 19;
export const RADIUS_M = 150;
export const FLYTTET = 'flyttet';

export type Område = { id: string; punkt: Punkt; radius: number };

/**
 * Velger områdene som er verdt å overvåke fra der brukeren er nå. Butikker tett på hverandre,
 * som på et kjøpesenter, deler område.
 *
 * Området FLYTTET ligger rundt brukeren og rekker halvveis til det fjerneste valgte området.
 * Innenfor det er alle butikker nærmere enn kanten med i utvalget. Når brukeren forlater det,
 * må utvalget gjøres på nytt.
 */
export function velgOmråder(her: Punkt, posisjoner: Posisjoner): Område[] {
  const nærmest = Object.values(posisjoner)
    .flat()
    .map((punkt) => ({ punkt, avstand: avstandMeter(her, punkt) }))
    .sort((a, b) => a.avstand - b.avstand);

  const valgt: typeof nærmest = [];
  for (const kandidat of nærmest) {
    if (valgt.length === MAKS_OMRÅDER) break;
    if (valgt.some((v) => avstandMeter(v.punkt, kandidat.punkt) < RADIUS_M)) continue;
    valgt.push(kandidat);
  }
  if (valgt.length === 0) return [];

  // Er alle butikkene med, blir utvalget det samme uansett hvor brukeren går.
  const alleErMed = valgt.length < MAKS_OMRÅDER;
  const halvveis = valgt[valgt.length - 1]!.avstand / 2;
  return [
    ...valgt.map(({ punkt }) => ({ id: punkt.join(','), punkt, radius: RADIUS_M })),
    { id: FLYTTET, punkt: her, radius: alleErMed ? 20_000 : Math.min(Math.max(halvveis, 200), 20_000) },
  ];
}
