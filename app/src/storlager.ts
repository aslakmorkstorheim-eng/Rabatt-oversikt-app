import AsyncStorage from '@react-native-async-storage/async-storage';

// Android klarer ikke å lese mer enn 2 MB fra én nøkkel, og et tegn tar opptil 3 byte.
const DEL_TEGN = 500_000;

/** Som `skriv`, men for data som kan bli store. */
export async function skrivStort(nøkkel: string, verdi: unknown): Promise<void> {
  const tekst = JSON.stringify(verdi);
  const deler: string[] = [];
  for (let start = 0; start < tekst.length; ) {
    // Et tegn som emoji består av to halvdeler. De må havne i samme del.
    const delt = /[\uD800-\uDBFF]/.test(tekst.charAt(start + DEL_TEGN - 1));
    const slutt = start + DEL_TEGN - Number(delt);
    deler.push(tekst.slice(start, slutt));
    start = slutt;
  }
  // Lagres samlet, så antallet alltid hører sammen med delene.
  await AsyncStorage.multiSet([[nøkkel, String(deler.length)], ...deler.map((d, i): [string, string] => [`${nøkkel}-${i}`, d])]);
}

export async function lesStort<T>(nøkkel: string): Promise<T | null> {
  try {
    const antall = Number(await AsyncStorage.getItem(nøkkel));
    const deler = await Promise.all(Array.from({ length: antall }, (_, i) => AsyncStorage.getItem(`${nøkkel}-${i}`)));
    return antall > 0 ? (JSON.parse(deler.join('')) as T) : null;
  } catch {
    // Rabattene kan hentes på nytt. Uten dette ville appen stoppet på oppstartsskjermen.
    return null;
  }
}

export const slett = (nøkkel: string) => AsyncStorage.removeItem(nøkkel);
