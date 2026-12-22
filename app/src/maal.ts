// MIDLERTIDIG: måler hva som tar tid i Hermes på Android. Skal ikke til main.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fordel } from './logikk/fordeling';
import { grupper, mineButikker, sorteringsnøkkel } from './logikk/naerhet';
import { velgOmråder } from './logikk/regioner';
import type { Data, Punkt } from './typer';

const tid = (navn: string, f: () => unknown) => {
  const alle: number[] = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    f();
    alle.push(performance.now() - start);
  }
  console.log(`MAALT ${navn}: første ${alle[0]!.toFixed(1)} ms, beste ${Math.min(...alle).toFixed(1)} ms`);
};

export const merk = (hva: string) => {
  const p = performance as unknown as { now(): number; rnStartupTiming?: { startTime?: number } };
  console.log(`MAALT ${hva}: ${(p.now() - (p.rnStartupTiming?.startTime ?? 0)).toFixed(0)} ms etter start`);
};

export async function mål(data: Data) {
  const her: Punkt = [59.9139, 10.7522];
  const start = performance.now();
  const deler = await Promise.all([0, 1, 2, 3].map((i) => AsyncStorage.getItem(`data-v3-${i}`)));
  console.log(`MAALT lese fra lagringen: ${(performance.now() - start).toFixed(1)} ms, ${deler.join('').length} tegn`);
  const tekst = JSON.stringify(data);
  tid('JSON.parse alt', () => JSON.parse(tekst));
  tid('JSON.stringify alt', () => JSON.stringify(data));
  for (const valg of [['trumf', 'tekna'], ['obos', 'naf', 'trumf', 'tekna'], ['studentkortet', 'obos', 'naf', 'trumf', 'tekna', 'coop-medlem', 'lofavor', 'huseierne']]) {
    const mine = new Set(valg);
    const g = grupper(data, mine, her);
    const navn = g.map((x) => x.navn);
    console.log(`MAALT -- ${valg.length} valg, ${g.length} kort`);
    tid('sortere med localeCompare (før)', () => [...navn].sort((a, b) => a.localeCompare(b, 'nb')));
    tid('sortere med nøkkel (nå)', () => {
      const n = new Map(navn.map((x) => [x, sorteringsnøkkel(x)]));
      return [...navn].sort((a, b) => (n.get(a)! < n.get(b)! ? -1 : 1));
    });
    tid('små bokstaver i all tekst (før, per bokstav i søket)', () => g.map((x) => x.rabatter.map((r) => r.tittel.toLowerCase() + r.beskrivelse.toLowerCase())));
    tid('grupper med posisjon', () => grupper(data, mine, her));
    tid('grupper uten posisjon', () => grupper(data, mine, null));
    tid('søk', () => grupper(data, mine, her, 'hotell'));
    tid('mest verdi', () => fordel(g, 'verdi', { åpne: new Set(), søker: false }));
    tid('velge områder for varsler', () => velgOmråder(her, mineButikker(data, mine)));
  }
  console.log('MAALT ferdig');
}
