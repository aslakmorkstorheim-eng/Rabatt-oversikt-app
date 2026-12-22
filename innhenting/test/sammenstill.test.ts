import { expect, test } from 'vitest';
import { finnButikker } from '../src/kobling.ts';
import { sammenstill, type Kilderesultat } from '../src/sammenstill.ts';
import { Butikk, Rabattfil, type Program, type RåRabatt } from '../src/typer.ts';

const butikker = [
  { id: 'hm', navn: 'H&M', alias: ['H & M', 'Hennes & Mauritz'] },
  { id: 'circle-k', navn: 'Circle K' },
  { id: 'xl-bygg', navn: 'XL-BYGG' },
  { id: 'spar', navn: 'SPAR', vanligOrd: true },
].map((b) => Butikk.parse(b));
const program: Program = { id: 'p', navn: 'Program', url: 'https://eksempel.no' };
const rå = (slug: string, tall: number): RåRabatt => ({
  url: `https://eksempel.no/fordeler/${slug}`,
  tittel: slug,
  beskrivelse: 'Rabatt',
  verdi: { enhet: 'prosent', tall, opptil: false, bonus: false },
  pris: null,
});
const ok = (...rabatter: RåRabatt[]): Kilderesultat => ({ program, ok: true, rabatter });
const dag = (n: number) => new Date(Date.UTC(2026, 0, n, 5));
const kjør = (forrige: Rabattfil | null, r: Kilderesultat, d: number) =>
  Rabattfil.parse(sammenstill(forrige, [r], butikker, { grupper: [], kort: [] }, dag(d)));

test('første innhenting melder ingen endringer', () => {
  const fil = kjør(null, ok(rå('a', 10)), 1);
  expect(fil.rabatter).toHaveLength(1);
  expect(fil.endringer).toEqual([]);
});

test('fanger opp nye, endrede og fjernede rabatter', () => {
  const første = kjør(null, ok(rå('a', 10), rå('b', 20), rå('c', 5)), 1);
  const andre = kjør(første, ok(rå('a', 10), rå('b', 15), rå('d', 30)), 2);
  expect(andre.endringer.map((e) => [e.type, e.tittel, e.før, e.etter])).toEqual([
    ['endret', 'b', '20 %', '15 %'],
    ['ny', 'd', null, '30 %'],
    ['fjernet', 'c', '5 %', null],
  ]);
  const b = andre.rabatter.find((r) => r.tittel === 'b')!;
  expect([b.førstSett, b.sistEndret]).toEqual(['2026-01-01', '2026-01-02']);
  expect(andre.rabatter.find((r) => r.tittel === 'a')!.sistEndret).toBe('2026-01-01');
});

test('ny medlemspris er en endring, men ikke første gang prisen leses', () => {
  const med = (pris: string) => ok({ ...rå('a', 1), verdi: null, pris });
  const første = kjør(null, med('Pris 100 kr'), 1);
  const uten = { ...første, rabatter: første.rabatter.map(({ pris: _, ...r }) => r) };
  expect(kjør(uten, med('Pris 100 kr'), 2).endringer).toEqual([]);
  expect(kjør(første, med('Pris 120 kr'), 2).endringer).toMatchObject([{ før: 'Pris 100 kr', etter: 'Pris 120 kr' }]);
});

test('beholder gamle data når kilden feiler eller nesten alt er borte', () => {
  const første = kjør(null, ok(rå('a', 1), rå('b', 2), rå('c', 3), rå('d', 4)), 1);
  for (const dårlig of [{ program, ok: false, feil: 'nede' } as const, ok(), ok(rå('a', 1))]) {
    const andre = kjør(første, dårlig, 2);
    expect(andre.rabatter).toEqual(første.rabatter);
    expect(andre.endringer).toEqual([]);
    expect(andre.kilder[0]!.feil).toBeTruthy();
    expect(andre.kilder[0]!.sistHentet).toBe(første.oppdatert);
  }
});

test('godtar at mange rabatter er borte når det varer i flere dager', () => {
  let fil = kjør(null, ok(rå('a', 1), rå('b', 2), rå('c', 3), rå('d', 4)), 1);
  for (const d of [2, 3]) fil = kjør(fil, ok(rå('a', 1)), d);
  expect(fil.rabatter).toHaveLength(4);
  fil = kjør(fil, ok(rå('a', 1)), 4);
  expect(fil.rabatter).toHaveLength(1);
  expect(fil.kilder[0]!.feil).toBeNull();
  // En tom liste godtas aldri. Da er siden lagt om.
  expect(kjør(fil, ok(), 20).rabatter).toHaveLength(1);
});

test.each([
  ['Rabatt hos H&M', 'x', ['hm']],
  ['Rabatt hos H & M', 'x', ['hm']],
  ['Drivstoff', 'circle-k', ['circle-k']],
  ['10 % hos XL Bygg', 'x', ['xl-bygg']],
  ['Circle Kaffe', 'x', []],
])('kobler «%s» (%s) til %j', (tittel, slug, ventet) => {
  expect(finnButikker({ tittel, url: `https://eksempel.no/${slug}`, beskrivelse: '' }, butikker)).toEqual(ventet);
});

test('bruker bare første setning av beskrivelsen, og tar med alle butikkene der', () => {
  const finn = (beskrivelse: string) => finnButikker({ tittel: 'Vask', url: 'https://eksempel.no/vask', beskrivelse }, butikker);
  expect(finn('Bilvask hos Circle K.')).toEqual(['circle-k']);
  expect(finn('Rabatt hos Circle K og H&M.')).toEqual(['hm', 'circle-k']);
  expect(finn('God forsikring. Få også rabatt hos Circle K.')).toEqual([]);
});

test('kobler ikke vanlige ord til en butikk, men følger kilden når den oppgir butikken', () => {
  const uten = rå('spar-penger', 10);
  const fil = kjør(null, ok(uten, { ...rå('bonus', 2), butikker: ['spar'] }), 1);
  expect(fil.rabatter.map((r) => r.butikker)).toEqual([[], ['spar']]);
  // Kilden vet hvilken kjede den gjelder, men teksten går foran.
  const felles = { ...ok(uten, rå('circle-k', 10)), butikker: ['hm'] };
  expect(kjør(null, felles, 1).rabatter.map((r) => r.butikker)).toEqual([['hm'], ['circle-k']]);
  expect(finnButikker({ tittel: 'Hennes.no', url: 'https://eksempel.no/hm', beskrivelse: '' }, butikker)).toEqual([]);
  const finn = (tittel: string, beskrivelse: string) =>
    finnButikker({ tittel, url: 'https://eksempel.no/x', beskrivelse }, [...butikker, Butikk.parse({ id: 'scandic', navn: 'Scandic', ikke: ['markiser'] })]);
  expect(finn('H&M', 'Få 15 % rabatt i H&M sin nettbutikk.')).toEqual([]);
  expect(finn('H&M', 'Gjelder både på nett og i butikk.')).toEqual(['hm']);
  expect(finn('Scandic Markiser', '20 % rabatt')).toEqual([]);
  // Hele adressen er navnet på butikken.
  expect(finnButikker({ tittel: 'Handle og spar', url: 'https://eksempel.no/spar', beskrivelse: '' }, butikker)).toEqual(['spar']);
});
