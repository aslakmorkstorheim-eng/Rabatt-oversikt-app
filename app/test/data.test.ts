import { beforeEach, expect, test, vi } from 'vitest';
import { hentData, lesLagretData } from '../src/data';

const lagret = vi.hoisted(() => new Map<string, string>());
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (nøkkel: string) => lagret.get(nøkkel) ?? null,
    removeItem: async (nøkkel: string) => void lagret.delete(nøkkel),
    multiSet: async (par: [string, string][]) => par.forEach(([nøkkel, verdi]) => lagret.set(nøkkel, verdi)),
  },
}));

let filer: Record<string, { versjon: string; innhold: unknown }>;
let lastetNed: string[];
beforeEach(() => {
  lagret.clear();
  lastetNed = [];
  filer = {
    rabatter: { versjon: '"r1"', innhold: { oppdatert: 'i går' } },
    butikker: { versjon: '"b1"', innhold: [{ id: 'hm', navn: 'H&M' }] },
    posisjoner: { versjon: '"p1"', innhold: { posisjoner: { hm: [[59, 10]] } } },
  };
  vi.stubGlobal('fetch', async (url: string, { headers }: { headers: Record<string, string> }) => {
    const navn = url.match(/(\w+)\.json$/)![1]!;
    const { versjon, innhold } = filer[navn]!;
    if (headers['If-None-Match'] === versjon) return new Response(null, { status: 304, headers: { etag: versjon } });
    lastetNed.push(navn);
    return new Response(JSON.stringify(innhold), { headers: { etag: versjon } });
  });
});

test('laster bare ned det som er endret siden sist', async () => {
  const første = await hentData(null);
  expect(lastetNed).toEqual(['rabatter', 'butikker', 'posisjoner']);
  expect(await lesLagretData()).toEqual(første);

  // Samme objekt, så appen ikke tegner noe på nytt.
  expect(await hentData(første)).toBe(første);
  expect(lastetNed).toHaveLength(3);

  filer.rabatter = { versjon: '"r2"', innhold: { oppdatert: 'i dag' } };
  const andre = await hentData(await lesLagretData());
  expect(lastetNed.slice(3)).toEqual(['rabatter']);
  expect(andre).toMatchObject({ rabatter: { oppdatert: 'i dag' }, butikker: første.butikker, posisjoner: første.posisjoner });
  expect(await lesLagretData()).toEqual(andre);
});

test('melder feil når en fil mangler', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));
  await expect(hentData(null)).rejects.toThrow('svarte 404');
});
