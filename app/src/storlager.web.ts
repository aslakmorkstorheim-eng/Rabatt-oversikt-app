// Nettversjonen: Safari gir vanlig lagring 5 MB, og rabattene bruker over halvparten. Denne lagringen er romsligere.
const LAGER = 'rabatter';

export async function skrivStort(nøkkel: string, verdi: unknown): Promise<void> {
  await (await caches.open(LAGER)).put(`/${nøkkel}`, new Response(JSON.stringify(verdi)));
}

export async function lesStort<T>(nøkkel: string): Promise<T | null> {
  try {
    const svar = await (await caches.open(LAGER)).match(`/${nøkkel}`);
    return svar ? ((await svar.json()) as T) : null;
  } catch {
    // Rabattene kan hentes på nytt.
    return null;
  }
}

export const slett = async (nøkkel: string) => void (await (await caches.open(LAGER)).delete(`/${nøkkel}`));
