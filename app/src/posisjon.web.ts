import { avstandMeter } from './logikk/naerhet';
import type { Punkt } from './typer';

/**
 * Som i posisjon.ts, men rett fra nettleseren. expo-location forveksler nettleserens nummer på følgingen med sitt eget,
 * og i Safari er de ulike. Da kommer posisjonen aldri fram til appen.
 */
export async function følgPosisjon(flytt: (her: Punkt) => void): Promise<() => void> {
  let sist: Punkt | null = null;
  const nummer = navigator.geolocation.watchPosition(
    ({ coords }) => {
      const her: Punkt = [coords.latitude, coords.longitude];
      if (sist && avstandMeter(sist, her) < 25) return;
      sist = her;
      flytt(her);
    },
    undefined,
    { enableHighAccuracy: true },
  );
  return () => navigator.geolocation.clearWatch(nummer);
}
