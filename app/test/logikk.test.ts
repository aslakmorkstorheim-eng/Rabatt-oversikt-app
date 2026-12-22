import { expect, test } from 'vitest';
import { fordel, VIS_VERDIER, type Rad } from '../src/logikk/fordeling';
import { finnGrupper, finnKort, lagStatus, mineProgrammer, VIS_FØRST } from '../src/logikk/kort';
import { avstandMeter, butikkerInnen, grupper, mineButikker, sorteringsnøkkel } from '../src/logikk/naerhet';
import { FLYTTET, MAKS_OMRÅDER, velgOmråder } from '../src/logikk/regioner';
import { lagVurderinger } from '../src/logikk/vurdering';
import { listeOpp, visAvstand, visDato, visTittel, visVerdi } from '../src/logikk/visning';
import type { Data, Kort, Punkt, Rabatt } from '../src/typer';

const OSLO: Punkt = [59.9139, 10.7522];
const BERGEN: Punkt = [60.3913, 5.3221];
const nord = (punkt: Punkt, meter: number): Punkt => [punkt[0] + meter / 111_195, punkt[1]];

const rabatt = (id: string, programId: string, butikker: string[], prosent: number | null): Rabatt => ({
  id,
  programId,
  butikker,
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
    kort: [],
    programmer: [],
    kilder: [],
    endringer: [],
    rabatter: [
      rabatt('1', 'a', ['mobler'], 10),
      rabatt('2', 'a', ['hm'], null),
      rabatt('3', 'b', ['hm'], 20),
      rabatt('4', 'c', ['hm'], 50),
      rabatt('5', 'a', [], 5),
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

test('sorterer norsk', () => {
  const navn = ['Åre', 'Ærlig', 'Zoo', 'Østbø', 'Café', 'Cafe Å', 'H&M', '3T', 'apotek', 'Bohus', 'Mönster', 'Møbler'];
  const riktig = navn.toSorted((a, b) => a.localeCompare(b, 'nb'));
  expect(navn.toSorted((a, b) => (sorteringsnøkkel(a) < sorteringsnøkkel(b) ? -1 : 1))).toEqual(riktig);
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

const forbund = (id: string, ...programmer: string[]): Kort => ({ id, navn: `Forbund ${id}`, type: 'fagforening', programmer, alias: [`F${id}`] });

test('kort gir rabattene fra alle programmene sine', () => {
  const kort = [forbund('1', 'lofavor'), forbund('2', 'lofavor'), forbund('3', 'unio', 'nsf')];
  expect([...mineProgrammer(kort, new Set(['1', '2', '3']))]).toEqual(['lofavor', 'unio', 'nsf']);
  expect(mineProgrammer(kort, new Set(['finnes-ikke'])).size).toBe(0);
});

test('korter ned lange lister, men viser alltid det som er valgt', () => {
  const mange = Array.from({ length: VIS_FØRST + 5 }, (_, i) => forbund(String(i), 'lofavor'));
  const valgt = new Set([String(VIS_FØRST + 3)]);
  expect(finnKort(mange, 'fagforening', new Set())).toMatchObject({ kort: { length: VIS_FØRST }, skjult: 5 });
  expect(finnKort(mange, 'fagforening', valgt).kort.at(-1)?.id).toBe(String(VIS_FØRST + 3));
  expect(finnKort(mange, 'fagforening', valgt).skjult).toBe(4);
  expect(finnKort(mange, 'fagforening', valgt, { visAlle: true })).toMatchObject({ kort: { length: VIS_FØRST + 5 }, skjult: 0 });
  expect(finnKort(mange, 'fagforening', valgt, { søk: ' f9 ' }).kort.map((k) => k.id)).toEqual(['9']);
  expect(finnKort(mange, 'kredittkort', valgt)).toEqual({ kort: [], skjult: 0 });
});

test('en rabatt som gjelder flere kjeder, vises hos hver av dem', () => {
  const felles = { ...data, rabatter: { ...data.rabatter, rabatter: [rabatt('1', 'a', ['hm', 'mobler'], 2)] } };
  expect(grupper(felles, mine, OSLO).map((g) => [g.navn, g.rabatter.length])).toEqual([['H&M', 1], ['Møbler', 1]]);
  expect(Object.keys(mineButikker(felles, mine))).toEqual(['hm', 'mobler']);
});

test('valgene står under gruppene fra dataene, og ingen valg blir borte', () => {
  const usbl: Kort = { id: 'usbl', navn: 'Usbl', type: 'medlemskap', programmer: ['usbl'], alias: [], gruppe: 'bolig' };
  const obos: Kort = { ...usbl, id: 'obos', gruppe: undefined };
  const grupper = [{ id: 'fagforening', navn: 'Fagforeninger' }, { id: 'bolig', navn: 'Bolig' }];

  expect(finnGrupper([usbl], grupper)).toEqual(grupper);
  expect(finnKort([usbl, obos], 'bolig', new Set()).kort).toEqual([usbl]);
  // Lagret på telefonen fra før gruppene kom.
  expect(finnGrupper([obos], undefined).map((g) => g.id)).toEqual(['fagforening', 'medlemskap', 'forsikring', 'kredittkort']);
  // Et valg uten kjent gruppe får sin egen overskrift.
  expect(finnGrupper([usbl, obos], [grupper[0]!]).slice(1)).toEqual([
    { id: 'bolig', navn: 'Annet' },
    { id: 'medlemskap', navn: 'Foreninger og medlemskap' },
  ]);
});

test('viser tittelen når rabatten gjelder én bestemt butikk i kjeden', () => {
  expect(visTittel('Sport 1 Narvik', 'Sport 1')).toBe('Sport 1 Narvik');
  expect(visTittel('Montér', 'Montér')).toBeNull();
  expect(visTittel('15 % rabatt hos Montér', 'Montér')).toBeNull();
  expect(visTittel('Norli: Bonus når du handler', 'Norli')).toBeNull();
});

const kort = (rad: Rad) =>
  rad.slag === 'butikk'
    ? `${rad.gruppe.navn}: ${rad.gruppe.rabatter.map((r) => (r.verdi ? visVerdi(r.verdi) : '?')).join(', ')}`
    : `# ${rad.navn}${rad.slag === 'kategori' ? ` ${rad.antall}` : ''}${rad.slag === 'flere' ? ` +${rad.skjult}` : ''}`;
const ingen: ReadonlySet<string> = new Set();
const verdi = (r: Rabatt, v: Partial<NonNullable<Rabatt['verdi']>>): Rabatt => ({ ...r, verdi: { ...r.verdi!, ...v } });

test('mest verdi først, med prosent og kroner hver for seg', () => {
  const rabatter = [
    rabatt('1', 'a', ['mobler'], 10),
    verdi(rabatt('2', 'a', ['mobler'], 500), { enhet: 'kroner' }),
    verdi(rabatt('3', 'a', ['hm'], 20), { opptil: true }),
    rabatt('4', 'a', [], 20),
    rabatt('5', 'a', ['hm'], null),
  ];
  const alle = grupper({ ...data, rabatter: { ...data.rabatter, rabatter } }, mine, OSLO);
  expect(fordel(alle, 'verdi', { åpne: ingen, søker: false }).map(kort)).toEqual([
    '# Mest i prosent',
    'Tittel 4: 20 %',
    'H&M: Opptil 20 %',
    'Møbler: 10 %',
    '# Mest i kroner',
    'Møbler: 500 kr',
    '# Andre tilbud og fordeler',
    'H&M: ?',
  ]);
  expect(fordel(alle, 'nærmest', { åpne: ingen, søker: false }).map(kort)).toEqual([
    'H&M: Opptil 20 %, ?',
    'Møbler: 10 %, 500 kr',
    'Tittel 4: 20 %',
  ]);
});

test('korter ned listen over verdier til brukeren ber om alle', () => {
  const rabatter = Array.from({ length: VIS_VERDIER + 5 }, (_, i) => rabatt(String(i), 'a', [], i + 1));
  const alle = grupper({ ...data, rabatter: { ...data.rabatter, rabatter } }, mine, null);
  const rader = fordel(alle, 'verdi', { åpne: ingen, søker: false });
  expect(rader).toHaveLength(1 + VIS_VERDIER + 1);
  expect(rader.at(-1)).toMatchObject({ slag: 'flere', skjult: 5 });
  expect(fordel(alle, 'verdi', { åpne: new Set([rader.at(-1)!.nøkkel]), søker: false })).toHaveLength(1 + VIS_VERDIER + 5);
});

test('kategoriene åpnes med et trykk, og av et søk', () => {
  const rabatter = [
    { ...rabatt('1', 'a', ['hm', 'mobler'], 10), kategori: 'klaer' },
    { ...rabatt('2', 'a', [], 5), kategori: 'hotell' },
    { ...rabatt('3', 'a', [], 15), kategori: 'hotell' },
    { ...rabatt('4', 'a', [], 1), kategori: 'nyere-enn-appen' },
  ];
  const butikker = [data.butikker[0]!, { ...data.butikker[1]!, kategori: 'hjem' }];
  const alle = grupper({ ...data, butikker, rabatter: { ...data.rabatter, rabatter } }, mine, OSLO);
  const kategorier = ['klaer', 'hjem', 'trening', 'hotell'].map((id) => ({ id, navn: id }));
  const lukket = fordel(alle, 'kategori', { kategorier, åpne: ingen, søker: false });
  expect(lukket.map(kort)).toEqual(['# klaer 1', '# hjem 1', '# hotell 2', '# Annet 1']);
  const åpne = new Set([lukket[2]!.nøkkel]);
  expect(fordel(alle, 'kategori', { kategorier, åpne, søker: false }).map(kort).slice(2, 5)).toEqual([
    '# hotell 2',
    'Tittel 3: 15 %',
    'Tittel 2: 5 %',
  ]);
  expect(fordel(alle, 'kategori', { kategorier, åpne: ingen, søker: true })).toHaveLength(4 + 5);
  // Lagret på telefonen fra før kategoriene kom.
  expect(fordel(alle, 'kategori', { kategorier: undefined, åpne: ingen, søker: false }).map(kort)).toEqual(['# Annet 4']);
});

test('forteller hvor mange rabatter et valg gir', () => {
  const kilde = (programId: string, feil: string | null, sistHentet: string | null) => ({ programId, feil, sistHentet });
  const kilder = [kilde('a', null, '2026-01-02'), kilde('b', 'nede', '2026-01-01'), kilde('d', 'nede', null)];
  const status = lagStatus({ ...data.rabatter, kilder });
  expect([forbund('1', 'a'), forbund('2', 'c'), forbund('3', 'a', 'b'), forbund('4', 'd')].map(status)).toEqual([
    '3 rabatter',
    '1 rabatt',
    '4 rabatter, sist oppdatert 1. jan.',
    'Rabattene er ikke hentet ennå',
  ]);
});

test('vurderer kortene etter rabattene hos de mest utbredte kjedene', () => {
  const kort = (id: string, programmer: string[]): Kort => ({ id, navn: id, type: 'medlemskap', programmer, alias: [] });
  const vurder = (rabatter: Rabatt[], valg: Kort[]) =>
    lagVurderinger({
      ...data,
      butikker: [{ id: 'stor', navn: 'Stor' }, { id: 'liten', navn: 'Liten' }],
      posisjoner: { stor: Array(100).fill(OSLO), liten: [OSLO] },
      rabatter: { ...data.rabatter, kort: valg, rabatter },
    });
  const alle = ['a', 'b', 'c', 'd'].map((id) => kort(id, [id]));

  const v = vurder([rabatt('1', 'a', ['stor'], 20), rabatt('2', 'b', ['liten'], 20), rabatt('3', 'c', ['stor'], 5), rabatt('4', 'd', ['stor'], null)], alle);
  expect(v.get('a')).toEqual({ poeng: 100, mest: ['Stor'] });
  expect(v.get('c')!.poeng).toBe(50);
  expect(v.get('b')!.poeng).toBe(10);
  // Uten oppgitt sats er det ingenting å vurdere.
  expect(v.has('d')).toBe(false);

  const opptil = rabatt('2', 'b', ['stor'], 20);
  opptil.verdi!.opptil = true;
  const lokal = { ...rabatt('3', 'c', ['stor'], 20), tittel: 'Stor Narvik' };
  const w = vurder([rabatt('1', 'a', ['stor'], 20), rabatt('5', 'a', ['stor'], 10), opptil, lokal], alle);
  expect([w.get('a')!.poeng, w.get('b')!.poeng, w.get('c')!.poeng]).toEqual([100, 71, 10]);
  expect(vurder([], alle).size).toBe(0);
});
