import AsyncStorage from '@react-native-async-storage/async-storage';

async function les<T>(nøkkel: string, ellers: T): Promise<T> {
  const tekst = await AsyncStorage.getItem(nøkkel);
  if (tekst === null) return ellers;
  try {
    return JSON.parse(tekst) as T;
  } catch {
    return ellers;
  }
}
const skriv = (nøkkel: string, verdi: unknown) => AsyncStorage.setItem(nøkkel, JSON.stringify(verdi));

/** Id-ene til kortene og medlemskapene brukeren har valgt. */
export const lesMine = () => les<string[]>('mine', []);
export const lagreMine = (ider: string[]) => skriv('mine', ider);

export const lesVarslerPå = () => les('varsler', false);
export const lagreVarslerPå = (på: boolean) => skriv('varsler', på);

export const lesVurderingPå = () => les('vurdering', true);
export const lagreVurderingPå = (på: boolean) => skriv('vurdering', på);

/** Butikk-id → tidspunktet (ms) den sist ble varslet om. */
export const lesVarslet = () => les<Record<string, number>>('varslet', {});
export const lagreVarslet = (varslet: Record<string, number>) => skriv('varslet', varslet);

/** Nettversjonen må selv huske at brukeren har slått på posisjon, for Safari sier det ikke. */
export const lesPosisjonPå = () => les('posisjon', false);
export const lagrePosisjonPå = (på: boolean) => skriv('posisjon', på);
