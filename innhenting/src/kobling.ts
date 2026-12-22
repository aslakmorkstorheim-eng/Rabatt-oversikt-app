import type { Butikk } from './typer.ts';

const normaliser = (tekst: string) =>
  ` ${tekst
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/\s*&\s*/g, '&')
    .replace(/[^a-z0-9æøåäöü&]+/g, ' ')
    .trim()} `;

// «Få 15 % rabatt i VITA sin nettbutikk» hjelper ikke den som står i butikken.
const PÅ_NETT = /\bnettbutikk|\bpå nett(?![a-zæøå])/i;
const I_BUTIKK = /\bi (\S+ )?(butikk|varehus|utsalg)|butikker|butikken\b|fysisk|både|fabrikkutsalg|restaurant/i;

/**
 * Finner butikkene en rabatt gjelder. Navnet i tittelen eller siste ledd i adressen går foran. Av
 * beskrivelsen brukes bare første setning, fordi resten ofte omtaler andre i forbifarten.
 */
export function finnButikker(
  { tittel, url, beskrivelse }: { tittel: string; url: string; beskrivelse: string },
  alle: Butikk[],
): string[] {
  // «Norli.no» er nettbutikken, ikke bokhandlene.
  if (/^[\wæøå-]+\.(no|com|se)$/i.test(tittel)) return [];
  const start = beskrivelse.split(/[.!?]\s/)[0]!;
  if (PÅ_NETT.test(`${tittel} ${start}`) && !I_BUTIKK.test(`${tittel} ${start}`)) return [];
  const heleTittelen = normaliser(tittel);
  const butikker = alle.filter((b) => !b.vanligOrd && !b.ikke?.some((ord) => heleTittelen.includes(normaliser(ord))));
  const slug = normaliser(decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).at(-1) ?? ''));
  // En adresse som slutter på «/spar» er entydig, selv om ordet ikke er det i en tekst.
  const eksakt = alle.find((b) => b.vanligOrd && [b.navn, ...b.alias].some((n) => normaliser(n) === slug));
  if (eksakt) return [eksakt.id];
  for (const tekst of [heleTittelen, slug]) {
    let best: { id: string; lengde: number } | null = null;
    for (const butikk of butikker) {
      for (const navn of [butikk.navn, ...butikk.alias].map(normaliser)) {
        if (tekst.includes(navn) && navn.length > (best?.lengde ?? 0)) {
          best = { id: butikk.id, lengde: navn.length };
        }
      }
    }
    if (best) return [best.id];
  }
  const omtale = normaliser(start);
  return butikker.filter((b) => [b.navn, ...b.alias].some((n) => omtale.includes(normaliser(n)))).map((b) => b.id);
}
