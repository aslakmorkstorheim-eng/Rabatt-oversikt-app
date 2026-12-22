import type { Verdi } from './typer.ts';

export const RABATTORD = /rabatt|avslag|spar(er|e)?\b|bonus|billigere|medlemspris/i;
// Prosenttall i slike setninger er renter, avgifter og lignende, ikke rabatter.
const IKKE_RABATT = /\brente|effektiv|\bmva\b|merverdiavgift|egenandel|gebyr|startbonus|bonustap/i;

const RETT_FORAN = /(spar|rabatt på|avslag på)\s+((opptil|inntil)\s+)?$/i;

const tall = (tekst: string) => Number(tekst.replace(/[\s\u00a0]/g, '').replace(',', '.'));

const MØNSTRE: { enhet: Verdi['enhet']; regex: RegExp }[] = [
  { enhet: 'øre/liter', regex: /(\d{1,3})\s*øre\s*(?:rabatt\s*)?(?:per|pr\.?|\/)\s*l(?:iter)?\b/gi },
  { enhet: 'øre/kWh', regex: /(\d{1,3})\s*øre\s*(?:rabatt\s*)?(?:per|pr\.?|\/)\s*kw[ht]/gi },
  { enhet: 'prosent', regex: /(?:\d{1,2}\s*(?:-|–|til)\s*)?(\d{1,2}(?:[.,]\d)?)\s*(?:%|prosent)/gi },
  { enhet: 'kroner', regex: /(\d{1,3}(?:[\s\u00a0]\d{3})+|\d{2,5})\s*(?:kr\b|kroner|,-)/gi },
];

/**
 * Finner den høyeste rabatten i en tekst, i den enheten som nevnes først. Returnerer null heller enn å gjette når ingen
 * setning tydelig handler om rabatt. Appen viser da kildens egen tekst.
 */
export function finnVerdi(tekst: string): Verdi | null {
  const setninger = tekst
    .split(/(?<=[!?])\s+|(?<=\.)\s+(?=[A-ZÆØÅ])|\n+/)
    .filter((s) => RABATTORD.test(s) && !IKKE_RABATT.test(s));

  let resultat: { verdi: Verdi; plass: number } | null = null;
  for (const { enhet, regex } of MØNSTRE) {
    let plass = Infinity;
    let best: Verdi | null = null;
    const satser = new Set<number>();
    for (const [nr, setning] of setninger.entries()) {
      for (const treff of setning.matchAll(regex)) {
        const verdi = tall(treff[1]!);
        if (!(verdi > 0) || (enhet === 'prosent' && verdi >= 100)) continue;
        const foran = setning.slice(0, treff.index);
        // Kronebeløp er oftest priser. De teller bare når de står rett ved et rabattord.
        const etter = setning.slice(treff.index + treff[0].length);
        const erBeløp = /^\s*(i\s+|fast\s+)?(\S*rabatt|avslag)/i.test(etter) || RETT_FORAN.test(foran);
        if (enhet === 'kroner' && !erBeløp) continue;
        const intervall = /^\d{1,2}\s*(?:-|–|til)/.test(treff[0]) || /\d\s*(-|–|til)\s*$/.test(foran);
        const opptil = intervall || /(opptil|inntil|opp til|inn til)\s*$/i.test(foran);
        const bonus = /bonus/i.test(setning) && !/rabatt|avslag/i.test(setning);
        satser.add(verdi);
        plass = Math.min(plass, nr + treff.index / 100_000);
        if (!best || verdi > best.tall) best = { enhet, tall: verdi, opptil, bonus };
      }
    }
    if (best && plass < (resultat?.plass ?? Infinity)) {
      resultat = { verdi: { ...best, opptil: best.opptil || satser.size > 1 }, plass };
    }
  }
  return resultat?.verdi ?? null;
}

export function visVerdi(verdi: Verdi | null): string | null {
  if (!verdi) return null;
  const t = String(verdi.tall).replace('.', ',');
  const enhet = { prosent: ' %', kroner: ' kr', 'øre/liter': ' øre/liter', 'øre/kWh': ' øre/kWh' }[verdi.enhet];
  return `${verdi.opptil ? 'opptil ' : ''}${t}${enhet}${verdi.bonus ? ' bonus' : ''}`;
}
