import { Platform, Share } from 'react-native';

/** Virker i nettleseren på alle telefoner, også iPhone. */
export const NETTVERSJON = 'https://aslakmorkstorheim-eng.github.io/Rabatt-oversikt-app/';

export const kanDele = Platform.OS !== 'web' || 'share' in navigator;

export const delAppen = () =>
  // Avviser når brukeren lukker delingen uten å dele.
  Share.share({ message: `Se rabattene du har der du er: ${NETTVERSJON}` }).catch(() => {});

/** Sant i nettleseren på iPhone, men ikke når appen er åpnet fra Hjem-skjermen. Bare iPhone og iPad har `standalone`. */
export const kanLeggesPåHjemskjermen =
  Platform.OS === 'web' && (navigator as { standalone?: boolean }).standalone === false;
