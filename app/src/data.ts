import { Platform } from 'react-native';
import { lesStort, skrivStort, slett } from './storlager';
import type { Butikk, Data, Datafil, Posisjoner, Rabattfil } from './typer';

const URL_BASE =
  process.env.EXPO_PUBLIC_DATA_URL ??
  'https://raw.githubusercontent.com/aslakmorkstorheim-eng/rabatt-oversikt-app/main/data';

const NØKKEL = 'data-v3';
/** Der eldre versjoner av appen lagret alt under ett. */
const GAMMEL_NØKKEL = 'data-v2';
const TIDSAVBRUDD_MS = 15_000;

/** Null betyr at filen er den samme som sist. */
async function hentJson<T>(fil: Datafil, sist: string | undefined): Promise<{ innhold: T; versjon: string | null } | null> {
  const avbryt = new AbortController();
  const klokke = setTimeout(() => avbryt.abort(), TIDSAVBRUDD_MS);
  try {
    const svar = await fetch(`${URL_BASE}/${fil}.json`, {
      signal: avbryt.signal,
      cache: 'no-cache',
      // Nettleseren gjør dette selv, og slipper ikke hodet gjennom til GitHub.
      headers: sist && Platform.OS !== 'web' ? { 'If-None-Match': sist } : {},
    });
    const versjon = svar.headers.get('etag');
    if (sist && (svar.status === 304 || versjon === sist)) return null;
    if (!svar.ok) throw new Error(`${fil}.json svarte ${svar.status}`);
    return { innhold: (await svar.json()) as T, versjon };
  } finally {
    clearTimeout(klokke);
  }
}

export const lesLagretData = () => lesStort<Data>(NØKKEL);

/**
 * Henter dagens rabatter og lagrer dem, slik at appen også virker uten nett. Er ingenting nytt, returneres `forrige`
 * selv, så ikke noe trenger å tegnes på nytt.
 */
export async function hentData(forrige: Data | null): Promise<Data> {
  const versjoner = forrige?.versjoner ?? {};
  const [rabatter, butikker, posisjoner] = await Promise.all([
    hentJson<Rabattfil>('rabatter', versjoner.rabatter),
    hentJson<Butikk[]>('butikker', versjoner.butikker),
    hentJson<{ posisjoner: Posisjoner }>('posisjoner', versjoner.posisjoner),
  ]);
  if (forrige && !rabatter && !butikker && !posisjoner) return forrige;
  const data: Data = {
    // En fil er bare uendret når det finnes en forrige versjon av den.
    rabatter: rabatter?.innhold ?? forrige!.rabatter,
    butikker: butikker?.innhold ?? forrige!.butikker,
    posisjoner: posisjoner?.innhold.posisjoner ?? forrige!.posisjoner,
    versjoner: {
      rabatter: rabatter ? (rabatter.versjon ?? undefined) : versjoner.rabatter,
      butikker: butikker ? (butikker.versjon ?? undefined) : versjoner.butikker,
      posisjoner: posisjoner ? (posisjoner.versjon ?? undefined) : versjoner.posisjoner,
    },
  };
  await slett(GAMMEL_NØKKEL);
  await skrivStort(NØKKEL, data);
  return data;
}
