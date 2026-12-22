import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

export const NEDLASTING =
  'https://github.com/aslakmorkstorheim-eng/rabatt-oversikt-app/releases/download/android/rabattoversikt.apk';

/**
 * Nye versjoner hentes av seg selv når appen åpnes. Er Android-delen av appen endret, for eksempel med en ny
 * tillatelse, passer ikke oppdateringen til den installerte appen. Da må den lastes ned på nytt.
 */
export async function måLastesNed(): Promise<boolean> {
  const url = Constants.expoConfig?.updates?.url;
  if (!Updates.isEnabled || !Updates.createdAt || !url) return false;
  try {
    const nyeste = (await (await fetch(url, { cache: 'no-cache' })).json()) as {
      runtimeVersion: string;
      createdAt: string;
    };
    return nyeste.runtimeVersion !== Updates.runtimeVersion && new Date(nyeste.createdAt) > Updates.createdAt;
  } catch {
    return false;
  }
}

export const versjonsdato = Updates.createdAt?.toISOString() ?? null;
