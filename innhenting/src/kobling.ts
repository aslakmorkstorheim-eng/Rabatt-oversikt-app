import type { Butikk } from './typer.ts';

const normaliser = (tekst: string) =>
  ` ${tekst
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/\s*&\s*/g, '&')
    .replace(/[^a-z0-9æøåäöü&]+/g, ' ')
    .trim()} `;

/**
 * Finner butikken en rabatt gjelder, ut fra tittelen eller siste ledd i adressen. Av
 * beskrivelsen brukes bare første setning, fordi resten ofte omtaler andre i forbifarten.
 */
export function finnButikk(
  { tittel, url, beskrivelse }: { tittel: string; url: string; beskrivelse: string },
  butikker: Butikk[],
): string | null {
  const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1) ?? '';
  for (const tekst of [normaliser(tittel), normaliser(decodeURIComponent(slug))]) {
    let best: { id: string; lengde: number } | null = null;
    for (const butikk of butikker) {
      for (const navn of [butikk.navn, ...butikk.alias].map(normaliser)) {
        if (tekst.includes(navn) && navn.length > (best?.lengde ?? 0)) {
          best = { id: butikk.id, lengde: navn.length };
        }
      }
    }
    if (best) return best.id;
  }
  const omtale = normaliser(beskrivelse.split(/[.!?]\s/)[0]!);
  const nevnt = butikker.filter((b) => [b.navn, ...b.alias].some((n) => omtale.includes(normaliser(n))));
  return nevnt.length === 1 ? nevnt[0]!.id : null;
}
