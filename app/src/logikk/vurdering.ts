import type { Data, Rabatt } from '../typer';
import { visTittel } from './visning';

/** Poeng fra 1 til 100, og kjedene som betyr mest for dem. */
export type Vurdering = { poeng: number; mest: string[] };

/** Høyere satser gjelder nesten alltid enkeltvarer, som halv pris på bilvask. */
const MAKS_PROSENT = 30;
// Omtrentlige priser i øre, for å gjøre rabatter per liter og kWh om til prosent.
const ØRE_PER = { 'øre/liter': 2000, 'øre/kWh': 500 };

function prosent({ verdi, pris }: Rabatt): number {
  if (!verdi) return pris === 'Halv pris' || pris === '2 for 1' ? MAKS_PROSENT : 0;
  // Et kronebeløp sier ikke noe uten å vite hva varen koster.
  if (verdi.enhet === 'kroner') return 0;
  const sats = verdi.enhet === 'prosent' ? verdi.tall : (100 * verdi.tall) / ØRE_PER[verdi.enhet];
  // «Opptil» er det beste tilfellet, ikke det vanlige.
  return Math.min(sats, MAKS_PROSENT) / (verdi.opptil ? 2 : 1);
}

/**
 * Vurderer hvert kort og medlemskap ut fra de høyeste rabattene hos de mest utbredte kjedene. For hver kjede teller den beste
 * rabatten, ganget med antall butikker kjeden har i Norge. Roten gjør at én stor kjede eller én høy sats ikke avgjør alt.
 * Det beste valget får 100, og de andre måles mot det. Valg uten oppgitte rabatter hos kjente kjeder får ingen vurdering.
 */
export function lagVurderinger({ rabatter: fil, butikker, posisjoner }: Data): Map<string, Vurdering> {
  const navn = new Map(butikker.map((b) => [b.id, b.navn]));
  const perProgram = new Map<string, Map<string, number>>();
  for (const rabatt of fil.rabatter) {
    const sats = prosent(rabatt);
    if (sats === 0) continue;
    let beste = perProgram.get(rabatt.programId);
    if (!beste) perProgram.set(rabatt.programId, (beste = new Map()));
    for (const id of rabatt.butikker) {
      const antall = posisjoner[id]?.length ?? 0;
      // «Byggmakker Mo i Rana» er én butikk, ikke hele kjeden.
      const lokal = /lokal avtale/i.test(rabatt.beskrivelse) || visTittel(rabatt.tittel, navn.get(id) ?? '') !== null;
      const verdi = Math.sqrt(sats * (lokal ? Math.min(antall, 1) : antall));
      if (verdi > (beste.get(id) ?? 0)) beste.set(id, verdi);
    }
  }

  const summer = fil.kort.map(({ id, programmer }) => {
    const beste = new Map<string, number>();
    for (const program of programmer) {
      for (const [butikk, verdi] of perProgram.get(program) ?? []) {
        beste.set(butikk, Math.max(verdi, beste.get(butikk) ?? 0));
      }
    }
    return { id, beste, sum: [...beste.values()].reduce((a, b) => a + b, 0) };
  });
  const høyest = Math.max(...summer.map((s) => s.sum));
  return new Map(
    summer
      .filter((s) => s.sum > 0)
      .map(({ id, beste, sum }) => [
        id,
        {
          poeng: Math.max(1, Math.round((100 * sum) / høyest)),
          mest: [...beste]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([butikk]) => navn.get(butikk) ?? butikk),
        },
      ]),
  );
}
