import { expect, test } from 'vitest';
import { avstandMeter, butikkerInnen, grupper, mineButikker } from '../src/logikk/naerhet';
import { FLYTTET, MAKS_OMRÅDER, velgOmråder } from '../src/logikk/regioner';
import { listeOpp, visAvstand, visDato, visVerdi } from '../src/logikk/visning';
import type { Data, Punkt, Rabatt } from '../src/typer';

const OSLO: Punkt = [59.9139, 10.7522];
const BERGEN: Punkt = [60.3913, 5.3221];
const nord = (punkt: Punkt, meter: number): Punkt => [punkt[0] + meter / 111_195, punkt[1]];

const rabatt = (id: string, programId: string, butikkId: string | null, prosent: number | null): Rabatt => ({
  id,
  programId,
  butikkId,
  tittel: `Tittel ${id}`,
  beskrivelse: '',
  verdi: prosent === null ? null : { enhet: 'prosent', tall: prosent, opptil: false, bonus: false },
  url: 'https://eksempel.no',
  førstSett: '2026-01-01',
  sistEndret: '2026-01-01',
});

const data: Data = {
  butikker: [
    { id: 'hm', navn: 'H&M' },
    { id: 'mobler', navn: 'Møbler' },
  ],
  posisjoner: { hm: [nord(OSLO, 100), BERGEN], mobler: [nord(OSLO, 2000), nord(BERGEN, 50)] },
  rabatter: {
    oppdatert: '2026-01-01T05:00:00.000Z',
    programmer: [],
    kilder: [],
    endringer: [],
    rabatter: [
      rabatt('1', 'a', 'mobler', 10),
      rabatt('2', 'a', 'hm', null),
      rabatt('3', 'b', 'hm', 20),
      rabatt('4', 'c', 'hm', 50),
      rabatt('5', 'a', null, 5),
    ],
  },
};
const mine = new Set(['a', 'b']);

test('regner ut avstand', () => {
  expect(avstandMeter(OSLO, BERGEN) / 1000).toBeCloseTo(305, -1);
  expect(avstandMeter(OSLO, OSLO)).toBe(0);
});

test('nærmeste butikk kommer øverst, og rekkefølgen følger brukeren', () => {
  expect(grupper(data, mine, OSLO).map((g) => g.navn)).toEqual(['H&M', 'Møbler', 'Tittel 5']);
  expect(grupper(data, mine, nord(BERGEN, 60)).map((g) => g.navn)).toEqual(['Møbler', 'H&M', 'Tittel 5']);
});

test('viser bare egne rabatter, med den beste først', () => {
  expect(grupper(data, mine, OSLO)[0]!.rabatter.map((r) => r.id)).toEqual(['3', '2']);
  expect(grupper(data, new Set(), OSLO)).toEqual([]);
});

test('søker og virker uten posisjon', () => {
  expect(grupper(data, mine, null, 'møb').map((g) => [g.navn, g.avstand])).toEqual([['Møbler', null]]);
});

test('finner butikkene ved et punkt', () => {
  expect(butikkerInnen(OSLO, mineButikker(data, mine), 150)).toEqual(['hm']);
  expect(butikkerInnen(BERGEN, mineButikker(data, mine), 150)).toEqual(['hm', 'mobler']);
});

test('holder seg innenfor grensen på 20 områder', () => {
  const mange = { x: Array.from({ length: 50 }, (_, i) => nord(OSLO, (i + 1) * 400)) };
  const områder = velgOmråder(OSLO, mange);
  expect(områder).toHaveLength(MAKS_OMRÅDER + 1);
  const flyttet = områder.find((o) => o.id === FLYTTET)!;
  expect(flyttet.radius / 1000).toBeCloseTo(3.8, 1);
});

test('butikker på samme kjøpesenter deler område', () => {
  const senter = { a: [OSLO], b: [nord(OSLO, 40)], c: [nord(OSLO, 90)] };
  expect(velgOmråder(OSLO, senter).filter((o) => o.id !== FLYTTET)).toHaveLength(1);
  expect(velgOmråder(OSLO, {})).toEqual([]);
});

test('skriver norsk', () => {
  expect([visAvstand(3), visAvstand(124), visAvstand(1540), visAvstand(23_400)]).toEqual(['10 m', '120 m', '1,5 km', '23 km']);
  expect(listeOpp(['A', 'B', 'C'])).toBe('A, B og C');
  expect(listeOpp(['A', 'B', 'C', 'D'])).toBe('A, B og 2 til');
  expect(visVerdi({ enhet: 'prosent', tall: 12.5, opptil: true, bonus: true })).toBe('Opptil 12,5 % bonus');
  expect(visDato('2026-12-22')).toBe('22. des.');
});
