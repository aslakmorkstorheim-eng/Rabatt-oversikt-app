import { expect, test } from 'vitest';
import { finnButikk } from '../src/kobling.ts';
import { sammenstill, type Kilderesultat } from '../src/sammenstill.ts';
import { Butikk, Rabattfil, type Program, type RåRabatt } from '../src/typer.ts';

const butikker = [
  { id: 'hm', navn: 'H&M', alias: ['H & M', 'Hennes & Mauritz'] },
  { id: 'circle-k', navn: 'Circle K' },
  { id: 'xl-bygg', navn: 'XL-BYGG' },
].map((b) => Butikk.parse(b));
const program: Program = { id: 'p', navn: 'Program', type: 'medlemskap', url: 'https://eksempel.no' };
const rå = (slug: string, tall: number): RåRabatt => ({
  url: `https://eksempel.no/fordeler/${slug}`,
  tittel: slug,
  beskrivelse: 'Rabatt',
  verdi: { enhet: 'prosent', tall, opptil: false, bonus: false },
});
const ok = (...rabatter: RåRabatt[]): Kilderesultat => ({ program, ok: true, rabatter });
const dag = (n: number) => new Date(Date.UTC(2026, 0, n, 5));
const kjør = (forrige: Rabattfil | null, r: Kilderesultat, d: number) =>
  Rabattfil.parse(sammenstill(forrige, [r], butikker, dag(d)));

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

test.each([
  ['Rabatt hos H&M', 'x', 'hm'],
  ['Rabatt hos H & M', 'x', 'hm'],
  ['Drivstoff', 'circle-k', 'circle-k'],
  ['10 % hos XL Bygg', 'x', 'xl-bygg'],
  ['Circle Kaffe', 'x', null],
])('kobler «%s» (%s) til %s', (tittel, slug, ventet) => {
  expect(finnButikk({ tittel, url: `https://eksempel.no/${slug}`, beskrivelse: '' }, butikker)).toBe(ventet);
});

test('bruker første setning når den nevner én butikk', () => {
  const finn = (beskrivelse: string) => finnButikk({ tittel: 'Vask', url: 'https://eksempel.no/vask', beskrivelse }, butikker);
  expect(finn('Bilvask hos Circle K.')).toBe('circle-k');
  expect(finn('Hos Circle K, ved siden av H&M.')).toBeNull();
  expect(finn('God forsikring. Få også rabatt hos Circle K.')).toBeNull();
});
