import * as Location from 'expo-location';
import type { Punkt } from './typer';

/** Kaller `flytt` hver gang brukeren har flyttet seg. Returnerer en funksjon som stopper det. */
export async function følgPosisjon(flytt: (her: Punkt) => void): Promise<() => void> {
  const meld = ({ coords }: Location.LocationObject) => flytt([coords.latitude, coords.longitude]);
  const sist = await Location.getLastKnownPositionAsync();
  if (sist) meld(sist);
  const abonnement = await Location.watchPositionAsync(
    // Balanced treffer på rundt 100 meter. Det er for grovt til å skille butikker i samme gate.
    { accuracy: Location.Accuracy.High, distanceInterval: 25 },
    meld,
  );
  return () => abonnement.remove();
}
