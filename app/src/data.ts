import { lesStort, skrivStort, slett } from './lager';
import type { Butikk, Data, Posisjoner, Rabattfil } from './typer';

const URL_BASE =
  process.env.EXPO_PUBLIC_DATA_URL ??
  'https://raw.githubusercontent.com/aslakmorkstorheim-eng/rabatt-oversikt-app/main/data';

const NØKKEL = 'data-v3';
/** Der eldre versjoner av appen lagret alt under ett. */
const GAMMEL_NØKKEL = 'data-v2';
const TIDSAVBRUDD_MS = 15_000;

async function hentJson<T>(fil: string): Promise<T> {
  const avbryt = new AbortController();
  const klokke = setTimeout(() => avbryt.abort(), TIDSAVBRUDD_MS);
  try {
    const svar = await fetch(`${URL_BASE}/${fil}`, { signal: avbryt.signal, cache: 'no-cache' });
    if (!svar.ok) throw new Error(`${fil} svarte ${svar.status}`);
    return (await svar.json()) as T;
  } finally {
    clearTimeout(klokke);
  }
}

export const lesLagretData = () => lesStort<Data>(NØKKEL);

/** Henter dagens rabatter og lagrer dem, slik at appen også virker uten nett. */
export async function hentData(): Promise<Data> {
  const [rabatter, butikker, posisjoner] = await Promise.all([
    hentJson<Rabattfil>('rabatter.json'),
    hentJson<Butikk[]>('butikker.json'),
    hentJson<{ posisjoner: Posisjoner }>('posisjoner.json'),
  ]);
  const data = { rabatter, butikker, posisjoner: posisjoner.posisjoner };
  await slett(GAMMEL_NØKKEL);
  await skrivStort(NØKKEL, data);
  return data;
}
